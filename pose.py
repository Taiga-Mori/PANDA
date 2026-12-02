"""Decode sampled frames and extract tracked COCO upper-body landmarks."""
from functools import lru_cache
import os
from pathlib import Path
import shutil
import subprocess

os.environ.setdefault("YOLO_CONFIG_DIR", str(Path(__file__).resolve().parent / ".work" / "ultralytics"))
os.environ.setdefault("YOLO_AUTOINSTALL", "false")
os.environ.setdefault("PYTORCH_ENABLE_MPS_FALLBACK", "1")


def resolve_device(requested):
    import torch

    if requested != "auto":
        return requested
    if torch.cuda.is_available():
        return "cuda:0"
    if torch.backends.mps.is_available():
        return "mps"
    return "cpu"


def video_info(path):
    import cv2

    cap = cv2.VideoCapture(str(path))
    try:
        fps = cap.get(cv2.CAP_PROP_FPS)
        count = cap.get(cv2.CAP_PROP_FRAME_COUNT)
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        if fps <= 0 or count <= 0 or not width or not height:
            raise ValueError("Could not read video metadata.")
        return width, height, count / fps, fps
    finally:
        cap.release()


def sampled_frames(path, width, height, start, end, rate):
    import numpy as np

    command = [
        "ffmpeg", "-loglevel", "error", "-nostdin", "-threads", "2",
        "-ss", str(start), "-i", str(path), "-t", str(end - start),
        "-map", "0:v:0", "-an", "-filter_threads", "2",
        "-vf", f"yadif=deint=interlaced,fps={rate}:start_time=0,scale={width}:{height}",
        "-f", "rawvideo", "-pix_fmt", "bgr24", "pipe:1",
    ]
    # FFmpeg handles interlaced sources and resamples variable-rate video to a common clock.
    with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
        size = width * height * 3
        try:
            while raw := process.stdout.read(size):
                if len(raw) != size:
                    raise ValueError("Could not read a complete video frame.")
                yield np.frombuffer(raw, dtype=np.uint8).reshape(height, width, 3)
            if process.wait():
                raise ValueError("FFmpeg could not decode the video.")
        finally:
            if process.poll() is None:
                process.terminate()


def _box_geometry(box):
    width = max(1.0, box[2] - box[0])
    height = max(1.0, box[3] - box[1])
    return ((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, width, height)


def _box_iou(a, b):
    left, top = max(a[0], b[0]), max(a[1], b[1])
    right, bottom = min(a[2], b[2]), min(a[3], b[3])
    intersection = max(0, right - left) * max(0, bottom - top)
    area_a = max(0, a[2] - a[0]) * max(0, a[3] - a[1])
    area_b = max(0, b[2] - b[0]) * max(0, b[3] - b[1])
    union = area_a + area_b - intersection
    return intersection / union if union else 0


def _pose_distance(a, b, box_a, box_b):
    """Compare body shape independently of the person's image position."""
    ax, ay, aw, ah = _box_geometry(box_a)
    bx, by, bw, bh = _box_geometry(box_b)
    distances = []
    for left, right in zip(a, b):
        if len(left) < 3 or len(right) < 3 or left[2] < .15 or right[2] < .15:
            continue
        lx, ly = (left[0] - ax) / aw, (left[1] - ay) / ah
        rx, ry = (right[0] - bx) / bw, (right[1] - by) / bh
        distances.append(((lx - rx) ** 2 + (ly - ry) ** 2) ** .5)
    if not distances:
        return .4
    distances.sort()
    return distances[len(distances) // 2]


# People are assumed to be seated or walking slowly (about 1 m/s at most), so a person box
# cannot move faster than about 0.9 box diagonals per second. Larger jumps are treated as
# a different person instead of the same track. Keep in sync with trackJumpLimits in signals.js.
MAX_SPEED = 0.9      # box diagonals per second
JITTER = 0.06        # box diagonals of keypoint / box noise allowed at any sample rate
MAX_AREA_CHANGE = 0.7    # |log(area ratio)| allowed per sample (about 2x)
AREA_CHANGE_RATE = 0.5   # extra |log(area ratio)| allowed per second
TRACKING_DEFAULTS = {"max_speed": MAX_SPEED, "jitter": JITTER,
                     "max_area_change": MAX_AREA_CHANGE, "max_gap": None}


def default_max_gap(rate):
    return min(2.0, max(1.0, 5 / rate))


def tracking_params(requested, rate):
    """Validate user-tunable ID post-processing settings; missing values use the defaults."""
    import math

    requested = requested or {}

    def number(name, low, high):
        value = requested.get(name)
        if value is None or value == "":
            value = TRACKING_DEFAULTS[name]
        value = float(value)
        if not math.isfinite(value) or not low <= value <= high:
            raise ValueError(f"Tracking setting {name} must be between {low} and {high}.")
        return value

    max_gap = requested.get("max_gap")
    max_gap = default_max_gap(rate) if max_gap is None or max_gap == "" else float(max_gap)
    if not math.isfinite(max_gap) or not 0 < max_gap <= 30:
        raise ValueError("Tracking setting max_gap must be between 0 and 30 seconds.")
    return {"max_speed": number("max_speed", .05, 20), "jitter": number("jitter", 0, 2),
            "max_area_change": number("max_area_change", .05, 5), "max_gap": max_gap}


def _track_cost(state, detection, raw_id, time, max_gap, limits):
    import math

    max_speed, jitter = limits["max_speed"], limits["jitter"]

    box, points = detection[:2]
    x, y, width, height = _box_geometry(box)
    old_x, old_y, old_width, old_height = _box_geometry(state["box"])
    elapsed = max(0, time - state["time"])
    scale = max(32.0, math.hypot(old_width, old_height))
    # Never predict faster than slow walking, so a noisy velocity cannot open the gate.
    velocity_x, velocity_y = state["velocity"]
    speed = math.hypot(velocity_x, velocity_y)
    if speed > max_speed * scale:
        velocity_x, velocity_y = velocity_x * max_speed * scale / speed, velocity_y * max_speed * scale / speed
    predicted_x = old_x + velocity_x * elapsed
    predicted_y = old_y + velocity_y * elapsed
    center = math.hypot(x - predicted_x, y - predicted_y) / scale
    if center > jitter + max_speed * elapsed:
        return float("inf")
    area = abs(math.log(width * height / (old_width * old_height)))
    if area > limits["max_area_change"] + AREA_CHANGE_RATE * elapsed:
        return float("inf")
    size = abs(math.log(width / old_width)) + abs(math.log(height / old_height))
    pose = _pose_distance(state["points"], points, state["box"], box)
    gap = elapsed / max_gap
    raw_bonus = -.12 if raw_id == state["raw_id"] else .08
    return (1.35 * center + .30 * (1 - _box_iou(state["box"], box)) +
            .28 * size + .55 * pose + .18 * gap + raw_bonus)


def raw_frames(frames):
    """Undo ID post-processing: key detections by the tracker's original IDs when recorded."""
    restored = []
    for frame in frames:
        time, people = frame[:2]
        raw = frame[2] if len(frame) > 2 and isinstance(frame[2], dict) else {}
        restored.append([time, {str(raw.get(key, key)): detection for key, detection in people.items()}])
    return restored


def stabilize_tracks(frames, max_gap=1.0, cost_limit=2.35, limits=None):
    """Reassociate detections over the full clip to repair fragmented/swapped IDs.

    Each output frame is [time, {stable_id: detection}, {stable_id: tracker_id}] so the
    post-processing can be rerun later with other settings.
    """
    import lap
    import numpy as np

    limits = {**TRACKING_DEFAULTS, **(limits or {})}
    frames = raw_frames(frames)

    tracks = {}
    raw_ids = set()
    next_id = 1
    repairs = 0
    stable_frames = []
    for time, people in frames:
        detections = sorted(people.items(), key=lambda item: (
            int(item[0]) if str(item[0]).isdigit() else float("inf"), str(item[0])))
        raw_ids.update(str(raw_id) for raw_id, _ in detections)
        candidates = [(stable_id, state) for stable_id, state in tracks.items()
                      if time - state["time"] <= max_gap + 1e-9]
        assignments = {}
        if candidates and detections:
            costs = np.array([[_track_cost(state, detection, str(raw_id), time, max_gap, limits)
                               for raw_id, detection in detections]
                              for _, state in candidates], dtype=float)
            _, matched, _ = lap.lapjv(costs, extend_cost=True, cost_limit=cost_limit)
            assignments = {column: candidates[row][0] for row, column in enumerate(matched)
                           if column >= 0}
        stable_people = {}
        raw_map = {}
        for column, (raw_id, detection) in enumerate(detections):
            raw_id = str(raw_id)
            stable_id = assignments.get(column)
            if stable_id is None:
                stable_id = str(next_id)
                next_id += 1
                state = None
            else:
                state = tracks[stable_id]
                repairs += raw_id != state["raw_id"]
            box, points = detection[:2]
            center_x, center_y, _, _ = _box_geometry(box)
            velocity = (0.0, 0.0)
            matches = 1
            if state is not None:
                elapsed = time - state["time"]
                matches = state["matches"] + 1
                if elapsed > 0:
                    old_x, old_y, _, _ = _box_geometry(state["box"])
                    instant = ((center_x - old_x) / elapsed, (center_y - old_y) / elapsed)
                    weight = .45 if state["matches"] > 1 else 1.0
                    velocity = (state["velocity"][0] * (1 - weight) + instant[0] * weight,
                                state["velocity"][1] * (1 - weight) + instant[1] * weight)
            tracks[stable_id] = {"time": time, "box": box, "points": points,
                                 "velocity": velocity, "raw_id": raw_id, "matches": matches}
            stable_people[stable_id] = detection
            raw_map[stable_id] = raw_id
        stable_frames.append([time, stable_people, raw_map])
    params = {key: limits[key] for key in ("max_speed", "jitter", "max_area_change")}
    return stable_frames, {"method": "motion-pose-v2-slow", "raw_tracks": len(raw_ids),
                           "stable_tracks": len(tracks), "id_repairs": repairs,
                           "params": {**params, "max_gap": max_gap}}


@lru_cache(maxsize=2)
def load_model(weights, device, half):
    from ultralytics import YOLO

    Path(os.environ["YOLO_CONFIG_DIR"]).mkdir(parents=True, exist_ok=True)
    return YOLO(weights)


def extract(path, weights, start, end, rate, progress, device="auto"):
    import cv2
    import torch

    if not shutil.which("ffmpeg"):
        raise RuntimeError("Install FFmpeg and make it available on PATH.")
    width, height, duration, source_fps = video_info(path)
    end = min(duration, end) if end is not None else duration
    if end <= start:
        raise ValueError("The analysis range is outside the video.")
    device = resolve_device(device)
    half = device == "mps" or device.startswith("cuda") or device.isdecimal()
    if device == "cpu":
        torch.set_num_threads(min(4, os.cpu_count() or 1))
    cv2.setNumThreads(1)
    model = load_model(str(weights), device, half)
    model.predictor = None  # ByteTrack state belongs to one video.
    model.reset_callbacks()
    batch_size = 16 if half else 4
    frames = []
    batch = []

    def process():
        nonlocal half, model
        try:
            results = model.track(batch, persist=True, tracker="bytetrack.yaml",
                                  imgsz=640, conf=.15, device=device, half=half, verbose=False)
        except (RuntimeError, NotImplementedError):
            if device != "mps" or not half or frames:
                raise
            half = False
            model = load_model(str(weights), device, half)
            model.predictor = None
            model.reset_callbacks()
            results = model.track(batch, persist=True, tracker="bytetrack.yaml",
                                  imgsz=640, conf=.15, device=device, verbose=False)
        for result in results:
            people = {}
            if result.boxes.id is not None and result.keypoints is not None:
                for track, box, points in zip(result.boxes.id.int().tolist(),
                                             result.boxes.xyxy.tolist(),
                                             result.keypoints.data.tolist()):
                    people[str(track)] = [[round(x, 2) for x in box],
                                          [[round(x, 2), round(y, 2), round(c, 3)]
                                           for x, y, c in [*points[5:11], points[0]]]]
            time = start + len(frames) / rate
            if time < end:
                frames.append([time, people])
        batch.clear()
        progress(min(.99, len(frames) / (rate * (end - start))))

    for pixels in sampled_frames(path, width, height, start, end, rate):
        batch.append(pixels)
        if len(batch) == batch_size:
            process()
    if batch:
        process()
    if not frames:
        raise ValueError("No frames in this range.")
    frames, tracking = stabilize_tracks(frames, max_gap=default_max_gap(rate))
    return dict(width=width, height=height, duration=duration, source_fps=source_fps, start=start,
                end=min(end, frames[-1][0] + 1 / rate), rate=rate, step=1 / rate,
                frames=frames, device=device, tracking=tracking)

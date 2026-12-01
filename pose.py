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
        return width, height, count / fps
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
    width, height, duration = video_info(path)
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
    return dict(width=width, height=height, duration=duration, start=start,
                end=min(end, frames[-1][0] + 1 / rate), rate=rate, step=1 / rate,
                frames=frames, device=device)

"""Add MediaPipe hand landmarks to tracked people using their pose wrist locations."""
from contextlib import closing
from pathlib import Path
from urllib.request import urlretrieve

from pose import sampled_frames

HAND_WEIGHTS_URL = (
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/"
    "hand_landmarker/float16/1/hand_landmarker.task"
)


def ensure_hand_weights(path):
    if not path.is_file():
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(".download")
        urlretrieve(HAND_WEIGHTS_URL, temporary)
        temporary.replace(path)
    return path


def detect_hands(pixels, box, points, landmarker, mp, cv2):
    height, width = pixels.shape[:2]
    box_width, box_height = box[2] - box[0], box[3] - box[1]
    radius = max(24, .20 * box_width, .16 * box_height)
    hands = [None, None]
    costs = [float("inf"), float("inf")]
    wrists = points[4:6]
    for side, (wx, wy, confidence) in enumerate(wrists):
        if confidence < .15:
            continue
        # The crop places extra space in the likely direction of the fingers.
        ex, ey, elbow_confidence = points[2 + side]
        if elbow_confidence >= .2:
            wx_center, wy_center = wx + .27 * (wx - ex), wy + .27 * (wy - ey)
        else:
            wx_center, wy_center = wx, wy
        x0, y0 = max(0, int(wx_center - radius)), max(0, int(wy_center - radius))
        x1, y1 = min(width, int(wx_center + radius)), min(height, int(wy_center + radius))
        if x1 - x0 < 16 or y1 - y0 < 16:
            continue
        crop = cv2.cvtColor(pixels[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)
        result = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop))
        for hand in result.hand_landmarks:
            coordinates = [[round(x0 + point.x * (x1 - x0), 2),
                            round(y0 + point.y * (y1 - y0), 2)] for point in hand]
            x, y = coordinates[0]
            distance = ((x - wx) ** 2 + (y - wy) ** 2) ** .5
            if distance < min(costs[side], radius * .65):
                costs[side] = distance
                hands[side] = coordinates
    if all(hands):
        dx = hands[0][0][0] - hands[1][0][0]
        dy = hands[0][0][1] - hands[1][0][1]
        if dx * dx + dy * dy < (radius * .18) ** 2:
            hands[0 if costs[0] > costs[1] else 1] = None
    return hands


def enrich(path, data, weights, progress, device="auto"):
    import cv2
    import mediapipe as mp

    vision = mp.tasks.vision
    model = str(ensure_hand_weights(Path(weights)))

    def landmarker(delegate):
        return vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
            base_options=mp.tasks.BaseOptions(model_asset_path=model, delegate=delegate),
            num_hands=2, min_hand_detection_confidence=.35, min_hand_presence_confidence=.35,
        ))

    delegate = mp.tasks.BaseOptions.Delegate
    backend = "CPU"
    if device not in {"cpu", "mps"}:
        try:
            model_instance = landmarker(delegate.GPU)
            backend = "GPU"
        except (RuntimeError, ValueError, NotImplementedError):
            model_instance = landmarker(delegate.CPU)
    else:
        model_instance = landmarker(delegate.CPU)
    frames = []
    source = sampled_frames(path, data["width"], data["height"], data["start"], data["end"], data["rate"])
    with model_instance, closing(source):
        for pixels, frame in zip(source, data["frames"]):
            time, people = frame[:2]
            entries = {}
            for track, (box, points, *_) in people.items():
                entries[track] = [box, points, detect_hands(pixels, box, points, model_instance, mp, cv2)]
            frames.append([time, entries, *frame[2:]])  # keep the tracker ID map
            progress(min(.99, len(frames) / len(data["frames"])))
    if len(frames) != len(data["frames"]):
        raise ValueError("Hand analysis did not match the cached pose frame count.")
    return {**data, "frames": frames, "hand_device": backend}

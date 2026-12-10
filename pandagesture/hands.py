"""Add MediaPipe hand landmarks to tracked people using their pose wrist locations."""

from pathlib import Path
from urllib.request import urlretrieve

from .pose import sampled_frames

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


def hand_crops(pixels, box, points, cv2):
    """Square crops around each confident wrist, shifted towards the fingers.

    Returns [(side, (x0, y0, x1, y1), rgb crop)] and the search radius."""
    height, width = pixels.shape[:2]
    box_width, box_height = box[2] - box[0], box[3] - box[1]
    radius = max(24, .20 * box_width, .16 * box_height)
    crops = []
    for side, (wx, wy, confidence) in enumerate(points[4:6]):
        if confidence < .15:
            continue
        ex, ey, elbow_confidence = points[2 + side]
        if elbow_confidence >= .2:
            wx_center, wy_center = wx + .27 * (wx - ex), wy + .27 * (wy - ey)
        else:
            wx_center, wy_center = wx, wy
        x0, y0 = max(0, int(wx_center - radius)), max(0, int(wy_center - radius))
        x1, y1 = min(width, int(wx_center + radius)), min(height, int(wy_center + radius))
        if x1 - x0 < 16 or y1 - y0 < 16:
            continue
        crops.append((side, (x0, y0, x1, y1), cv2.cvtColor(pixels[y0:y1, x0:x1], cv2.COLOR_BGR2RGB)))
    return crops, radius


def assign_hands(points, radius, found):
    """Pick, for each wrist, the detected hand whose wrist landmark is closest.

    found: [(side, (x0, y0, x1, y1), [hand landmarks as normalized (x, y) lists])]."""
    hands = [None, None]
    costs = [float("inf"), float("inf")]
    for side, (x0, y0, x1, y1), detected in found:
        wx, wy = points[4 + side][:2]
        for hand in detected:
            coordinates = [[round(x0 + x * (x1 - x0), 2), round(y0 + y * (y1 - y0), 2)] for x, y in hand]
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


def _new_landmarker(model):
    import mediapipe as mp

    vision = mp.tasks.vision
    return vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=model, delegate=mp.tasks.BaseOptions.Delegate.CPU),
        num_hands=2, min_hand_detection_confidence=.35, min_hand_presence_confidence=.35,
    ))


def track_hands(path, width, height, start, end, rate, detections, weights, progress, workers=None):
    """Hand landmarks for one tracked person.

    detections: {frame index: (box, points)} in the sampling of the pose analysis.
    Crops are analysed by a pool of threads, each with its own HandLandmarker (MediaPipe
    releases the GIL while it runs, so threads scale like processes without their start-up
    cost, which matters in the packaged app). Returns {frame index: [left, right]}."""
    import os
    import threading
    from collections import deque
    from concurrent.futures import ThreadPoolExecutor

    import cv2
    import mediapipe as mp

    from .pose import prefetch

    model = str(ensure_hand_weights(Path(weights)))
    workers = workers or max(1, min(8, (os.cpu_count() or 2) - 1))
    result, pending = {}, deque()
    total = max(1, len(detections))
    local = threading.local()
    landmarkers, landmarkers_lock = [], threading.Lock()

    def detect_crop(crop):
        landmarker = getattr(local, "landmarker", None)
        if landmarker is None:
            landmarker = local.landmarker = _new_landmarker(model)
            with landmarkers_lock:
                landmarkers.append(landmarker)
        found = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=crop))
        return [[(point.x, point.y) for point in hand] for hand in found.hand_landmarks]

    def finish(item):
        index, points, radius, jobs = item
        found = [(side, bounds, future.result()) for side, bounds, future in jobs]
        result[index] = assign_hands(points, radius, found)
        progress(min(.99, len(result) / total))

    try:
        with ThreadPoolExecutor(workers) as pool:
            frames = prefetch(sampled_frames(path, width, height, start, end, rate), depth=8)
            for index, pixels in enumerate(frames):
                detection = detections.get(index)
                if detection is None:
                    continue
                box, points = detection
                crops, radius = hand_crops(pixels, box, points, cv2)
                if not crops:
                    result[index] = [None, None]
                    continue
                pending.append((index, points, radius,
                                [(side, bounds, pool.submit(detect_crop, crop)) for side, bounds, crop in crops]))
                while len(pending) > workers * 6:
                    finish(pending.popleft())
            while pending:
                finish(pending.popleft())
    finally:
        for landmarker in landmarkers:
            landmarker.close()
    return result

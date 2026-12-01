# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

[日本語](docs/README.ja.md) · [简体中文](docs/README.zh.md) · [한국어](docs/README.ko.md) · [Español](docs/README.es.md)

PANDA is a local browser workbench for finding, reviewing, and exporting hand activity in one or more synchronized videos. The interface is available in English, Japanese, Simplified Chinese, Korean, and Spanish.

## Interface

![PANDA with a video, signal plots, and combined detections](docs/media/panda-workbench.png)

<details>
<summary>Selecting a keypoint and adding signal suggestions for a highlighted interval</summary>

![Selecting a keypoint and adding signal suggestions for a highlighted interval](docs/media/panda-workflow.gif)

</details>

The preview and demo use synthetic video and landmarks.

## Quick start

Install Python 3.10 or newer and FFmpeg, then run:

```bash
python -m pip install -r requirements.txt
python app.py
```

Open [http://127.0.0.1:8765](http://127.0.0.1:8765). To list videos already on the server, add `--videos /path/to/videos`. Use SSH port forwarding if the app runs on another machine. The default model files download on first use. You can supply local weights with `--model` and `--hands-model`.

## Workflow

1. **Choose project folder** selects an existing directory on the server. PANDA stores results in its `.gesture-cache/`. It reuses results across restarts when the video contents, weights, time range, and sample rate match. If body pose is cached, switching to **Body + fingers** runs only hand analysis. The default cache is `.work/cache/`.
2. **Open videos** imports one or more videos. The first video sets the shared clock and provides the audio. A positive **Sync offset** places the secondary video's start later on that clock.
3. Choose **Body pose** or **Body + fingers**, set a time range and sampling rate, and select **Analyze pose**. Click a tracked person box in each view or use its **Person** menu.
4. Drag the time bar below the videos to highlight a range across the signal charts. Click a chart to seek. Type a threshold or drag its amber line. **Between (two lines)** adds an inclusive upper bound and shades the region between both thresholds.
5. Assign each signal to **Gesture**, **Self-touch**, or **Home position**. Use **Join gaps** to bridge short breaks per signal, including missing samples if enabled. **Match per label** combines signals with AND or OR. When labels overlap, Self-touch takes precedence, followed by Gesture and Home position.
6. Review the combined timeline and the duration, share of analyzed time, and event frequency for the visible range. Load a reference EAF and select a tier and label to compare time-based precision and recall. Export all detected intervals as CSV or ELAN EAF.

## Building and saving signals

A new project starts with an empty Signals panel. **Add signal** opens the keypoint diagrams. Click a point to add its coordinates, confidence, displacement, or speed. Drag from one point to another to add distance or horizontal or vertical separation. The point menus support the same operations by keyboard. Choose **Body + fingers** to include hand keypoints in the diagrams.

Drag over an example interval on the time bar, then select **Auto**. PANDA ranks signals by how differently they behave inside the interval and in the adjacent context, taking sample coverage into account. It adds up to four candidates with initial thresholds. Review them and check **Use in detection** to include them.

Set **Target phenomenon** to a name such as `left_hand_gesture`. PANDA uses it as the CSV `tier` value, the EAF tier ID, and the base filename. The phenomenon, signal choices, thresholds, and detection settings are automatically saved in the project's `.gesture-cache/signals.json` and restored when the project opens.

## Models and signals

- **Body pose** uses YOLO26n Pose with ByteTrack. PANDA selects CUDA, Apple MPS, or CPU in that order. GPU pose inference uses batches and half precision when supported. `--device cpu` or `--device cuda:0` overrides selection.
- **Body + fingers** adds MediaPipe Hand Landmarker with 21 points per hand. It uses the MediaPipe GPU delegate on supported setups, with CPU fallback.
- Signals include pixel and normalized coordinates, sample-to-sample displacement, velocity, wrist-to-nose distance, and finger extension, bend, and thumb–index distance. Body-relative coordinates use the shoulder midpoint and apparent shoulder width. Finger distances use the apparent wrist-to-middle-knuckle length. Occluded or cropped hands can leave missing samples.

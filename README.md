# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

[日本語](docs/README.ja.md) · [简体中文](docs/README.zh.md) · [한국어](docs/README.ko.md) · [Español](docs/README.es.md)

PANDA is a local browser workbench for finding, reviewing, and exporting hand activity in one or more synchronized videos. The interface is available in English, Japanese, Simplified Chinese, Korean, and Spanish.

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

## Models and signals

- **Body pose** uses YOLO26n Pose with ByteTrack. PANDA selects CUDA, Apple MPS, or CPU in that order. GPU pose inference uses batches and half precision when supported. `--device cpu` or `--device cuda:0` overrides selection.
- **Body + fingers** adds MediaPipe Hand Landmarker with 21 points per hand. It uses the MediaPipe GPU delegate on supported setups, with CPU fallback.
- Signals include pixel and normalized coordinates, sample-to-sample displacement, velocity, wrist-to-nose distance, and finger extension, bend, and thumb–index distance. Body-relative coordinates use the shoulder midpoint and apparent shoulder width. Finger distances use the apparent wrist-to-middle-knuckle length. Occluded or cropped hands can leave missing samples.

## Chiba3Party example

Use `--videos /n/work6/mori/Data/Chiba3Party/MP4` in the dataset environment. Add `chiba0132.mp4` first and `0132A.mp4` second, with a **+0.0335 s** correction for the latter based on audio alignment. Analyze **190–220 s** at **10 samples/s**, select participant A in `0132A.mp4`, then open `makino-san/0132.eaf` and choose `A_LH_status`.

A 30-second tuning window and a separate 35-second window from that recording were used to check three exploratory wrist rules. On the second window, time-based precision/recall were **57.7% / 97.0%** for Home position, **90.2% / 82.9%** for Self-touch, and **56.3% / 7.1%** for Gesture. The combined non-home predictions had **92.5% precision and 34.1% recall**. The optional hand model found the left hand in **14 of 300** samples in the tuning window. These results describe one participant and recording. The rules are editable rather than built-in defaults.

The exploratory rules used OR within each label, 0.35 pose confidence, 0.2 s minimum duration, and 0.2 s combined gap. Use A's left wrist with body-relative height **≥ −0.75** for Gesture, distance to nose **≤ 1.05 shoulder widths** for Self-touch, and either height **≤ −0.75** or confidence **≤ 0.35** for Home position. Use **265–300 s** to review the second window.

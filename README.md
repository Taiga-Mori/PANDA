# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

<p align="center">
  <img src="docs/media/panda-readme-hero.png" width="520" alt="PANDA mascot with pose landmarks in a neon bamboo forest">
</p>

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

Install Python 3.10 or newer, then install PANDA from this folder and start it:

```bash
python -m pip install .
panda
```

`panda` starts the local server and opens [http://127.0.0.1:8765](http://127.0.0.1:8765) in your browser (`--no-browser` to skip, `--port` to change the port). FFmpeg is used from your PATH when installed, otherwise the copy bundled with `imageio-ffmpeg`. Models download on first use. Models, uploaded videos and caches for work without a project folder are kept in a per-user data folder (macOS: `~/Library/Application Support/PANDA`, Windows: `%LOCALAPPDATA%\PANDA`, Linux: `~/.local/share/panda`); change it with `--data-dir` or `PANDA_HOME`. You can supply local weights with `--model` and `--hands-model`. Use SSH port forwarding if the app runs on another machine.

To work on the code, install the dependencies with `python -m pip install -r requirements.txt` and run `python app.py` from the checkout; it keeps its data in `.work/` and does not open a browser.

Use **Safari** or **Google Chrome** (current versions); PANDA is tested in both. On macOS, **Choose project folder** opens the Finder folder picker.

## Workflow

1. **Choose project folder** selects a folder (on macOS with the Finder picker). PANDA keeps the project data in a `<folder name>.panda` folder inside it, shown with a panda icon on macOS and Windows; choosing a folder whose name already ends in `.panda` uses it directly. An older hidden `.gesture-cache/` is moved into it automatically. Results get readable names such as `body-video-0s-end-10sps-….json`. It reuses results across restarts when the video contents, weights, time range, and sample rate match. If body pose is cached, switching to **Body + fingers** runs only hand analysis. The default cache is `.work/cache/`.
2. **Open videos** imports one or more videos. All videos are assumed to be recorded in sync and share one clock; the first one provides the audio.
3. Select **Analyze pose…** in the top bar, choose **Body pose** or **Body + fingers**, set a time range and sampling rate, and run the analysis. The window is split into four areas (videos, events, detections, signals); drag the borders between them to resize, and double-click a border to reset. Click a tracked person box in each view or use its **Person** menu.
4. Drag the time bar below the videos to highlight a range across the signal charts. Click a chart to seek and drag it to pan. Pinch horizontally to zoom time, vertically to zoom values, or diagonally for both (on a trackpad, hold Shift for time only or Option for values only). Each signal has one threshold: type it or drag its amber line, and double-click above or below the line to pass at or above / at or below it. For a range, add the same signal twice and combine the two with AND in the formula. Signal cards show their video, keypoints, and metric as fixed text; drag a card's header (or press Option+↑/↓) to reorder. **Close-up** on a video zooms to the area the selected person moves in. Screen-coordinate Y signals are drawn with the display direction reversed so chart movement matches physical up and down; their stored values and thresholds are unchanged.
5. Build the detection **Formula** in the Detections panel: drag signal numbers, AND, OR, and parentheses into it like puzzle pieces (AND binds before OR). Only signals in the formula are used. Use **Join gaps** to bridge short breaks per signal; missing samples are included automatically. Then set the final minimum duration and gap.
6. Review the target-gesture timeline and the duration, share of analyzed time, and event frequency for the visible range. Use **Previous event**, **Play event**, and **Next event** to navigate and play only a detected interval. While playback is inside a detected event, the video frame glows mint green. Load a reference EAF and select a tier and optional label to compare time-based precision and recall. Export all positive intervals as CSV or ELAN EAF.

## Building and saving signals

A new project starts with an empty Signals panel. **Add signal** opens the keypoint diagrams. Click a point to add its coordinates, confidence, displacement, or speed. Drag from one point to another to add distance or horizontal or vertical separation. The point menus support the same operations by keyboard. Choose **Body + fingers** to include hand keypoints in the diagrams.

Drag over an example interval on the time bar, then select **Auto**. PANDA ranks signals by how differently they behave inside the interval and in the adjacent context, taking sample coverage into account. It adds up to four candidates with initial thresholds. Review them and drag their numbers into the **Formula** to use them.

Set **Target gesture** to a name such as `left_hand_gesture`. PANDA uses it as the CSV `tier` value, the EAF tier ID, and the base filename. Each detected event in the Detections list can also get its own **label**; it is written to the CSV `label` column and used as the EAF annotation value (falling back to the gesture name). The name, signal choices, thresholds, and detection settings are automatically saved in the project's `.panda/signal-settings.json` and restored when the project opens. **Export settings** downloads the same portable JSON. Use **Load settings** or drop that JSON anywhere on PANDA to display and save its metrics and thresholds for the current project.

Saved signal choices and thresholds can be reused with another recording in the same project. PANDA matches each saved rule to a new video by filename, then by view order, while pose caches remain content-specific. Playback shortcuts are Space for play/pause, Command+Space on macOS or Ctrl+Space on Windows/Linux for the selected range, Delete/Backspace to clear the range, and the arrow keys to step one source frame.

## Models and signals

- **Body pose** uses a YOLO26 Pose model chosen in **Analyze pose…** (Nano fastest … X-Large most accurate; on an Apple M3, 20 s of 1080p video at 10 samples/s takes about 5 s with Nano and 19 s with X-Large). Tracking uses BoT-SORT with appearance re-identification from the detector's own features and no camera-motion compensation (fixed cameras). Frames are decoded at the model's input size, ahead of inference in a background thread, with hardware decoding on macOS. PANDA then reassociates detections over the full analyzed clip using position, scale, motion, and pose to repair short ID fragments and swaps. It assumes seated or slowly walking people; **Processing settings** in the top bar change these limits, the keypoint confidence threshold, and gap filling, and reprocess cached results without rerunning pose estimation. PANDA selects CUDA, Apple MPS, or CPU in that order. GPU pose inference uses batches and half precision when supported. `--device cpu` or `--device cuda:0` overrides selection.
- **Body + fingers** adds MediaPipe Hand Landmarker with 21 points per hand. Fingers are analysed only for the person you select, when you select them, with the wrist crops processed in parallel worker processes (CPU).
- Signals include pixel and normalized coordinates, sample-to-sample displacement, velocity, wrist-to-nose distance, hand openness, individual finger extension and bend, thumb–index distance, and keypoint confidence. Low confidence does not hide another signal; confidence is available as its own independent signal. Body-relative coordinates use the shoulder midpoint and apparent shoulder width. Finger distances use the apparent wrist-to-middle-knuckle length. Cropped points whose coordinates are absent can still leave missing samples.

## License

PANDA is free software under the [GNU Affero General Public License v3.0 or later](LICENSE). It builds on [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), which is also AGPL-3.0.

# PANDA

**P**ose-based **A**nalysis for **N**onverbal Hand Gesture **D**etection and **A**nnotation

<p align="center">
  <img src="https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-readme-hero.png" width="520" alt="PANDA mascot with pose landmarks in a neon bamboo forest">
</p>

[日本語](https://github.com/Taiga-Mori/PANDA/blob/main/docs/README.ja.md) · [简体中文](https://github.com/Taiga-Mori/PANDA/blob/main/docs/README.zh.md) · [한국어](https://github.com/Taiga-Mori/PANDA/blob/main/docs/README.ko.md) · [Español](https://github.com/Taiga-Mori/PANDA/blob/main/docs/README.es.md)

PANDA is a local browser workbench for finding, reviewing, and exporting hand activity in one or more synchronized videos. The interface is available in English, Japanese, Simplified Chinese, Korean, and Spanish.

## Interface

![PANDA with a video, signal plots, and combined detections](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-workbench.png)

The video in the screenshots is an illustration.

## Quick start

Install Python 3.10 or newer, then install PANDA from this folder and start it:

```bash
python -m pip install .
panda
```

`panda` starts the local server and opens [http://127.0.0.1:8765](http://127.0.0.1:8765) in your browser (`--no-browser` to skip, `--port` to change the port). FFmpeg is used from your PATH when installed, otherwise the copy bundled with `imageio-ffmpeg`. Models download on first use. Models, uploaded videos and caches for work without a project folder are kept in a per-user data folder (macOS: `~/Library/Application Support/PANDA`, Windows: `%LOCALAPPDATA%\PANDA`, Linux: `~/.local/share/panda`); change it with `--data-dir` or `PANDA_HOME`. You can supply local weights with `--model` and `--hands-model`. Use SSH port forwarding if the app runs on another machine.

On Google Colab (Python 3.12, NVIDIA GPU), install the Colab-specific pinned requirements from a source checkout instead, restart the session, then start PANDA with `python app.py`:

```bash
pip install -r requirements-colab.txt
```

### Desktop app

Ready-made apps for macOS (Apple Silicon) and Windows are attached to each [GitHub release](https://github.com/Taiga-Mori/PANDA/releases). On macOS, download `PANDA-macos-arm64.zip`, unpack it and open PANDA. Windows has two builds:

- `PANDA-windows-x64-cpu.zip` runs on any PC, on the CPU.
- `PANDA-windows-x64-gpu.7z` runs pose estimation on an NVIDIA GPU through CUDA. It needs only an NVIDIA driver recent enough for CUDA 13 (version 580 or later). When it is too large for one file it comes in parts (`.7z.001`, `.7z.002`, …): download every part into one folder and extract `.7z.001` with [7-Zip](https://www.7-zip.org/), which joins them.

On Windows, unpack the archive and run `PANDA\PANDA.exe`. Keep the unpacked `PANDA` folder whole: `PANDA.exe` needs the `_internal` folder next to it, which holds Python and every library. Move the whole folder wherever you like, and to start PANDA from the desktop or the Start menu, make a shortcut to `PANDA.exe` (right-click → Show more options → Create shortcut) instead of moving the exe on its own.

**Warning on first launch.** PANDA is developed independently, and the apps are not signed with an Apple or Microsoft developer certificate. Your system therefore warns you the first time you open a downloaded copy:

- **macOS** says that Apple cannot verify PANDA. Close the message, then open **System Settings → Privacy & Security**, scroll to the note about PANDA and click **Open Anyway**. (On macOS 14 and earlier you can also right-click PANDA and choose **Open**.)
- **Windows** shows “Windows protected your PC”. Click **More info → Run anyway**.
- **Windows 11 with Smart App Control on** blocks PANDA without offering to run it. PANDA starts once Smart App Control is turned off (**Windows Security → App & browser control → Smart App Control settings → Off**), but be aware of the risks: Smart App Control then no longer blocks untrusted apps of any kind, including malware, and on many Windows 11 versions it cannot be turned back on without resetting or reinstalling Windows. On a PC managed by your organization, ask your IT department first.

You only need to do this once per downloaded copy.

`pip install "pandagesture[desktop]"` adds `panda-app`, which opens PANDA in its own window instead of the browser (WebKit on macOS, WebView2 on Windows); closing the window stops PANDA.

To build a standalone app that includes Python and all dependencies (about 900 MB), install `pip install ".[desktop]" pyinstaller` and run `pyinstaller packaging/PANDA.spec` on the target system: macOS produces `dist/PANDA.app`, Windows `dist/PANDA/PANDA.exe`.

To work on the code, install the dependencies with `python -m pip install -r requirements.txt` and run `python app.py` from the checkout; it keeps its data in `.work/` and does not open a browser.

Use **Safari** or **Google Chrome** (current versions); PANDA is tested in both. On macOS, **Choose project folder** opens the Finder folder picker.

## Workflow

### 1. Set up the project

![Step 1: name the target gesture and choose the project folder](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step1-en.png)

Type the **Target gesture** name; it becomes the CSV `tier` value, the EAF tier ID and the export filename. Choose the project folder (on macOS with the Finder picker). PANDA keeps the project data in a `<folder name>.panda` folder inside it, shown with a panda icon on macOS and Windows; choosing a folder whose name already ends in `.panda` uses it directly, and an older hidden `.gesture-cache/` is moved into it automatically. Analysis results are reused when the video contents, pose model, time range and sample rate match.

### 2. Open videos and analyze pose

![Step 2: open videos, analyze pose and pick the person](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step2-en.png)

**Open videos** adds one or more videos; all videos are assumed to be recorded in sync, and the first one provides the audio. **Analyze pose…** sets the time range, sample rate, keypoints (**Body pose** or **Body + fingers**) and the pose model, with meters for the speed / accuracy trade-off. Pick the person to follow in each video from **Person** or by clicking their box; with **Body + fingers**, that person's fingers are analysed right away. A stop button appears while an analysis runs. The window has four areas (videos, events, detections, signals); drag the borders between them to resize, and double-click a border to reset.

### 3. Add signals and set thresholds

![Step 3: add signals and set each threshold](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step3-en.png)

**Add signal** (＋) opens the keypoint diagrams: click a point for its position, speed or confidence, or drag between two points for their distance or separation. **Auto** (wand) suggests signals that behave differently inside the ranges selected on the time bar under the videos, and how to combine them. Each card shows its video, keypoints and metric as fixed text and has one threshold: type it or drag the amber line, and double-click above or below the line to pass at or above / at or below it. For a range, add the same signal twice and combine the two with AND. On a plot, click to seek, drag to pan, and pinch horizontally (time), vertically (values) or diagonally (both); on a trackpad hold Shift for time only or Option for values only. Drag a card's header (or press Option+↑/↓) to reorder. Screen-coordinate Y signals are drawn reversed so that up on the plot is up in the video.

### 4. Build the detection formula

![Step 4: build the detection formula from pieces](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step4-en.png)

Drag (or click) pieces into the **Formula**: signal numbers, AND, OR and parentheses, like a puzzle; AND binds before OR, and a red mark shows where the formula is incomplete. Only signals in the formula are used. **Join gaps** on a card bridges short breaks in that signal; **Min. duration** drops short events and **Join gaps up to** merges events separated by short gaps.

### 5. Review the events

![Step 5: review and label the detected events](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step5-en.png)

Detected events appear on the timeline and in the event list, which follows playback: the event under the playhead is highlighted and kept in the middle, and between events a red line marks the position. **Previous event**, **Play event** and **Next event** move between events; while an event plays, the video glows mint green. Type a label for each event (for example beat, deictic, iconic or metaphoric). The stats show the share of time detected, events per minute and the number of events for the visible range.

### 6. Compare and export

![Step 6: compare with a reference EAF and export](https://raw.githubusercontent.com/Taiga-Mori/PANDA/main/docs/media/panda-step6-en.png)

**Reference EAF…** loads an ELAN annotation; choose a tier, an optional label and an offset to see time-overlap precision and recall. **CSV** and **EAF** export the detected events: the CSV has a `label` column, and in the EAF each event's label is the annotation value (the target gesture name when empty).

## Building and saving signals

A new project starts with an empty Signals panel. **Add signal** opens the keypoint diagrams. Click a point to add its coordinates, confidence, displacement, or speed. Drag from one point to another to add distance or horizontal or vertical separation. The point menus support the same operations by keyboard. Choose **Body + fingers** to include hand keypoints in the diagrams.

Drag over an example interval on the time bar; Shift+drag adds more examples, and the play-range button plays them one after another. Then select **Auto**. PANDA ranks signals by how differently they behave inside the selected intervals and in the context of the same length on each side, taking sample coverage into account. It adds up to four candidates with initial thresholds, then tries every AND/OR combination of them with the current detection settings and suggests the one that best matches the selection (a card is only added when it clearly helps). An empty **Formula** takes the suggestion; an existing one keeps its terms and gains the suggestion with OR. Several examples give better suggestions than one: with a single example, the combination tends to fit that one movement. Review the cards and formula before using them.

Set **Target gesture** to a name such as `left_hand_gesture`. PANDA uses it as the CSV `tier` value, the EAF tier ID, and the base filename. Each detected event in the Detections list can also get its own **label**; it is written to the CSV `label` column and used as the EAF annotation value (falling back to the gesture name). The name, signal choices, thresholds, and detection settings are automatically saved in the project's `.panda/signal-settings.json` and restored when the project opens. **Export settings** downloads the same portable JSON. Use **Load settings** or drop that JSON anywhere on PANDA to display and save its metrics and thresholds for the current project.

Saved signal choices and thresholds can be reused with another recording in the same project. PANDA matches each saved rule to a new video by filename, then by view order, while pose caches remain content-specific. Playback shortcuts are Space for play/pause, Command+Space on macOS or Ctrl+Space on Windows/Linux for the selected range, Delete/Backspace to clear the ranges, and the arrow keys to step one source frame.

## Models and signals

- **Body pose** uses a YOLO26 Pose model chosen in **Analyze pose…** (Nano fastest … X-Large most accurate; on an Apple M3, 20 s of 1080p video at 10 samples/s takes about 5 s with Nano and 19 s with X-Large). Tracking uses BoT-SORT with appearance re-identification from the detector's own features and no camera-motion compensation (fixed cameras). Frames are decoded at the model's input size, ahead of inference in a background thread, with hardware decoding on macOS. PANDA then reassociates detections over the full analyzed clip using position, scale, motion, and pose to repair short ID fragments and swaps. It assumes seated or slowly walking people; **Processing settings** in the top bar change these limits, the keypoint confidence threshold, and gap filling, and reprocess cached results without rerunning pose estimation. PANDA selects CUDA, Apple MPS, or CPU in that order. GPU pose inference uses batches and half precision when supported. `--device cpu` or `--device cuda:0` overrides selection.
- **Body + fingers** adds MediaPipe Hand Landmarker with 21 points per hand. Fingers are analysed only for the person you select, when you select them, with the wrist crops processed in parallel worker processes (CPU).
- Signals include pixel and normalized coordinates, sample-to-sample displacement, velocity, wrist-to-nose distance, hand openness, individual finger extension and bend, thumb–index distance, and keypoint confidence. Low confidence does not hide another signal; confidence is available as its own independent signal. Body-relative coordinates use the shoulder midpoint and apparent shoulder width. Finger distances use the apparent wrist-to-middle-knuckle length. Cropped points whose coordinates are absent can still leave missing samples.

## Disclaimer

PANDA's outputs — tracked people and keypoints, signals, detected events, statistics and the CSV and EAF exports — are produced automatically by machine-learning models and rule-based processing, and can be wrong. They are provided as is, without warranty of any kind. The authors accept no responsibility for the accuracy of these results or for any conclusions, publications or decisions based on them. Please review the results against the videos before you rely on them.

## License

PANDA is free software under the [GNU Affero General Public License v3.0 or later](https://github.com/Taiga-Mori/PANDA/blob/main/LICENSE). It builds on [Ultralytics YOLO](https://github.com/ultralytics/ultralytics), which is also AGPL-3.0.

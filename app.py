"""Local HTTP interface for PANDA."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import mimetypes
from pathlib import Path
import re
import shutil
import subprocess
import sys
from threading import Lock, Thread
from urllib.parse import parse_qs, unquote, urlsplit
from urllib.request import urlretrieve
from uuid import uuid4

from hands import enrich, ensure_hand_weights
from pose import (default_max_gap, extract, resolve_device, stabilize_tracks, tracking_params,
                  video_info)

ROOT = Path(__file__).resolve().parent
WORK = ROOT / ".work"
VIDEO_SUFFIXES = {".mp4", ".m4v", ".mov", ".webm", ".mkv"}
DEFAULT_MODEL = WORK / "yolo26n-pose.pt"
POSE_WEIGHTS_URL = "https://github.com/ultralytics/assets/releases/download/v8.4.0/yolo26n-pose.pt?download=1"


@lru_cache(maxsize=256)
def fingerprint(path, size, modified):
    digest = sha256()
    with path.open("rb") as stream:
        while block := stream.read(4 * 1024 * 1024):
            digest.update(block)
    return digest.hexdigest()


def file_identity(path):
    stat = path.stat()
    return fingerprint(path, stat.st_size, stat.st_mtime_ns)


def signature_key(signature):
    return sha256(repr(signature).encode()).hexdigest()


def cache_token(value):
    return f"{value:g}".replace("-", "m").replace(".", "p")


def cache_filename(kind, video, start, end, rate, key):
    name = re.sub(r"[^\w.-]+", "_", video.stem, flags=re.UNICODE).strip("._-") or "video"
    name = name[:48]
    limit = "end" if end is None else f"{cache_token(end)}s"
    return f"{kind}-{name}-{cache_token(start)}s-{limit}-{cache_token(rate)}sps-{key[:12]}.json"


def choose_folder(start, prompt):
    """Show the macOS Finder folder picker on the machine running PANDA.

    Returns the chosen folder, None when cancelled. Values are passed as arguments,
    never interpolated into the AppleScript source.
    """
    script = ["on run argv", "activate",
              "set chosen to choose folder with prompt (item 2 of argv) "
              "default location (POSIX file (item 1 of argv))",
              "return POSIX path of chosen", "end run"]
    command = ["osascript"] + [part for line in script for part in ("-e", line)] + [start, prompt]
    result = subprocess.run(command, capture_output=True, text=True)
    if result.returncode != 0:
        if "-128" in result.stderr:  # user cancelled
            return None
        raise ValueError(result.stderr.strip() or "Could not open the folder picker.")
    return str(Path(result.stdout.strip()).resolve())


def write_cache(path, result):
    temporary = path.with_name(f"{path.name}.{uuid4().hex}.tmp")
    try:
        with temporary.open("w") as stream:
            json.dump(result, stream, separators=(",", ":"))
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def run(args):
    WORK.mkdir(exist_ok=True)
    media = {}
    catalog = []
    jobs = {}
    cache = {}
    cache_lock = Lock()

    def settings_file(project):
        workspace = Path(project).expanduser().resolve()
        if not workspace.is_dir():
            raise ValueError("Choose an existing project folder.")
        return workspace / ".gesture-cache" / "signal-settings.json"
    worker = ThreadPoolExecutor(max_workers=1)

    def register(path):
        key = uuid4().hex
        media[key] = path
        try:
            _, _, duration, fps = video_info(path)
        except (ValueError, OSError):
            duration, fps = None, None
        return dict(id=key, name=path.name, uri=path.as_uri(),
                    mime=mimetypes.guess_type(path)[0] or "application/octet-stream",
                    url=f"/video/{key}", duration=duration, fps=fps)

    if args.videos:
        for path in sorted(args.videos.resolve().iterdir()):
            if path.is_file() and path.suffix.lower() in VIDEO_SUFFIXES:
                catalog.append(register(path))

    def restabilize(source, target):
        """Rerun only the ID post-processing on an older cached result (no YOLO/hand rerun)."""
        result = json.loads(source.read_text())
        frames, tracking = stabilize_tracks(result["frames"], max_gap=default_max_gap(result["rate"]))
        result.update(frames=frames, tracking=tracking)
        write_cache(target, result)
        return result

    def analyze(job, path, start, end, rate, pose_path, earlier_pose_paths, result_path,
                earlier_result_path, hands, tracking=None):
        try:
            run(job, path, start, end, rate, pose_path, earlier_pose_paths, result_path,
                earlier_result_path, hands)
            if tracking is not None:
                # Custom ID post-processing: rerun it on the cached result, keep it in memory only.
                job.update(stage="Tracking")
                result = json.loads(job.pop("result_file").read_text())
                frames, info = stabilize_tracks(result["frames"], max_gap=tracking["max_gap"],
                                                limits=tracking)
                result.update(frames=frames, tracking=info)
                job.update(result=result, tracks_reprocessed=True)
            job["progress"] = 1
        except Exception as error:
            job["error"] = str(error)
            with cache_lock:
                for cached, value in list(cache.items()):
                    if value is job.get("key"):
                        cache.pop(cached, None)

    def run(job, path, start, end, rate, pose_path, earlier_pose_paths, result_path,
            earlier_result_path, hands):
        earlier_pose = next((item for item in earlier_pose_paths if item.is_file()), None)
        if result_path.is_file():
            job.update(result_file=result_path, reused=True)
        elif hands and earlier_result_path is not None and earlier_result_path.is_file():
            job.update(stage="Tracking")
            restabilize(earlier_result_path, result_path)
            job.update(result_file=result_path, reused=True, tracks_reprocessed=True)
        else:
            if pose_path.is_file():
                result = json.loads(pose_path.read_text())
                job.update(pose_reused=True)
            elif earlier_pose is not None:
                job.update(stage="Tracking")
                result = restabilize(earlier_pose, pose_path)
                job.update(pose_reused=True, tracks_reprocessed=True)
            else:
                job.update(stage="Pose")
                result = extract(path, args.model, start, end, rate,
                                 lambda value: job.update(progress=value * (.72 if hands else 1)),
                                 args.device)
                write_cache(pose_path, result)
            if hands:
                job.update(stage="Hands", progress=.72)
                result = enrich(path, result, args.hands_model,
                                lambda value: job.update(progress=.72 + value * .28),
                                resolve_device(args.device))
                write_cache(result_path, result)
            job.update(result_file=result_path)

    class Handler(BaseHTTPRequestHandler):
        def json_response(self, data, status=200):
            body = json.dumps(data, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def send_file(self, path, allow_range=False):
            size = path.stat().st_size
            start, end = 0, size - 1
            range_header = self.headers.get("Range") if allow_range else None
            match = re.fullmatch(r"bytes=(\d*)-(\d*)", range_header or "")
            if range_header:
                if match and match[1]:
                    start = int(match[1])
                    if match[2]:
                        end = min(end, int(match[2]))
                elif match and match[2]:
                    start = max(0, size - int(match[2]))
                    if int(match[2]) == 0:
                        start = size
                else:
                    start = size
                if start > end:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{size}")
                    self.end_headers()
                    return
            self.send_response(206 if range_header else 200)
            self.send_header("Content-Type", mimetypes.guess_type(path)[0] or "application/octet-stream")
            self.send_header("Content-Length", str(end - start + 1))
            if allow_range:
                self.send_header("Accept-Ranges", "bytes")
            if range_header:
                self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
            self.end_headers()
            if self.command == "HEAD":
                return
            with path.open("rb") as handle:
                handle.seek(start)
                remaining = end - start + 1
                while remaining:
                    chunk = handle.read(min(remaining, 1024 * 1024))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)

        def do_HEAD(self):
            self.do_GET()

        def do_GET(self):
            parsed = urlsplit(self.path)
            route = parsed.path
            key = route.rsplit("/", 1)[-1]
            try:
                if route == "/api/videos":
                    self.json_response(catalog)
                elif route == "/api/signals":
                    path = settings_file(parse_qs(parsed.query)["project"][0])
                    legacy = path.with_name("signals.json")
                    if not path.is_file() and legacy.is_file():
                        legacy.replace(path)
                    settings = json.loads(path.read_text()) if path.is_file() else None
                    changed = False
                    controls = settings.get("controls") if isinstance(settings, dict) else None
                    if isinstance(controls, dict) and "confidence" in controls:
                        controls.pop("confidence")
                        changed = True
                    rules = settings.get("rules", []) if isinstance(settings, dict) else []
                    for rule in rules if isinstance(rules, list) else []:
                        if isinstance(rule, dict) and "joinMissing" in rule:
                            rule.pop("joinMissing")
                            changed = True
                    if changed:
                        write_cache(path, settings)
                    self.json_response(settings)
                elif route == "/api/directories":
                    path = Path(parse_qs(parsed.query).get("path", [str(ROOT)])[0]).expanduser().resolve()
                    entries = [item for item in path.iterdir() if not item.name.startswith(".")]
                    self.json_response({
                        "path": str(path), "parent": str(path.parent),
                        "directories": sorted(item.name for item in entries if item.is_dir()),
                    })
                elif route.startswith("/api/jobs/") and key in jobs:
                    state = jobs[key].copy()
                    jobs[key].pop("result", None)  # in-memory results are delivered once
                    result_file = state.pop("result_file", None)
                    if result_file:
                        state["result"] = json.loads(result_file.read_text())
                    self.json_response(state)
                elif route.startswith("/video/") and key in media:
                    self.send_file(media[key], allow_range=True)
                elif route in {"/", "/style.css", "/app.js", "/signals.js", "/i18n.js", "/point-picker.js", "/help.js",
                               "/panda-app-icon.png"}:
                    self.send_file(ROOT / "static" / (key or "index.html"))
                else:
                    self.send_error(404)
            except (BrokenPipeError, ConnectionResetError):
                pass
            except (KeyError, ValueError, OSError) as error:
                self.json_response({"error": str(error)}, status=400)

        def do_POST(self):
            # Browser mutations are same-origin. The server binds to loopback by default.
            if self.headers.get("Sec-Fetch-Site", "same-origin") not in {"same-origin", "none"}:
                self.send_error(403)
                return
            try:
                size = int(self.headers.get("Content-Length", 0))
                if self.path == "/api/shutdown":
                    if size:
                        raise ValueError("Invalid shutdown request.")
                    self.json_response({"stopping": True})
                    Thread(target=self.server.shutdown, daemon=True).start()
                elif self.path == "/api/choose-folder":
                    if not 0 < size <= 4096:
                        raise ValueError("Invalid folder request.")
                    options = json.loads(self.rfile.read(size))
                    if sys.platform != "darwin" or not shutil.which("osascript"):
                        self.json_response({"unsupported": True})
                    else:
                        start = Path(options.get("path") or Path.home()).expanduser()
                        if not start.is_dir():
                            start = Path.home()
                        prompt = str(options.get("prompt") or "Choose a project folder")[:200]
                        self.json_response({"path": choose_folder(str(start), prompt)})
                elif self.path == "/api/signals":
                    if not 0 < size <= 256 * 1024:
                        raise ValueError("Invalid signal settings.")
                    options = json.loads(self.rfile.read(size))
                    path = settings_file(options["project"])
                    settings = options["settings"]
                    if not isinstance(settings, dict) or settings.get("version") != 1 or not isinstance(settings.get("rules"), list):
                        raise ValueError("Invalid signal settings.")
                    for rule in settings["rules"]:
                        if isinstance(rule, dict):
                            rule.pop("joinMissing", None)
                    path.parent.mkdir(exist_ok=True)
                    write_cache(path, settings)
                    self.json_response({"saved": True})
                elif self.path == "/api/upload":
                    name = Path(unquote(self.headers.get("X-Filename", ""))).name
                    if Path(name).suffix.lower() not in VIDEO_SUFFIXES or not 0 < size <= 20 * 1024**3:
                        raise ValueError("Choose a supported video (up to 20 GB).")
                    folder = WORK / "uploads" / uuid4().hex
                    folder.mkdir(parents=True)
                    path = folder / name
                    try:
                        with path.open("wb") as handle:
                            remaining = size
                            while remaining:
                                data = self.rfile.read(min(remaining, 1024 * 1024))
                                if not data:
                                    raise ValueError("Video upload interrupted.")
                                handle.write(data)
                                remaining -= len(data)
                    except Exception:
                        shutil.rmtree(folder)
                        raise
                    self.json_response(register(path))
                elif self.path == "/api/analyze":
                    if not 0 < size <= 8192:
                        raise ValueError("Invalid analysis settings.")
                    options = json.loads(self.rfile.read(size))
                    path = media[options["id"]]
                    start, rate = float(options["start"]), float(options["rate"])
                    end = float(options["end"]) if options["end"] is not None else None
                    if not (math.isfinite(start) and start >= 0 and 1 <= rate <= 60
                            and (end is None or math.isfinite(end) and end > start)):
                        raise ValueError("Check the time range and sample rate.")
                    hands = options.get("mode") == "hands"
                    tracking = tracking_params(options.get("tracking"), rate)
                    defaults = tracking_params(None, rate)
                    custom = any(abs(tracking[name] - defaults[name]) > 1e-9 for name in tracking)
                    project = options.get("project")
                    workspace = Path(project).expanduser().resolve() if project else ROOT
                    if not workspace.is_dir():
                        raise ValueError("Choose an existing project folder.")
                    folder = workspace / ".gesture-cache" if project else WORK / "cache"
                    folder.mkdir(exist_ok=True)
                    model = Path(args.model).resolve()
                    with cache_lock:
                        if model == DEFAULT_MODEL and not model.is_file():
                            temporary = model.with_suffix(".download")
                            urlretrieve(POSE_WEIGHTS_URL, temporary)
                            temporary.replace(model)
                        if hands:
                            ensure_hand_weights(args.hands_model)
                    model_identity = file_identity(model)
                    source_identity = file_identity(path)
                    # Version 6: ID post-processing assumes seated or slowly walking people.
                    signature = (6, source_identity, model_identity, start, end, rate)
                    previous_signature = (5, source_identity, model_identity, start, end, rate)
                    pose_key = signature_key(signature)
                    pose_path = folder / cache_filename("body", path, start, end, rate, pose_key)
                    hashed_pose_path = folder / f"pose-{pose_key}.json"
                    if not pose_path.is_file() and hashed_pose_path.is_file():
                        hashed_pose_path.replace(pose_path)
                    legacy_key = signature_key((4, source_identity, model_identity, start, end, rate))
                    legacy_pose_path = folder / cache_filename(
                        "body-legacy-v4", path, start, end, rate, legacy_key)
                    hashed_legacy_path = folder / f"pose-{legacy_key}.json"
                    if not legacy_pose_path.is_file() and hashed_legacy_path.is_file():
                        hashed_legacy_path.replace(legacy_pose_path)
                    previous_pose_path = folder / cache_filename(
                        "body", path, start, end, rate, signature_key(previous_signature))
                    earlier_pose_paths = [previous_pose_path, legacy_pose_path]
                    earlier_result_path = None
                    hand_model = args.hands_model
                    hand_identity = file_identity(hand_model) if hands else None
                    if hands:
                        hands_key = signature_key((signature, hand_identity))
                        result_path = folder / cache_filename("body-fingers", path, start, end, rate, hands_key)
                        hashed_hands_path = folder / f"hands-{hands_key}.json"
                        if not result_path.is_file() and hashed_hands_path.is_file():
                            hashed_hands_path.replace(result_path)
                        earlier_result_path = folder / cache_filename(
                            "body-fingers", path, start, end, rate,
                            signature_key((previous_signature, hand_identity)))
                    else:
                        result_path = pose_path
                    job_key = (result_path, tuple(sorted(tracking.items())) if custom else None)
                    with cache_lock:
                        key = cache.get(job_key)
                        if key is not None and (jobs[key].get("progress") == 1 or "error" in jobs[key]):
                            # A new request for a finished job reopens the saved result.
                            key = None
                        if key is None:
                            key = uuid4().hex
                            cache[job_key] = key
                            jobs[key] = {"progress": 0, "stage": "Queued", "key": key}
                            worker.submit(analyze, jobs[key], path, start, end, rate,
                                          pose_path, earlier_pose_paths, result_path,
                                          earlier_result_path, hands, tracking if custom else None)
                    self.json_response({"job": key}, status=202)
                else:
                    self.send_error(404)
            except (ValueError, TypeError, KeyError, OSError) as error:
                self.json_response({"error": str(error)}, status=400)

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"http://{args.host}:{args.port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
        worker.shutdown(cancel_futures=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--videos", type=Path, help="local video catalog directory")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--device", default="auto", help="auto, cpu, mps or cuda:0")
    parser.add_argument("--hands-model", type=Path, default=WORK / "hand_landmarker.task")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    run(parser.parse_args())

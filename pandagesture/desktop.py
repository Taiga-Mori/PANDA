"""PANDA as a desktop app: the local server shown in a native window (pywebview).

Run with `panda-app` (pip install "pandagesture[desktop]") or as the packaged PANDA.app / PANDA.exe.
Closing the window stops the server; PANDA's Exit button closes the window.
"""
import multiprocessing
import os
import socket
import sys
import threading
import urllib.request


def _free_port():
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


def _wait_until_serving(url, timeout=60):
    import time

    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=2):
                return True
        except OSError:
            time.sleep(.1)
    return False


def main():
    multiprocessing.freeze_support()  # worker processes of the packaged app start here
    import webview

    from . import app

    port = _free_port()
    url = f"http://127.0.0.1:{port}/"
    state = {"server": None, "window": None, "closing": False}
    started = threading.Event()

    def on_ready(server):
        state["server"] = server
        started.set()

    def on_stop():
        # The Exit button stopped the server: close the window too.
        if state["window"] is not None and not state["closing"]:
            state["window"].destroy()

    # Finder may add arguments such as -psn_…; only pass PANDA's own options on.
    extra = [value for value in sys.argv[1:] if not value.startswith("-psn")]
    server_thread = threading.Thread(
        target=app.main, daemon=True,
        kwargs=dict(argv=["--no-browser", "--port", str(port), *extra], open_browser=False,
                    on_ready=on_ready, on_stop=on_stop))
    server_thread.start()
    if not started.wait(120) or not _wait_until_serving(url):
        raise SystemExit("PANDA could not start its local server.")

    webview.settings["ALLOW_DOWNLOADS"] = True  # CSV, EAF and settings exports
    window = webview.create_window("PANDA", url, width=1440, height=900, min_size=(960, 640))
    state["window"] = window

    def closing():
        state["closing"] = True

    window.events.closed += closing
    # Keep layout, language and other browser storage between launches.
    webview.start(private_mode=False, storage_path=str(app.WORK / "webview"))

    state["closing"] = True
    if state["server"] is not None:
        threading.Thread(target=state["server"].shutdown, daemon=True).start()
        server_thread.join(5)
    os._exit(0)  # also ends any analysis worker processes


if __name__ == "__main__":
    main()

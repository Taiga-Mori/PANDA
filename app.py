"""Run PANDA from a source checkout: `python app.py`.

Keeps models, uploads and caches in this checkout's .work/ folder (as before packaging) and
does not open a browser. Installed copies use the `panda` command instead.
"""
import os
from pathlib import Path

os.environ.setdefault("PANDA_HOME", str(Path(__file__).resolve().parent / ".work"))

from panda_gesture.app import main  # noqa: E402

if __name__ == "__main__":
    main(open_browser=False)

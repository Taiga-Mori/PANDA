# PyInstaller build of the PANDA desktop app.
#   macOS:   pyinstaller packaging/PANDA.spec   -> dist/PANDA.app
#   Windows: pyinstaller packaging/PANDA.spec   -> dist/PANDA/PANDA.exe
# Build in an environment with: pip install ".[desktop]" pyinstaller
import sys
from pathlib import Path

import imageio_ffmpeg
from PyInstaller.utils.hooks import collect_all, collect_data_files

import pandagesture

here = Path(SPECPATH)
datas, binaries, hiddenimports = [], [], []

# MediaPipe (models, native graphs) and torchvision (native ops such as NMS) need whole packages.
for package in ("mediapipe", "torchvision"):
    package_datas, package_binaries, package_hidden = collect_all(package)
    datas += package_datas
    binaries += package_binaries
    hiddenimports += package_hidden

datas += collect_data_files("ultralytics")       # model and tracker configuration files
datas += collect_data_files("pandagesture")      # the web interface (static/)
# The bundled FFmpeg executable, kept where imageio-ffmpeg looks for it.
binaries += [(imageio_ffmpeg.get_ffmpeg_exe(), "imageio_ffmpeg/binaries")]
hiddenimports += ["lap", "pandagesture.app", "pandagesture.pose", "pandagesture.hands",
                  "pandagesture.project_store"]

a = Analysis(
    [str(here / "PANDA.py")],
    pathex=[str(here.parent)],
    datas=datas,
    binaries=binaries,
    hiddenimports=hiddenimports,
    excludes=["tkinter", "matplotlib.tests", "pytest"],
    noarchive=False,
)
pyz = PYZ(a.pure)
icon = str(here / ("panda.icns" if sys.platform == "darwin" else "panda.ico"))
exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="PANDA",
    console=False,
    icon=icon,
)
coll = COLLECT(exe, a.binaries, a.datas, name="PANDA")

if sys.platform == "darwin":
    app = BUNDLE(
        coll,
        name="PANDA.app",
        icon=icon,
        bundle_identifier="io.github.taiga-mori.panda",
        version=pandagesture.__version__,
        info_plist={
            "CFBundleName": "PANDA",
            "CFBundleDisplayName": "PANDA",
            "CFBundleShortVersionString": pandagesture.__version__,
            "NSHighResolutionCapable": True,
            "LSMinimumSystemVersion": "12.0",
            "NSHumanReadableCopyright": "PANDA · AGPL-3.0-or-later",
        },
    )

"""Project data folders: `<name>.panda`, an ordinary visible folder with a panda icon.

A project is either a folder whose name ends with `.panda` (used as is) or any other folder,
in which case its data lives in `<folder>/<folder name>.panda`. Data from the older hidden
`.gesture-cache` folder is moved in automatically. The panda icon is applied with the
operating system's own folder-icon mechanism (Finder custom icon on macOS, desktop.ini on
Windows); the folder stays a normal folder everywhere.
"""
from pathlib import Path
import subprocess
import sys
from threading import Lock

SUFFIX = ".panda"
LEGACY = ".gesture-cache"
ICON_SOURCE = Path(__file__).resolve().parent / "static" / "panda-app-icon.png"
_lock = Lock()


def store_path(project):
    folder = Path(project).expanduser().resolve()
    return folder if folder.suffix.lower() == SUFFIX else folder / f"{folder.name}{SUFFIX}"


def open_store(project):
    """Return the project's `.panda` folder, creating or migrating it as needed."""
    folder = Path(project).expanduser().resolve()
    if not folder.is_dir():
        raise ValueError("Choose an existing project folder.")
    store = store_path(folder)
    with _lock:
        legacy = folder / LEGACY
        if store != folder and not store.exists() and legacy.is_dir():
            legacy.rename(store)
        store.mkdir(exist_ok=True)
        try:
            apply_icon(store)
        except Exception as error:  # the icon is cosmetic; never block the project on it
            print(f"Could not set the PANDA folder icon: {error}", file=sys.stderr, flush=True)
    return store


def apply_icon(folder):
    if sys.platform == "darwin":
        _apply_macos_icon(folder)
    elif sys.platform == "win32":
        _apply_windows_icon(folder)


def _apply_macos_icon(folder):
    if (folder / "Icon\r").exists():
        return
    # NSWorkspace stores the icon as Finder's own custom folder icon (hidden "Icon\r" file).
    script = """ObjC.import('AppKit');
function run(argv) {
  const image = $.NSImage.alloc.initWithContentsOfFile(argv[0]);
  return $.NSWorkspace.sharedWorkspace.setIconForFileOptions(image, argv[1], 0);
}"""
    subprocess.run(["osascript", "-l", "JavaScript", "-e", script, str(ICON_SOURCE), str(folder)],
                   check=True, capture_output=True, timeout=30)


def _apply_windows_icon(folder):
    import ctypes
    from PIL import Image

    ini = folder / "desktop.ini"
    icon = folder / "panda.ico"
    if ini.exists() and icon.exists():
        return
    Image.open(ICON_SOURCE).save(icon, sizes=[(16, 16), (24, 24), (32, 32), (48, 48),
                                              (64, 64), (128, 128), (256, 256)])
    ini.write_text("[.ShellClassInfo]\r\nIconResource=panda.ico,0\r\n", encoding="utf-8")
    set_attributes = ctypes.windll.kernel32.SetFileAttributesW
    get_attributes = ctypes.windll.kernel32.GetFileAttributesW
    hidden_system = 0x2 | 0x4
    set_attributes(str(ini), hidden_system)
    set_attributes(str(icon), hidden_system)
    # Explorer reads desktop.ini only when the folder itself is marked read-only or system.
    set_attributes(str(folder), get_attributes(str(folder)) | 0x1)

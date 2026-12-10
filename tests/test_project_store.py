import tempfile
import unittest
from pathlib import Path
from unittest import mock

from panda_gesture import project_store


class ProjectStoreTest(unittest.TestCase):
    def setUp(self):
        self.root = Path(tempfile.mkdtemp()).resolve()
        patcher = mock.patch.object(project_store, "apply_icon")
        self.apply_icon = patcher.start()
        self.addCleanup(patcher.stop)

    def test_creates_named_panda_folder_inside_project(self):
        store = project_store.open_store(self.root)
        self.assertEqual(store, self.root / f"{self.root.name}.panda")
        self.assertTrue(store.is_dir())
        self.apply_icon.assert_called_once_with(store)

    def test_uses_a_panda_folder_directly(self):
        folder = self.root / "study.panda"
        folder.mkdir()
        self.assertEqual(project_store.open_store(folder), folder)

    def test_moves_legacy_gesture_cache(self):
        legacy = self.root / ".gesture-cache"
        legacy.mkdir()
        (legacy / "signal-settings.json").write_text("{}")
        store = project_store.open_store(self.root)
        self.assertFalse(legacy.exists())
        self.assertEqual((store / "signal-settings.json").read_text(), "{}")

    def test_rejects_missing_folder(self):
        with self.assertRaises(ValueError):
            project_store.open_store(self.root / "missing")


if __name__ == "__main__":
    unittest.main()

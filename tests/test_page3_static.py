import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Page3StaticTests(unittest.TestCase):
    def test_page_has_level_cube_for_six_languages(self):
        html = (ROOT / "level.html").read_text(encoding="utf-8")
        script = (ROOT / "level.js").read_text(encoding="utf-8")
        self.assertIn('id="level-cube"', html)
        self.assertIn('id="lang-switcher"', html)
        self.assertIn('id="levels-grid"', html)
        self.assertIn('id="confirm-level-btn"', html)
        self.assertIn('href="learn.html"', html)
        for code in ("en", "zh", "ru", "de", "fr", "es"):
            self.assertIn(f'{code}: {{ code: "{code}"', script)
        for level in ("A1", "A2", "B1", "B2", "C1", "C2"):
            self.assertIn(f'code: "{level}"', script)

    def test_level_storage_key_is_stable(self):
        script = (ROOT / "level.js").read_text(encoding="utf-8")
        self.assertIn('const LEVEL_KEY = "studyLevel"', script)


if __name__ == "__main__":
    unittest.main()

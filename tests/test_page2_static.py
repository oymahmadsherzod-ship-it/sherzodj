import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Page2StaticTests(unittest.TestCase):
    def test_page_has_cube_and_six_language_controls(self):
        html = (ROOT / "learn.html").read_text(encoding="utf-8")
        self.assertIn('id="lang-cube"', html)
        self.assertIn('id="faces-grid"', html)
        self.assertIn('id="confirm-cube-btn"', html)
        self.assertIn('id="confirm-cube-btn-desktop"', html)
        self.assertIn("Куби 6-тарафаи забонҳо", html)
        self.assertIn('href="index.html"', html)

    def test_study_language_key_is_stable(self):
        script = (ROOT / "learn.js").read_text(encoding="utf-8")
        self.assertIn('const STUDY_KEY = "studyLanguage"', script)
        for code in ("en", "zh", "ru", "de", "fr", "es"):
            self.assertIn(f'code: "{code}"', script)


if __name__ == "__main__":
    unittest.main()

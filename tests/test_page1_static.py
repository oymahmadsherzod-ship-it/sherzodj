import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Page1StaticTests(unittest.TestCase):
    def test_language_count_is_above_210(self):
        text = (ROOT / "languages.js").read_text(encoding="utf-8")
        payload = text.split("=", 1)[1].strip().rstrip(";")
        languages = json.loads(payload)
        codes = [item["code"] for item in languages]
        self.assertGreaterEqual(len(languages), 211)
        self.assertEqual(len(codes), len(set(codes)))
        self.assertIn("tg", codes)
        self.assertIn("zh", codes)

    def test_page_has_required_controls(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        self.assertIn('id="language-search"', html)
        self.assertIn('id="continue-btn"', html)
        self.assertIn('role="listbox"', html)
        self.assertIn('for="language-search"', html)
        self.assertIn('id="all-list"', html)
        self.assertIn("flags.js", html)

    def test_saved_language_key_is_stable(self):
        script = (ROOT / "app.js").read_text(encoding="utf-8")
        self.assertIn('const STORAGE_KEY = "appLanguage"', script)
        self.assertIsNotNone(re.search(r"readSavedLanguage", script))


if __name__ == "__main__":
    unittest.main()

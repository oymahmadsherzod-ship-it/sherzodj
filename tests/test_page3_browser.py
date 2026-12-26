import unittest

from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765/level.html"


class Page3BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.page = self.browser.new_page(viewport={"width": 390, "height": 844})
        self.page.goto("http://127.0.0.1:8765/learn.html")
        self.page.evaluate("localStorage.clear(); localStorage.setItem('studyLanguage', 'fr')")
        self.page.goto(URL)

    def tearDown(self):
        self.page.close()

    def test_french_level_page_lists_six_levels(self):
        self.assertIn("Фаронсавӣ", self.page.locator("#active-lang-pill").inner_text())
        options = self.page.locator("#levels-grid [role=option]")
        self.assertEqual(options.count(), 6)
        self.assertIn("A1", options.nth(0).inner_text())
        self.assertIn("C2", options.nth(5).inner_text())
        chips = self.page.locator("#lang-switcher .lang-chip")
        self.assertEqual(chips.count(), 6)

    def test_switch_to_chinese_and_save_b2(self):
        self.page.locator("#lang-switcher [data-code=zh]").click()
        self.assertIn("Хитоӣ", self.page.locator("#active-lang-pill").inner_text())
        self.page.locator("#levels-grid [data-code=B2]").click()
        self.page.click("#confirm-level-btn")
        self.page.wait_for_url("**/teacher.html")
        self.assertEqual(self.page.evaluate("localStorage.getItem('studyLanguage')"), "zh")
        self.assertEqual(self.page.evaluate("localStorage.getItem('studyLevel')"), "B2")
        self.assertTrue(self.page.locator("#orbit-arena").is_visible())

    def test_each_language_chip_updates_page(self):
        expected = {
            "en": "Англисӣ",
            "zh": "Хитоӣ",
            "ru": "Русӣ",
            "de": "Олмонӣ",
            "fr": "Фаронсавӣ",
            "es": "Испониёвӣ",
        }
        for code, label in expected.items():
            self.page.locator(f"#lang-switcher [data-code={code}]").click()
            self.assertIn(label, self.page.locator("#active-lang-pill").inner_text())
            self.assertEqual(self.page.evaluate("localStorage.getItem('studyLanguage')"), code)

    def test_back_returns_to_page_2(self):
        self.page.click("#back-btn")
        self.page.wait_for_url("**/learn.html")
        self.assertTrue(self.page.locator("#lang-cube").is_visible())


if __name__ == "__main__":
    unittest.main()

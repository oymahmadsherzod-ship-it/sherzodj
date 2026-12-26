import unittest

from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765/learn.html"


class Page2BrowserTests(unittest.TestCase):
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
        self.page.goto(URL)
        self.page.evaluate("localStorage.clear()")
        self.page.reload()

    def tearDown(self):
        self.page.close()

    def test_six_study_languages_are_listed(self):
        options = self.page.locator("#faces-grid [role=option]")
        self.assertEqual(options.count(), 6)
        self.assertIn("Забони англисӣ", options.nth(0).inner_text())
        self.assertIn("Забони хитоӣ", options.nth(1).inner_text())

    def test_select_chinese_and_save(self):
        self.page.locator("#faces-grid [data-code=zh]").click()
        self.page.click("#confirm-cube-btn")
        self.page.wait_for_url("**/level.html")
        saved = self.page.evaluate("localStorage.getItem('studyLanguage')")
        self.assertEqual(saved, "zh")
        self.assertTrue(self.page.locator("#level-cube").is_visible())

    def test_back_returns_to_page_1(self):
        self.page.click("#back-btn")
        self.page.wait_for_url("**/index.html")
        self.assertTrue(self.page.locator("#language-search").is_visible())

    def test_desktop_layout_shows_web_header(self):
        self.page.set_viewport_size({"width": 1280, "height": 800})
        self.page.reload()
        self.assertTrue(self.page.locator(".desktop-title").is_visible())
        self.assertTrue(self.page.locator("#confirm-cube-btn-desktop").is_visible())
        self.assertFalse(self.page.locator("#confirm-cube-btn").is_visible())
        self.page.locator("#faces-grid [data-code=de]").click()
        self.page.click("#confirm-cube-btn-desktop")
        self.page.wait_for_url("**/level.html")
        saved = self.page.evaluate("localStorage.getItem('studyLanguage')")
        self.assertEqual(saved, "de")
        self.assertIn("Олмонӣ", self.page.locator("#active-lang-pill-desktop").inner_text())


if __name__ == "__main__":
    unittest.main()

import unittest

from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765/index.html"


class Page1BrowserTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.playwright = sync_playwright().start()
        cls.browser = cls.playwright.chromium.launch(headless=True)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.playwright.stop()

    def setUp(self):
        self.page = self.browser.new_page()
        self.page.goto(URL)
        self.page.evaluate("localStorage.clear()")
        self.page.reload()

    def tearDown(self):
        self.page.close()

    def test_search_chinese_by_tajik_alias(self):
        self.page.fill("#language-search", "хито")
        options = self.page.locator("#all-list [role=option]")
        self.assertEqual(options.count(), 1)
        self.assertIn("中文", options.first.inner_text())

    def test_empty_search_shows_message(self):
        self.page.fill("#language-search", "zzzz-no-lang")
        self.assertTrue(self.page.locator("#empty-state").is_visible())

    def test_select_and_continue_saves_language(self):
        self.page.fill("#language-search", "Chinese")
        self.page.locator("#all-list [role=option]").first.click()
        save = self.page.locator("#continue-btn-desktop")
        if not save.is_visible():
            save = self.page.locator("#continue-btn")
        save.click()
        self.page.wait_for_url("**/learn.html")
        saved = self.page.evaluate("localStorage.getItem('appLanguage')")
        self.assertEqual(saved, "zh")
        self.assertTrue(self.page.locator("#lang-cube").is_visible())

    def test_arrow_keys_move_through_list(self):
        self.page.locator("#all-list").focus()
        first = self.page.locator("#all-list [role=option]").nth(0)
        second = self.page.locator("#all-list [role=option]").nth(1)
        self.assertEqual(first.get_attribute("data-code"), "tg")
        self.page.keyboard.press("ArrowDown")
        self.assertEqual(second.get_attribute("data-code"), "ru")
        self.assertTrue(second.evaluate("el => el === document.activeElement"))


if __name__ == "__main__":
    unittest.main()

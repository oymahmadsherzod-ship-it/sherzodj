import unittest

from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765/teacher.html"


class Page4BrowserTests(unittest.TestCase):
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
        self.page.goto("http://127.0.0.1:8765/level.html")
        self.page.evaluate(
            "localStorage.clear();"
            "localStorage.setItem('appLanguage', 'tg');"
            "localStorage.setItem('studyLanguage', 'en');"
            "localStorage.setItem('studyLevel', 'B2');"
        )
        self.page.goto(URL)

    def tearDown(self):
        self.page.close()

    def test_seven_teachers_are_listed(self):
        cards = self.page.locator("#mentors-grid [data-teacher]")
        self.assertEqual(cards.count(), 7)
        self.assertIn("Устод Амир", cards.nth(0).inner_text())
        self.assertIn("Устод Сабина", cards.nth(6).inner_text())
        self.assertEqual(self.page.locator("#orbit-nodes-layer .orbit-node").count(), 7)

    def test_select_nigina_and_save(self):
        self.page.locator("#mentors-grid [data-teacher=nigina]").click()
        self.assertIn("Устод Нигина", self.page.locator("#selected-mentor-title").inner_text())
        self.page.click("#confirm-mentor-btn")
        self.assertEqual(self.page.evaluate("localStorage.getItem('studyTeacher')"), "nigina")
        self.assertIn("Нигина", self.page.locator("#status-line").inner_text())

    def test_custom_name_and_question(self):
        self.page.fill("#teacher-name-input", "Лола")
        self.assertIn("Лола", self.page.locator("#selected-mentor-title").inner_text())
        self.page.fill("#teacher-question-input", "Чӣ тавр оғоз кунам?")
        self.page.click("#ask-teacher-btn")
        self.assertIn("Чӣ тавр оғоз кунам?", self.page.locator("#speech-text").inner_text())

    def test_back_returns_to_page_3(self):
        self.page.click("#back-btn")
        self.page.wait_for_url("**/level.html")
        self.assertTrue(self.page.locator("#level-cube").is_visible())

    def test_page3_confirm_opens_teacher_page(self):
        self.page.goto("http://127.0.0.1:8765/level.html")
        self.page.click("#confirm-level-btn")
        self.page.wait_for_url("**/teacher.html")
        self.assertEqual(self.page.evaluate("localStorage.getItem('studyLevel')"), "B2")
        self.assertTrue(self.page.locator("#orbit-arena").is_visible())

    def test_teacher_uses_only_app_and_study_languages(self):
        pills = self.page.locator("#speech-lang-bar .lang-pill")
        self.assertEqual(pills.count(), 2)
        self.assertEqual(self.page.locator("#all-app-langs-select").count(), 0)
        labels = pills.all_inner_texts()
        self.assertTrue(any("Тоҷикӣ" in label for label in labels))
        self.assertTrue(any("Англисӣ" in label for label in labels))
        self.page.locator("#speech-lang-bar [data-lang=tg]").click()
        self.assertIn("Салом", self.page.locator("#speech-text").inner_text())
        self.page.locator("#speech-lang-bar [data-lang=en]").click()
        self.assertIn("Hello", self.page.locator("#speech-text").inner_text())
        self.page.fill("#teacher-question-input", "Чӣ тавр оғоз кунам?")
        self.page.click("#ask-teacher-btn")
        answer = self.page.locator("#speech-text").inner_text()
        self.assertIn("Саволи хуб", answer)
        self.assertIn("Practice", answer)

    def test_russian_app_and_german_study_languages(self):
        self.page.evaluate(
            "localStorage.setItem('appLanguage', 'ru');"
            "localStorage.setItem('studyLanguage', 'de');"
        )
        self.page.reload()
        pills = self.page.locator("#speech-lang-bar .lang-pill")
        self.assertEqual(pills.count(), 2)
        labels = " ".join(pills.all_inner_texts())
        self.assertIn("Русӣ", labels)
        self.assertIn("Олмонӣ", labels)
        self.page.locator("#speech-lang-bar [data-lang=ru]").click()
        self.assertIn("Привет", self.page.locator("#speech-text").inner_text())
        self.page.locator("#speech-lang-bar [data-lang=de]").click()
        self.assertIn("Hallo", self.page.locator("#speech-text").inner_text())

    def test_uzbek_app_language_is_spoken_by_teacher(self):
        self.page.evaluate("localStorage.setItem('appLanguage', 'uz');")
        self.page.reload()
        labels = " ".join(self.page.locator("#speech-lang-bar .lang-pill").all_inner_texts())
        self.assertIn("Oʻzbekcha", labels)
        greeting = self.page.locator("#speech-text").inner_text()
        self.assertNotIn("Салом", greeting)
        self.assertTrue("Salom" in greeting or "salom" in greeting.lower())
        self.page.locator("#speech-lang-bar [data-lang=uz]").scroll_into_view_if_needed()
        self.page.locator("#speech-lang-bar [data-lang=uz]").click()
        spoken = self.page.locator("#speech-text").inner_text()
        self.assertNotIn("Салом", spoken)
        self.assertTrue("Salom" in spoken or "salom" in spoken.lower())

    def test_arabic_app_language_is_spoken_by_teacher(self):
        self.page.evaluate("localStorage.setItem('appLanguage', 'ar');")
        self.page.reload()
        greeting = self.page.locator("#speech-text").inner_text()
        self.assertNotIn("Салом", greeting)
        self.assertRegex(greeting, r"[\u0600-\u06FF]")

    def test_desktop_layout_shows_web_header(self):
        self.page.set_viewport_size({"width": 1280, "height": 800})
        self.page.reload()
        self.assertTrue(self.page.locator(".desktop-title").is_visible())
        self.assertTrue(self.page.locator("#confirm-mentor-btn-desktop").is_visible())
        self.assertFalse(self.page.locator("#confirm-mentor-btn").is_visible())


if __name__ == "__main__":
    unittest.main()

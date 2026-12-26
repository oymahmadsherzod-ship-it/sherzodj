import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]


class Page4StaticTests(unittest.TestCase):
    def test_teacher_page_has_orbit_and_seven_mentors(self):
        html = (ROOT / "teacher.html").read_text(encoding="utf-8")
        script = (ROOT / "teacher.js").read_text(encoding="utf-8")
        self.assertIn('id="orbit-arena"', html)
        self.assertIn('id="mentors-grid"', html)
        self.assertIn('id="confirm-mentor-btn"', html)
        self.assertIn('href="level.html"', html)
        self.assertIn('id="teacher-name-input"', html)
        self.assertIn('id="teacher-question-input"', html)
        for teacher_id in ("amir", "somon", "farid", "nigina", "madina", "zarrina", "sabina"):
            self.assertIn(f'id: "{teacher_id}"', script)

    def test_teacher_storage_key_is_stable(self):
        script = (ROOT / "teacher.js").read_text(encoding="utf-8")
        self.assertIn('const TEACHER_KEY = "studyTeacher"', script)

    def test_page3_confirm_opens_teacher_page(self):
        script = (ROOT / "level.js").read_text(encoding="utf-8")
        self.assertIn('window.location.href = "teacher.html"', script)

    def test_teacher_speech_uses_app_and_study_languages_only(self):
        html = (ROOT / "teacher.html").read_text(encoding="utf-8")
        script = (ROOT / "teacher.js").read_text(encoding="utf-8")
        self.assertNotIn('id="all-app-langs-select"', html)
        self.assertIn("appLanguage", script)
        self.assertIn("studyLanguage", script)
        self.assertIn("speechPair", script)

    def test_teacher_phrases_cover_app_languages(self):
        html = (ROOT / "teacher.html").read_text(encoding="utf-8")
        phrases = (ROOT / "teacher_phrases.js").read_text(encoding="utf-8")
        script = (ROOT / "teacher.js").read_text(encoding="utf-8")
        self.assertIn('src="teacher_phrases.js"', html)
        self.assertIn("TEACHER_PHRASES", phrases)
        self.assertIn("TEACHER_PHRASES", script)
        self.assertNotIn("GREETINGS[code] || GREETINGS.tg", script)
        for code in ("tg", "uz", "ar", "fa", "kk", "tr", "hi"):
            self.assertIn(f'"{code}"', phrases)


if __name__ == "__main__":
    unittest.main()

import { Navigate, Route, Routes } from "react-router-dom";
import { Shell } from "./components/Shell";
import { useSession } from "./lib/session";
import { AdminPage } from "./pages/Admin";
import { AiPage } from "./pages/Ai";
import { CoursesPage } from "./pages/Courses";
import { HomePage } from "./pages/Home";
import { LessonPage } from "./pages/Lesson";
import { PracticePage } from "./pages/Practice";
import { ProfilePage } from "./pages/Profile";
import { SubscribePage } from "./pages/Subscribe";
import { TestsPage } from "./pages/Tests";
import { VerifyPage } from "./pages/Verify";
import { VocabularyPage } from "./pages/Vocabulary";

export default function App() {
  const { ready, user, error, loginPassword, t } = useSession();
  if (!ready) return <div className="app"><p className="muted">MULTI LANGUAGE MASTER PRO</p></div>;
  if (!user) {
    return (
      <Routes>
        <Route path="/verify/:number" element={<div className="app"><VerifyPage /></div>} />
        <Route path="*" element={
          <div className="app">
            <div className="card">
              <h1>MULTI LANGUAGE MASTER PRO</h1>
              <p className="muted">{error || "Telegram"}</p>
              <PasswordGate onLogin={loginPassword} label={t("admin")} />
            </div>
          </div>
        } />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses" element={<CoursesPage />} />
        <Route path="/academy/:code" element={<CoursesPage />} />
        <Route path="/lesson/:id" element={<LessonPage />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/practice/:skill" element={<PracticePage />} />
        <Route path="/ai" element={<AiPage />} />
        <Route path="/tests" element={<TestsPage />} />
        <Route path="/tests/:id" element={<TestsPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/subscribe" element={<SubscribePage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/verify/:number" element={<VerifyPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

function PasswordGate({ onLogin, label }: { onLogin: (password: string) => Promise<void>; label: string }) {
  return (
    <form
      className="section"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void onLogin(String(data.get("password") || ""));
      }}
    >
      <input className="field" name="password" type="password" placeholder={label} />
      <button className="btn block section" type="submit">{label}</button>
    </form>
  );
}

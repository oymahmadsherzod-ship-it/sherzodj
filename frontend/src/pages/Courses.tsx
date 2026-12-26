import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../lib/api";
import { useSession } from "../lib/session";

type LanguageCard = { code: string; name: string; flag: string; level: string; lessons: number; completed: number; selected: boolean };
type Academy = {
  language: { code: string; name: string; flag: string };
  levels: {
    code: string;
    title: string;
    description: string;
    progress_percent: number;
    modules: { id: number; title: string; lessons: { id: number; title: string; title_local: string; status: string; locked: boolean; score: number | null; duration_min: number }[] }[];
  }[];
};

const skills = ["grammar", "listen", "read", "speak", "write"] as const;

export function CoursesPage() {
  const { code } = useParams();
  const { t } = useSession();
  const [items, setItems] = useState<LanguageCard[]>([]);
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [level, setLevel] = useState("A1");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void api<LanguageCard[]>("/languages").then(setItems).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!code) return;
    void api<Academy>(`/academy/${code}`).then((data) => {
      setAcademy(data);
      setLevel(data.levels[0]?.code || "A1");
    });
  }, [code]);

  if (!code) {
    return (
      <div>
        <h1>{t("courses")}</h1>
        {loading && <p className="muted">...</p>}
        <div className="langgrid">
          {items.map((item) => (
            <Link key={item.code} to={`/academy/${item.code}`} className="card lang-card">
              <div className="flag">{item.flag}</div>
              <div className="grow">
                <b>{item.name}</b>
                <p className="muted">{t("level")} {item.level} · {item.completed}/{item.lessons}</p>
                <div className="track"><i style={{ width: `${item.lessons ? (item.completed / item.lessons) * 100 : 0}%` }} /></div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (!academy) return <p className="muted">...</p>;
  const current = academy.levels.find((item) => item.code === level);
  return (
    <div>
      <Link to="/courses" className="muted">{t("back")}</Link>
      <h1>{academy.language.flag} {academy.language.name}</h1>
      <div className="chips section">
        {skills.map((skill) => (
          <Link key={skill} className="pill" to={`/practice/${skill}?lang=${code}`}>{t(skill === "listen" ? "listen" : skill === "read" ? "read" : skill === "speak" ? "speak" : skill === "write" ? "write" : "grammar")}</Link>
        ))}
        <Link className="pill" to={`/tests?lang=${code}`}>{t("exams")}</Link>
      </div>
      <div className="chips section">
        {academy.levels.map((item) => (
          <button key={item.code} className={`pill${item.code === level ? " on" : ""}`} onClick={() => setLevel(item.code)}>{item.code}</button>
        ))}
      </div>
      {current && (
        <section className="section">
          <h2>{current.title}</h2>
          <p className="muted">{current.description}</p>
          <div className="track"><i style={{ width: `${current.progress_percent}%` }} /></div>
          {current.modules.map((module) => (
            <article key={module.id} className="card section">
              <h3>{module.title}</h3>
              {module.lessons.map((lesson) => (
                <div className="lesson-row" key={lesson.id}>
                  <div>
                    <b>{lesson.title}</b>
                    <p className="muted">{lesson.title_local} · {lesson.duration_min} {t("minutes")}</p>
                  </div>
                  {lesson.locked ? <span className="lock">{t("locked")}</span> : (
                    <Link className="btn soft" to={`/lesson/${lesson.id}`}>{lesson.status === "completed" ? `${lesson.score}%` : t("start")}</Link>
                  )}
                </div>
              ))}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}

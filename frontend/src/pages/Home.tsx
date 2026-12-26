import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import { speak } from "../lib/speech";

type Dash = {
  needs_languages: boolean;
  progress_percent: number;
  languages: { code: string; name: string; flag: string; level: string; progress_percent: number }[];
  continue_lesson: { id: number; title: string; title_tg: string; level: string } | null;
  last_lesson: { id: number; title: string; title_tg: string; score: number | null } | null;
  daily_task: { lessons: number; reviews: number; lesson_goal: number; review_goal: number; completed: boolean };
  word_of_day: { word: string; translation_tg: string; translation_ru: string; ipa: string; example: string } | null;
  stats: { lessons_done: number; lessons_total: number; words_learned: number; tests_taken: number; avg_score: number; minutes: number };
  week: { date: string; xp: number }[];
  banners: { id: number; title: string; link: string }[];
  user: { streak: number; first_name: string; photo_url?: string | null };
};

export function HomePage() {
  const { t, user, refresh } = useSession();
  const [data, setData] = useState<Dash | null>(null);
  const [picked, setPicked] = useState<string[]>(["en"]);

  useEffect(() => {
    void api<Dash>("/dashboard").then(setData);
  }, []);

  if (!data || !user) return <p className="muted">...</p>;
  const max = Math.max(1, ...data.week.map((day) => day.xp));
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (data.progress_percent / 100) * circ;

  async function saveLanguages() {
    await api("/me", { languages: picked }, "PATCH");
    await refresh();
    setData(await api<Dash>("/dashboard"));
  }

  return (
    <div>
      <section className="card hero">
        <div className="hero-row">
          <div>
            <p className="eyebrow">{t("streak", { n: data.user.streak })}</p>
            <h1>{t("hello", { name: user.first_name })}</h1>
          </div>
          <div className="avatar">{user.photo_url ? <img src={user.photo_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 20 }} /> : user.first_name.slice(0, 1)}</div>
        </div>
        <div className="meter">
          <svg width="76" height="76" viewBox="0 0 76 76" aria-label={t("progress")}>
            <circle cx="38" cy="38" r={radius} stroke="rgba(255,255,255,.25)" strokeWidth="8" fill="none" />
            <circle cx="38" cy="38" r={radius} stroke="white" strokeWidth="8" fill="none" strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 38 38)" />
            <text x="38" y="42" textAnchor="middle" fill="white" fontSize="14" fontWeight="700">{data.progress_percent}%</text>
          </svg>
          <div>
            <div className="chips">
              {data.languages.map((item) => <span className="chip" key={item.code}>{item.flag} {item.name} · {item.level}</span>)}
            </div>
            {data.continue_lesson && <Link className="btn light section" to={`/lesson/${data.continue_lesson.id}`}>{t("continue")}</Link>}
          </div>
        </div>
      </section>

      {data.needs_languages && (
        <section className="card section">
          <h2>{t("choose")}</h2>
          <div className="chips">
            {["en", "ru", "zh", "de"].map((code) => (
              <button key={code} className={`pill${picked.includes(code) ? " on" : ""}`} onClick={() => setPicked((current) => current.includes(code) ? current.filter((item) => item !== code) : [...current, code])}>{code.toUpperCase()}</button>
            ))}
          </div>
          <button className="btn section" onClick={() => void saveLanguages()}>{t("save")}</button>
        </section>
      )}

      {data.banners.map((banner) => <Link key={banner.id} to={banner.link || "/courses"} className="card section" style={{ display: "block" }}>{banner.title}</Link>)}

      <section className="grid-2 section">
        <article className="card">
          <h3>{t("daily")}</h3>
          <p>{t("dailyText")}</p>
          <b className={data.daily_task.completed ? "ok" : ""}>{data.daily_task.lessons}/{data.daily_task.lesson_goal} · {data.daily_task.reviews}/{data.daily_task.review_goal}</b>
        </article>
        <article className="card">
          <h3>{t("word")}</h3>
          {data.word_of_day ? (
            <>
              <b>{data.word_of_day.word}</b>
              <p className="muted">{data.word_of_day.ipa}</p>
              <p>{data.word_of_day.translation_tg} · {data.word_of_day.translation_ru}</p>
              <button className="btn soft" onClick={() => speak(data.word_of_day!.word, data.languages[0]?.code || "en")}>{t("play")}</button>
            </>
          ) : <p className="muted">—</p>}
        </article>
      </section>

      <section className="card section">
        <h2>{t("stats")}</h2>
        <div className="statgrid">
          <div className="stat"><b>{data.stats.lessons_done}/{data.stats.lessons_total}</b><span className="muted">{t("lessons")}</span></div>
          <div className="stat"><b>{data.stats.words_learned}</b><span className="muted">{t("words")}</span></div>
          <div className="stat"><b>{data.stats.avg_score}%</b><span className="muted">{t("tests")}</span></div>
          <div className="stat"><b>{data.stats.minutes}</b><span className="muted">{t("minutes")}</span></div>
        </div>
      </section>

      <section className="card section">
        <h2>{t("weekChart")}</h2>
        <div className="bars">
          {data.week.map((day) => (
            <div key={day.date}>
              <div className="bar" style={{ height: `${Math.max(8, (day.xp / max) * 78)}px` }} />
              <span>{day.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </section>

      {data.last_lesson && (
        <Link className="card section" to={`/lesson/${data.last_lesson.id}`} style={{ display: "block" }}>
          <h3>{t("last")}</h3>
          <p>{data.last_lesson.title_tg}</p>
          <span className="muted">{data.last_lesson.score ?? 0}%</span>
        </Link>
      )}
    </div>
  );
}

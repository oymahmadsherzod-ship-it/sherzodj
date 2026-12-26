import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { download, api } from "../lib/api";
import { Lang } from "../lib/i18n";
import { useSession } from "../lib/session";

type Cert = { id: number; number: string; student_name: string; language: string; language_tg: string; level: string; score: number; issued_at: string };
type Activity = { lessons: { id: number; title: string; score: number }[]; payments: { id: number; provider: string; amount: number; currency: string; plan: string; status: string }[] };

export function ProfilePage() {
  const { t, user, plan, lang, setLang, theme, setTheme, refresh } = useSession();
  const [certs, setCerts] = useState<Cert[]>([]);
  const [activity, setActivity] = useState<Activity | null>(null);
  const [levels, setLevels] = useState<{ code: string; name: string; level: string }[]>([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void api<Cert[]>("/certificates").then(setCerts);
    void api<Activity>("/profile/activity").then(setActivity);
    void api<{ code: string; name: string; level: string; selected: boolean }[]>("/languages").then((rows) => setLevels(rows.filter((row) => row.selected)));
  }, []);

  if (!user || !plan) return null;
  return (
    <div>
      <section className="card hero">
        <div className="hero-row">
          <div>
            <p className="eyebrow">{plan.code.toUpperCase()}</p>
            <h1>{user.first_name} {user.last_name || ""}</h1>
            <p>{t("streak", { n: user.streak })} · {user.xp} XP</p>
          </div>
          <div className="avatar">{user.photo_url ? <img alt="" src={user.photo_url} style={{ width: "100%", height: "100%", borderRadius: 20, objectFit: "cover" }} /> : user.first_name.slice(0, 1)}</div>
        </div>
      </section>
      <section className="card section">
        <h2>{t("level")}</h2>
        {levels.map((item) => <p key={item.code}>{item.name}: {item.level}</p>)}
        <Link className="btn" to="/subscribe">{t("plan")}</Link>
      </section>
      <section className="card section">
        <h2>{t("certificates")}</h2>
        <p className="muted">{t("internal")}</p>
        <div className="chips">
          {["en", "ru", "zh", "de"].flatMap((code) => ["A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
            <button key={code + level} className="pill" onClick={() => void api("/certificates", { language: code, level }).then(() => api<Cert[]>("/certificates").then(setCerts)).catch((err) => setMessage(err instanceof Error ? err.message : "error"))}>{code.toUpperCase()} {level}</button>
          )))}
        </div>
        {message && <p className="muted">{message}</p>}
        {certs.map((cert) => (
          <div className="cert section" key={cert.id}>
            <small>MULTI LANGUAGE MASTER PRO</small>
            <h2>{cert.student_name}</h2>
            <p>{cert.language_tg} · {cert.level} · {cert.score}%</p>
            <p>{cert.issued_at}</p>
            <p>{cert.number}</p>
            <p className="muted">{t("internal")}</p>
            <button className="btn" onClick={() => void download(`/certificates/${cert.id}/pdf`, `${cert.number}.pdf`)}>PDF</button>
          </div>
        ))}
      </section>
      <section className="card section">
        <h2>{t("history")}</h2>
        {activity?.lessons.map((lesson) => <p key={lesson.id}>{lesson.title} · {lesson.score}%</p>)}
        {activity?.payments.map((payment) => <p key={payment.id}>{payment.plan} · {payment.amount} {payment.currency} · {payment.status}</p>)}
      </section>
      <section className="card section">
        <h2>{t("interface")}</h2>
        <div className="chips">
          {(["tg", "ru", "fa"] as Lang[]).map((code) => <button key={code} className={`pill${lang === code ? " on" : ""}`} onClick={() => void setLang(code)}>{code}</button>)}
          <button className={`pill${theme === "light" ? " on" : ""}`} onClick={() => void setTheme("light")}>{t("light")}</button>
          <button className={`pill${theme === "dark" ? " on" : ""}`} onClick={() => void setTheme("dark")}>{t("dark")}</button>
        </div>
        {user.role === "admin" && <Link className="btn section" to="/admin">{t("admin")}</Link>}
        <button className="btn ghost section" onClick={() => void api("/me", undefined, "DELETE").then(() => { sessionStorage.clear(); location.href = "/"; })}>{t("delete")}</button>
      </section>
      <button className="btn soft section" onClick={() => void refresh()}>{t("save")}</button>
    </div>
  );
}

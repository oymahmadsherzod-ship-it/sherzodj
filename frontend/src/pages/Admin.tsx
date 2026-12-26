import { FormEvent, useEffect, useState } from "react";
import { api, apiUrl } from "../lib/api";
import { useSession } from "../lib/session";

export function AdminPage() {
  const { t, user } = useSession();
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [students, setStudents] = useState<{ id: number; name: string; role: string; plan: string; xp: number }[]>([]);
  const [banners, setBanners] = useState<{ id: number; title_tg: string; active: boolean }[]>([]);
  const [notice, setNotice] = useState("");

  async function load() {
    setStats(await api("/admin/stats"));
    setStudents(await api("/admin/users"));
    setBanners(await api("/admin/banners"));
  }
  useEffect(() => { if (user?.role === "admin") void load().catch((err) => setNotice(err.message)); }, [user]);
  if (user?.role !== "admin") return <p>{t("locked")}</p>;

  async function addWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/admin/vocabulary", Object.fromEntries(form.entries()));
    setNotice(t("save"));
    event.currentTarget.reset();
  }

  async function addBanner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await api("/admin/banners", { title_tg: form.get("title_tg"), title_ru: form.get("title_ru"), title_fa: form.get("title_fa"), link: form.get("link"), active: true });
    await load();
  }

  return (
    <div>
      <h1>{t("admin")}</h1>
      {notice && <p className="ok">{notice}</p>}
      <section className="statgrid section">
        {stats && Object.entries(stats).map(([key, value]) => <div className="stat" key={key}><b>{value}</b><span className="muted">{key}</span></div>)}
      </section>
      <section className="card section">
        <h2>{t("addWord")}</h2>
        <form onSubmit={(event) => void addWord(event)} className="grid-2">
          <input className="field" name="language_code" placeholder="en" defaultValue="en" />
          <input className="field" name="word" placeholder="word" required />
          <input className="field" name="translation_tg" placeholder="тоҷикӣ" required />
          <input className="field" name="translation_ru" placeholder="русский" required />
          <input className="field" name="ipa" placeholder="IPA" />
          <input className="field" name="cefr" placeholder="A1" defaultValue="A1" />
          <input className="field" name="category" placeholder="category" defaultValue="general" />
          <input className="field" name="example" placeholder="example" />
          <input className="field" name="example_tg" placeholder="мисол" />
          <button className="btn" type="submit">{t("save")}</button>
        </form>
      </section>
      <section className="card section">
        <h2>{t("students")}</h2>
        {students.map((student) => (
          <div className="lesson-row" key={student.id}>
            <div><b>{student.name}</b><p className="muted">{student.role} · {student.plan} · {student.xp} XP</p></div>
            <button className="btn soft" onClick={() => void api(`/admin/users/${student.id}/subscription`, { plan: "premium", period: "month" }).then(load)}>{t("grant")}</button>
          </div>
        ))}
      </section>
      <section className="card section">
        <h2>{t("banners")}</h2>
        {banners.map((banner) => <p key={banner.id}>{banner.active ? "●" : "○"} {banner.title_tg}</p>)}
        <form onSubmit={(event) => void addBanner(event)}>
          <input className="field" name="title_tg" placeholder="Тоҷикӣ" required />
          <input className="field section" name="title_ru" placeholder="Русский" />
          <input className="field section" name="title_fa" placeholder="فارسی" />
          <input className="field section" name="link" placeholder="/courses" defaultValue="/courses" />
          <button className="btn section" type="submit">{t("save")}</button>
        </form>
      </section>
      <section className="card section">
        <h2>Audio</h2>
        <form onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const headers: Record<string, string> = {};
          const token = sessionStorage.getItem("mlm_token");
          if (token) headers.Authorization = `Bearer ${token}`;
          const response = await fetch(apiUrl("/admin/upload?kind=audio"), { method: "POST", headers, body: form });
          const data = await response.json();
          setNotice(data.url || "upload");
        }}>
          <input name="file" type="file" accept="audio/*,.mp3,.wav,.ogg" />
          <button className="btn section" type="submit">{t("save")}</button>
        </form>
      </section>
    </div>
  );
}

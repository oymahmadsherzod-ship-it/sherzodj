import { useEffect, useState } from "react";
import { api, mediaUrl } from "../lib/api";
import { useSession } from "../lib/session";
import { speak } from "../lib/speech";

type Word = {
  id: number;
  word: string;
  translation_tg: string;
  translation_ru: string;
  ipa: string;
  example: string;
  example_tg: string;
  category: string;
  cefr: string;
  favorite: boolean;
  learned: boolean;
  audio_url?: string | null;
};

const tabs = ["all", "fresh", "due", "learned", "favorites", "cards"] as const;

export function VocabularyPage() {
  const { t } = useSession();
  const [lang, setLang] = useState("en");
  const [tab, setTab] = useState<(typeof tabs)[number]>("all");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<Word[]>([]);
  const [card, setCard] = useState(0);
  const [flip, setFlip] = useState(false);

  async function load(nextTab = tab, query = q, language = lang) {
    const realTab = nextTab === "cards" ? "due" : nextTab === "fresh" ? "new" : nextTab === "favorites" ? "favorite" : nextTab;
    const data = await api<Word[]>(`/vocabulary?lang=${language}&tab=${realTab}&q=${encodeURIComponent(query)}`);
    setRows(data);
    setCard(0);
    setFlip(false);
  }

  useEffect(() => { void load(); }, [lang, tab]);

  async function favorite(word: Word) {
    await api(`/vocabulary/${word.id}/favorite`);
    await load();
  }

  async function review(quality: number) {
    const word = rows[card];
    if (!word) return;
    await api(`/vocabulary/${word.id}/review`, { quality });
    setFlip(false);
    setCard((value) => value + 1);
  }

  const current = rows[card];
  return (
    <div>
      <h1>{t("vocab")}</h1>
      <div className="chips">
        {["en", "ru", "zh", "de"].map((code) => <button key={code} className={`pill${lang === code ? " on" : ""}`} onClick={() => setLang(code)}>{code.toUpperCase()}</button>)}
      </div>
      <div className="chips section">
        {tabs.map((item) => <button key={item} className={`pill${tab === item ? " on" : ""}`} onClick={() => setTab(item)}>{t(item === "cards" ? "cards" : item)}</button>)}
      </div>
      <form className="section" onSubmit={(event) => { event.preventDefault(); void load(); }}>
        <input className="field" value={q} placeholder={t("search")} onChange={(event) => setQ(event.target.value)} />
      </form>
      {tab === "cards" ? (
        current ? (
          <article className="card section" onClick={() => setFlip((value) => !value)}>
            <p className="muted">{current.cefr} · {current.ipa}</p>
            <h2>{flip ? current.translation_tg : current.word}</h2>
            {flip && <p>{current.example}<br />{current.example_tg}</p>}
            <button className="btn soft" onClick={(event) => { event.stopPropagation(); speak(current.example || current.word, lang); }}>{t("play")}</button>
            <div className="grid-2 section">
              <button className="btn ghost" onClick={(event) => { event.stopPropagation(); void review(1); }}>Again</button>
              <button className="btn" onClick={(event) => { event.stopPropagation(); void review(4); }}>Good</button>
            </div>
          </article>
        ) : <p className="muted section">{t("due")}: 0</p>
      ) : rows.map((word) => (
        <article key={word.id} className="card section">
          <div className="lesson-row" style={{ border: 0, paddingTop: 0 }}>
            <div>
              <b>{word.word}</b>
              <p className="muted">{word.ipa} · {word.cefr} · {word.category}</p>
            </div>
            <button className="btn soft" onClick={() => void favorite(word)}>{word.favorite ? "★" : "☆"}</button>
          </div>
          <p>{word.translation_tg} · {word.translation_ru}</p>
          <p>{word.example}</p>
          <p className="muted">{word.example_tg}</p>
          {word.audio_url ? <audio controls src={mediaUrl(word.audio_url)} /> : <button className="btn soft" onClick={() => speak(word.example || word.word, lang)}>{t("play")}</button>}
        </article>
      ))}
    </div>
  );
}

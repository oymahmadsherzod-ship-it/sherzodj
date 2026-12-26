import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ApiError, api, mediaUrl } from "../lib/api";
import { useSession } from "../lib/session";
import { listen, speak } from "../lib/speech";

type BankQ = { id: number; type: string; prompt: string; options?: string[] | null };
type Result = { score: number; details: { id: number; correct: boolean; explanation: string; expected: string }[] };

export function PracticePage() {
  const { skill = "grammar" } = useParams();
  const [params, setParams] = useSearchParams();
  const lang = params.get("lang") || "en";
  const { t } = useSession();
  const [error, setError] = useState("");

  function choose(code: string) {
    params.set("lang", code);
    setParams(params);
  }

  return (
    <div>
      <h1>{t(skill === "listen" ? "listen" : skill === "read" ? "read" : skill === "speak" ? "speak" : skill === "write" ? "write" : "grammar")}</h1>
      <div className="chips">
        {["en", "ru", "zh", "de"].map((code) => <button key={code} className={`pill${lang === code ? " on" : ""}`} onClick={() => choose(code)}>{code.toUpperCase()}</button>)}
      </div>
      {error && <p className="bad section">{error}</p>}
      {skill === "grammar" && <Grammar lang={lang} />}
      {skill === "listen" && <Listening lang={lang} onError={setError} />}
      {skill === "read" && <Reading lang={lang} onError={setError} />}
      {skill === "speak" && <Speaking lang={lang} onError={setError} />}
      {skill === "write" && <Writing lang={lang} onError={setError} />}
    </div>
  );
}

function Grammar({ lang }: { lang: string }) {
  const { t } = useSession();
  const [rows, setRows] = useState<{ id: number; title: string; title_local: string; locked: boolean; level: string }[]>([]);
  useEffect(() => {
    void api<{ levels: { code: string; modules: { lessons: { id: number; title: string; title_local: string; locked: boolean }[] }[] }[] }>(`/academy/${lang}`).then((data) => {
      setRows(data.levels.flatMap((level) => level.modules.flatMap((module) => module.lessons.map((lesson) => ({ ...lesson, level: level.code })))));
    });
  }, [lang]);
  return (
    <div>
      {rows.map((row) => (
        <div className="lesson-row" key={row.id}>
          <div>
            <b>
              {row.level} · {row.title}
            </b>
            <p className="muted">{row.title_local}</p>
          </div>
          {row.locked ? <span className="lock">{t("locked")}</span> : <Link className="btn soft" to={"/lesson/" + row.id}>{t("start")}</Link>}
        </div>
      ))}
    </div>
  );

}

function Listening({ lang, onError }: { lang: string; onError: (value: string) => void }) {
  const { t } = useSession();
  const [items, setItems] = useState<{ id: number; title: string; level: string }[]>([]);
  const [current, setCurrent] = useState<{ id: number; title: string; transcript: string; audio_url?: string | null; questions: BankQ[] } | null>(null);
  const [show, setShow] = useState(false);
  const [answers, setAnswers] = useState<string[]>([]);
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    setCurrent(null);
    void api<typeof items>(`/listening?lang=${lang}`).then(setItems).catch((err: ApiError) => onError(err.detail));
  }, [lang]);
  async function open(id: number) {
    const data = await api<NonNullable<typeof current>>(`/listening/${id}`);
    setCurrent(data);
    setAnswers(data.questions.map(() => ""));
    setShow(false);
    setResult(null);
  }
  return (
    <div className="section">
      {items.map((item) => <button key={item.id} className="choice" onClick={() => void open(item.id)}>{item.level} · {item.title}</button>)}
      {current && (
        <article className="card section">
          {current.audio_url ? <audio controls src={mediaUrl(current.audio_url)} /> : <button className="btn" onClick={() => speak(current.transcript, lang)}>{t("play")}</button>}
          <button className="btn ghost section" onClick={() => setShow((value) => !value)}>{t("showText")}</button>
          {show && <p>{current.transcript}</p>}
          {current.questions.map((question, index) => (
            <div key={question.id}>
              <p>{question.prompt}</p>
              {question.options ? question.options.map((option) => <button key={option} className={`choice${answers[index] === option ? " on" : ""}`} onClick={() => setAnswers(answers.map((item, place) => place === index ? option : item))}>{option}</button>) : <input className="field" value={answers[index] || ""} onChange={(event) => setAnswers(answers.map((item, place) => place === index ? event.target.value : item))} />}
            </div>
          ))}
          <button className="btn section" onClick={() => void api<Result>(`/listening/${current.id}/check`, { answers }).then(setResult)}>{t("submit")}</button>
          {result && <p className={result.score >= 60 ? "ok" : "bad"}>{result.score}%</p>}
        </article>
      )}
    </div>
  );
}

function Reading({ lang, onError }: { lang: string; onError: (value: string) => void }) {
  const { t } = useSession();
  const [items, setItems] = useState<{ id: number; title: string; level: string; text: string; questions: BankQ[] }[]>([]);
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [lookup, setLookup] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  useEffect(() => {
    void api<typeof items>(`/reading?lang=${lang}`).then((rows) => { setItems(rows); setAnswers((rows[0]?.questions || []).map(() => "")); }).catch((err: ApiError) => onError(err.detail));
  }, [lang]);
  const item = items[active];
  if (!item) return null;
  return (
    <article className="card section">
      <h2>{item.level} · {item.title}</h2>
      <p>{item.text.split(/(\s+)/).map((part, index) => /\s/.test(part) ? part : <button key={index} className="wordbtn" onClick={() => void api<{ translation_tg: string }>(`/vocabulary/lookup?lang=${lang}&word=${encodeURIComponent(part.replace(/[^\p{L}\p{N}]+/gu, ""))}`).then((word) => setLookup(`${part}: ${word.translation_tg}`)).catch(() => setLookup(part))}>{part}</button>)}</p>
      {lookup && <p className="muted">{lookup}</p>}
      {item.questions.map((question, index) => (
        <div key={question.id}>
          <p>{question.prompt}</p>
          {(question.options || ["true", "false"]).map((option) => <button key={option} className={`choice${answers[index] === option ? " on" : ""}`} onClick={() => setAnswers(answers.map((value, place) => place === index ? option : value))}>{option}</button>)}
        </div>
      ))}
      <button className="btn section" onClick={() => void api<Result>(`/reading/${item.id}/check`, { answers }).then(setResult)}>{t("submit")}</button>
      {result && result.details.map((row) => <p key={row.id} className={row.correct ? "ok" : "bad"}>{row.explanation}</p>)}
    </article>
  );
}

function Speaking({ lang, onError }: { lang: string; onError: (value: string) => void }) {
  const { t, plan } = useSession();
  const [rows, setRows] = useState<{ id: number; expected: string; ipa: string; translation_tg: string }[]>([]);
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  useEffect(() => { void api<typeof rows>(`/speaking?lang=${lang}`).then(setRows); }, [lang]);
  const row = rows[index];
  if (!row) return null;
  return (
    <article className="card section">
      <h2>{row.expected}</h2>
      <p className="muted">{row.ipa}</p>
      <p>{row.translation_tg}</p>
      <div className="grid-2">
        <button className="btn soft" onClick={() => speak(row.expected, lang)}>{t("play")}</button>
        <button className="btn" onClick={() => void listen(lang).then(setHeard).catch(() => onError(t("noSpeech")))}>{t("record")}</button>
      </div>
      {heard && <p>{t("heard")}: {heard}</p>}
      <button className="btn section" onClick={() => void api<{ score: number }>("/speaking/score", { language: lang, expected: row.expected, transcript: heard }).then((data) => setScore(data.score)).catch((err: ApiError) => onError(err.detail))}>{t("check")}</button>
      {score !== null && <p className={score >= 70 ? "ok" : "bad"}>{score}%</p>}
      {plan?.code === "premium" && <button className="btn ghost section" onClick={() => void api<{ feedback: string }>("/speaking/feedback", { language: lang, expected: row.expected, transcript: heard }).then((data) => setFeedback(data.feedback)).catch((err: ApiError) => onError(err.detail === "ai_not_configured" ? t("aiMissing") : err.detail))}>{t("teacher")}</button>}
      {feedback && <p>{feedback}</p>}
      <button className="btn soft section" onClick={() => { setIndex((value) => (value + 1) % rows.length); setScore(null); setHeard(""); setFeedback(""); }}>{t("next")}</button>
    </article>
  );
}

function Writing({ lang, onError }: { lang: string; onError: (value: string) => void }) {
  const { t } = useSession();
  const [prompts, setPrompts] = useState<{ id: number; level: string; kind: string; prompt: string; prompt_target: string; locked: boolean }[]>([]);
  const [current, setCurrent] = useState(0);
  const [text, setText] = useState("");
  const [result, setResult] = useState<{ score: number; words: number; ai_feedback?: string | null; ai_error?: string | null } | null>(null);
  useEffect(() => { void api<typeof prompts>(`/writing?lang=${lang}`).then(setPrompts); }, [lang]);
  const prompt = prompts[current];
  if (!prompt) return null;
  return (
    <article className="card section">
      <div className="chips">{prompts.map((item, index) => <button key={item.id} className={`pill${index === current ? " on" : ""}`} onClick={() => setCurrent(index)}>{item.level}</button>)}</div>
      <h2>{prompt.kind}</h2>
      <p>{prompt.prompt}</p>
      <p className="muted">{prompt.prompt_target}</p>
      {prompt.locked ? <p className="lock">{t("locked")}</p> : (
        <>
          <textarea className="area" value={text} onChange={(event) => setText(event.target.value)} />
          <button className="btn section" onClick={() => void api<NonNullable<typeof result>>(`/writing/${prompt.id}`, { text }).then(setResult).catch((err: ApiError) => onError(err.detail))}>{t("submit")}</button>
        </>
      )}
      {result && (
        <>
          <p>{result.score}% · {result.words}</p>
          {result.ai_feedback && <p>{result.ai_feedback}</p>}
          {result.ai_error === "ai_not_configured" && <p className="muted">{t("aiMissing")}</p>}
        </>
      )}
    </article>
  );
}

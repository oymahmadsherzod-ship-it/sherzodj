import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { useSession } from "../lib/session";
import { speak } from "../lib/speech";

type TestCard = { id: number; kind: string; level: string; title: string; duration_sec: number; is_exam: boolean; disclaimer: string; locked: boolean; language: string | null };
type Start = { attempt_id: number; duration_sec: number; title: string; disclaimer: string; questions: { id: number; type: string; prompt: string; options: string[] | null; audio_text?: string | null; passage?: string | null }[] };
type Outcome = { score: number; passed: boolean; weak_topics: { topic: string; wrong: number; total: number }[]; estimate?: string | null; placement_level?: string | null; details: { id: number; correct: boolean; explanation: string }[]; timed_out: boolean };

export function TestsPage() {
  const { id } = useParams();
  return id ? <Runner id={Number(id)} /> : <Catalog />;
}

function Catalog() {
  const { t } = useSession();
  const [params, setParams] = useSearchParams();
  const lang = params.get("lang") || "en";
  const [rows, setRows] = useState<TestCard[]>([]);
  const [history, setHistory] = useState<{ id: number; title: string; score: number; weak_topics: { topic: string }[] }[]>([]);
  useEffect(() => {
    void api<TestCard[]>(`/tests?lang=${lang}`).then(setRows);
    void api<typeof history>("/tests/history").then(setHistory);
  }, [lang]);
  const exams = rows.filter((row) => row.is_exam);
  const regular = rows.filter((row) => !row.is_exam);
  return (
    <div>
      <h1>{t("tests")}</h1>
      <div className="chips">{["en", "ru", "zh", "de"].map((code) => <button key={code} className={`pill${lang === code ? " on" : ""}`} onClick={() => { params.set("lang", code); setParams(params); }}>{code.toUpperCase()}</button>)}</div>
      <div className="chips section">
        <Link className="pill" to={`/practice/listen?lang=${lang}`}>{t("listen")}</Link>
        <Link className="pill" to={`/practice/write?lang=${lang}`}>{t("write")}</Link>
      </div>
      <section className="section">{regular.map((row) => <TestLink key={row.id} row={row} />)}</section>
      <h2 className="section">{t("exams")}</h2>
      <p className="muted">{t("estimate")}</p>
      {exams.map((row) => <TestLink key={row.id} row={row} />)}
      <h2 className="section">{t("history")}</h2>
      {history.map((row) => <p key={row.id}>{row.title}: {row.score}% {row.weak_topics.map((item) => item.topic).join(", ")}</p>)}
    </div>
  );
}

function TestLink({ row }: { row: TestCard }) {
  const { t } = useSession();
  return (
    <div className="lesson-row">
      <div>
        <b>{row.title}</b>
        <p className="muted">{row.kind} {row.level} · {Math.round(row.duration_sec / 60)} {t("minutes")}</p>
        {row.disclaimer && <p className="muted">{row.disclaimer}</p>}
      </div>
      {row.locked ? <span className="lock">{t("locked")}</span> : <Link className="btn soft" to={`/tests/${row.id}`}>{t("start")}</Link>}
    </div>
  );
}

function Runner({ id }: { id: number }) {
  const { t } = useSession();
  const [paper, setPaper] = useState<Start | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [left, setLeft] = useState(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const answersRef = useRef<Record<number, string>>({});
  answersRef.current = answers;

  useEffect(() => {
    let alive = true;
    let timer = 0;
    void api<Start>(`/tests/${id}/start`).then((data) => {
      if (!alive) return;
      setPaper(data);
      setLeft(data.duration_sec);
      timer = window.setInterval(() => {
        setLeft((value) => {
          if (value <= 1) {
            window.clearInterval(timer);
            void finish(data.attempt_id, data);
            return 0;
          }
          return value - 1;
        });
      }, 1000);
    });
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [id]);

  async function finish(attemptId: number, paperNow = paper) {
    if (!paperNow || outcome) return;
    const data = await api<Outcome>(`/tests/attempts/${attemptId}/submit`, {
      answers: paperNow.questions.map((question) => ({ id: question.id, answer: answersRef.current[question.id] || "" })),
    });
    setOutcome(data);
  }

  if (!paper) return <p className="muted">...</p>;
  if (outcome) {
    return (
      <article className="card">
        <h1 className={outcome.passed ? "ok" : "bad"}>{outcome.score}%</h1>
        {outcome.estimate && <p>{outcome.estimate}</p>}
        {outcome.placement_level && <p>{t("level")}: {outcome.placement_level}</p>}
        <p className="muted">{t("estimate")}</p>
        <h2>{t("weak")}</h2>
        {outcome.weak_topics.map((topic) => <p key={topic.topic}>{topic.topic}: {topic.wrong}/{topic.total}</p>)}
        {outcome.details.map((item) => <p key={item.id} className={item.correct ? "ok" : "bad"}>{item.explanation}</p>)}
        <Link className="btn" to="/tests">{t("back")}</Link>
      </article>
    );
  }
  const question = paper.questions[index];
  const mins = String(Math.floor(left / 60)).padStart(2, "0");
  const secs = String(left % 60).padStart(2, "0");
  return (
    <article className="card">
      <div className="lesson-row" style={{ border: 0 }}>
        <b>{paper.title}</b>
        <span className="timer">{mins}:{secs}</span>
      </div>
      {paper.disclaimer && <p className="muted">{paper.disclaimer}</p>}
      {question.passage && <p>{question.passage}</p>}
      {question.audio_text && <button className="btn soft" onClick={() => speak(question.audio_text || "", "en")}>{t("play")}</button>}
      <h2>{question.prompt}</h2>
      {question.type === "fill" ? (
        <input className="field" value={answers[question.id] || ""} onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })} />
      ) : (question.options || ["true", "false"]).map((option) => (
        <button key={option} className={`choice${answers[question.id] === option ? " on" : ""}`} onClick={() => setAnswers({ ...answers, [question.id]: option })}>{option}</button>
      ))}
      <div className="grid-2 section">
        <button className="btn ghost" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}>{t("back")}</button>
        {index < paper.questions.length - 1 ? <button className="btn" onClick={() => setIndex((value) => value + 1)}>{t("next")}</button> : <button className="btn" onClick={() => void finish(paper.attempt_id)}>{t("submit")}</button>}
      </div>
    </article>
  );
}

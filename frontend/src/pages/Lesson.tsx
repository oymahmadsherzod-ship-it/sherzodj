import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ApiError, api } from "../lib/api";
import { useSession } from "../lib/session";
import { speak } from "../lib/speech";

type Exercise = { id: number; type: string; prompt: string; hint: string; options: string[] | null };
type Lesson = {
  id: number;
  title: string;
  title_local: string;
  language: string;
  level: string;
  objective: string;
  grammar_rule: string;
  explanation: string;
  examples: { target: string; tg: string; ru: string }[];
  pronunciation: string;
  vocabulary: { word: string; translation_tg: string; translation_ru: string; ipa: string; example: string }[];
  practice: Exercise[];
  test: Exercise[];
};

const steps = ["objective", "rule", "examples", "pronunciation", "practice", "exam", "result"] as const;

export function LessonPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useSession();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [notes, setNotes] = useState<Record<number, { correct: boolean; explanation: string }>>({});
  const [result, setResult] = useState<{ score: number; passed: boolean; next_lesson_id: number | null; details: { id: number; correct: boolean; explanation: string }[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void api<Lesson>(`/lessons/${id}`).then(setLesson).catch((err: ApiError) => setError(err.detail));
  }, [id]);

  if (error) {
    const locked = error === "pro" || error === "premium";
    return (
      <div>
        <button className="btn ghost" onClick={() => navigate(-1)}>{t("back")}</button>
        <p className="section">{locked ? t("upgrade", { plan: error === "premium" ? "Premium AI" : "PRO" }) : error}</p>
      </div>
    );
  }
  if (!lesson) return <p className="muted">...</p>;
  const name = steps[step];

  async function checkOne(exercise: Exercise) {
    const data = await api<{ correct: boolean; explanation: string }>(`/exercises/${exercise.id}/check`, { answer: answers[exercise.id] || "" });
    setNotes((current) => ({ ...current, [exercise.id]: data }));
  }

  async function submitTest() {
    const data = await api<typeof result & object>(`/lessons/${lesson!.id}/test`, {
      answers: lesson!.test.map((item) => ({ id: item.id, answer: answers[item.id] || "" })),
    });
    setResult(data);
    setStep(6);
  }

  return (
    <div>
      <button className="btn ghost" onClick={() => navigate(-1)}>{t("back")}</button>
      <p className="muted">{lesson.language.toUpperCase()} · {lesson.level}</p>
      <h1>{lesson.title}</h1>
      <p>{lesson.title_local}</p>
      <div className="steps section">
        {steps.map((item, index) => <button key={item} className={`step${index === step ? " on" : ""}`} onClick={() => setStep(index)}>{t(item)}</button>)}
      </div>
      <section className="card section">
        {name === "objective" && <p>{lesson.objective}</p>}
        {name === "rule" && (<><h2>{lesson.grammar_rule}</h2><p>{lesson.explanation}</p></>)}
        {name === "examples" && lesson.examples.map((example) => (
          <div className="example" key={example.target}>
            <b>{example.target}</b>
            <p>{example.tg}</p>
            <p className="muted">{example.ru}</p>
            <button className="btn soft" onClick={() => speak(example.target, lesson.language)}>{t("play")}</button>
          </div>
        ))}
        {name === "pronunciation" && (
          <>
            <p>{lesson.pronunciation}</p>
            {lesson.vocabulary.map((word) => (
              <div className="example" key={word.word}>
                <b>{word.word}</b> <span className="muted">{word.ipa}</span>
                <p>{word.translation_tg} · {word.translation_ru}</p>
                <p>{word.example}</p>
                <button className="btn soft" onClick={() => speak(word.example || word.word, lesson.language)}>{t("play")}</button>
              </div>
            ))}
          </>
        )}
        {name === "practice" && lesson.practice.map((exercise) => (
          <ExerciseBox key={exercise.id} exercise={exercise} value={answers[exercise.id] || ""} onChange={(value) => setAnswers({ ...answers, [exercise.id]: value })} note={notes[exercise.id]} onCheck={() => void checkOne(exercise)} checkLabel={t("check")} />
        ))}
        {name === "exam" && (
          <>
            {lesson.test.map((exercise) => (
              <ExerciseBox key={exercise.id} exercise={exercise} value={answers[exercise.id] || ""} onChange={(value) => setAnswers({ ...answers, [exercise.id]: value })} checkLabel="" />
            ))}
            <button className="btn block section" onClick={() => void submitTest()}>{t("submit")}</button>
          </>
        )}
        {name === "result" && result && (
          <>
            <h2 className={result.passed ? "ok" : "bad"}>{result.score}% · {result.passed ? t("passed") : t("failed")}</h2>
            {result.details.map((item) => <p key={item.id} className={item.correct ? "ok" : "bad"}>{item.correct ? t("correct") : t("wrong")}. {item.explanation}</p>)}
            {result.next_lesson_id && <Link className="btn section" to={`/lesson/${result.next_lesson_id}`}>{t("next")}</Link>}
          </>
        )}
      </section>
      {step < 6 && <button className="btn block section" onClick={() => setStep((value) => Math.min(6, value + 1))}>{t("next")}</button>}
    </div>
  );
}

function ExerciseBox({ exercise, value, onChange, note, onCheck, checkLabel }: { exercise: Exercise; value: string; onChange: (value: string) => void; note?: { correct: boolean; explanation: string }; onCheck?: () => void; checkLabel: string }) {
  return (
    <div className="section">
      <p>{exercise.prompt}</p>
      {exercise.hint && <p className="muted">{exercise.hint}</p>}
      {exercise.type === "mcq" || exercise.type === "tf" ? (
        (exercise.options || ["true", "false"]).map((option) => (
          <button key={option} className={`choice${value === option ? " on" : ""}`} onClick={() => onChange(option)}>{option}</button>
        ))
      ) : <input className="field" value={value} onChange={(event) => onChange(event.target.value)} />}
      {onCheck && <button className="btn soft section" onClick={onCheck}>{checkLabel}</button>}
      {note && <p className={note.correct ? "ok" : "bad"}>{note.explanation}</p>}
    </div>
  );
}

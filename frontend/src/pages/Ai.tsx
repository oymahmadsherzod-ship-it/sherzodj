import { useState } from "react";
import { ApiError, api } from "../lib/api";
import { useSession } from "../lib/session";
import { listen, speak } from "../lib/speech";

type Message = { role: "user" | "assistant"; content: string };

export function AiPage() {
  const { t, plan } = useSession();
  const [language, setLanguage] = useState("en");
  const [level, setLevel] = useState("A1");
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");

  async function send(content = text) {
    const history = [...messages, { role: "user" as const, content }];
    setMessages(history);
    setText("");
    try {
      const data = await api<{ reply: string }>("/ai/chat", { language, level, messages: history });
      setMessages([...history, { role: "assistant", content: data.reply }]);
      speak(data.reply, language);
    } catch (err) {
      const detail = err instanceof ApiError ? err.detail : "error";
      setNotice(detail === "ai_not_configured" ? t("aiMissing") : detail);
    }
  }

  async function exercises() {
    try {
      const data = await api<{ exercises: string }>("/ai/exercises", { language, level, messages: [{ role: "user", content: text || level }] });
      setMessages((current) => [...current, { role: "assistant", content: data.exercises }]);
    } catch (err) {
      const detail = err instanceof ApiError ? err.detail : "error";
      setNotice(detail === "ai_not_configured" ? t("aiMissing") : detail);
    }
  }

  return (
    <div>
      <h1>{t("teacher")}</h1>
      <div className="chips">
        {["en", "ru", "zh", "de"].map((code) => <button key={code} className={`pill${language === code ? " on" : ""}`} onClick={() => setLanguage(code)}>{code.toUpperCase()}</button>)}
        {["A1", "A2", "B1", "B2", "C1", "C2"].map((code) => <button key={code} className={`pill${level === code ? " on" : ""}`} onClick={() => setLevel(code)}>{code}</button>)}
      </div>
      {plan?.code !== "premium" && <p className="muted section">{t("upgrade", { plan: "Premium AI" })}</p>}
      <div className="chat section">
        {messages.map((message, index) => <div key={index} className={`bubble ${message.role === "user" ? "user" : "bot"}`}>{message.content}</div>)}
      </div>
      {notice && <p className="muted">{notice}</p>}
      <div className="composer">
        <input className="field" value={text} placeholder={t("placeholder")} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void send(); }} />
        <button className="btn" onClick={() => void listen(language).then((heard) => void send(heard)).catch(() => setNotice(t("noSpeech")))}>{t("record")}</button>
        <button className="btn" onClick={() => void send()}>{t("send")}</button>
      </div>
      <button className="btn ghost section" onClick={() => void exercises()}>{t("makeExercises")}</button>
    </div>
  );
}

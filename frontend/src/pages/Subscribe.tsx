import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { useSession } from "../lib/session";

type Plan = { plan: string; period: string | null; prices: Record<string, number>; features: Record<string, unknown> };

export function SubscribePage() {
  const { t, plan, refresh } = useSession();
  const [rows, setRows] = useState<Plan[]>([]);
  const [period, setPeriod] = useState<"week" | "month" | "year">("month");
  const [note, setNote] = useState("");

  useEffect(() => { void api<Plan[]>("/billing/plans").then(setRows); }, []);

  async function pay(code: string) {
    const invoice = await api<{ invoice_link: string | null; amount: number; currency: string }>("/billing/invoice", { plan: code, period });
    const opener = window.Telegram?.WebApp?.openInvoice;
    if (!invoice.invoice_link || !opener) {
      setNote(`${t("openTg")} ${invoice.amount} ${invoice.currency}`);
      return;
    }
    opener(invoice.invoice_link, (status) => {
      if (status === "paid") void refresh();
      setNote(status);
    });
  }

  const visible = ["free", "pro", "premium"].map((code) => rows.find((row) => row.plan === code && (code === "free" || row.period === period)));
  return (
    <div>
      <h1>{t("plan")}</h1>
      <p className="muted">{plan?.code}</p>
      <div className="chips">
        {(["week", "month", "year"] as const).map((item) => <button key={item} className={`pill${period === item ? " on" : ""}`} onClick={() => setPeriod(item)}>{t(item)}</button>)}
      </div>
      <div className="plan-grid three section">
        {visible.filter(Boolean).map((item) => (
          <article className="card" key={item!.plan}>
            <h2>{item!.plan === "free" ? t("free") : item!.plan === "pro" ? "PRO" : "Premium AI"}</h2>
            <p>{item!.prices.XTR ? `${item!.prices.XTR} Stars` : t("free")}</p>
            <p className="muted">{item!.prices.TJS ? `${item!.prices.TJS} TJS` : ""}</p>
            <ul>
              {Object.entries(item!.features).map(([key, value]) => <li key={key}>{featureLabel(t, key)}: {featureValue(t, value)}</li>)}
            </ul>
            {item!.plan !== "free" && <button className="btn block" onClick={() => void pay(item!.plan)}>{t("pay")}</button>}
          </article>
        ))}
      </div>
      {note && <p className="section">{note}</p>}
    </div>
  );
}

function featureLabel(t: (key: "lessons" | "words" | "listen" | "read" | "tests" | "teacher" | "speak" | "write") => string, key: string) {
  const labels = {
    lessons: t("lessons"),
    vocab: t("words"),
    listening: t("listen"),
    reading: t("read"),
    tests: t("tests"),
    ai: t("teacher"),
    speaking_ai: t("speak"),
    writing_ai: t("write"),
  } as Record<string, string>;
  return labels[key] || key;
}

function featureValue(t: (key: "yes" | "no" | "limited" | "allAccess" | "basic") => string, value: unknown) {
  if (value === true) return t("yes");
  if (value === false) return t("no");
  if (value === "limited") return t("limited");
  if (value === "all") return t("allAccess");
  if (value === "basic") return t("basic");
  return String(value);
}

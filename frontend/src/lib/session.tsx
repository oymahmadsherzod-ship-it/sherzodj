import { ReactNode, createContext, useContext, useEffect, useMemo, useState } from "react";
import { api, setToken } from "./api";
import { Lang, translate } from "./i18n";

export type SessionUser = {
  id: number;
  first_name: string;
  last_name?: string | null;
  photo_url?: string | null;
  role: string;
  streak: number;
  xp: number;
  interface_lang: Lang;
  theme: string;
};

type Plan = { code: string; expires_at?: string | null; features: Record<string, unknown> };

type SessionValue = {
  ready: boolean;
  user: SessionUser | null;
  plan: Plan | null;
  lang: Lang;
  theme: "light" | "dark";
  t: (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) => string;
  refresh: () => Promise<void>;
  loginDev: (telegramId: number) => Promise<void>;
  loginPassword: (password: string) => Promise<void>;
  setLang: (lang: Lang) => Promise<void>;
  setTheme: (theme: "light" | "dark") => Promise<void>;
  error: string;
};

const SessionCtx = createContext<SessionValue | null>(null);

function applyChrome(lang: Lang, theme: "light" | "dark") {
  document.documentElement.lang = lang === "tg" ? "tg" : lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";
  document.documentElement.dataset.theme = theme;
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [lang, setLangState] = useState<Lang>("tg");
  const [theme, setThemeState] = useState<"light" | "dark">("light");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ user: SessionUser; plan: Plan }>("/me");
    setUser(data.user);
    setPlan(data.plan);
    const nextLang = (data.user.interface_lang || "tg") as Lang;
    const stored = data.user.theme === "dark" || data.user.theme === "light" ? data.user.theme : theme;
    setLangState(nextLang);
    setThemeState(stored);
    applyChrome(nextLang, stored);
  }

  async function loginDev(telegramId: number) {
    const data = await api<{ token: string }>("/auth/dev", { telegram_id: telegramId });
    setToken(data.token);
    localStorage.setItem("mlm-dev", String(telegramId));
    await load();
  }

  async function loginPassword(password: string) {
    const data = await api<{ token: string }>("/auth/admin", { password });
    setToken(data.token);
    await load();
  }

  useEffect(() => {
    applyChrome(lang, theme);
  }, [lang, theme]);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    tg?.ready();
    tg?.expand();
    const preferred = tg?.colorScheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setThemeState(preferred);
    applyChrome("tg", preferred);
    const run = async () => {
      try {
        if (tg?.initData) {
          const data = await api<{ token: string }>("/auth/telegram", { init_data: tg.initData });
          setToken(data.token);
          await load();
        } else if (import.meta.env.DEV) {
          await loginDev(Number(localStorage.getItem("mlm-dev") || 900002));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "auth");
      } finally {
        setReady(true);
      }
    };
    void run();
  }, []);

  async function setLang(next: Lang) {
    setLangState(next);
    applyChrome(next, theme);
    if (user) await api("/me", { interface_lang: next }, "PATCH");
  }

  async function setTheme(next: "light" | "dark") {
    setThemeState(next);
    applyChrome(lang, next);
    if (user) await api("/me", { theme: next }, "PATCH");
  }

  const value = useMemo<SessionValue>(
    () => ({
      ready,
      user,
      plan,
      lang,
      theme,
      t: (key, vars) => translate(lang, key, vars),
      refresh: load,
      loginDev,
      loginPassword,
      setLang,
      setTheme,
      error,
    }),
    [ready, user, plan, lang, theme, error],
  );

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const value = useContext(SessionCtx);
  if (!value) throw new Error("session");
  return value;
}

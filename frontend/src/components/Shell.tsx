import { BookA, House, Languages, Sparkles, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Lang } from "../lib/i18n";
import { useSession } from "../lib/session";

const tabs = [
  { to: "/", key: "home", icon: House },
  { to: "/courses", key: "courses", icon: Languages },
  { to: "/vocabulary", key: "vocab", icon: BookA },
  { to: "/ai", key: "teacher", icon: Sparkles },
  { to: "/profile", key: "profile", icon: UserRound },
] as const;

export function Shell() {
  const { t, lang, setLang, theme, setTheme, user, loginDev } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const [upgrade, setUpgrade] = useState<string | null>(null);
  const hideNav = /^\/(lesson|tests\/|admin|verify)/.test(location.pathname);

  useEffect(() => {
    const onUpgrade = (event: Event) => setUpgrade((event as CustomEvent<string>).detail || "pro");
    window.addEventListener("mlm-upgrade", onUpgrade);
    return () => window.removeEventListener("mlm-upgrade", onUpgrade);
  }, []);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="mark">M</div>
          <div>
            <small>MULTI LANGUAGE</small>
            <b>{t("brand")}</b>
          </div>
        </div>
        <div className="tools">
          <select className="seg" value={lang} onChange={(event) => void setLang(event.target.value as Lang)} aria-label={t("interface")}>
            <option value="tg">Тоҷикӣ</option>
            <option value="ru">Русский</option>
            <option value="fa">فارسی</option>
          </select>
          <button className="iconbtn" onClick={() => void setTheme(theme === "dark" ? "light" : "dark")} aria-label={t("theme")}>
            {theme === "dark" ? "☀" : "☾"}
          </button>
          {import.meta.env.DEV && user && (
            <button className="seg" onClick={() => void loginDev(user.role === "admin" ? 900002 : 900001)}>
              {user.role === "admin" ? "A" : "S"}
            </button>
          )}
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
      {user && !hideNav && (
        <nav className="tabbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink key={tab.to} to={tab.to} end={tab.to === "/"} className={({ isActive }) => `tab${isActive ? " on" : ""}`}>
                <Icon size={20} />
                {t(tab.key)}
              </NavLink>
            );
          })}
        </nav>
      )}
      {upgrade && (
        <div className="sheet" onClick={() => setUpgrade(null)}>
          <div className="card" onClick={(event) => event.stopPropagation()}>
            <h2>{upgrade === "premium" ? "Premium AI" : "PRO"}</h2>
            <p className="muted">{t("upgrade", { plan: upgrade === "premium" ? "Premium AI" : "PRO" })}</p>
            <div className="grid-2">
              <button className="btn ghost" onClick={() => setUpgrade(null)}>{t("later")}</button>
              <button className="btn" onClick={() => { setUpgrade(null); navigate("/subscribe"); }}>{t("seePlans")}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

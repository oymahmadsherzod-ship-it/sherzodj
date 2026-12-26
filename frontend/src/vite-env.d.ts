/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
}

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  colorScheme?: "light" | "dark";
  initData?: string;
  openInvoice?: (url: string, callback?: (status: string) => void) => void;
}

interface Window {
  Telegram?: { WebApp?: TelegramWebApp };
}

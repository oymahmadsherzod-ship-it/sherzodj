const codes: Record<string, string> = { en: "en-US", ru: "ru-RU", de: "de-DE", zh: "zh-CN" };

export function speak(text: string, language: string) {
  if (!window.speechSynthesis) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = codes[language] || "en-US";
  utter.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export function listen(language: string): Promise<string> {
  const AnyWindow = window as Window & { webkitSpeechRecognition?: new () => SpeechRec; SpeechRecognition?: new () => SpeechRec };
  const Ctor = AnyWindow.SpeechRecognition || AnyWindow.webkitSpeechRecognition;
  if (!Ctor) return Promise.reject(new Error("no-speech"));
  const rec = new Ctor();
  rec.lang = codes[language] || "en-US";
  rec.interimResults = false;
  return new Promise((resolve, reject) => {
    rec.onresult = (event) => resolve(event.results[0][0].transcript);
    rec.onerror = () => reject(new Error("speech"));
    rec.start();
  });
}

interface SpeechRec {
  lang: string;
  interimResults: boolean;
  onresult: (event: { results: { 0: { 0: { transcript: string } } } }) => void;
  onerror: () => void;
  start: () => void;
}

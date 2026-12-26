import asyncio
import json
import pathlib
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

import edge_tts

ROOT = pathlib.Path(__file__).resolve().parent
VOICE_FOR = {
    "af": "af-ZA-AdriNeural",
    "am": "am-ET-AmehaNeural",
    "ar": "ar-SA-HamedNeural",
    "az": "az-AZ-BabekNeural",
    "bg": "bg-BG-BorislavNeural",
    "bn": "bn-BD-PradeepNeural",
    "bs": "bs-BA-GoranNeural",
    "ca": "ca-ES-EnricNeural",
    "cs": "cs-CZ-AntoninNeural",
    "cy": "cy-GB-AledNeural",
    "da": "da-DK-JeppeNeural",
    "de": "de-DE-ChristophNeural",
    "el": "el-GR-NestorasNeural",
    "en": "en-US-GuyNeural",
    "es": "es-ES-AlvaroNeural",
    "et": "et-EE-KertNeural",
    "fa": "fa-IR-FaridNeural",
    "fi": "fi-FI-HarriNeural",
    "fil": "fil-PH-AngeloNeural",
    "tl": "fil-PH-AngeloNeural",
    "fr": "fr-FR-YvesNeural",
    "ga": "ga-IE-ColmNeural",
    "gl": "gl-ES-RoiNeural",
    "gu": "gu-IN-NiranjanNeural",
    "he": "he-IL-AvriNeural",
    "hi": "hi-IN-MadhurNeural",
    "hr": "hr-HR-SreckoNeural",
    "hu": "hu-HU-TamasNeural",
    "id": "id-ID-ArdiNeural",
    "is": "is-IS-GunnarNeural",
    "it": "it-IT-DiegoNeural",
    "ja": "ja-JP-KeitaNeural",
    "jv": "jv-ID-DimasNeural",
    "ka": "ka-GE-GiorgiNeural",
    "kk": "kk-KZ-DauletNeural",
    "km": "km-KH-PisethNeural",
    "kn": "kn-IN-GaganNeural",
    "ko": "ko-KR-InJoonNeural",
    "lo": "lo-LA-ChanthavongNeural",
    "lt": "lt-LT-LeonasNeural",
    "lv": "lv-LV-NilsNeural",
    "mk": "mk-MK-AleksandarNeural",
    "ml": "ml-IN-MidhunNeural",
    "mn": "mn-MN-BataaNeural",
    "mr": "mr-IN-ManoharNeural",
    "ms": "ms-MY-OsmanNeural",
    "mt": "mt-MT-JosephNeural",
    "my": "my-MM-ThihaNeural",
    "nb": "nb-NO-FinnNeural",
    "no": "nb-NO-FinnNeural",
    "ne": "ne-NP-SagarNeural",
    "nl": "nl-NL-MaartenNeural",
    "pl": "pl-PL-MarekNeural",
    "ps": "ps-AF-GulNawazNeural",
    "pt": "pt-PT-DuarteNeural",
    "ro": "ro-RO-EmilNeural",
    "ru": "ru-RU-DmitryNeural",
    "si": "si-LK-SameeraNeural",
    "sk": "sk-SK-LukasNeural",
    "sl": "sl-SI-RokNeural",
    "so": "so-SO-MuuseNeural",
    "sq": "sq-AL-IlirNeural",
    "sr": "sr-RS-NicholasNeural",
    "su": "su-ID-JajangNeural",
    "sv": "sv-SE-MattiasNeural",
    "sw": "sw-KE-RafikiNeural",
    "ta": "ta-IN-ValluvarNeural",
    "te": "te-IN-MohanNeural",
    "th": "th-TH-NiwatNeural",
    "tr": "tr-TR-AhmetNeural",
    "uk": "uk-UA-OstapNeural",
    "ur": "ur-PK-AsadNeural",
    "uz": "uz-UZ-SardorNeural",
    "vi": "vi-VN-NamMinhNeural",
    "zh": "zh-CN-YunxiNeural",
    "zu": "zu-ZA-ThembaNeural",
    "tg": "ru-RU-DmitryNeural",
    "ky": "ru-RU-DmitryNeural",
    "tt": "ru-RU-DmitryNeural",
    "ba": "ru-RU-DmitryNeural",
    "cv": "ru-RU-DmitryNeural",
    "ce": "ru-RU-DmitryNeural",
    "av": "ru-RU-DmitryNeural",
    "os": "ru-RU-DmitryNeural",
    "ab": "ru-RU-DmitryNeural",
    "be": "ru-RU-DmitryNeural",
    "tk": "tr-TR-AhmetNeural",
    "ug": "uz-UZ-SardorNeural",
    "ku": "tr-TR-AhmetNeural",
    "kmr": "tr-TR-AhmetNeural",
    "ckb": "ar-SA-HamedNeural",
    "prs": "fa-IR-FaridNeural",
    "yue": "zh-HK-WanLungNeural",
}


async def synthesize(text, voice):
    communicate = edge_tts.Communicate(text, voice)
    chunks = []
    async for message in communicate.stream():
        if message["type"] == "audio":
            chunks.append(message["data"])
    return b"".join(chunks)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        if parsed.path == "/tts":
            self.handle_tts(parsed)
            return
        super().do_GET()

    def handle_tts(self, parsed):
        query = urllib.parse.parse_qs(parsed.query)
        text = (query.get("text") or [""])[0].strip()
        lang = (query.get("lang") or ["en"])[0].strip().lower()
        voice = VOICE_FOR.get(lang) or VOICE_FOR.get(lang.split("-")[0])
        if not text or not voice:
            self.send_error(404, "voice unavailable")
            return
        try:
            audio = asyncio.run(synthesize(text[:400], voice))
        except Exception:
            self.send_error(502, "speech failed")
            return
        if not audio:
            self.send_error(502, "empty speech")
            return
        self.send_response(200)
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Content-Length", str(len(audio)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(audio)

    def log_message(self, format, *args):
        if self.path.startswith("/tts"):
            super().log_message(format, *args)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8765), Handler)
    print("serving on http://127.0.0.1:8765", flush=True)
    server.serve_forever()

# MULTI LANGUAGE MASTER PRO

Академияи забонҳо дар Telegram Mini App: англисӣ, русӣ, чинӣ ва олмонӣ, аз A1 то C2.

Интерфейс: тоҷикӣ, русӣ, форсӣ.

## Чӣ кор мекунад

- Дашборд: стрик, пешрафт, калимаи рӯз, вазифаи рӯз, ҷадвали ҳафта.
- Академияи алоҳида барои ҳар забон, бо модул ва дарсҳои воқеӣ.
- Дарс: мақсад, қоида, шарҳ, мисол, луғат, талаффуз, машқ, тест ва натиҷа.
- Луғат, кортҳо ва такрори фосилавӣ (SM-2).
- Шунидан, хондан, гап задан, навиштан.
- Маркази тест бо таймер, саволҳои тасодуфӣ, мавзӯъҳои заиф ва санҷиши ҷойгиркунӣ.
- Машқҳои услуби IELTS, TOEFL, CEFR, ТРКИ, HSK ва Goethe. Натиҷа танҳо тахмин аст.
- Омӯзгори AI барои чат, машқи шахсӣ, навишт ва нутқ, вақте `AI_API_KEY` гузошта шавад.
- Сертификати дохилии PDF бо QR. Ин сертификати расмии CEFR нест.
- Обунаи Free, PRO ва Premium AI. Telegram Stars ва webhook-и имзошуда барои пардохти берунӣ.
- Панели админ барои калима, баннер, аудио, обуна ва омор.

Дарсҳои тухмӣ дар база воқеӣ ҳастанд: ҳар сатҳи A1–C2 барои ҳар чор забон дарс, машқ ва имтиҳони ҷамъбастӣ дорад. Админ метавонад аз панел дарс ва калимаи нав илова кунад.

## Насб дар Windows

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m app.seed
.\.venv\Scripts\python -m uvicorn app.main:app --reload --port 8000
```

Дар равзанаи дигар:

```powershell
cd frontend
npm install
npm run dev
```

Барнома: http://localhost:5173

Дар реҷаи маҳаллӣ ду корбар ҳаст:

- донишҷӯ Нигора, тугмаи `S`, Telegram id `900002`
- админ, тугмаи `A`, Telegram id `900001`
- пароли админ аз `.env`: `ADMIN_PASSWORD`

`DEV_MODE=true` танҳо барои компютери худи шумо. Пеш аз нашр онро `false` кунед.

## Пеш аз Telegram

Дар `.env` инҳоро иваз кунед:

- `SECRET_KEY`
- `BOT_INTERNAL_SECRET`
- `PAYMENT_WEBHOOK_SECRET`
- `ADMIN_PASSWORD`
- `TELEGRAM_BOT_TOKEN`
- `WEBAPP_URL` — суроғаи HTTPS-и Mini App
- `PUBLIC_BASE_URL` — суроғаи API
- `ADMIN_TELEGRAM_IDS` — id-и шумо дар Telegram
- `AI_API_KEY` — калиди API-и мувофиқ бо OpenAI Chat Completions

Бот:

```powershell
cd backend
.\.venv\Scripts\python -m pip install -r ..\bot\requirements.txt
.\.venv\Scripts\python ..\bot\bot.py
```

Бот фармони `/start` дорад, Mini App-ро мекушояд ва пардохти Stars-ро ба API мефиристад. Сервер имзо, маблағ ва такрор нашудани `telegram_payment_charge_id`-ро месанҷад.

Барои пардохти дигар провайдер, ба `POST /api/payments/webhook` ҷисми хом бо сарлавҳаи `X-Signature` фиристед. Имзо HMAC-SHA256 аз ҳамон байтҳо бо `PAYMENT_WEBHOOK_SECRET` аст. Маблағ бояд бо нархи `TJS` дар сервер як хел бошад.

## Ҷойгиркунӣ дар интернет

Барои Neon, Railway ва Vercel дастур дар `DEPLOY.md` аст.

## PostgreSQL

```powershell
docker compose up -d db
```

Дар `.env`:

```text
DATABASE_URL=postgresql+psycopg://mlm:mlm@localhost:5432/mlm
```

Баъд боз `python -m app.seed`.

Нусхаи захиравӣ:

```powershell
cd backend
.\.venv\Scripts\python -m scripts.backup
```

Барои Postgres дар компютер бояд `pg_dump` бошад.

## Санҷиш

```powershell
cd backend
.\.venv\Scripts\python -m pytest
```

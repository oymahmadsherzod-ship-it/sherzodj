# Ҷойгиркунӣ: Neon → Railway → Vercel

Ин лоиҳа се қисм дорад:

- сайт (frontend) → **Vercel**
- сервер (backend) → **Railway**
- базаи маълумот → **Neon**

Тартиб ҳамеша ҳамин аст: аввал база, баъд сервер, баъд сайт. Файли `.env`-ро ба GitHub нафиристед.

## 1. GitHub

1. Дар [github.com](https://github.com) ворид шавед.
2. **New repository** созед. Ном, масалан: `mlm-pro`.
3. Public гузоред. README, .gitignore ва license-ро **нагузоред**.
4. Пайванди HTTPS-ро нигоҳ доред.

Дар компютер, аз ҷузвдони лоиҳа:

```powershell
cd "C:\Users\user\Desktop\омузиши забонхо"
git init
git add .
git commit -m "Prepare MLM Pro for Neon, Railway, and Vercel"
git branch -M main
git remote add origin https://github.com/ЛОГИНИ-ШУМО/mlm-pro.git
git push -u origin main
```

Агар Git пурсад, воридшавии GitHub-ро тасдиқ кунед.

## 2. Neon — база

1. [console.neon.tech](https://console.neon.tech) → **New Project**.
2. Ном: `mlm-pro`. Минтақа: наздиктарин, масалан Frankfurt.
3. **Connect** → **Connection pooling**-ро фурӯзон гузоред.
4. Сатри пайвастро нусха кунед. Он чунин аст:

```text
postgresql://USER:PASSWORD@HOST-pooler.REGION.aws.neon.tech/neondb?sslmode=require&channel_binding=require
```

Ин сатрро танҳо дар Railway мегузоред, на дар GitHub.

## 3. Railway — сервер

1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo**.
2. Репозиторияи `mlm-pro`-ро интихоб кунед.
3. Railway бояд `Dockerfile`-и решаро истифода барад.
4. **Variables** → инҳоро гузоред:

| Ном | Қимат |
|---|---|
| `DATABASE_URL` | сатри Neon |
| `SECRET_KEY` | сатри дарози тасодуфӣ |
| `DEV_MODE` | `false` |
| `ADMIN_PASSWORD` | пароли админ |
| `BOT_INTERNAL_SECRET` | сатри махфӣ |
| `PAYMENT_WEBHOOK_SECRET` | сатри махфӣ |
| `ADMIN_TELEGRAM_IDS` | id-и шумо дар Telegram |
| `WEBAPP_URL` | баъд аз Vercel: `https://....vercel.app` |
| `PUBLIC_BASE_URL` | ҳамон суроғаи Vercel |
| `CORS_ORIGINS` | ҳамон суроғаи Vercel |
| `TELEGRAM_BOT_TOKEN` | агар бот дошта бошед |
| `AI_API_KEY` | агар омӯзгори AI лозим бошад |

5. **Settings** → **Networking** → **Generate Domain**.
6. Санҷед: `https://ДОМЕН-И-RAILWAY.up.railway.app/api/health` бояд `{"ok":true,...}` диҳад.

Сервер ҳангоми оғоз ҷадвалҳоро месозад ва дарсҳоро ба Neon менависад.

## 4. Vercel — сайт

1. [vercel.com](https://vercel.com) → **Add New** → **Project**.
2. Ҳамон репозиторияро интихоб кунед.
3. **Root Directory**: `frontend`
4. Framework: Vite. Build: `npm run build`. Output: `dist`.
5. **Environment Variables**:

| Ном | Қимат |
|---|---|
| `VITE_API_URL` | `https://ДОМЕН-И-RAILWAY.up.railway.app` |

Охири суроға `/` нагузоред.

6. **Deploy**.

## 5. Пайвасти охир

Дар Railway се тағйирёбандаро бо суроғаи Vercel пур кунед:

- `WEBAPP_URL=https://....vercel.app`
- `PUBLIC_BASE_URL=https://....vercel.app`
- `CORS_ORIGINS=https://....vercel.app`

Баъд Railway-ро **Redeploy** кунед. Агар ин корро накунед, сайт менависад, ки сервер дастнорас аст.

Дар Vercel низ агар `VITE_API_URL`-ро баъд иваз кардед, аз нав **Redeploy** кунед, зеро Vite ин қиматро ҳангоми сохтан мехонад.

## Санҷиш

1. Сайти Vercel кушода шавад.
2. `https://ДОМЕН-И-RAILWAY.up.railway.app/api/health` кор кунад.
3. Дар браузер саҳифаи асосӣ бор шавад.

Дар production `DEV_MODE=false` аст, бинобар ин тугмаҳои маҳаллии `S` ва `A` кор намекунанд. Барои Telegram Mini App `WEBAPP_URL` ва `TELEGRAM_BOT_TOKEN`-ро дуруст гузоред.

## Эзоҳ

Файлҳои боршуда (`/media`) дар диски муваққатии Railway нигоҳ дошта мешаванд ва ҳангоми redeploy метавонанд нест шаванд. Барои нигоҳдории доимӣ дар Railway Volume пайваст кунед.

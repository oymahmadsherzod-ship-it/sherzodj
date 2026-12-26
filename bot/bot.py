import asyncio
import os
from pathlib import Path

import httpx
from aiogram import Bot, Dispatcher, F
from aiogram.filters import CommandStart
from aiogram.types import InlineKeyboardButton, InlineKeyboardMarkup, Message, PreCheckoutQuery, WebAppInfo


def load_env() -> None:
    path = Path(__file__).resolve().parents[1] / ".env"
    if not path.exists():
        return
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ.setdefault(key.strip(), value.strip())


load_env()
TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
WEBAPP = os.environ.get("WEBAPP_URL", "http://localhost:5173")
API = os.environ.get("PUBLIC_BASE_URL", "http://127.0.0.1:8000")
SECRET = os.environ.get("BOT_INTERNAL_SECRET", "")


async def main() -> None:
    if not TOKEN:
        raise SystemExit("TELEGRAM_BOT_TOKEN is empty")
    bot = Bot(TOKEN)
    dp = Dispatcher()

    @dp.message(CommandStart())
    async def start(message: Message) -> None:
        keyboard = InlineKeyboardMarkup(
            inline_keyboard=[[InlineKeyboardButton(text="Кушодани академия", web_app=WebAppInfo(url=WEBAPP))]]
        )
        await message.answer(
            "MULTI LANGUAGE MASTER PRO\nАнглисӣ, русӣ, чинӣ ва олмонӣ — аз A1 то C2.",
            reply_markup=keyboard,
        )

    @dp.pre_checkout_query()
    async def checkout(query: PreCheckoutQuery) -> None:
        await query.answer(ok=True)

    @dp.message(F.successful_payment)
    async def paid(message: Message) -> None:
        payment = message.successful_payment
        async with httpx.AsyncClient(timeout=20) as client:
            response = await client.post(
                f"{API.rstrip('/')}/api/payments/telegram",
                headers={"X-Bot-Secret": SECRET},
                json={
                    "telegram_payment_charge_id": payment.telegram_payment_charge_id,
                    "invoice_payload": payment.invoice_payload,
                    "total_amount": payment.total_amount,
                    "currency": payment.currency,
                },
            )
        if response.status_code == 200:
            await message.answer("Обуна фаъол шуд.")
        else:
            await message.answer("Пардохт расид, вале сервер онро тасдиқ накард. Рақами пардохтро нигоҳ доред.")

    await dp.start_polling(bot)


if __name__ == "__main__":
    asyncio.run(main())

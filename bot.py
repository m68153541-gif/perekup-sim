# -*- coding: utf-8 -*-
"""Telegram-бот «барахолка»: /start с приветствием, описанием и кнопкой PLAY (Mini App).
Токен и URL читаются из bot_config.json рядом со скриптом (в git не коммитится).
Запуск:  python bot.py
"""
import json
import os
import sys
import time
import urllib.request
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
CFG_PATH = os.path.join(HERE, "bot_config.json")

with open(CFG_PATH, "r", encoding="utf-8") as f:
    CFG = json.load(f)

TOKEN = CFG["token"]
APP_URL = CFG["webapp_url"]
API = "https://api.telegram.org/bot" + TOKEN + "/"


def call(method, **params):
    data = urllib.parse.urlencode({k: (json.dumps(v, ensure_ascii=False) if isinstance(v, (dict, list)) else v) for k, v in params.items()}).encode("utf-8")
    req = urllib.request.Request(API + method, data=data)
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return json.loads(r.read().decode("utf-8"))
    except Exception as e:
        return {"ok": False, "error": str(e)}


def setup_profile():
    call("setMyShortDescription", short_description="Симулятор перекупа телефонами: торгуйся, скупай, ремонтируй и перепродавай. Жми PLAY ▶")
    desc = (
        "🎮 «Барахолка» — игра-симулятор перекупа телефонами.\n\n"
        "Что умеет бот:\n"
        "• 🔎 Лента объявлений: 65 моделей от кнопочной Nokia до нового iPhone\n"
        "• 💬 Торг с продавцами: школьник, дед, яжемамка, бабушка, скуф, альтушка и другие — уступают по-разному\n"
        "• 📦 Инвентарь и ремонт: почини дешевле, чем скидка за поломку\n"
        "• 🏷 Продажа: покупатели пишут за 15 секунд, торгуются, лишних можно удалить\n"
        "• ⚙ Настройки: 5 языков, тёмная тема, вибрация\n\n"
        "Цель — 10 000 000 ₽ со старта в 3 500 ₽.\n"
        "Нажми кнопку PLAY ▶, чтобы открыть игру."
    )
    call("setMyDescription", description=desc)
    call("setMyCommands", commands=[
        {"command": "start", "description": "Начать игру ▶ PLAY"},
        {"command": "help", "description": "Как играть"},
    ])
    call("setChatMenuButton", menu_button={
        "type": "web_app",
        "text": "PLAY",
        "web_app": {"url": APP_URL},
    })
    call("setWebhook", url="")  # на всякий случай: работаем через polling


HELLO = (
    "👋 Привет, {name}!\n\n"
    "Это «барахолка» — симулятор перекупа телефонами прямо в Telegram.\n\n"
    "🔎 Листай объявления и торгуйся: нажми на телефон → «Написать продавцу». Продавцы разные: кто-то уступит, кто-то откажет, а кто-то дойдёт только до своего предела.\n"
    "📦 Скупай выгодно, чини и перепродавай дороже (наценка до ×1,7).\n"
    "🏆 Цель — 10 000 000 ₽. Старт — 3 500 ₽.\n\n"
    "Жми PLAY, чтобы начать 👇"
)


def send_start(chat_id, name):
    kb = {"inline_keyboard": [[{"text": "▶ PLAY", "web_app": {"url": APP_URL}}]]}
    call("sendMessage", chat_id=chat_id, text=HELLO.format(name=name or "игрок"), reply_markup=kb, disable_web_page_preview=True)


def handle_update(upd):
    msg = upd.get("message") or upd.get("edited_message")
    if not msg:
        return
    chat = msg.get("chat", {})
    chat_id = chat.get("id")
    from_user = msg.get("from", {})
    name = from_user.get("first_name") or from_user.get("username") or "игрок"
    text = (msg.get("text") or "").strip()
    if not text:
        return
    cmd = text.split()[0].split("@")[0].lower()
    if cmd == "/start":
        send_start(chat_id, name)
    elif cmd == "/help":
        call("sendMessage", chat_id=chat_id,
             text="Как играть: открой игру кнопкой PLAY внизу или командой /start.\nТоргуйся в чате, покупай, чини и продавай дороже.",)
    else:
        call("sendMessage", chat_id=chat_id,
             text="🎮 Это игра «барахолка». Нажми кнопку PLAY внизу экрана, чтобы открыть игру.")


def main():
    print("setup profile...", flush=True)
    setup_profile()
    me = call("getMe")
    print("bot:", me.get("result", {}).get("username"), flush=True)
    offset = 0
    print("polling...", flush=True)
    while True:
        res = call("getUpdates", offset=offset, timeout=30)
        if not res.get("ok"):
            time.sleep(2)
            continue
        for upd in res.get("result", []):
            offset = upd["update_id"] + 1
            try:
                handle_update(upd)
            except Exception as e:
                print("handle error:", e, flush=True)
        time.sleep(0.2)


if __name__ == "__main__":
    main()

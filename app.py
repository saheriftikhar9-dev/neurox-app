# NEUROX - Flask backend with a secure SQLite database
#  - passwords are stored HASHED (never as plain text)
#  - login is remembered with a signed session cookie
#  - game results are saved per user, and only for the logged-in user
import os
import re
import secrets
import sqlite3
import threading
import time
import webbrowser
from contextlib import closing
from datetime import datetime
from functools import wraps

from flask import Flask, request, jsonify, send_from_directory, session, redirect, abort
from werkzeug.security import generate_password_hash, check_password_hash

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "neurox.db")
KEY_FILE = os.path.join(BASE_DIR, "secret.key")
PORT = 5000

ALLOWED_FILES = (".html", ".css", ".js")
PROTECTED_PAGES = {"intro.html", "dashboard.html", "report.html"}  # need login
CATEGORIES = {"Memory", "Focus & Speed", "Logical Reasoning", "Language"}


# ---------- secret key (makes login cookies tamper-proof) ----------
def get_secret_key():
    if os.path.exists(KEY_FILE):
        with open(KEY_FILE, "r") as f:
            return f.read().strip()
    key = secrets.token_hex(32)
    with open(KEY_FILE, "w") as f:
        f.write(key)
    return key


app = Flask(__name__)
app.secret_key = get_secret_key()
app.config.update(SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Lax")


# ---------- database helpers ----------
def connect():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def run(sql, params=()):
    """INSERT / UPDATE. Always uses ? placeholders (stops SQL injection)."""
    with closing(connect()) as conn:
        with conn:
            return conn.execute(sql, params).lastrowid


def fetch(sql, params=()):
    with closing(connect()) as conn:
        return [dict(r) for r in conn.execute(sql, params).fetchall()]


def init_db():
    with closing(connect()) as conn:
        with conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS users (
                    id            INTEGER PRIMARY KEY AUTOINCREMENT,
                    name          TEXT NOT NULL,
                    email         TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    created_at    TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS results (
                    id        INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id   INTEGER NOT NULL REFERENCES users(id),
                    game      TEXT NOT NULL,
                    category  TEXT NOT NULL,
                    score     INTEGER NOT NULL,
                    accuracy  INTEGER NOT NULL,
                    played_at TEXT NOT NULL
                );
            """)


def now():
    return datetime.now().strftime("%Y-%m-%d %H:%M:%S")


# ---------- protection helpers ----------
ID_PATTERN = re.compile(r"^[A-Za-z0-9@._\-]{3,60}$")  # email or student ID
FAILS = {}  # simple brute-force protection
MAX_FAILS, LOCK_SECONDS = 5, 60


def login_required(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        if "user_id" not in session:
            return jsonify({"ok": False, "error": "Not logged in"}), 401
        return f(*args, **kwargs)
    return wrapper


@app.after_request
def no_cache(response):
    response.headers["Cache-Control"] = "no-store"
    return response


# ---------- pages ----------
@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.route("/<path:filename>")
def static_files(filename):
    if not filename.endswith(ALLOWED_FILES):
        abort(404)  # app.py, neurox.db, secret.key are never served
    if filename in PROTECTED_PAGES and "user_id" not in session:
        return redirect("/login.html")
    return send_from_directory(BASE_DIR, filename)


# ---------- API: accounts ----------
@app.route("/api/register", methods=["POST"])
def api_register():
    body = request.get_json(silent=True) or {}
    name = str(body.get("name", "")).strip()
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))

    if not (2 <= len(name) <= 40):
        return jsonify({"ok": False, "error": "Name must be 2 to 40 characters"}), 400
    if not ID_PATTERN.match(email):
        return jsonify({"ok": False, "error": "Enter a valid email or student ID"}), 400
    if not (6 <= len(password) <= 64):
        return jsonify({"ok": False, "error": "Password must be 6 to 64 characters"}), 400

    try:
        user_id = run(
            "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
            (name, email, generate_password_hash(password), now()),
        )
    except sqlite3.IntegrityError:
        return jsonify({"ok": False, "error": "This email / ID is already registered"}), 409

    session.clear()
    session["user_id"] = user_id
    return jsonify({"ok": True})


@app.route("/api/login", methods=["POST"])
def api_login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email", "")).strip().lower()
    password = str(body.get("password", ""))

    key = (email, request.remote_addr)
    info = FAILS.get(key)
    if info and info["until"] > time.time():
        return jsonify({"ok": False, "error": "Too many attempts. Wait a minute and try again."}), 429

    rows = fetch("SELECT id, password_hash FROM users WHERE email = ?", (email,))
    if rows and check_password_hash(rows[0]["password_hash"], password):
        FAILS.pop(key, None)
        session.clear()
        session["user_id"] = rows[0]["id"]
        return jsonify({"ok": True})

    info = FAILS.setdefault(key, {"count": 0, "until": 0})
    info["count"] += 1
    if info["count"] >= MAX_FAILS:
        info["until"] = time.time() + LOCK_SECONDS
        info["count"] = 0
    return jsonify({"ok": False, "error": "Wrong email/ID or password"}), 401


@app.route("/api/logout", methods=["POST"])
def api_logout():
    session.clear()
    return jsonify({"ok": True})


@app.route("/api/me")
@login_required
def api_me():
    rows = fetch("SELECT name, email FROM users WHERE id = ?", (session["user_id"],))
    if not rows:
        session.clear()
        return jsonify({"ok": False, "error": "Not logged in"}), 401
    return jsonify({"ok": True, "name": rows[0]["name"], "email": rows[0]["email"]})


# ---------- API: game results ----------
@app.route("/api/result", methods=["POST"])
@login_required
def api_result():
    body = request.get_json(silent=True) or {}
    try:
        game = str(body["game"])[:40]
        category = str(body["category"])
        score = int(body["score"])
        accuracy = int(body["accuracy"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"ok": False, "error": "Bad data"}), 400

    if category not in CATEGORIES or not (0 <= score <= 1000) or not (0 <= accuracy <= 100):
        return jsonify({"ok": False, "error": "Invalid values"}), 400

    # user id comes from the login session, never from the browser
    run(
        "INSERT INTO results (user_id, game, category, score, accuracy, played_at) VALUES (?, ?, ?, ?, ?, ?)",
        (session["user_id"], game, category, score, accuracy, now()),
    )
    return jsonify({"ok": True})


@app.route("/api/report")
@login_required
def api_report():
    row = fetch(
        "SELECT COUNT(*) AS games, COALESCE(SUM(score), 0) AS total, COALESCE(MAX(score), 0) AS best "
        "FROM results WHERE user_id = ?",
        (session["user_id"],),
    )[0]
    return jsonify({"ok": True, "games_played": row["games"], "total_score": row["total"], "best_score": row["best"]})


# ---------- start ----------
init_db()


def open_browser():
    webbrowser.open("http://127.0.0.1:%d" % PORT)


if __name__ == "__main__":
    print("NEUROX is starting... your browser will open automatically.")
    print("Keep this window open. Press CTRL+C to stop.")
    threading.Timer(1.2, open_browser).start()
    app.run(host="0.0.0.0", port=PORT, debug=False)

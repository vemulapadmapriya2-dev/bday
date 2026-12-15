# Vintage Blue 22nd Birthday Surprise Website

A full-stack, handmade-style digital scrapbook built for **25 December 2026 (00:00:00 Asia/Kolkata)** with zero external dependencies (Python 3.11+ standard library + SQLite + vanilla HTML/CSS/JS).

## Quick Start (Local)

```bash
python3 server.py
```

Then open `http://localhost:8080` in your browser.

## Default Credentials (Change Immediately in Admin Panel!)

- **Admin Panel URL:** `http://localhost:8080/#/admin`
- **Default Admin Password:** `admin2026` (or set `BIRTHDAY_ADMIN_PASSWORD` env var)
- **Default SPL Code:** `2512` (or set `BIRTHDAY_SPL_CODE` env var)

> After signing into `/#/admin`, go to **Security & Sessions** to set your real SPL code and a strong Admin password. Both are hashed with `scrypt` and stored in `data/birthday.db`.

## Environment Variables

- `PORT` — Server port (default: `8080`)
- `DB_PATH` — Path to SQLite database (default: `data/birthday.db`)
- `SESSION_SECRET` — Secret key for signing HTTP-only session cookies (auto-generated in `data/.session_secret` if omitted)
- `BIRTHDAY_ADMIN_PASSWORD` — Initial admin password on first boot
- `BIRTHDAY_SPL_CODE` — Initial SPL code on first boot

## Run Automated End-to-End Tests

```bash
python3 test_e2e.py
```

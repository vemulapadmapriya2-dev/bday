import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import db

SESSION_SECRET = os.environ.get("SESSION_SECRET", "")
if not SESSION_SECRET:
    # Persist a generated secret in data/.session_secret so restarts keep valid sessions
    secret_file = os.path.join(db.DATA_DIR, ".session_secret")
    os.makedirs(db.DATA_DIR, exist_ok=True)
    if os.path.exists(secret_file):
        with open(secret_file, "r") as f:
            SESSION_SECRET = f.read().strip()
    else:
        SESSION_SECRET = secrets.token_hex(32)
        with open(secret_file, "w") as f:
            f.write(SESSION_SECRET)

MAX_ATTEMPTS = 5
LOCKOUT_MINUTES = 15


def hash_secret(plain: str, salt: str = None):
    if salt is None:
        salt = secrets.token_hex(16)
    dk = hashlib.scrypt(
        plain.encode("utf-8"),
        salt=salt.encode("utf-8"),
        n=16384,
        r=8,
        p=1,
        dklen=32,
    )
    return dk.hex(), salt


def verify_secret(plain: str, stored_hash: str, salt: str) -> bool:
    dk, _ = hash_secret(plain, salt)
    return hmac.compare_digest(dk, stored_hash)


def ensure_default_secrets():
    conn = db.get_conn()
    now = datetime.now(timezone.utc).isoformat()
    defaults = {
        "spl_code": os.environ.get("BIRTHDAY_SPL_CODE", "2512"),
        "admin_password": os.environ.get("BIRTHDAY_ADMIN_PASSWORD", "admin2026"),
    }
    for key, val in defaults.items():
        row = conn.execute("SELECT key FROM secrets WHERE key = ?", (key,)).fetchone()
        if not row:
            h, s = hash_secret(val)
            conn.execute(
                "INSERT INTO secrets (key, hash, salt, updated_at) VALUES (?, ?, ?, ?)",
                (key, h, s, now),
            )
    conn.commit()
    conn.close()


def check_secret(key: str, plain: str) -> bool:
    conn = db.get_conn()
    row = conn.execute("SELECT hash, salt FROM secrets WHERE key = ?", (key,)).fetchone()
    conn.close()
    if not row:
        return False
    return verify_secret(plain, row["hash"], row["salt"])


def update_secret(key: str, new_plain: str):
    conn = db.get_conn()
    now = datetime.now(timezone.utc).isoformat()
    h, s = hash_secret(new_plain)
    conn.execute(
        "INSERT OR REPLACE INTO secrets (key, hash, salt, updated_at) VALUES (?, ?, ?, ?)",
        (key, h, s, now),
    )
    conn.commit()
    conn.close()


def check_rate_limit(ip: str, role: str):
    """Returns (allowed: bool, retry_after_seconds: int)."""
    key = f"{ip}:{role}"
    conn = db.get_conn()
    row = conn.execute("SELECT attempts, locked_until FROM rate_limits WHERE ip_role = ?", (key,)).fetchone()
    now = datetime.now(timezone.utc)
    if row and row["locked_until"]:
        locked_until = datetime.fromisoformat(row["locked_until"])
        if now < locked_until:
            conn.close()
            return False, int((locked_until - now).total_seconds()) + 1
        # Lockout expired -> reset
        conn.execute("DELETE FROM rate_limits WHERE ip_role = ?", (key,))
        conn.commit()
    conn.close()
    return True, 0


def record_failed_attempt(ip: str, role: str):
    key = f"{ip}:{role}"
    conn = db.get_conn()
    row = conn.execute("SELECT attempts FROM rate_limits WHERE ip_role = ?", (key,)).fetchone()
    attempts = (row["attempts"] if row else 0) + 1
    locked_until = None
    if attempts >= MAX_ATTEMPTS:
        locked_until = (datetime.now(timezone.utc) + timedelta(minutes=LOCKOUT_MINUTES)).isoformat()
    conn.execute(
        "INSERT OR REPLACE INTO rate_limits (ip_role, attempts, locked_until) VALUES (?, ?, ?)",
        (key, attempts, locked_until),
    )
    conn.commit()
    conn.close()
    return max(0, MAX_ATTEMPTS - attempts), locked_until is not None


def reset_rate_limit(ip: str, role: str):
    key = f"{ip}:{role}"
    conn = db.get_conn()
    conn.execute("DELETE FROM rate_limits WHERE ip_role = ?", (key,))
    conn.commit()
    conn.close()


def sign_token(token: str) -> str:
    sig = hmac.new(SESSION_SECRET.encode("utf-8"), token.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{token}.{sig}"


def unsign_token(signed: str):
    if not signed or "." not in signed:
        return None
    token, sig = signed.rsplit(".", 1)
    expected = hmac.new(SESSION_SECRET.encode("utf-8"), token.encode("utf-8"), hashlib.sha256).hexdigest()
    if hmac.compare_digest(sig, expected):
        return token
    return None


def create_session(role: str, days: int = 7) -> str:
    token = secrets.token_urlsafe(32)
    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=days)
    conn = db.get_conn()
    conn.execute(
        "INSERT INTO sessions (token, role, created_at, expires_at) VALUES (?, ?, ?, ?)",
        (token, role, now.isoformat(), expires.isoformat()),
    )
    conn.commit()
    conn.close()
    return sign_token(token)


def validate_session(signed: str, expected_role: str) -> bool:
    token = unsign_token(signed)
    if not token:
        return False
    conn = db.get_conn()
    row = conn.execute(
        "SELECT role, expires_at FROM sessions WHERE token = ?", (token,)
    ).fetchone()
    if not row:
        conn.close()
        return False
    if row["role"] != expected_role:
        conn.close()
        return False
    if datetime.now(timezone.utc) >= datetime.fromisoformat(row["expires_at"]):
        conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
        conn.commit()
        conn.close()
        return False
    conn.close()
    return True


def delete_session(signed: str):
    token = unsign_token(signed)
    if not token:
        return
    conn = db.get_conn()
    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()
    conn.close()


def revoke_sessions(role: str = None):
    conn = db.get_conn()
    if role:
        conn.execute("DELETE FROM sessions WHERE role = ?", (role,))
    else:
        conn.execute("DELETE FROM sessions")
    conn.commit()
    conn.close()


def count_sessions():
    conn = db.get_conn()
    now = datetime.now(timezone.utc).isoformat()
    conn.execute("DELETE FROM sessions WHERE expires_at <= ?", (now,))
    conn.commit()
    rows = conn.execute("SELECT role, COUNT(*) as c FROM sessions GROUP BY role").fetchall()
    conn.close()
    counts = {"guest": 0, "admin": 0}
    for r in rows:
        counts[r["role"]] = r["c"]
    return counts


def get_time_status(settings: dict, override_now_iso: str = None):
    tz_name = settings.get("birthday_timezone") or "Asia/Kolkata"
    try:
        tz = ZoneInfo(tz_name)
    except Exception:
        tz = ZoneInfo("Asia/Kolkata")
        tz_name = "Asia/Kolkata"

    date_str = settings.get("birthday_date") or "2026-12-25"
    time_str = settings.get("birthday_time") or "00:00:00"
    if len(time_str) == 5:
        time_str += ":00"
    try:
        target_naive = datetime.fromisoformat(f"{date_str}T{time_str}")
    except Exception:
        target_naive = datetime(2026, 12, 25, 0, 0, 0)
    target = target_naive.replace(tzinfo=tz)

    if override_now_iso:
        now = datetime.fromisoformat(override_now_iso)
        if now.tzinfo is None:
            now = now.replace(tzinfo=tz)
        else:
            now = now.astimezone(tz)
    else:
        now = datetime.now(tz)

    diff = (target - now).total_seconds()
    is_unlocked = diff <= 0
    return {
        "server_time_iso": now.isoformat(),
        "target_time_iso": target.isoformat(),
        "timezone": tz_name,
        "is_unlocked_by_time": is_unlocked,
        "seconds_remaining": max(0, int(diff)),
    }

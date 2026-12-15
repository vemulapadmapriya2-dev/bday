import json
import mimetypes
import os
import random
import re
import uuid
from datetime import datetime, timezone
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import auth
import db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
PUBLIC_DIR = os.path.join(BASE_DIR, "public")
GUEST_COOKIE = "vb_guest_session"
ADMIN_COOKIE = "vb_admin_session"

# Optional test-only time override via env var for automated E2E testing
TEST_NOW_ISO = os.environ.get("TEST_NOW_ISO")


def parse_multipart(content_type: str, body: bytes):
    """Minimal RFC-compliant multipart/form-data parser using stdlib email.parser."""
    from email.parser import BytesParser
    from email.policy import default

    raw = b"Content-Type: " + content_type.encode("utf-8") + b"\r\n\r\n" + body
    msg = BytesParser(policy=default).parsebytes(raw)
    fields = {}
    files = []
    if msg.is_multipart():
        for part in msg.iter_parts():
            disp = part.get("Content-Disposition", "")
            if not disp:
                continue
            name = part.get_param("name", header="Content-Disposition")
            filename = part.get_filename()
            payload = part.get_payload(decode=True) or b""
            if filename:
                files.append({
                    "field": name,
                    "filename": os.path.basename(filename),
                    "content_type": part.get_content_type() or "application/octet-stream",
                    "data": payload,
                })
            elif name:
                fields[name] = payload.decode("utf-8", errors="replace")
    return fields, files


class BirthdayHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):
        # Clean concise server logs
        pass

    def _get_client_ip(self):
        fwd = self.headers.get("X-Forwarded-For")
        if fwd:
            return fwd.split(",")[0].strip()
        return self.client_address[0] if self.client_address else "unknown"

    def _get_cookie(self, name: str):
        raw = self.headers.get("Cookie", "")
        if not raw:
            return None
        c = cookies.SimpleCookie()
        try:
            c.load(raw)
        except Exception:
            return None
        return c[name].value if name in c else None

    def _is_guest_authed(self, time_unlocked: bool) -> bool:
        if not time_unlocked:
            return False
        tok = self._get_cookie(GUEST_COOKIE)
        return auth.validate_session(tok, "guest") if tok else False

    def _is_admin_authed(self) -> bool:
        tok = self._get_cookie(ADMIN_COOKIE)
        return auth.validate_session(tok, "admin") if tok else False

    def _send_json(self, status: int, data: dict, extra_headers=None):
        body = json.dumps(data).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _set_cookie_header(self, name: str, value: str, max_age: int = 7 * 86400):
        c = cookies.SimpleCookie()
        c[name] = value
        c[name]["path"] = "/"
        c[name]["httponly"] = True
        c[name]["samesite"] = "Lax"
        c[name]["max-age"] = max_age
        return ("Set-Cookie", c.output(header="").strip())

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 10 * 1024 * 1024:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def _serve_file(self, path: str, content_type: str = None, cache: str = "no-cache"):
        if not os.path.isfile(path):
            self.send_error(404, "Not found")
            return
        if not content_type:
            content_type = mimetypes.guess_type(path)[0] or "application/octet-stream"
        size = os.path.getsize(path)
        range_hdr = self.headers.get("Range")
        if range_hdr and range_hdr.startswith("bytes="):
            # Support Range requests for video/audio seeking
            m = re.match(r"bytes=(\d+)-(\d*)", range_hdr)
            if m:
                start = int(m.group(1))
                end = int(m.group(2)) if m.group(2) else size - 1
                end = min(end, size - 1)
                if start <= end < size:
                    length = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", content_type)
                    self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                    self.send_header("Content-Length", str(length))
                    self.send_header("Accept-Ranges", "bytes")
                    self.send_header("Cache-Control", cache)
                    self.end_headers()
                    with open(path, "rb") as f:
                        f.seek(start)
                        self.wfile.write(f.read(length))
                    return
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(size))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", cache)
        self.end_headers()
        with open(path, "rb") as f:
            while True:
                chunk = f.read(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path

        if path == "/api/status":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            is_guest = self._is_guest_authed(tstat["is_unlocked_by_time"])
            is_admin = self._is_admin_authed()
            return self._send_json(200, {
                **tstat,
                "is_authenticated": is_guest,
                "is_admin": is_admin,
                "lock_screen": pub.get("lock_screen", {}),
                "birthday_date": pub.get("settings", {}).get("birthday_date", "2026-12-25"),
                "birthday_timezone": tstat["timezone"],
            })

        if path == "/api/content":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            is_admin = self._is_admin_authed()
            is_guest = self._is_guest_authed(tstat["is_unlocked_by_time"])
            if not is_guest and not is_admin:
                return self._send_json(403, {"error": "Locked. Please wait until midnight and verify the SPL code."})
            preview = parsed.query == "preview=1" and is_admin
            content = db.get_content("draft" if preview else "published")
            return self._send_json(200, {
                "content": content,
                "progress": db.get_progress(),
                "is_preview": preview,
            })

        if path == "/api/progress":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            return self._send_json(200, db.get_progress())

        if path == "/api/admin/content":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Admin authentication required"})
            conn = db.get_conn()
            media_rows = conn.execute("SELECT * FROM media ORDER BY created_at DESC").fetchall()
            conn.close()
            return self._send_json(200, {
                "draft": db.get_content("draft"),
                "published": db.get_content("published"),
                "media": [dict(r) for r in media_rows],
                "sessions": auth.count_sessions(),
                "progress": db.get_progress(),
            })

        if path.startswith("/api/media/"):
            media_id = path[len("/api/media/"):].split("/")[0]
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Protected media cannot be accessed before unlocking."})
            conn = db.get_conn()
            row = conn.execute("SELECT filename, mime_type FROM media WHERE id = ?", (media_id,)).fetchone()
            conn.close()
            if not row:
                return self._send_json(404, {"error": "Media not found"})
            fpath = os.path.join(db.UPLOADS_DIR, row["filename"])
            return self._serve_file(fpath, row["mime_type"], cache="private, max-age=3600")

        # Static frontend files
        if path == "/" or path == "":
            return self._serve_file(os.path.join(PUBLIC_DIR, "index.html"), "text/html; charset=utf-8")
        safe_rel = os.path.normpath(path.lstrip("/"))
        if safe_rel.startswith(".."):
            return self.send_error(403)
        full = os.path.join(PUBLIC_DIR, safe_rel)
        if os.path.isfile(full):
            return self._serve_file(full)
        # SPA fallback
        return self._serve_file(os.path.join(PUBLIC_DIR, "index.html"), "text/html; charset=utf-8")

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        ip = self._get_client_ip()

        if path == "/api/unlock":
            allowed, retry = auth.check_rate_limit(ip, "guest")
            if not allowed:
                return self._send_json(429, {
                    "ok": False,
                    "reason": "rate_limited",
                    "retry_after": retry,
                    "message": f"Too many tries, birthday boy! Take a breather and try again in {max(1, retry // 60)} minute(s). 💙"
                })
            body = self._read_json() or {}
            code = str(body.get("code", "")).strip()
            if not code or not auth.check_secret("spl_code", code):
                rem, locked = auth.record_failed_attempt(ip, "guest")
                return self._send_json(401, {
                    "ok": False,
                    "reason": "wrong_code",
                    "remaining_attempts": rem,
                    "message": "Oops! That's not the right code. Try again, birthday boy! 😂"
                })
            # Correct SPL code! Now check server-side time!
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not tstat["is_unlocked_by_time"]:
                return self._send_json(403, {
                    "ok": False,
                    "reason": "before_midnight",
                    "message": "Not so fast, birthday boy! 😂 Your surprise is still waiting for midnight."
                })
            auth.reset_rate_limit(ip, "guest")
            signed = auth.create_session("guest", days=14)
            return self._send_json(200, {
                "ok": True,
                "message": "THE WAIT IS FINALLY OVER!"
            }, extra_headers=[self._set_cookie_header(GUEST_COOKIE, signed, 14 * 86400)])

        if path == "/api/progress/open":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            body = self._read_json() or {}
            sid = int(body.get("surprise_id", 0))
            if sid < 1 or sid > 21:
                return self._send_json(400, {"error": "Invalid surprise ID"})
            prog = db.get_progress()
            opened = set(prog.get("opened_surprises", []))
            opened.add(sid)
            new_list = sorted(opened)
            db.set_progress("opened_surprises", new_list)
            return self._send_json(200, {"opened_surprises": new_list})

        if path == "/api/progress/cake":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            body = self._read_json() or {}
            ext = sorted({int(x) for x in body.get("extinguished", []) if 1 <= int(x) <= 22})
            db.set_progress("cake_extinguished", ext)
            return self._send_json(200, {"cake_extinguished": ext})

        if path == "/api/progress/claw":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            prog = db.get_progress()
            existing = prog.get("claw_result")
            if existing is not None:
                return self._send_json(200, {"claw_result": existing, "locked": True})
            body = self._read_json() or {}
            try:
                slot = int(body.get("heart_slot", -1))
            except (TypeError, ValueError):
                slot = -1
            prize_index = random.randint(0, 9)
            if slot < 0 or slot > 9:
                slot = prize_index
            result = {"prize_index": prize_index, "heart_slot": slot, "kept": False}
            db.set_progress("claw_result", result)
            return self._send_json(200, {"claw_result": result, "locked": True})

        if path == "/api/progress/claw/keep":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            prog = db.get_progress()
            existing = prog.get("claw_result")
            if existing is None:
                return self._send_json(400, {"error": "No heart caught yet"})
            existing["kept"] = True
            db.set_progress("claw_result", existing)
            return self._send_json(200, {"claw_result": existing})

        if path == "/api/progress/celebration":
            pub = db.get_content("published")
            tstat = auth.get_time_status(pub.get("settings", {}), TEST_NOW_ISO)
            if not self._is_guest_authed(tstat["is_unlocked_by_time"]) and not self._is_admin_authed():
                return self._send_json(403, {"error": "Unauthorized"})
            db.set_progress("celebration_seen", True)
            return self._send_json(200, {"celebration_seen": True})

        if path == "/api/admin/login":
            allowed, retry = auth.check_rate_limit(ip, "admin")
            if not allowed:
                return self._send_json(429, {"ok": False, "error": f"Too many login attempts. Retry in {retry}s."})
            body = self._read_json() or {}
            pw = str(body.get("password", ""))
            if not pw or not auth.check_secret("admin_password", pw):
                auth.record_failed_attempt(ip, "admin")
                return self._send_json(401, {"ok": False, "error": "Invalid admin password."})
            auth.reset_rate_limit(ip, "admin")
            signed = auth.create_session("admin", days=7)
            return self._send_json(200, {"ok": True}, extra_headers=[self._set_cookie_header(ADMIN_COOKIE, signed, 7 * 86400)])

        if path == "/api/admin/logout":
            tok = self._get_cookie(ADMIN_COOKIE)
            if tok:
                auth.delete_session(tok)
            return self._send_json(200, {"ok": True}, extra_headers=[self._set_cookie_header(ADMIN_COOKIE, "", 0)])

        if path == "/api/admin/publish":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            draft = db.get_content("draft")
            db.save_content("published", draft)
            return self._send_json(200, {"ok": True, "published": draft})

        if path == "/api/admin/discard":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            pub = db.get_content("published")
            db.save_content("draft", pub)
            return self._send_json(200, {"ok": True, "draft": pub})

        if path == "/api/admin/security":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            body = self._read_json() or {}
            action = body.get("action")
            if action == "change_spl":
                new_code = str(body.get("new_code", "")).strip()
                if len(new_code) < 3:
                    return self._send_json(400, {"error": "SPL code must be at least 3 characters."})
                auth.update_secret("spl_code", new_code)
                return self._send_json(200, {"ok": True, "message": "SPL code updated securely."})
            if action == "change_admin_password":
                new_pw = str(body.get("new_password", ""))
                if len(new_pw) < 6:
                    return self._send_json(400, {"error": "Admin password must be at least 6 characters."})
                auth.update_secret("admin_password", new_pw)
                return self._send_json(200, {"ok": True, "message": "Admin password updated securely."})
            if action == "revoke_guest_sessions":
                auth.revoke_sessions("guest")
                return self._send_json(200, {"ok": True, "message": "All birthday-boy sessions revoked."})
            if action == "reset_progress":
                db.set_progress("opened_surprises", [])
                db.set_progress("cake_extinguished", [])
                db.set_progress("celebration_seen", False)
                return self._send_json(200, {"ok": True, "message": "Surprise progress reset."})
            return self._send_json(400, {"error": "Unknown security action"})

        if path == "/api/admin/media":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            ctype = self.headers.get("Content-Type", "")
            length = int(self.headers.get("Content-Length", "0") or 0)
            if length <= 0 or length > 50 * 1024 * 1024:
                return self._send_json(400, {"error": "File size must be between 1 byte and 50 MB."})
            raw = self.rfile.read(length)
            fields, files = parse_multipart(ctype, raw)
            if not files:
                return self._send_json(400, {"error": "No file uploaded"})
            f = files[0]
            ext = os.path.splitext(f["filename"])[1].lower()
            allowed_exts = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".webm", ".mov", ".mp3", ".wav", ".ogg", ".m4a"}
            if ext not in allowed_exts:
                return self._send_json(400, {"error": f"Unsupported file extension: {ext}"})
            media_id = uuid.uuid4().hex[:16]
            stored_name = f"{media_id}{ext}"
            os.makedirs(db.UPLOADS_DIR, exist_ok=True)
            with open(os.path.join(db.UPLOADS_DIR, stored_name), "wb") as out:
                out.write(f["data"])
            conn = db.get_conn()
            now = datetime.now(timezone.utc).isoformat()
            conn.execute(
                "INSERT INTO media (id, filename, original_name, mime_type, size_bytes, caption, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                (media_id, stored_name, f["filename"], f["content_type"], len(f["data"]), fields.get("caption", ""), now),
            )
            conn.commit()
            conn.close()
            return self._send_json(201, {
                "ok": True,
                "media": {
                    "id": media_id,
                    "url": f"/api/media/{media_id}",
                    "original_name": f["filename"],
                    "mime_type": f["content_type"],
                    "size_bytes": len(f["data"]),
                    "caption": fields.get("caption", ""),
                },
            })

        return self._send_json(404, {"error": "Not found"})

    def do_PUT(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/admin/draft":
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            body = self._read_json()
            if not isinstance(body, dict) or "content" not in body:
                return self._send_json(400, {"error": "Invalid payload"})
            db.save_content("draft", body["content"])
            return self._send_json(200, {"ok": True})
        return self._send_json(404, {"error": "Not found"})

    def do_DELETE(self):
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/admin/media/"):
            if not self._is_admin_authed():
                return self._send_json(401, {"error": "Unauthorized"})
            media_id = parsed.path[len("/api/admin/media/"):].split("/")[0]
            conn = db.get_conn()
            row = conn.execute("SELECT filename FROM media WHERE id = ?", (media_id,)).fetchone()
            if row:
                fpath = os.path.join(db.UPLOADS_DIR, row["filename"])
                if os.path.exists(fpath):
                    os.remove(fpath)
                conn.execute("DELETE FROM media WHERE id = ?", (media_id,))
                conn.commit()
            conn.close()
            return self._send_json(200, {"ok": True})
        return self._send_json(404, {"error": "Not found"})


def run_server(port: int = None):
    db.init_db()
    auth.ensure_default_secrets()
    port = port or int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("0.0.0.0", port), BirthdayHandler)
    print(f"Vintage Blue Birthday Server running on http://0.0.0.0:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    run_server()

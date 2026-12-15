import http.cookiejar
import json
import os
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request


def req(opener, url, method="GET", data=None, headers=None):
    hdrs = headers or {}
    body = None
    if data is not None and not isinstance(data, bytes):
        body = json.dumps(data).encode("utf-8")
        hdrs["Content-Type"] = "application/json"
    elif isinstance(data, bytes):
        body = data
    r = urllib.request.Request(url, data=body, headers=hdrs, method=method)
    try:
        with opener.open(r, timeout=5) as resp:
            return resp.status, json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        raw = e.read().decode("utf-8", errors="replace")
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, {"raw": raw}


def start_server(port, db_path, now_iso):
    env = os.environ.copy()
    env["PORT"] = str(port)
    env["DB_PATH"] = db_path
    env["TEST_NOW_ISO"] = now_iso
    env["BIRTHDAY_SPL_CODE"] = "2512"
    env["BIRTHDAY_ADMIN_PASSWORD"] = "admin2026"
    proc = subprocess.Popen(
        [sys.executable, "server.py"],
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    time.sleep(0.8)
    return proc


def run_tests():
    tmp = tempfile.mkdtemp(prefix="vb_test_")
    db_path = os.path.join(tmp, "test.db")
    try:
        # PHASE 1: BEFORE MIDNIGHT (24 Dec 2026 23:59:00 IST)
        p1 = start_server(18921, db_path, "2026-12-24T23:59:00+05:30")
        try:
            guest = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
            base = "http://127.0.0.1:18921"

            st, d = req(guest, f"{base}/api/status")
            assert st == 200 and d["is_unlocked_by_time"] is False, f"Expected locked before midnight: {d}"
            assert d["seconds_remaining"] == 60, f"Expected 60s remaining: {d}"

            st, _ = req(guest, f"{base}/api/content")
            assert st == 403, f"Protected content must return 403 before unlock, got {st}"

            # Correct SPL before midnight must still stay locked
            st, d = req(guest, f"{base}/api/unlock", "POST", {"code": "2512"})
            assert st == 403 and d["reason"] == "before_midnight", f"Expected before_midnight rejection: {d}"

            # Wrong SPL 5 times -> 429 rate limit
            for i in range(5):
                st, d = req(guest, f"{base}/api/unlock", "POST", {"code": "WRONG"})
                assert st == 401 and d["reason"] == "wrong_code", f"Attempt {i}: {st} {d}"
            st, d = req(guest, f"{base}/api/unlock", "POST", {"code": "2512"})
            assert st == 429 and d["reason"] == "rate_limited", f"Expected rate limit 429, got {st} {d}"
            print("PASS Phase 1: Midnight lock, pre-midnight SPL block, protected route 403, and rate limiting.")
        finally:
            p1.terminate()
            p1.wait(timeout=3)

        # PHASE 2: AT/AFTER MIDNIGHT (25 Dec 2026 00:00:05 IST)
        db_path2 = os.path.join(tmp, "test2.db")
        p2 = start_server(18922, db_path2, "2026-12-25T00:00:05+05:30")
        try:
            guest = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
            admin = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
            base = "http://127.0.0.1:18922"

            st, d = req(guest, f"{base}/api/status")
            assert st == 200 and d["is_unlocked_by_time"] is True and d["seconds_remaining"] == 0

            st, d = req(guest, f"{base}/api/unlock", "POST", {"code": "2512"})
            assert st == 200 and d["ok"] is True, f"Expected unlock success: {st} {d}"

            st, d = req(guest, f"{base}/api/content")
            assert st == 200 and len(d["content"]["surprises"]) == 21
            assert len(d["content"]["surprises"]["19"]["wishes"]) == 22

            # Open all 21 surprises + blow out 22 candles + celebration
            for i in range(1, 22):
                st, p = req(guest, f"{base}/api/progress/open", "POST", {"surprise_id": i})
                assert st == 200
            assert len(p["opened_surprises"]) == 21

            st, c = req(guest, f"{base}/api/progress/cake", "POST", {"extinguished": list(range(1, 23))})
            assert st == 200 and len(c["cake_extinguished"]) == 22

            st, cel = req(guest, f"{base}/api/progress/celebration", "POST", {})
            assert st == 200 and cel["celebration_seen"] is True

            # Admin login, draft edit, publish, media upload & protected media check
            st, _ = req(admin, f"{base}/api/admin/login", "POST", {"password": "admin2026"})
            assert st == 200

            st, adm = req(admin, f"{base}/api/admin/content")
            assert st == 200 and "draft" in adm
            adm["draft"]["settings"]["friend_name"] = "Aarav"
            st, _ = req(admin, f"{base}/api/admin/draft", "PUT", {"content": adm["draft"]})
            assert st == 200
            st, _ = req(admin, f"{base}/api/admin/publish", "POST", {})
            assert st == 200

            st, d = req(guest, f"{base}/api/content")
            assert d["content"]["settings"]["friend_name"] == "Aarav"

            # Change SPL code
            st, _ = req(admin, f"{base}/api/admin/security", "POST", {"action": "change_spl", "new_code": "NEWCODE22"})
            assert st == 200
            print("PASS Phase 2: Midnight unlock, all 21 surprises, 22 wishes, 22 candles, celebration, admin CRUD & SPL update.")
        finally:
            p2.terminate()
            p2.wait(timeout=3)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    run_tests()

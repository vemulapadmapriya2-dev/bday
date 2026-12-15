(function () {
  "use strict";
  const TARGET_ISO = "2026-12-25T00:00:00+05:30";
  const TARGET_MS = Date.parse(TARGET_ISO);
  const SPL_CODE = "2512";
  const AUTH_KEY = "vb_guest_authed_2512";
  const PROG_KEY = "vb_progress_v1";

  let staticMode = null; // null = unknown, true = static host (Vercel), false = Python backend
  let cachedContent = null;
  let attempts = 0;

  function loadProgress() {
    try {
      const raw = localStorage.getItem(PROG_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          opened_surprises: Array.isArray(p.opened_surprises) ? p.opened_surprises : [],
          cake_extinguished: Array.isArray(p.cake_extinguished) ? p.cake_extinguished : [],
          celebration_seen: !!p.celebration_seen,
          claw_result: p.claw_result || null
        };
      }
    } catch (_) {}
    return { opened_surprises: [], cake_extinguished: [], celebration_seen: false, claw_result: null };
  }

  function saveProgress(p) {
    try { localStorage.setItem(PROG_KEY, JSON.stringify(p)); } catch (_) {}
  }

  async function getContent() {
    if (cachedContent) return cachedContent;
    const res = await origFetch("/content.json");
    cachedContent = await res.json();
    return cachedContent;
  }

  function jsonResp(data, status = 200) {
    return new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (url, opts = {}) {
    const u = typeof url === "string" ? url : (url && url.url) || "";
    const path = u.split("?")[0];
    if (!path.startsWith("/api/")) {
      return origFetch(url, opts);
    }

    if (staticMode === false) {
      return origFetch(url, opts);
    }

    if (staticMode === null && path === "/api/status") {
      try {
        const probe = await origFetch(url, opts);
        const ct = (probe.headers.get("content-type") || "").toLowerCase();
        if (probe.ok && ct.includes("application/json")) {
          staticMode = false;
          return probe;
        }
      } catch (_) {}
      staticMode = true;
    } else if (staticMode === null) {
      return origFetch(url, opts);
    }

    const body = opts.body && typeof opts.body === "string" ? JSON.parse(opts.body) : {};
    const nowMs = Date.now();
    const diffSec = Math.max(0, Math.floor((TARGET_MS - nowMs) / 1000));
    const isUnlockedByTime = nowMs >= TARGET_MS;
    let isAuth = false;
    try { isAuth = isUnlockedByTime && localStorage.getItem(AUTH_KEY) === "1"; } catch (_) {}

    if (path === "/api/status") {
      const content = await getContent();
      return jsonResp({
        server_time_iso: new Date(nowMs).toISOString(),
        target_time_iso: TARGET_ISO,
        timezone: "Asia/Kolkata",
        is_unlocked_by_time: isUnlockedByTime,
        seconds_remaining: diffSec,
        is_authenticated: isAuth,
        is_admin: false,
        lock_screen: content.lock_screen || {},
        birthday_date: "2026-12-25",
        birthday_timezone: "Asia/Kolkata"
      });
    }

    if (path === "/api/unlock") {
      const code = String(body.code || "").trim();
      if (code !== SPL_CODE) {
        attempts++;
        return jsonResp({
          ok: false,
          reason: "wrong_code",
          message: "Oops! That's not the right code. Try again, birthday boy! 😂"
        }, 401);
      }
      if (!isUnlockedByTime) {
        return jsonResp({
          ok: false,
          reason: "before_midnight",
          message: "Not so fast, birthday boy! 😂 Your surprise is still waiting for midnight."
        }, 403);
      }
      try { localStorage.setItem(AUTH_KEY, "1"); } catch (_) {}
      return jsonResp({ ok: true, message: "THE WAIT IS FINALLY OVER!" });
    }

    if (path === "/api/content") {
      if (!isAuth) {
        return jsonResp({ error: "Locked. Please wait until midnight and verify the SPL code." }, 403);
      }
      const content = await getContent();
      return jsonResp({ content, progress: loadProgress(), is_preview: false });
    }

    if (path === "/api/progress") {
      return jsonResp(loadProgress());
    }

    if (path === "/api/progress/open" || path === "/api/progress/surprise") {
      const p = loadProgress();
      const sid = Number(body.surprise_id || body.id);
      if (sid >= 1 && sid <= 21 && !p.opened_surprises.includes(sid)) {
        p.opened_surprises.push(sid);
        saveProgress(p);
      }
      return jsonResp({ opened_surprises: p.opened_surprises, progress: p });
    }

    if (path === "/api/progress/cake") {
      const p = loadProgress();
      if (Array.isArray(body.extinguished)) {
        p.cake_extinguished = body.extinguished;
        saveProgress(p);
      }
      return jsonResp({ cake_extinguished: p.cake_extinguished, progress: p });
    }

    if (path === "/api/progress/claw") {
      const p = loadProgress();
      if (!p.claw_result) {
        const slot = typeof body.heart_slot === "number" ? body.heart_slot : Math.floor(Math.random() * 10);
        p.claw_result = { prize_index: slot, heart_slot: slot, kept: false };
        saveProgress(p);
      }
      return jsonResp({ claw_result: p.claw_result, locked: true });
    }

    if (path === "/api/progress/claw/keep") {
      const p = loadProgress();
      if (p.claw_result) {
        p.claw_result.kept = true;
        saveProgress(p);
      }
      return jsonResp({ claw_result: p.claw_result });
    }

    if (path === "/api/progress/celebration") {
      const p = loadProgress();
      p.celebration_seen = true;
      saveProgress(p);
      return jsonResp({ celebration_seen: true });
    }

    return jsonResp({ ok: true });
  };
})();

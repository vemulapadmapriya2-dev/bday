(function () {
  "use strict";

  const appState = {
    status: null,
    content: null,
    progress: { opened_surprises: [], cake_extinguished: [], celebration_seen: false },
    countdownTimer: null,
    serverOffsetMs: 0,
    targetMs: 0,
    memeStep: "first",
    justUnlockedAtMidnight: false,
    previewMode: false,
  };

  window.VBApp = appState;

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  window.VB_esc = esc;

  function formatMultiline(str) {
    return esc(str).replace(/\n/g, "<br>");
  }
  window.VB_multiline = formatMultiline;

  function applyPlaceholders(str) {
    const s = (appState.content && appState.content.settings) || {};
    return String(str == null ? "" : str)
      .replace(/\[FRIEND_NAME\]/g, s.friend_name || "[FRIEND_NAME]")
      .replace(/\[MY_NAME\]/g, s.my_name || "[MY_NAME]")
      .replace(/\[BIRTHDAY_DATE\]/g, s.birthday_date || "2026-12-25");
  }
  window.VB_tpl = applyPlaceholders;

  function showToast(msg) {
    const c = document.getElementById("toast-container");
    if (!c) return;
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.remove(); }, 3400);
  }
  window.VB_toast = showToast;

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: opts.body && !(opts.body instanceof FormData)
        ? { "Content-Type": "application/json", ...(opts.headers || {}) }
        : (opts.headers || {}),
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  }
  window.VB_api = api;

  // Ambient Silver Sparkles & Snowflakes
  function initAmbientCanvas() {
    const canvas = document.getElementById("ambient-canvas");
    if (!canvas) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const ctx = canvas.getContext("2d");
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);
    window.addEventListener("resize", () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    });
    const stars = Array.from({ length: 56 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.9 + 0.6,
      vy: Math.random() * 0.16 + 0.04,
      vx: (Math.random() - 0.5) * 0.08,
      phase: Math.random() * Math.PI * 2,
      speed: Math.random() * 0.025 + 0.01,
      gold: Math.random() > 0.35,
    }));
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        s.y += s.vy;
        s.x += s.vx;
        s.phase += s.speed;
        if (s.y > h + 6) { s.y = -6; s.x = Math.random() * w; }
        if (s.x > w + 6) s.x = -6;
        if (s.x < -6) s.x = w + 6;
        const alpha = 0.28 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = s.gold ? `rgba(197, 164, 109, ${alpha})` : `rgba(248, 243, 232, ${alpha * 0.85})`;
        ctx.shadowBlur = s.gold ? 8 : 5;
        ctx.shadowColor = s.gold ? "rgba(197, 164, 109, 0.75)" : "rgba(248, 243, 232, 0.55)";
        ctx.fill();
        ctx.restore();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  function launchMidnightReveal() {
    const canvas = document.getElementById("midnight-confetti-canvas");
    if (!canvas) return;
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    const colors = ["#c5a46d", "#e3c78d", "#f8f3e8", "#24456e", "#6c88a6"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * w,
      y: -20 - Math.random() * h * 0.45,
      w: Math.random() * 7 + 4,
      h: Math.random() * 4 + 3,
      vy: Math.random() * 2.2 + 1.4,
      vx: (Math.random() - 0.5) * 1.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.08,
      color: colors[Math.floor(Math.random() * colors.length)],
      isStar: Math.random() > 0.72,
    }));
    let frames = 0;
    function step() {
      frames++;
      ctx.clearRect(0, 0, w, h);
      let alive = false;
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y < h + 20) alive = true;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - frames / 240);
        ctx.fillStyle = p.color;
        if (p.isStar) {
          ctx.beginPath();
          ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
          ctx.shadowBlur = 8;
          ctx.shadowColor = "#c5a46d";
          ctx.fill();
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        ctx.restore();
      }
      if (alive && frames < 240) requestAnimationFrame(step);
      else ctx.clearRect(0, 0, w, h);
    }
    step();
  }

  // Background Music Controller
  function initMusicPlayer() {
    const audio = document.getElementById("bg-audio-el");
    const btn = document.getElementById("bg-music-toggle");
    const icon = document.getElementById("bg-music-icon");
    const vol = document.getElementById("bg-music-vol");
    if (!audio || !btn || !vol) return;

    try {
      const savedVol = localStorage.getItem("vb_bg_vol");
      if (savedVol !== null) {
        vol.value = savedVol;
        audio.volume = parseFloat(savedVol);
      } else {
        audio.volume = 0.4;
      }
    } catch (_) {
      audio.volume = 0.4;
    }

    vol.addEventListener("input", () => {
      audio.volume = parseFloat(vol.value);
      try { localStorage.setItem("vb_bg_vol", vol.value); } catch (_) {}
    });

    btn.addEventListener("click", () => {
      const url = appState.content && appState.content.settings && appState.content.settings.bg_music_url;
      if (!url) {
        showToast("No background music added yet.");
        return;
      }
      if (audio.getAttribute("data-src") !== url) {
        audio.src = url;
        audio.setAttribute("data-src", url);
      }
      if (audio.paused) {
        audio.play().then(() => { icon.textContent = "❚❚"; }).catch(() => showToast("Click again to play music."));
      } else {
        audio.pause();
        icon.textContent = "▶";
      }
    });
  }

  function syncMusicMeta() {
    const widget = document.getElementById("bg-music-widget");
    const titleEl = document.getElementById("bg-music-title");
    const settings = appState.content && appState.content.settings;
    if (widget) {
      widget.classList.toggle("hidden", !(settings && settings.bg_music_url));
    }
    if (titleEl && settings) {
      titleEl.textContent = settings.bg_music_title || "24 Love BGM";
    }
    const audio = document.getElementById("bg-audio-el");
    if (audio && settings && settings.bg_music_url && audio.getAttribute("data-src") !== settings.bg_music_url) {
      audio.src = settings.bg_music_url;
      audio.setAttribute("data-src", settings.bg_music_url);
    }
  }

  function startBgMusic() {
    try {
      const audio = document.getElementById("bg-audio-el");
      const icon = document.getElementById("bg-music-icon");
      const url = appState.content && appState.content.settings && appState.content.settings.bg_music_url;
      if (!audio || !url) return;
      if (audio.getAttribute("data-src") !== url) {
        audio.src = url;
        audio.setAttribute("data-src", url);
      }
      if (audio.paused) {
        audio.play().then(() => { if (icon) icon.textContent = "❚❚"; }).catch(() => {});
      }
    } catch (_) {}
  }
  window.VB_startBgMusic = startBgMusic;

  async function refreshStatus() {
    const { ok, data } = await api("/api/status");
    if (ok) {
      appState.status = data;
      const serverNowMs = data.server_time_iso ? Date.parse(data.server_time_iso) : Number(data.server_now_ms);
      appState.serverOffsetMs = Number.isFinite(serverNowMs) ? (serverNowMs - Date.now()) : 0;
      const parsedTarget = data.target_time_iso ? Date.parse(data.target_time_iso) : Number(data.target_ms);
      appState.targetMs = Number.isFinite(parsedTarget) ? parsedTarget : Date.parse("2026-12-25T00:00:00+05:30");
    }
    return appState.status;
  }

  async function loadProtectedContent(preview = false) {
    const url = preview ? "/api/content?preview=1" : "/api/content";
    const { ok, data } = await api(url);
    if (!ok) return false;
    appState.content = data.content;
    appState.progress = data.progress || { opened_surprises: [], cake_extinguished: [], celebration_seen: false };
    appState.previewMode = !!data.is_preview;
    syncMusicMeta();
    return true;
  }
  window.VB_loadProtectedContent = loadProtectedContent;

  function updateChrome(showTopBar) {
    const topBar = document.getElementById("top-bar");
    const prevBanner = document.getElementById("preview-banner");
    if (topBar) topBar.classList.toggle("hidden", !showTopBar);
    if (prevBanner) prevBanner.classList.toggle("hidden", !(showTopBar && appState.previewMode));
  }

  // ==================== LOCK SCREEN ====================
  function renderLockScreen() {
    updateChrome(false);
    if (appState.countdownTimer) clearInterval(appState.countdownTimer);
    const root = document.getElementById("app-root");
    const ls = (appState.status && appState.status.lock_screen) || {};
    const unlockedByTime = appState.status && appState.status.is_unlocked_by_time;
    const isAuth = appState.status && appState.status.is_authenticated;

    root.innerHTML = `
      <section class="lock-wrapper">
        <div class="royal-lock-card">
          <div class="royal-corner-ornament">
            <span class="royal-stamp">25 DEC 2026<br>IST 00:00</span>
            <div class="wax-seal" style="width:52px;height:52px;font-size:1.05rem;cursor:default;border-color:#c5a46d;" aria-hidden="true">22</div>
            <span class="royal-stamp">TURNING 22<br>SPECIAL</span>
          </div>

          <div id="lock-countdown-view" class="${unlockedByTime ? "hidden" : ""}">
            <h1 class="royal-main-heading">Something Magical Awaits You...</h1>
            <div class="royal-hairline" aria-hidden="true"></div>
            <p style="text-align:center;color:var(--ink-muted);margin:0.2rem 0;font-size:1rem;">
              ${esc(ls.subheading || "Your birthday surprise is not ready to be opened just yet.")}
            </p>
            <p class="hand" style="text-align:center;font-size:1.45rem;color:var(--denim);margin:0.3rem 0 0;">
              ${esc(ls.additional_message || "Come back when the clock strikes 12.")}
            </p>

            <div class="royal-countdown-grid" role="timer" aria-live="off">
              <div class="royal-countdown-cell"><div class="royal-countdown-num" id="cd-days">00</div><div class="royal-countdown-lbl">Days</div></div>
              <div class="royal-countdown-cell"><div class="royal-countdown-num" id="cd-hours">00</div><div class="royal-countdown-lbl">Hours</div></div>
              <div class="royal-countdown-cell"><div class="royal-countdown-num" id="cd-mins">00</div><div class="royal-countdown-lbl">Minutes</div></div>
              <div class="royal-countdown-cell"><div class="royal-countdown-num" id="cd-secs">00</div><div class="royal-countdown-lbl">Seconds</div></div>
            </div>

            <div class="midnight-heart-row" aria-hidden="true">
              <span class="midnight-blue-heart">💙</span>
            </div>

            <div class="vintage-letter-card">
              <p class="vintage-letter-text">
                ${esc(ls.christmas_message || "Counting down every second until midnight so you can finally open what I made for you. 💙")}
              </p>
            </div>
          </div>

          <div id="lock-midnight-view" class="midnight-reveal-box ${unlockedByTime ? "" : "hidden"}">
            <h1 class="royal-main-heading" style="margin-bottom:0.25rem;">
              It's Midnight — Happy 22nd Birthday!
            </h1>
            <div class="royal-hairline" aria-hidden="true"></div>
            <p class="hand" style="font-size:1.6rem;color:var(--denim);margin:0.2rem 0;">Your birthday surprise is ready to open. 💙</p>
          </div>

          <div id="spl-verify-box" class="royal-spl-box ${isAuth ? "hidden" : ""}">
            <h2 class="serif" style="margin:0 0 0.25rem;font-size:1.5rem;color:#102541;">
              A Little Secret Awaits...
            </h2>
            <p style="margin:0 0 1rem;font-size:0.94rem;color:var(--ink-muted);">
              ${esc(ls.spl_text || "Enter the secret SPL code to unlock your surprise.")}
            </p>
            <form id="spl-form" style="display:flex;gap:0.6rem;flex-wrap:wrap;justify-content:center;max-width:440px;margin:0 auto;">
              <input type="password" id="spl-input" class="input-royal" style="flex:1;min-width:200px;"
                placeholder="${esc(ls.spl_placeholder || "Enter your secret code...")}" autocomplete="off" required />
              <button type="submit" class="btn-gold" id="spl-submit-btn">
                UNLOCK SURPRISE
              </button>
            </form>
            <div id="spl-feedback"></div>
          </div>

          <div id="spl-ready-box" class="royal-spl-box ${isAuth ? "" : "hidden"}">
            <h2 class="serif" style="margin:0 0 0.35rem;font-size:1.8rem;color:#102541;">The Wait Is Finally Over</h2>
            <p style="margin:0 0 1.15rem;color:var(--denim);">Your birthday surprise is ready!</p>
            <button type="button" class="btn-gold" id="open-gift-btn">OPEN MY BIRTHDAY GIFT</button>
          </div>
        </div>
      </section>
    `;

    function updateCountdown() {
      const offset = Number.isFinite(appState.serverOffsetMs) ? appState.serverOffsetMs : 0;
      const target = Number.isFinite(appState.targetMs) && appState.targetMs > 0
        ? appState.targetMs
        : Date.parse("2026-12-25T00:00:00+05:30");
      const nowMs = Date.now() + offset;
      const diff = Math.max(0, Math.floor((target - nowMs) / 1000));
      const d = Number.isFinite(diff) ? Math.floor(diff / 86400) : 0;
      const h = Number.isFinite(diff) ? Math.floor((diff % 86400) / 3600) : 0;
      const m = Number.isFinite(diff) ? Math.floor((diff % 3600) / 60) : 0;
      const s = Number.isFinite(diff) ? (diff % 60) : 0;
      const elD = document.getElementById("cd-days");
      if (elD) {
        elD.textContent = String(d).padStart(2, "0");
        document.getElementById("cd-hours").textContent = String(h).padStart(2, "0");
        document.getElementById("cd-mins").textContent = String(m).padStart(2, "0");
        document.getElementById("cd-secs").textContent = String(s).padStart(2, "0");
      }
      if (diff === 0 && appState.status && !appState.status.is_unlocked_by_time) {
        refreshStatus().then(() => {
          if (appState.status && appState.status.is_unlocked_by_time) {
            appState.justUnlockedAtMidnight = true;
            renderLockScreen();
          }
        });
      }
    }

    if (!unlockedByTime) {
      updateCountdown();
      appState.countdownTimer = setInterval(updateCountdown, 1000);
    } else {
      launchMidnightReveal();
    }

    const form = document.getElementById("spl-form");
    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const code = document.getElementById("spl-input").value.trim();
        const fb = document.getElementById("spl-feedback");
        const btn = document.getElementById("spl-submit-btn");
        btn.disabled = true;
        const { ok, data } = await api("/api/unlock", {
          method: "POST",
          body: JSON.stringify({ code }),
        });
        btn.disabled = false;
        if (!ok) {
          const cls = data.reason === "before_midnight" ? "feedback-wait" : "feedback-error";
          fb.innerHTML = `<div class="feedback-msg ${cls}">${esc(data.message || "Could not unlock.")}</div>`;
          return;
        }
        launchMidnightReveal();
        await refreshStatus();
        await loadProtectedContent();
        startBgMusic();
        document.getElementById("spl-verify-box").classList.add("hidden");
        document.getElementById("spl-ready-box").classList.remove("hidden");
      });
    }

    const openBtn = document.getElementById("open-gift-btn");
    if (openBtn) {
      openBtn.addEventListener("click", async () => {
        await loadProtectedContent();
        startBgMusic();
        navigateTo("#/invitation");
      });
    }
  }

  // ==================== BABY MEME INVITATION ====================
  function renderInvitation() {
    updateChrome(false);
    const root = document.getElementById("app-root");
    const m = (appState.content && appState.content.baby_memes) || {};
    const step = appState.memeStep || "first";

    function memeImgHtml(url, label) {
      if (url) return `<img src="${esc(url)}" alt="${esc(label)}" />`;
      return `<div class="photo-placeholder" style="min-height:200px;"><span>📷</span><span>[${esc(label)} — Replace in Admin Panel]</span></div>`;
    }

    let inner = "";
    if (step === "first") {
      inner = `
        <div class="meme-img-box polaroid">${memeImgHtml(m.first_image, "BABY MEME 1 — FUNNY")}</div>
        <h1 class="serif" style="font-size:2rem;color:var(--navy);margin:0.4rem 0;">${esc(m.first_heading)}</h1>
        <p style="color:var(--ink-muted);margin:0.25rem 0;">${esc(m.first_text)}</p>
        <p class="hand" style="font-size:1.65rem;color:var(--denim);margin:0.6rem 0 0;">${esc(m.first_question)}</p>
        <div class="meme-actions">
          <button type="button" class="btn" id="meme-yes">${esc(m.yes_label || "YES 💙")}</button>
          <button type="button" class="btn btn-secondary" id="meme-no">${esc(m.no_label || "NO 😏")}</button>
        </div>
      `;
    } else if (step === "no") {
      inner = `
        <div class="meme-img-box polaroid">${memeImgHtml(m.no_image, "BABY MEME 2 — ANGRY")}</div>
        <h1 class="serif" style="font-size:2rem;color:var(--navy);margin:0.4rem 0;">${esc(m.no_heading)}</h1>
        <p style="color:var(--ink-muted);">${esc(m.no_text)}</p>
        <div class="meme-actions">
          <button type="button" class="btn" id="meme-try-again">${esc(m.try_again_label || "TRY AGAIN")}</button>
        </div>
      `;
    } else if (step === "yes") {
      inner = `
        <div class="meme-img-box polaroid">${memeImgHtml(m.yes_image, "BABY MEME 3 — EXCITED")}</div>
        <h1 class="serif" style="font-size:2rem;color:var(--navy);margin:0.4rem 0;">${esc(m.yes_heading)}</h1>
        <p class="hand" style="font-size:1.55rem;color:var(--denim);">${esc(m.yes_text)}</p>
        <div class="meme-actions">
          <button type="button" class="btn" id="meme-excited-1">${esc(m.yes_btn1 || "YES 💙")}</button>
          <button type="button" class="btn btn-dusty" id="meme-excited-2">${esc(m.yes_btn2 || "YES, OBVIOUSLY 😂")}</button>
        </div>
      `;
    } else {
      inner = `
        <div class="meme-img-box polaroid">${memeImgHtml(m.final_image, "BABY MEME 4 — HAPPY")}</div>
        <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0.4rem 0;">${esc(m.final_heading)}</h1>
        <p style="color:var(--ink-muted);">${esc(m.final_text)}</p>
        <div class="meme-actions">
          <button type="button" class="btn" id="meme-enter">${esc(m.enter_button || "ENTER YOUR SURPRISE")}</button>
        </div>
      `;
    }

    root.innerHTML = `
      <section class="meme-card">
        <div class="paper-panel">
          <div class="washi washi-top-center"></div>
          ${inner}
        </div>
      </section>
    `;

    const bind = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener("click", fn); };
    bind("meme-yes", () => { appState.memeStep = "yes"; renderInvitation(); });
    bind("meme-no", () => { appState.memeStep = "no"; renderInvitation(); });
    bind("meme-try-again", () => { appState.memeStep = "first"; renderInvitation(); });
    bind("meme-excited-1", () => { appState.memeStep = "final"; renderInvitation(); });
    bind("meme-excited-2", () => { appState.memeStep = "final"; renderInvitation(); });
    bind("meme-enter", () => { navigateTo("#/welcome"); });
  }

  // ==================== BIRTHDAY WELCOME PAGE ====================
  function renderWelcome() {
    updateChrome(true);
    const root = document.getElementById("app-root");
    const w = (appState.content && appState.content.welcome) || {};
    const photoHtml = w.photo_url
      ? `<img src="${esc(w.photo_url)}" alt="Happy Birthday Nannu" style="width:100%;max-height:58vh;object-fit:cover;display:block;border-radius:3px;" />`
      : `<div class="photo-placeholder" style="min-height:320px;"><span>📷</span><span>Upload Nannu's photo in Admin Panel</span></div>`;

    root.innerHTML = `
      <section class="paper-panel" style="min-height:78vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:clamp(1.75rem,4vw,3.25rem) clamp(1.25rem,3vw,2.5rem);">
        <h1 class="serif" style="font-size:clamp(2rem,4.5vw,3.1rem);color:var(--navy);margin:0 0 1.5rem;line-height:1.15;">
          ${esc(applyPlaceholders(w.heading || "Happy Birthday Nannu 💙"))}
        </h1>
        <div class="polaroid" style="width:100%;max-width:400px;margin:0 auto 1.75rem;padding:12px;">
          ${photoHtml}
        </div>
        <a href="#/dashboard" class="btn">${esc(w.button_label || "THERE'S MORE WAITING FOR YOU...")}</a>
      </section>
    `;
  }

  // ==================== 21 SURPRISES DASHBOARD ====================
  const TILE_STYLES = [
    "tile-envelope", "tile-note", "tile-polaroid", "tile-stamp",
    "tile-film", "tile-tag", "tile-letter", "tile-folder"
  ];

  function renderDashboard() {
    updateChrome(true);
    const root = document.getElementById("app-root");
    const dash = (appState.content && appState.content.dashboard) || {};
    const surprises = (appState.content && appState.content.surprises) || {};
    const opened = new Set(appState.progress.opened_surprises || []);
    const count = opened.size;
    const pct = Math.round((count / 21) * 100);

    let tiles = "";
    for (let i = 1; i <= 21; i++) {
      const s = surprises[String(i)] || { id: i, label: `Surprise ${i}` };
      const styleCls = TILE_STYLES[(i - 1) % TILE_STYLES.length];
      const isOpened = opened.has(i);
      const isLast = i === 21;
      const displayTitle = `Surprise ${i}`;
      tiles += `
        <a href="#/surprise/${i}" class="surprise-tile ${styleCls}" aria-label="Surprise ${i}: ${esc(displayTitle)}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="tile-num">NO. ${String(i).padStart(2, "0")}</span>
            <span>${isOpened ? "💙" : "✉"}</span>
          </div>
          <div class="tile-title">${esc(displayTitle)}</div>
          <div class="tile-status">${isOpened ? "✓ Opened • Revisit" : "Tap to open →"}</div>
        </a>
      `;
    }

    root.innerHTML = `
      <section>
        <div class="dash-header">
          <h1>${esc(dash.heading || "21 LITTLE SURPRISES FOR YOU")}</h1>
          <p class="hand" style="font-size:1.5rem;color:var(--powder-blue);margin:0;">
            ${esc(dash.subheading || "Because one birthday wish was never going to be enough.")}
          </p>
          <p class="typewriter" style="margin:0.9rem 0 0.35rem;font-size:0.95rem;color:var(--silver-bright);">
            Surprises opened: <strong>${count} / 21</strong>
          </p>
          <div class="progress-bar-wrap" aria-label="Progress ${count} of 21 surprises opened">
            <div class="progress-bar-fill" style="width:${pct}%"></div>
          </div>
          ${count === 21 ? `<div style="margin-top:1.1rem;"><a href="#/celebration" class="btn">🎉 View Final Celebration</a></div>` : ""}
        </div>

        <div class="surprises-grid">${tiles}</div>
      </section>
    `;
  }

  // ==================== ROUTER ====================
  async function route() {
    const hash = appState.forcedHash || window.location.hash || "#/";
    if (appState.countdownTimer) {
      clearInterval(appState.countdownTimer);
      appState.countdownTimer = null;
    }

    await refreshStatus();

    const isAuth = appState.status && appState.status.is_authenticated;

    // Strict server-side lock enforcement for all protected routes
    if (!isAuth) {
      if (hash !== "#/" && hash !== "") {
        navigateTo("#/");
      }
      renderLockScreen();
      return;
    }

    if (!appState.content) {
      const ok = await loadProtectedContent(appState.previewMode);
      if (!ok) {
        renderLockScreen();
        return;
      }
    }

    if (hash === "#/" || hash === "") {
      renderLockScreen();
    } else if (hash === "#/invitation") {
      renderInvitation();
    } else if (hash === "#/welcome") {
      renderWelcome();
    } else if (hash === "#/dashboard") {
      renderDashboard();
    } else if (hash === "#/celebration") {
      if (window.VB_renderCelebration) window.VB_renderCelebration();
    } else if (hash.startsWith("#/surprise/")) {
      const id = parseInt(hash.slice("#/surprise/".length), 10);
      if (id >= 1 && id <= 21 && window.VB_renderSurprise) {
        await window.VB_renderSurprise(id);
      } else {
        navigateTo("#/dashboard");
      }
    } else {
      navigateTo("#/dashboard");
    }
  }

  function navigateTo(hash) {
    appState.forcedHash = hash;
    try {
      if (window.location.hash !== hash) {
        window.location.hash = hash;
      }
    } catch (_) {}
    route();
  }
  window.VB_navigate = navigateTo;

  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
    if (!a) return;
    e.preventDefault();
    const target = a.getAttribute("href");
    if (target) navigateTo(target);
  });

  window.VB_route = route;
  window.addEventListener("hashchange", () => {
    appState.forcedHash = window.location.hash;
    route();
  });
  window.addEventListener("DOMContentLoaded", () => {
    initAmbientCanvas();
    initMusicPlayer();
    route();
  });
})();

(function () {
  "use strict";

  function esc(s) { return window.VB_esc(s); }
  function multi(s) { return window.VB_multiline(s); }
  function tpl(s) { return window.VB_tpl(s); }

  function mediaBox(url, alt, minH = 220) {
    if (url) {
      return `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" style="width:100%;max-height:420px;object-fit:cover;border-radius:2px;" />`;
    }
    return `<div class="photo-placeholder" style="min-height:${minH}px;"><span>📷</span><span>[${esc(alt)} — Upload in Admin Panel]</span></div>`;
  }

  function surpriseNav(id) {
    const prev = id > 1 ? `<a href="#/surprise/${id - 1}" class="btn btn-secondary">← Surprise ${String(id - 1).padStart(2, "0")}</a>` : `<span></span>`;
    const next = id < 21
      ? `<a href="#/surprise/${id + 1}" class="btn">Surprise ${String(id + 1).padStart(2, "0")} →</a>`
      : `<a href="#/celebration" class="btn">🎉 Final Celebration →</a>`;
    return `
      <nav class="surprise-nav" aria-label="Surprise navigation">
        ${prev}
        <a href="#/dashboard" class="btn btn-dusty">✦ Back to 21 Surprises</a>
        ${next}
      </nav>
    `;
  }

  async function markOpened(id) {
    const st = window.VBApp;
    const opened = new Set(st.progress.opened_surprises || []);
    if (!opened.has(id)) {
      opened.add(id);
      st.progress.opened_surprises = Array.from(opened).sort((a, b) => a - b);
      await window.VB_api("/api/progress/open", {
        method: "POST",
        body: JSON.stringify({ surprise_id: id }),
      });
      if (st.progress.opened_surprises.length === 21 && !st.progress.celebration_seen) {
        window.VB_toast("🎉 You opened all 21 surprises! Visit the Final Celebration!");
      }
    }
  }

  // ==================== SURPRISE RENDERER ====================
  window.VB_renderSurprise = async function (id) {
    const st = window.VBApp;
    const s = (st.content && st.content.surprises && st.content.surprises[String(id)]) || {};
    const root = document.getElementById("app-root");
    await markOpened(id);

    const headerBadge = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem;">
        <span class="typewriter" style="font-size:0.85rem;color:var(--denim);letter-spacing:0.08em;">SURPRISE ${String(id).padStart(2, "0")} OF 21</span>
        <span class="vintage-stamp">${esc(s.stamp_text || "25 DEC • 22")}</span>
      </div>
    `;

    // 1. A Birthday Wish
    if (id === 1) {
      root.innerHTML = `
        <article class="paper-panel" style="background-color:#eaf1f8;">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.2rem;color:var(--navy);margin:0 0 1.25rem;">${esc(s.title)}</h1>
          <div class="welcome-grid">
            <div class="polaroid" style="transform:rotate(-1.5deg);">${mediaBox(s.photo_url, "SURPRISE 01 PHOTO", 260)}</div>
            <div class="paper-lined"><p class="hand" style="font-size:1.5rem;color:var(--navy);margin:0;">${multi(tpl(s.body))}</p></div>
          </div>
          ${surpriseNav(1)}
        </article>`;
      return;
    }

    // 2. Interactive 22-Candle Cake
    if (id === 2) {
      const extSet = new Set(st.progress.cake_extinguished || []);
      let candlesHtml = "";
      for (let c = 1; c <= 22; c++) {
        const isOut = extSet.has(c);
        candlesHtml += `
          <button type="button" class="candle-btn" data-candle="${c}" aria-label="Candle ${c} ${isOut ? "extinguished" : "lit"}" title="Click to blow out candle ${c}">
            <span class="smoke ${isOut ? "puff" : ""}"></span>
            <span class="flame ${isOut ? "out" : ""}"></span>
            <span class="candle-body"></span>
            <span class="candle-num">${c}</span>
          </button>`;
      }
      const remaining = 22 - extSet.size;
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-top-center"></div>
          ${headerBadge}
          <h1 class="serif" style="text-align:center;font-size:2.1rem;color:var(--navy);margin:0 0 0.4rem;">${esc(s.title)}</h1>
          <p id="candles-counter" class="typewriter" style="text-align:center;color:var(--denim);margin:0 0 1rem;">
            Candles still burning: <strong>${remaining}</strong> / 22
          </p>
          <div class="cake-stage">
            <div class="candles-rack" id="candles-rack">${candlesHtml}</div>
            <div class="cake-tiers">
              <div class="cake-tier-top"></div>
              <div class="cake-tier-bottom serif">HAPPY 22ND</div>
              <div class="cake-plate"></div>
            </div>
          </div>
          <div style="display:flex;justify-content:center;gap:0.75rem;flex-wrap:wrap;margin-top:1.25rem;">
            <button type="button" class="btn" id="mic-blow-btn">🌬️ Blow Out Candles (Mic)</button>
            <button type="button" class="btn btn-secondary" id="reset-candles-btn">🕯️ Relight All 22 Candles</button>
          </div>
          <p id="mic-status" class="typewriter" style="text-align:center;font-size:0.8rem;color:var(--ink-muted);margin-top:0.6rem;">
            Tip: Tap any individual candle to blow it out, or use your microphone!
          </p>
          <div id="cake-final-msg" class="feedback-msg feedback-success ${remaining === 0 ? "" : "hidden"}" style="text-align:center;margin-top:1.2rem;font-size:1.15rem;">
            <span class="hand" style="font-size:1.6rem;">${esc(s.final_message)}</span>
          </div>
          ${surpriseNav(2)}
        </article>`;

      async function saveCake() {
        st.progress.cake_extinguished = Array.from(extSet).sort((a, b) => a - b);
        const rem = 22 - extSet.size;
        document.getElementById("candles-counter").innerHTML = `Candles still burning: <strong>${rem}</strong> / 22`;
        document.getElementById("cake-final-msg").classList.toggle("hidden", rem !== 0);
        await window.VB_api("/api/progress/cake", {
          method: "POST",
          body: JSON.stringify({ extinguished: st.progress.cake_extinguished }),
        });
      }

      document.querySelectorAll(".candle-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const num = parseInt(btn.dataset.candle, 10);
          if (!extSet.has(num)) {
            extSet.add(num);
            btn.querySelector(".flame").classList.add("out");
            btn.querySelector(".smoke").classList.add("puff");
            saveCake();
          }
        });
      });

      document.getElementById("reset-candles-btn").addEventListener("click", () => {
        extSet.clear();
        document.querySelectorAll(".candle-btn .flame").forEach((f) => f.classList.remove("out"));
        document.querySelectorAll(".candle-btn .smoke").forEach((sm) => sm.classList.remove("puff"));
        saveCake();
      });

      document.getElementById("mic-blow-btn").addEventListener("click", async () => {
        const statusEl = document.getElementById("mic-status");
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          statusEl.textContent = "Microphone not supported in this browser — tap each candle to blow it out!";
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          statusEl.textContent = "🎙️ Listening... Blow gently into your microphone!";
          let active = true;
          const stop = () => { active = false; stream.getTracks().forEach((t) => t.stop()); ctx.close().catch(() => {}); };
          setTimeout(stop, 10000);
          function check() {
            if (!active) return;
            analyser.getByteFrequencyData(data);
            const avg = data.reduce((a, b) => a + b, 0) / data.length;
            if (avg > 45) {
              const lit = Array.from({ length: 22 }, (_, i) => i + 1).filter((n) => !extSet.has(n));
              if (lit.length > 0) {
                const batch = lit.slice(0, 4);
                batch.forEach((n) => {
                  extSet.add(n);
                  const b = document.querySelector(`.candle-btn[data-candle="${n}"]`);
                  if (b) { b.querySelector(".flame").classList.add("out"); b.querySelector(".smoke").classList.add("puff"); }
                });
                saveCake();
                if (extSet.size === 22) { statusEl.textContent = "All 22 candles blown out! 💙"; stop(); return; }
              }
            }
            requestAnimationFrame(check);
          }
          check();
        } catch (_) {
          statusEl.textContent = "Microphone permission unavailable — tap each candle individually to blow it out!";
        }
      });
      return;
    }

    // 3, 15, 20: Wax-Seal Envelope Letters
    if (id === 3 || id === 15 || id === 20) {
      const bgStyle = id === 20 ? "background-color:#efe5d0;" : (id === 15 ? "background-color:#e9f0f6;" : "");
      root.innerHTML = `
        <article class="paper-panel" style="${bgStyle}">
          <div class="washi washi-tr"></div>
          ${headerBadge}
          <h1 class="serif" style="text-align:center;font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="envelope-stage">
            <div class="sealed-envelope" id="envelope-cover">
              <p class="typewriter" style="margin:0 0 1rem;color:var(--denim);">${esc(tpl(s.envelope_label || "Click the wax seal to open this letter"))}</p>
              <button type="button" class="wax-seal" id="open-seal-btn" aria-label="Open wax seal">22</button>
              <p class="hand" style="font-size:1.25rem;margin:0.75rem 0 0;color:var(--ink-muted);">Tap to break the seal</p>
            </div>
            <div id="letter-body" class="paper-lined hidden" style="text-align:left;margin-top:1rem;">
              <p class="hand" style="font-size:1.45rem;color:var(--navy);margin:0;">${multi(tpl(s.body))}</p>
            </div>
          </div>
          ${surpriseNav(id)}
        </article>`;
      document.getElementById("open-seal-btn").addEventListener("click", () => {
        document.getElementById("envelope-cover").classList.add("hidden");
        document.getElementById("letter-body").classList.remove("hidden");
      });
      return;
    }

    // 4 & 8: Multi-Section Scrapbook Pages
    if (id === 4 || id === 8) {
      const secs = (s.sections || []).map((sec, idx) => `
        <div class="paper-lined" style="margin-bottom:1.25rem;">
          <h2 class="serif" style="margin:0 0 0.45rem;color:var(--navy);font-size:1.45rem;">${esc(sec.heading)}</h2>
          <p style="margin:0 0 0.75rem;">${multi(tpl(sec.text))}</p>
          ${sec.photo_url ? `<div class="polaroid" style="max-width:260px;">${mediaBox(sec.photo_url, sec.heading, 160)}</div>` : ""}
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 0.5rem;">${esc(s.title)}</h1>
          ${s.intro ? `<p class="hand" style="font-size:1.45rem;color:var(--denim);margin:0 0 1.25rem;">${multi(tpl(s.intro))}</p>` : ""}
          ${secs}
          ${s.closing ? `<p class="hand" style="font-size:1.45rem;color:var(--navy);text-align:center;margin:1.25rem 0 0.5rem;">${multi(tpl(s.closing))}</p>` : ""}
          ${surpriseNav(id)}
        </article>`;
      return;
    }

    // 5: Folded Promises
    if (id === 5) {
      const cards = (s.promises || []).map((p, idx) => `
        <div class="fold-card" data-idx="${idx}" tabindex="0" role="button" aria-expanded="false">
          <div class="typewriter" style="font-size:0.85rem;color:var(--denim);">✉ ${esc(p.title)}</div>
          <div class="fold-hint hand" style="font-size:1.2rem;color:var(--ink-muted);margin-top:0.4rem;">Tap to unfold promise...</div>
          <div class="fold-content hidden hand" style="font-size:1.38rem;color:var(--navy);margin-top:0.5rem;">${multi(tpl(p.text))}</div>
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tr"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 0.4rem;">${esc(s.title)}</h1>
          <div class="cards-grid">${cards}</div>
          ${s.closing_text ? `
            <div class="paper-note" style="margin-top:1.4rem;padding:1.25rem 1.4rem;background:rgba(217,229,240,0.45);border-left:3px solid var(--denim);border-radius:6px;">
              ${s.closing_title ? `<div class="serif" style="font-size:1.2rem;color:var(--navy);margin-bottom:0.5rem;">${esc(s.closing_title)}</div>` : ""}
              <div class="hand" style="font-size:1.38rem;color:var(--navy);line-height:1.65;">${multi(tpl(s.closing_text))}</div>
            </div>
          ` : ""}
          ${surpriseNav(5)}
        </article>`;
      document.querySelectorAll(".fold-card").forEach((c) => {
        const toggle = () => {
          c.classList.toggle("open");
          c.querySelector(".fold-hint").classList.toggle("hidden");
          c.querySelector(".fold-content").classList.toggle("hidden");
          c.setAttribute("aria-expanded", c.classList.contains("open"));
        };
        c.addEventListener("click", toggle);
        c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
      return;
    }

    // 6: Video Just for You
    if (id === 6) {
      const vidHtml = s.video_url
        ? `<video controls preload="metadata" ${s.thumbnail_url ? `poster="${esc(s.thumbnail_url)}"` : ""} style="width:100%;max-height:460px;background:#0e1726;border-radius:3px;"><source src="${esc(s.video_url)}" /></video>`
        : `<div class="photo-placeholder" style="min-height:280px;"><span>🎬</span><span>[UPLOAD PERSONAL VIDEO — Add video file or URL in Admin Panel]</span></div>`;
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="film-strip">${vidHtml}</div>
          <p class="hand" style="font-size:1.45rem;text-align:center;color:var(--denim);margin:1rem 0 0;">${multi(tpl(s.caption))}</p>
          ${surpriseNav(6)}
        </article>`;
      return;
    }

    // 7: Places We Should Visit (Postcards)
    if (id === 7) {
      const cards = (s.destinations || []).map((d) => `
        <div class="paper-panel" style="background:var(--ivory);padding:1.25rem;border:1.5px solid var(--dusty-blue);">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.65rem;">
            <strong class="serif" style="font-size:1.35rem;color:var(--navy);">${esc(d.name)}</strong>
            <span class="vintage-stamp">${esc(d.stamp || "AIR MAIL")}</span>
          </div>
          <div style="${d.note ? "margin-bottom:0.75rem;" : ""}">${mediaBox(d.photo_url, d.name, 165)}</div>
          ${d.note ? `<p class="hand" style="font-size:1.3rem;margin:0;color:var(--ink);">${multi(tpl(d.note))}</p>` : ""}
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="cards-grid" style="grid-template-columns:repeat(auto-fill,minmax(270px,1fr));">${cards}</div>
          ${surpriseNav(7)}
        </article>`;
      return;
    }

    // 9: Our Picture Gallery
    if (id === 9) {
      const items = (s.photos || []).map((p, i) => `
        <div class="${p.frame === "film" ? "film-strip" : "polaroid"}" style="transform:rotate(${i % 2 === 0 ? -1.2 : 1.2}deg);">
          ${mediaBox(p.url, p.caption || `Photo ${i + 1}`, 200)}
          <div class="polaroid-caption" style="${p.frame === "film" ? "color:var(--cream);" : ""}">${esc(p.caption)}</div>
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="cards-grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr));align-items:start;">${items}</div>
          ${surpriseNav(9)}
        </article>`;
      return;
    }

    // 10: A Song for You
    if (id === 10) {
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-top-center"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1.1rem;text-align:center;">${esc(s.title)}</h1>
          <div class="welcome-grid">
            <div class="polaroid">${mediaBox(s.cover_url, "SONG COVER ARTWORK", 240)}<div class="polaroid-caption">${esc(s.song_title)}</div></div>
            <div>
              <h2 class="serif" style="margin:0;font-size:1.75rem;color:var(--navy);">${esc(s.song_title)}</h2>
              <p class="typewriter" style="margin:0.2rem 0 1rem;color:var(--denim);">By ${esc(s.artist)}</p>
              ${s.youtube_id
                ? `<div style="position:relative;padding-bottom:56.25%;height:0;overflow:hidden;border-radius:4px;margin-bottom:0.75rem;border:1px solid var(--dusty-blue);"><iframe src="https://www.youtube.com/embed/${esc(s.youtube_id)}?rel=0" title="${esc(s.song_title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen style="position:absolute;top:0;left:0;width:100%;height:100%;border:0;"></iframe></div>`
                : ""}
              ${s.audio_url
                ? `<div style="margin-bottom:0.75rem;"><audio controls playsinline preload="metadata" src="${esc(s.audio_url)}" style="width:100%;" onerror="this.parentElement.style.display='none'"></audio></div>`
                : ""}
              ${s.youtube_url
                ? `<div style="margin-bottom:1rem;"><a href="${esc(s.youtube_url)}" target="_blank" rel="noopener" class="btn-small" style="display:inline-block;background:var(--navy);color:var(--cream);text-decoration:none;border-radius:4px;padding:0.4rem 0.85rem;font-size:0.85rem;">🎵 Watch / Listen on YouTube</a></div>`
                : ""}
              <div class="paper-lined"><p class="hand" style="font-size:1.4rem;margin:0;">${multi(tpl(s.message))}</p></div>
            </div>
          </div>
          ${surpriseNav(10)}
        </article>`;
      return;
    }

    // 18: 5 Star Interactive Animated Chocolate Reveal
    if (id === 18) {
      const barSpriteUrl = "/places/1000354334.jpg";
      root.innerHTML = `
        <article class="paper-panel" id="s18-stage" style="
          background:radial-gradient(circle at 50% 35%, #fffdf7 0%, #f5efe3 100%);
          border:1px solid rgba(212,175,55,0.45);
          position:relative;overflow:hidden;text-align:center;min-height:500px;padding:1.75rem 1rem;">
          <style>
            @keyframes s18FloatUp {
              0% { transform: translateY(20px) scale(0.8); opacity: 0; }
              20% { opacity: 0.75; }
              80% { opacity: 0.65; }
              100% { transform: translateY(-320px) scale(1.15); opacity: 0; }
            }
            @keyframes s18LidOpen {
              0% { transform: translateY(0) rotate(0deg); opacity: 1; }
              60% { transform: translateY(-48px) rotate(-14deg) scale(1.06); opacity: 1; }
              100% { transform: translateY(-90px) rotate(-24deg) scale(0.85); opacity: 0; }
            }
            @keyframes s18BoxGlow {
              0% { box-shadow: 0 10px 25px rgba(27,47,75,0.2); transform: scale(1); }
              50% { box-shadow: 0 0 55px rgba(246,211,101,0.95), 0 0 90px rgba(212,175,55,0.65); transform: scale(1.08); }
              100% { box-shadow: 0 0 80px rgba(246,211,101,0); transform: scale(0.92); opacity: 0; }
            }
            @keyframes s18SparkleBurst {
              0% { transform: translate(0,0) scale(0); opacity: 1; }
              70% { opacity: 1; }
              100% { transform: translate(var(--tx), var(--ty)) scale(1.2); opacity: 0; }
            }
            @keyframes s18HeartBeat {
              0%, 100% { transform: scale(1); }
              20% { transform: scale(1.22); }
              40% { transform: scale(1.05); }
              60% { transform: scale(1.26); }
              80% { transform: scale(1); }
            }
            .s18-float-layer { position:absolute; inset:0; pointer-events:none; overflow:hidden; z-index:1; }
            .s18-heart-p { position:absolute; bottom:-20px; font-size:1rem; animation:s18FloatUp linear infinite; opacity:0; }
            .s18-gift-wrap {
              position:relative; width:136px; height:116px; margin:1.2rem auto 1.4rem;
              cursor:pointer; z-index:2;
            }
            .s18-gift-base {
              position:absolute; bottom:0; left:8px; right:8px; height:84px;
              background:linear-gradient(145deg,#1b2f4b,#2c4c78);
              border:2px solid #d4af37; border-radius:6px;
              box-shadow:0 12px 28px rgba(17,31,51,0.25);
            }
            .s18-gift-base::before {
              content:''; position:absolute; left:50%; top:0; bottom:0; width:18px;
              transform:translateX(-50%);
              background:linear-gradient(90deg,#c59b27,#f9e076,#c59b27);
            }
            .s18-gift-lid {
              position:absolute; top:12px; left:0; right:0; height:28px;
              background:linear-gradient(145deg,#243f66,#1b2f4b);
              border:2px solid #d4af37; border-radius:5px; z-index:3;
              box-shadow:0 4px 10px rgba(0,0,0,0.2);
            }
            .s18-gift-lid::before {
              content:''; position:absolute; left:50%; top:0; bottom:0; width:20px;
              transform:translateX(-50%);
              background:linear-gradient(90deg,#c59b27,#f9e076,#c59b27);
            }
            .s18-gift-bow {
              position:absolute; top:-6px; left:50%; transform:translateX(-50%);
              font-size:1.75rem; z-index:4; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.25));
            }
            .s18-gift-wrap.opening .s18-gift-lid,
            .s18-gift-wrap.opening .s18-gift-bow { animation: s18LidOpen 0.85s ease-out forwards; }
            .s18-gift-wrap.opening .s18-gift-base { animation: s18BoxGlow 0.95s ease-out forwards; }
            .s18-choc-board {
              position:relative; z-index:2; max-width:820px; margin:0.3rem auto 0.8rem;
              display:flex; flex-direction:column; align-items:center; gap:14px;
            }
            .s18-word-row {
              display:flex; flex-wrap:wrap; justify-content:center; align-items:center;
              gap:18px; max-width:100%;
            }
            .s18-word {
              display:flex; align-items:center; gap:8px;
            }
            .s18-letter {
              position:relative; flex-shrink:0;
            }
            .s18-bar {
              position:absolute;
              background-size:100% 100%;
              background-repeat:no-repeat;
              filter:drop-shadow(0 3px 4px rgba(45,25,5,0.35));
              opacity:0;
              transition:transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
              pointer-events:none;
            }
            .s18-bar.settled { opacity:1; }
            .s18-big-heart {
              display:inline-block; font-size:2.4rem; line-height:1;
              opacity:0; transform:scale(0.3);
              transition:opacity 0.5s ease, transform 0.5s cubic-bezier(0.22,1,0.36,1);
            }
            .s18-big-heart.beating {
              opacity:1; transform:scale(1);
              animation:s18HeartBeat 1.3s ease-in-out infinite;
            }
            @media (max-width: 600px) {
              .s18-word-row { gap: 10px; }
              .s18-word { gap: 4px; }
            }
          </style>

          <div class="s18-float-layer" id="s18-float-layer"></div>
          <div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;margin-bottom:0.65rem;">
            ${headerBadge}
          </div>

          <!-- SCENE 1 & 2: GIFT BOX -->
          <div id="s18-scene-gift" style="position:relative;z-index:2;padding:1.25rem 0;">
            <div class="s18-gift-wrap" id="s18-gift-box">
              <div class="s18-gift-bow">🎀</div>
              <div class="s18-gift-lid"></div>
              <div class="s18-gift-base"></div>
            </div>
            <h1 class="serif" style="font-size:clamp(1.6rem,3.5vw,2.2rem);color:var(--navy);margin:0 0 1rem;">
              ${esc(s.prompt_text || "Someone has a sweet surprise for you! ❤️")}
            </h1>
            <button type="button" id="s18-open-btn" class="btn" style="font-size:1rem;padding:0.75rem 1.6rem;background:linear-gradient(135deg,#1b2f4b,#2b4a73);border-color:#d4af37;color:#f9e076;">
              ${esc(s.button_text || "Open Your Surprise 🎁")}
            </button>
          </div>

          <!-- SCENE 3 & 4: CHOCOLATE REVEAL -->
          <div id="s18-scene-reveal" class="hidden" style="position:relative;z-index:2;padding:0.25rem 0;">
            <div class="s18-choc-board" id="s18-choc-board"></div>
            <div id="s18-final-msg" class="hidden" style="margin-top:0.85rem;animation:pageFadeIn 0.7s ease-out;">
              <h2 class="serif" style="font-size:clamp(1.75rem,4vw,2.35rem);color:var(--navy);margin:0 0 0.7rem;">
                ${esc(s.final_message || "I Love You, Bangaram! ❤️")}
              </h2>
              <button type="button" id="s18-replay-btn" class="btn-small" style="background:var(--navy);color:#f9e076;border:1px solid #d4af37;padding:0.45rem 1rem;cursor:pointer;">
                Replay Surprise ↻
              </button>
            </div>
          </div>

          <div style="position:relative;z-index:2;">${surpriseNav(18)}</div>
        </article>`;

      const floatLayer = document.getElementById("s18-float-layer");
      function spawnFloatingHearts(count, includeSparkles) {
        floatLayer.innerHTML = "";
        for (let i = 0; i < count; i++) {
          const sp = document.createElement("span");
          sp.className = "s18-heart-p";
          sp.textContent = includeSparkles && i % 3 === 0 ? "✨" : (i % 2 === 0 ? "❤️" : "💛");
          sp.style.left = `${Math.random() * 94 + 3}%`;
          sp.style.animationDuration = `${4 + Math.random() * 4}s`;
          sp.style.animationDelay = `${Math.random() * 4}s`;
          sp.style.fontSize = `${0.75 + Math.random() * 0.65}rem`;
          floatLayer.appendChild(sp);
        }
      }
      spawnFloatingHearts(14, false);

      // Stroke definitions matching the reference 5 Star photo layout
      const STROKES = {
        I: [[0.5,0.08,0.5,0.92]],
        L: [[0.22,0.1,0.22,0.9],[0.22,0.9,0.85,0.9]],
        O: [[0.28,0.12,0.72,0.12],[0.82,0.22,0.82,0.78],[0.28,0.88,0.72,0.88],[0.18,0.22,0.18,0.78]],
        V: [[0.18,0.1,0.5,0.9],[0.82,0.1,0.5,0.9]],
        E: [[0.22,0.1,0.22,0.9],[0.22,0.12,0.82,0.12],[0.22,0.5,0.72,0.5],[0.22,0.88,0.82,0.88]],
        Y: [[0.18,0.1,0.5,0.5],[0.82,0.1,0.5,0.5],[0.5,0.5,0.5,0.92]],
        U: [[0.2,0.1,0.2,0.8],[0.25,0.88,0.75,0.88],[0.8,0.1,0.8,0.8]],
        B: [[0.2,0.1,0.2,0.9],[0.2,0.12,0.7,0.12],[0.75,0.18,0.75,0.44],[0.2,0.5,0.7,0.5],[0.78,0.56,0.78,0.84],[0.2,0.88,0.72,0.88]],
        A: [[0.5,0.1,0.15,0.9],[0.5,0.1,0.85,0.9],[0.28,0.62,0.72,0.62]],
        N: [[0.2,0.1,0.2,0.9],[0.2,0.1,0.8,0.9],[0.8,0.1,0.8,0.9]],
        G: [[0.26,0.12,0.76,0.12],[0.2,0.2,0.2,0.8],[0.26,0.88,0.76,0.88],[0.8,0.52,0.8,0.82],[0.52,0.52,0.8,0.52]],
        R: [[0.2,0.1,0.2,0.9],[0.2,0.12,0.7,0.12],[0.76,0.18,0.76,0.44],[0.2,0.5,0.7,0.5],[0.46,0.52,0.82,0.9]],
        M: [[0.14,0.1,0.14,0.9],[0.14,0.1,0.5,0.56],[0.86,0.1,0.5,0.56],[0.86,0.1,0.86,0.9]],
        HEART: [[0.5,0.34,0.2,0.14],[0.5,0.34,0.8,0.14],[0.12,0.34,0.5,0.88],[0.88,0.34,0.5,0.88]],
      };

      const board = document.getElementById("s18-choc-board");
      let timers = [];

      function addLetter(parent, ch, lw, lh, barW, barH, allBars) {
        const letterEl = document.createElement("div");
        letterEl.className = "s18-letter";
        letterEl.style.width = `${lw}px`;
        letterEl.style.height = `${lh}px`;
        const strokes = STROKES[ch] || [];
        strokes.forEach(([x1, y1, x2, y2]) => {
          const dx = (x2 - x1) * lw;
          const dy = (y2 - y1) * lh;
          const len = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);
          const count = Math.max(1, Math.round(len / (barW * 0.88)));
          for (let k = 0; k < count; k++) {
            const t = (k + 0.5) / count;
            const cx = x1 * lw + dx * t;
            const cy = y1 * lh + dy * t;
            const bar = document.createElement("div");
            bar.className = "s18-bar";
            bar.style.backgroundImage = `url("${barSpriteUrl}")`;
            bar.style.width = `${barW}px`;
            bar.style.height = `${barH}px`;
            bar.style.left = `${cx - barW / 2}px`;
            bar.style.top = `${cy - barH / 2}px`;
            const rx = (Math.random() - 0.5) * 90;
            const ry = -60 - Math.random() * 60;
            const rRot = angle + (Math.random() - 0.5) * 70;
            bar.dataset.targetRot = angle.toFixed(1);
            bar.style.transform = `translate(${rx}px, ${ry}px) rotate(${rRot}deg) scale(0.5)`;
            letterEl.appendChild(bar);
            allBars.push(bar);
          }
        });
        parent.appendChild(letterEl);
      }

      function buildChocolateBoard() {
        board.innerHTML = "";
        const isMobile = window.innerWidth < 640;
        const lw = isMobile ? 30 : 48;
        const lh = isMobile ? 42 : 66;
        const barW = isMobile ? 22 : 34;
        const barH = isMobile ? 11 : 17;

        const allBars = [];

        // Row 1: I
        const r1 = document.createElement("div");
        r1.className = "s18-word-row";
        addLetter(r1, "I", lw, lh, barW, barH, allBars);
        board.appendChild(r1);

        // Row 2: LOVE
        const r2 = document.createElement("div");
        r2.className = "s18-word-row";
        const wLove = document.createElement("div");
        wLove.className = "s18-word";
        for (const ch of "LOVE") addLetter(wLove, ch, lw, lh, barW, barH, allBars);
        r2.appendChild(wLove);
        board.appendChild(r2);

        // Row 3: YOU
        const r3 = document.createElement("div");
        r3.className = "s18-word-row";
        const wYou = document.createElement("div");
        wYou.className = "s18-word";
        for (const ch of "YOU") addLetter(wYou, ch, lw, lh, barW, barH, allBars);
        r3.appendChild(wYou);
        board.appendChild(r3);

        // Row 4: BANGARAM
        const r4 = document.createElement("div");
        r4.className = "s18-word-row";
        const wBang = document.createElement("div");
        wBang.className = "s18-word";
        const bLw = isMobile ? 26 : 42;
        const bLh = isMobile ? 38 : 60;
        const bBarW = isMobile ? 20 : 30;
        const bBarH = isMobile ? 10 : 15;
        for (const ch of "BANGARAM") addLetter(wBang, ch, bLw, bLh, bBarW, bBarH, allBars);
        r4.appendChild(wBang);
        board.appendChild(r4);

        // Row 5: Chocolate Heart + Beating Red Heart
        const r5 = document.createElement("div");
        r5.className = "s18-word-row";
        r5.style.gap = "20px";
        addLetter(r5, "HEART", isMobile ? 54 : 76, isMobile ? 48 : 68, isMobile ? 24 : 36, isMobile ? 12 : 18, allBars);
        const heart = document.createElement("span");
        heart.id = "s18-beating-heart";
        heart.className = "s18-big-heart";
        heart.textContent = "❤️";
        r5.appendChild(heart);
        board.appendChild(r5);

        return allBars;
      }

      function startSequence() {
        timers.forEach(clearTimeout);
        timers = [];
        const giftScene = document.getElementById("s18-scene-gift");
        const giftBox = document.getElementById("s18-gift-box");
        const revealScene = document.getElementById("s18-scene-reveal");
        const finalMsg = document.getElementById("s18-final-msg");
        const openBtn = document.getElementById("s18-open-btn");

        openBtn.disabled = true;
        giftBox.classList.add("opening");

        for (let i = 0; i < 18; i++) {
          const sp = document.createElement("span");
          sp.textContent = "✨";
          sp.style.cssText = `position:absolute;left:50%;top:42%;font-size:1.1rem;pointer-events:none;z-index:5;`;
          const ang = (Math.PI * 2 * i) / 18;
          const dist = 70 + Math.random() * 80;
          sp.style.setProperty("--tx", `${Math.cos(ang) * dist}px`);
          sp.style.setProperty("--ty", `${Math.sin(ang) * dist}px`);
          sp.style.animation = "s18SparkleBurst 0.9s ease-out forwards";
          giftScene.appendChild(sp);
          timers.push(setTimeout(() => sp.remove(), 950));
        }

        timers.push(setTimeout(() => {
          giftScene.classList.add("hidden");
          revealScene.classList.remove("hidden");
          finalMsg.classList.add("hidden");
          spawnFloatingHearts(20, true);
          const bars = buildChocolateBoard();
          const stepMs = Math.max(18, Math.min(36, Math.floor(2800 / Math.max(1, bars.length))));
          bars.forEach((bar, idx) => {
            timers.push(setTimeout(() => {
              bar.classList.add("settled");
              bar.style.transform = `translate(0px, 0px) rotate(${bar.dataset.targetRot}deg) scale(1)`;
            }, idx * stepMs));
          });
          timers.push(setTimeout(() => {
            const heart = document.getElementById("s18-beating-heart");
            if (heart) heart.classList.add("beating");
            finalMsg.classList.remove("hidden");
          }, bars.length * stepMs + 450));
        }, 900));
      }

      document.getElementById("s18-open-btn").addEventListener("click", startSequence);
      document.getElementById("s18-gift-box").addEventListener("click", startSequence);
      document.getElementById("s18-replay-btn").addEventListener("click", () => {
        timers.forEach(clearTimeout);
        const giftScene = document.getElementById("s18-scene-gift");
        const giftBox = document.getElementById("s18-gift-box");
        const revealScene = document.getElementById("s18-scene-reveal");
        const openBtn = document.getElementById("s18-open-btn");
        revealScene.classList.add("hidden");
        giftScene.classList.remove("hidden");
        giftBox.classList.remove("opening");
        openBtn.disabled = false;
        spawnFloatingHearts(14, false);
      });
      return;
    }

    // 11 & 17: Photo + Story Memory Pages
    if (id === 11 || id === 17) {
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          ${s.photo_url ? `<div class="polaroid" style="width:100%;max-width:480px;display:block;margin:0 auto 1.4rem;">
            ${mediaBox(s.photo_url, s.title, 250)}
            <div class="polaroid-caption">${esc(s.date_label || s.date || s.caption || "Kept forever 💙")}</div>
          </div>` : ""}
          <div class="paper-lined">
            <p class="hand" style="font-size:1.45rem;color:var(--navy);margin:0;">${multi(tpl(s.story || s.body))}</p>
            ${s.favourite_moment ? `<p class="typewriter" style="margin-top:1rem;color:var(--denim);"><strong>Favourite Moment:</strong> ${esc(s.favourite_moment)}</p>` : ""}
          </div>
          ${surpriseNav(id)}
        </article>`;
      return;
    }

    // 12: Our Timeline
    if (id === 12) {
      const items = (s.events || []).map((ev) => `
        <div class="timeline-item">
          <span class="vintage-stamp" style="margin-bottom:0.5rem;">${esc(ev.date)}</span>
          <h2 class="serif" style="margin:0.3rem 0;color:var(--navy);">${esc(ev.title)}</h2>
          ${ev.caption ? `<p style="margin:0.2rem 0 0.6rem;font-style:italic;color:var(--denim);">${esc(ev.caption)}</p>` : ""}
          ${ev.photo_url ? `<div class="polaroid" style="max-width:250px;margin-bottom:0.6rem;">${mediaBox(ev.photo_url, ev.title, 150)}</div>` : ""}
          ${ev.note ? `<p class="hand" style="font-size:1.35rem;margin:0;">${multi(tpl(ev.note))}</p>` : ""}
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 0.5rem;">${esc(s.title)}</h1>
          <div class="timeline-list">${items}</div>
          ${s.closing_note ? `<p class="hand" style="font-size:1.55rem;text-align:center;color:var(--denim);margin:1.5rem 0 0.25rem;">${esc(s.closing_note)}</p>` : ""}
          ${surpriseNav(12)}
        </article>`;
      return;
    }

    // 16: CATCH MY LOVE - Interactive Blue Claw Machine
    if (id === 16) {
      const DEFAULT_PRIZES = [
        { title: "Heart 1 – Your Wish Is My Command", message: "Ask me anything you want, and I'll do it for you. Today, one wish of yours is my command!" },
        { title: "Heart 2 – Dare Me!", message: "Give me one dare, and I'll do it. Don't give me an easy one! Let's see what you've got." },
        { title: "Heart 3 – Our Future Destination", message: "Tell me one place you've always wanted to explore with me. Let's add it to our future travel plans!" },
        { title: "Heart 4 – Your Long-Time Wish", message: "You can ask me for ONE thing you've wanted from me for a long time. This is your chance!" },
        { title: "Heart 5 – A Memory From Our Past", message: "Choose any date from our past. We'll share our favourite memory from that day and relive that little moment together." },
        { title: "Heart 6 – Sing a Song for Me", message: "Choose any song you want, and I'll sing it for you. No excuses, no backing out! 😜" },
        { title: "Heart 7 – A Meal Made With Love", message: "Tell me your favourite food, and I'll cook it with my own hands and serve it to you when we meet. (Except non-veg! 😜)" },
        { title: "Heart 8 – Your Honest Feelings", message: "Tell me everything you've felt about me from the beginning until now. I want to hear your heart, honestly and without holding back." },
        { title: "Heart 9 – One Promise From Me", message: "Tell me one thing you want me to promise you, and I'll give you my word if I can genuinely keep it." },
        { title: "Heart 10 – THE GOLDEN TICKET", message: "Congratulations! You've unlocked the Golden Ticket. This one is different from all the others. Your actual surprise is waiting for the day we meet. Keep this ticket safe until then! ❤️", is_golden: true }
      ];
      const prizes = (s.prizes && s.prizes.length === 10) ? s.prizes : DEFAULT_PRIZES;

      const HEART_SLOTS = [
        { name: "Red", c1: "#ff6b6b", c2: "#d62828", x: 24, y: 74, delay: 0.0 },
        { name: "Pink", c1: "#ff9ebb", c2: "#ff4d8d", x: 36, y: 78, delay: 0.4 },
        { name: "Lavender", c1: "#d8bbff", c2: "#9d4edd", x: 46, y: 78, delay: 0.8 },
        { name: "Purple", c1: "#b185db", c2: "#6930c3", x: 60, y: 79, delay: 1.2 },
        { name: "Peach", c1: "#ffc4a3", c2: "#ff8c61", x: 72, y: 74, delay: 0.2 },
        { name: "Turquoise", c1: "#72efdd", c2: "#1b998b", x: 84, y: 78, delay: 0.6 },
        { name: "Gold", c1: "#ffe66d", c2: "#e09f1f", x: 30, y: 86, delay: 1.0 },
        { name: "Baby Blue", c1: "#a9def9", c2: "#3a86ff", x: 50, y: 63, delay: 1.4 },
        { name: "Coral", c1: "#ff9b85", c2: "#ee6055", x: 52, y: 87, delay: 0.3 },
        { name: "Rose", c1: "#ff758f", c2: "#c9184a", x: 76, y: 86, delay: 0.9 }
      ];

      const STORAGE_KEY = "vb_claw_result_v1";
      let savedResult = (window.VBApp && window.VBApp.progress && window.VBApp.progress.claw_result) || null;
      if (!savedResult) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (raw) savedResult = JSON.parse(raw);
        } catch (_) {}
      }

      root.innerHTML = `
        <article class="claw-shell" id="claw-shell">
          <style>
            @keyframes clawFloat {
              0%, 100% { transform: translate(-50%, -50%) translateY(0px) rotate(-2deg); }
              50% { transform: translate(-50%, -50%) translateY(-6px) rotate(2deg); }
            }
            @keyframes clawSparkle {
              0%, 100% { opacity: 0.2; transform: scale(0.7); }
              50% { opacity: 0.95; transform: scale(1.2); }
            }
            @keyframes clawTicketGlow {
              0%, 100% { box-shadow: 0 0 22px rgba(246, 201, 69, 0.55), inset 0 0 18px rgba(255, 244, 180, 0.45); }
              50% { box-shadow: 0 0 42px rgba(246, 201, 69, 0.95), inset 0 0 28px rgba(255, 244, 180, 0.75); }
            }
            @keyframes clawPopIn {
              0% { opacity: 0; transform: scale(0.84) translateY(14px); }
              100% { opacity: 1; transform: scale(1) translateY(0); }
            }
            .claw-shell {
              background: linear-gradient(165deg, #eaf5ff 0%, #cce6ff 45%, #b3d9ff 100%);
              border: 2px solid #ffffff;
              border-radius: 22px;
              box-shadow: 0 18px 42px rgba(17, 45, 78, 0.24), inset 0 0 30px rgba(255,255,255,0.7);
              padding: 1.5rem 1rem 2rem;
              position: relative;
              overflow: hidden;
              text-align: center;
              color: #102a43;
            }
            .claw-shell.golden-mode {
              background: linear-gradient(165deg, #fff8dc 0%, #fce8a6 48%, #f6d365 100%);
              border-color: #f6c945;
              box-shadow: 0 18px 50px rgba(212, 175, 55, 0.45);
            }
            .claw-stars { position:absolute; inset:0; pointer-events:none; overflow:hidden; }
            .claw-star-dot {
              position:absolute; color:#ffffff; font-size:0.85rem;
              animation: clawSparkle 2.8s ease-in-out infinite;
            }
            .claw-header { position:relative; z-index:2; max-width:540px; margin:0 auto 1rem; }
            .claw-title {
              font-family: var(--font-serif);
              font-size: clamp(1.75rem, 4.5vw, 2.5rem);
              font-weight: 700;
              color: #0f2942;
              margin: 0.4rem 0 0.35rem;
              text-shadow: 0 2px 10px rgba(255,255,255,0.9);
            }
            .claw-sub {
              font-size: 0.96rem;
              color: #24476b;
              margin: 0 auto 0.9rem;
              line-height: 1.5;
            }
            .claw-start-btn {
              background: linear-gradient(135deg, #2b7de9 0%, #174ea6 100%);
              color: #ffffff;
              border: 2px solid #d9efff;
              border-radius: 999px;
              padding: 0.78rem 2.2rem;
              font-family: var(--font-type);
              font-size: 1.05rem;
              letter-spacing: 0.08em;
              cursor: pointer;
              box-shadow: 0 0 22px rgba(43, 125, 233, 0.55), 0 8px 18px rgba(15, 41, 66, 0.25);
              transition: transform 0.2s, box-shadow 0.2s;
            }
            .claw-start-btn:hover:not(:disabled) {
              transform: translateY(-2px) scale(1.03);
              box-shadow: 0 0 30px rgba(72, 169, 255, 0.85), 0 10px 22px rgba(15, 41, 66, 0.3);
            }
            .claw-start-btn:disabled { opacity: 0.55; cursor: not-allowed; }
            .claw-tagline {
              font-family: var(--font-hand);
              font-size: 1.25rem;
              color: #1d4e89;
              margin: 0.6rem 0 0;
            }
            .claw-machine {
              position: relative; z-index: 2;
              max-width: 440px;
              margin: 1rem auto 0;
              background: linear-gradient(180deg, #ffffff 0%, #d8ecff 100%);
              border: 4px solid #7cc6fe;
              border-radius: 22px 22px 18px 18px;
              padding: 12px 12px 16px;
              box-shadow: 0 0 26px rgba(96, 182, 255, 0.55), 0 16px 34px rgba(16, 42, 67, 0.26);
            }
            .claw-shell.golden-mode .claw-machine {
              border-color: #f6c945;
              box-shadow: 0 0 36px rgba(246, 201, 69, 0.85), 0 16px 34px rgba(120, 85, 10, 0.3);
            }
            .claw-marquee {
              background: linear-gradient(90deg, #1b4965, #2b7de9, #1b4965);
              color: #ffffff;
              border-radius: 12px;
              padding: 0.45rem 0.75rem;
              font-family: var(--font-type);
              font-size: 0.88rem;
              letter-spacing: 0.1em;
              border: 2px solid #bde0fe;
              box-shadow: 0 0 14px rgba(124, 198, 254, 0.65);
              margin-bottom: 10px;
            }
            .claw-shell.golden-mode .claw-marquee {
              background: linear-gradient(90deg, #9a6d08, #f6c945, #9a6d08);
              color: #2b1d00;
              border-color: #fff3b0;
            }
            .claw-cabinet {
              position: relative;
              height: 310px;
              background: linear-gradient(180deg, rgba(224,242,254,0.88) 0%, rgba(186,225,255,0.72) 70%, rgba(144,205,244,0.82) 100%);
              border: 3px solid #90cdf4;
              border-radius: 14px;
              overflow: hidden;
              box-shadow: inset 0 0 28px rgba(255,255,255,0.8), inset 0 -18px 28px rgba(27, 73, 101, 0.14);
            }
            .claw-cabinet::after {
              content: '';
              position: absolute;
              inset: 0;
              background: linear-gradient(120deg, rgba(255,255,255,0.42) 0%, rgba(255,255,255,0.06) 36%, transparent 55%, rgba(255,255,255,0.18) 100%);
              pointer-events: none;
              z-index: 8;
            }
            .claw-rail {
              position: absolute;
              top: 12px; left: 10px; right: 10px; height: 8px;
              background: linear-gradient(180deg, #e2e8f0, #94a3b8);
              border-radius: 999px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.2);
              z-index: 4;
            }
            .claw-rig {
              position: absolute;
              top: 10px;
              left: 52%;
              transform: translateX(-50%);
              z-index: 6;
              display: flex;
              flex-direction: column;
              align-items: center;
              pointer-events: none;
            }
            .claw-trolley {
              width: 34px; height: 14px;
              background: linear-gradient(180deg, #334155, #1e293b);
              border: 1.5px solid #e2e8f0;
              border-radius: 6px;
              box-shadow: 0 2px 6px rgba(0,0,0,0.25);
            }
            .claw-cable {
              width: 3px;
              height: 26px;
              background: linear-gradient(90deg, #94a3b8, #f8fafc, #64748b);
              transition: height 0.7s cubic-bezier(0.35, 0.05, 0.25, 1);
            }
            .claw-head {
              position: relative;
              width: 44px; height: 28px;
              margin-top: -2px;
            }
            .claw-hub {
              width: 16px; height: 10px;
              margin: 0 auto;
              background: linear-gradient(180deg, #cbd5e1, #475569);
              border-radius: 4px;
              border: 1px solid #fff;
            }
            .claw-arm {
              position: absolute;
              top: 6px;
              width: 18px; height: 22px;
              border: 3px solid #475569;
              border-top: none;
              transition: transform 0.35s ease;
            }
            .claw-arm.left {
              left: 4px;
              border-right: none;
              border-radius: 0 0 0 12px;
              transform-origin: top right;
              transform: rotate(18deg);
            }
            .claw-arm.right {
              right: 4px;
              border-left: none;
              border-radius: 0 0 12px 0;
              transform-origin: top left;
              transform: rotate(-18deg);
            }
            .claw-head.closed .claw-arm.left { transform: rotate(-6deg); }
            .claw-head.closed .claw-arm.right { transform: rotate(6deg); }
            .claw-carried-heart {
              position: absolute;
              top: 14px; left: 50%;
              transform: translateX(-50%);
              z-index: 5;
            }
            .claw-heart-btn {
              position: absolute;
              width: 38px; height: 36px;
              border: none;
              background: transparent;
              padding: 0;
              pointer-events: none;
              z-index: 3;
              animation: clawFloat 3.2s ease-in-out infinite;
              filter: drop-shadow(0 5px 7px rgba(16, 42, 67, 0.28));
            }
            .claw-tray {
              position: absolute;
              bottom: 0; left: 0;
              width: 92px; height: 66px;
              background: linear-gradient(180deg, #1b4965 0%, #0f2942 100%);
              border-top: 3px solid #7cc6fe;
              border-right: 3px solid #7cc6fe;
              border-top-right-radius: 14px;
              z-index: 7;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              color: #e0f2fe;
              font-family: var(--font-type);
              font-size: 0.62rem;
              letter-spacing: 0.06em;
            }
            .claw-tray-slot {
              width: 64px; height: 28px;
              background: #081826;
              border: 1px solid rgba(124,198,254,0.45);
              border-radius: 6px;
              margin-top: 4px;
              display: flex;
              align-items: center;
              justify-content: center;
            }
            .claw-controls {
              display: flex;
              align-items: center;
              justify-content: center;
              gap: 0.75rem;
              margin-top: 12px;
              padding: 0.65rem;
              background: linear-gradient(180deg, #edf6ff, #cfe6ff);
              border-radius: 14px;
              border: 2px solid #90cdf4;
            }
            .claw-arrow-btn {
              width: 54px; height: 50px;
              border-radius: 12px;
              border: 2px solid #ffffff;
              background: linear-gradient(180deg, #4da6ff 0%, #1d63b8 100%);
              color: #ffffff;
              font-size: 1.25rem;
              cursor: pointer;
              box-shadow: 0 5px 0 #123e75, 0 8px 14px rgba(15,41,66,0.2);
              user-select: none;
              -webkit-user-select: none;
              touch-action: manipulation;
            }
            .claw-arrow-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 #123e75; }
            .claw-arrow-btn:disabled { opacity: 0.45; cursor: not-allowed; }
            .claw-drop-btn {
              flex: 1;
              max-width: 150px;
              height: 52px;
              border-radius: 999px;
              border: 2px solid #ffffff;
              background: linear-gradient(180deg, #ff758f 0%, #d62851 100%);
              color: #ffffff;
              font-family: var(--font-type);
              font-size: 1rem;
              letter-spacing: 0.08em;
              cursor: pointer;
              box-shadow: 0 5px 0 #8c1432, 0 8px 16px rgba(214,40,81,0.35);
              touch-action: manipulation;
            }
            .claw-drop-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 #8c1432; }
            .claw-drop-btn:disabled { opacity: 0.45; cursor: not-allowed; }
            .claw-prize-card {
              position: relative; z-index: 3;
              max-width: 520px;
              margin: 1.25rem auto 0;
              background: linear-gradient(165deg, #ffffff 0%, #eaf4ff 100%);
              border: 2px solid #7cc6fe;
              border-radius: 18px;
              padding: 1.5rem 1.25rem;
              box-shadow: 0 14px 34px rgba(16, 42, 67, 0.22);
              animation: clawPopIn 0.5s cubic-bezier(0.22, 1, 0.36, 1);
            }
            .claw-prize-card.golden {
              background: linear-gradient(165deg, #fffdf0 0%, #fff0b3 100%);
              border: 2.5px solid #d4af37;
              animation: clawPopIn 0.5s ease-out, clawTicketGlow 2.2s ease-in-out infinite;
            }
            .golden-ticket-box {
              border: 2px dashed #b8860b;
              background: linear-gradient(135deg, #fff8d6 0%, #f6d365 45%, #fff2b2 100%);
              border-radius: 12px;
              padding: 1rem;
              margin: 0.9rem 0;
              color: #4a3200;
              box-shadow: inset 0 0 14px rgba(255,255,255,0.7);
            }
            .claw-keep-btn {
              background: linear-gradient(135deg, #2b7de9 0%, #174ea6 100%);
              color: #ffffff;
              border: 2px solid #d9efff;
              border-radius: 999px;
              padding: 0.7rem 1.65rem;
              font-family: var(--font-type);
              font-size: 0.95rem;
              cursor: pointer;
              margin-top: 0.85rem;
              box-shadow: 0 6px 16px rgba(23, 78, 166, 0.3);
            }
          </style>

          <div class="claw-stars" id="claw-stars"></div>

          <div class="claw-header">
            <div style="display:flex;justify-content:center;margin-bottom:0.4rem;">${headerBadge}</div>
            <h1 class="claw-title">💙 CATCH MY LOVE 💙</h1>
            <p class="claw-sub">
              10 hearts are waiting inside this machine, but you only get ONE chance to catch one.<br>
              Choose carefully, birthday boy!
            </p>
            <button type="button" id="claw-start-btn" class="claw-start-btn">START</button>
            <p class="claw-tagline">One chance. One heart. A little surprise from me.</p>
          </div>

          <div class="claw-machine">
            <div class="claw-marquee">★ CATCH MY LOVE ARCADE ★</div>
            <div class="claw-cabinet" id="claw-cabinet">
              <div class="claw-rail"></div>
              <div class="claw-rig" id="claw-rig">
                <div class="claw-trolley"></div>
                <div class="claw-cable" id="claw-cable"></div>
                <div class="claw-head" id="claw-head">
                  <div class="claw-hub"></div>
                  <div class="claw-arm left"></div>
                  <div class="claw-arm right"></div>
                  <div class="claw-carried-heart hidden" id="claw-carried-heart"></div>
                </div>
              </div>
              <div id="claw-hearts-layer"></div>
              <div class="claw-tray">
                <span>PRIZE TRAY</span>
                <div class="claw-tray-slot" id="claw-tray-slot"></div>
              </div>
            </div>
            <div class="claw-controls">
              <button type="button" id="claw-left-btn" class="claw-arrow-btn" aria-label="Move claw left" disabled>◀</button>
              <button type="button" id="claw-drop-btn" class="claw-drop-btn" disabled>DROP</button>
              <button type="button" id="claw-right-btn" class="claw-arrow-btn" aria-label="Move claw right" disabled>▶</button>
            </div>
          </div>

          <div id="claw-prize-area"></div>

          <div style="position:relative;z-index:2;">${surpriseNav(16)}</div>
        </article>`;

      function heartSvg(c1, c2, uid, size) {
        const w = size || 36;
        return `<svg width="${w}" height="${w}" viewBox="0 0 36 36" aria-hidden="true">
          <defs>
            <radialGradient id="hg-${uid}" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
              <stop offset="30%" stop-color="${c1}"/>
              <stop offset="100%" stop-color="${c2}"/>
            </radialGradient>
          </defs>
          <path d="M18 31.5s-12.5-7.8-14.5-16C2 9.8 6.4 5 11.6 5c3 0 5.3 1.5 6.4 3.5C19.1 6.5 21.4 5 24.4 5 29.6 5 34 9.8 32.5 15.5c-2 8.2-14.5 16-14.5 16z" fill="url(#hg-${uid})" stroke="#ffffff" stroke-width="1.2"/>
        </svg>`;
      }

      // Render stars
      const starsEl = document.getElementById("claw-stars");
      for (let i = 0; i < 20; i++) {
        const sp = document.createElement("span");
        sp.className = "claw-star-dot";
        sp.textContent = i % 3 === 0 ? "✦" : "•";
        sp.style.left = `${Math.random() * 96 + 2}%`;
        sp.style.top = `${Math.random() * 94 + 2}%`;
        sp.style.animationDelay = `${Math.random() * 2.8}s`;
        starsEl.appendChild(sp);
      }

      // Render 10 hearts
      const heartsLayer = document.getElementById("claw-hearts-layer");
      HEART_SLOTS.forEach((h, idx) => {
        const el = document.createElement("div");
        el.className = "claw-heart-btn";
        el.id = `claw-heart-${idx}`;
        el.style.left = `${h.x}%`;
        el.style.top = `${h.y}%`;
        el.style.animationDelay = `${h.delay}s`;
        el.innerHTML = heartSvg(h.c1, h.c2, `slot-${idx}`, 36);
        heartsLayer.appendChild(el);
      });

      const shell = document.getElementById("claw-shell");
      const startBtn = document.getElementById("claw-start-btn");
      const leftBtn = document.getElementById("claw-left-btn");
      const rightBtn = document.getElementById("claw-right-btn");
      const dropBtn = document.getElementById("claw-drop-btn");
      const rig = document.getElementById("claw-rig");
      const cable = document.getElementById("claw-cable");
      const head = document.getElementById("claw-head");
      const carried = document.getElementById("claw-carried-heart");
      const traySlot = document.getElementById("claw-tray-slot");
      const prizeArea = document.getElementById("claw-prize-area");

      let clawX = 52;
      let gameActive = false;
      let isDropping = false;
      let moveDir = 0;
      let moveRaf = null;

      function setClawX(x) {
        clawX = Math.max(18, Math.min(86, x));
        rig.style.left = `${clawX}%`;
      }

      function stepMove() {
        if (gameActive && !isDropping && moveDir !== 0) {
          setClawX(clawX + moveDir * 0.85);
          moveRaf = requestAnimationFrame(stepMove);
        } else {
          moveRaf = null;
        }
      }

      function bindHold(btn, dir) {
        const down = (e) => {
          if (!gameActive || isDropping) return;
          e.preventDefault();
          moveDir = dir;
          if (!moveRaf) stepMove();
        };
        const up = () => {
          if (moveDir === dir) moveDir = 0;
        };
        btn.addEventListener("mousedown", down);
        btn.addEventListener("touchstart", down, { passive: false });
        window.addEventListener("mouseup", up);
        window.addEventListener("touchend", up);
      }
      bindHold(leftBtn, -1);
      bindHold(rightBtn, 1);

      function renderLockedPrize(result) {
        const prize = prizes[result.prize_index] || prizes[0];
        const slot = HEART_SLOTS[result.heart_slot] || HEART_SLOTS[result.prize_index] || HEART_SLOTS[0];
        startBtn.disabled = true;
        startBtn.textContent = "HEART CAUGHT 💙";
        leftBtn.disabled = true;
        rightBtn.disabled = true;
        dropBtn.disabled = true;

        const wonHeartEl = document.getElementById(`claw-heart-${result.heart_slot}`);
        if (wonHeartEl) wonHeartEl.style.display = "none";
        traySlot.innerHTML = heartSvg(slot.c1, slot.c2, "tray", 22);

        if (prize.is_golden) {
          shell.classList.add("golden-mode");
          starsEl.querySelectorAll(".claw-star-dot").forEach((d) => {
            d.textContent = "✨";
            d.style.color = "#d4af37";
          });
        }

        prizeArea.innerHTML = `
          <div class="claw-prize-card ${prize.is_golden ? "golden" : ""}">
            <div style="margin-bottom:0.4rem;">${heartSvg(slot.c1, slot.c2, "reveal", 46)}</div>
            <p class="typewriter" style="font-size:0.86rem;color:${prize.is_golden ? "#8a5a00" : "#1d4e89"};margin:0 0 0.5rem;">
              Looks like you've caught a little piece of my heart! 💙
            </p>
            <h2 class="serif" style="font-size:1.75rem;color:${prize.is_golden ? "#5c3d00" : "#0f2942"};margin:0 0 0.6rem;">
              ${esc(prize.title)}
            </h2>
            ${prize.is_golden ? `
              <div class="golden-ticket-box">
                <div class="typewriter" style="font-weight:700;font-size:0.95rem;letter-spacing:0.06em;">🎟️ ADMIT ONE – OUR NEXT MEETING</div>
                <p style="margin:0.45rem 0 0;font-size:0.9rem;">Your biggest surprise is waiting for the day we meet. Until then, keep this little ticket safe.</p>
              </div>` : ""}
            <p style="font-size:1.05rem;line-height:1.55;color:#1e293b;margin:0;">
              ${esc(prize.message)}
            </p>
            <div id="claw-keep-wrap">
              ${result.kept
                ? `<p class="hand" style="font-size:1.45rem;color:#1d4e89;margin:1rem 0 0;">You may have caught just one heart from this machine, but you already have all of mine.</p>`
                : `<button type="button" id="claw-keep-btn" class="claw-keep-btn">KEEP MY HEART 💗</button>`}
            </div>
          </div>`;

        const keepBtn = document.getElementById("claw-keep-btn");
        if (keepBtn) {
          keepBtn.addEventListener("click", async () => {
            keepBtn.disabled = true;
            result.kept = true;
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch (_) {}
            if (window.VBApp && window.VBApp.progress) window.VBApp.progress.claw_result = result;
            try { await window.VB_api("/api/progress/claw/keep", { method: "POST" }); } catch (_) {}
            document.getElementById("claw-keep-wrap").innerHTML =
              `<p class="hand" style="font-size:1.45rem;color:#1d4e89;margin:1rem 0 0;">You may have caught just one heart from this machine, but you already have all of mine.</p>`;
          });
        }
      }

      if (savedResult && typeof savedResult.prize_index === "number") {
        renderLockedPrize(savedResult);
        return;
      }

      startBtn.addEventListener("click", () => {
        if (gameActive || savedResult) return;
        gameActive = true;
        startBtn.disabled = true;
        startBtn.textContent = "CLAW ACTIVE ✨";
        leftBtn.disabled = false;
        rightBtn.disabled = false;
        dropBtn.disabled = false;
      });

      dropBtn.addEventListener("click", async () => {
        if (!gameActive || isDropping) return;
        isDropping = true;
        moveDir = 0;
        leftBtn.disabled = true;
        rightBtn.disabled = true;
        dropBtn.disabled = true;

        // Find closest heart visually to clawX
        let closestIdx = 0;
        let minDist = 999;
        HEART_SLOTS.forEach((h, i) => {
          const d = Math.abs(h.x - clawX);
          if (d < minDist) { minDist = d; closestIdx = i; }
        });

        let result = null;
        try {
          const res = await window.VB_api("/api/progress/claw", {
            method: "POST",
            body: JSON.stringify({ heart_slot: closestIdx })
          });
          if (res && res.data && res.data.claw_result) {
            result = res.data.claw_result;
          }
        } catch (_) {}

        if (!result) {
          result = { prize_index: Math.floor(Math.random() * 10), heart_slot: closestIdx, kept: false };
        }
        savedResult = result;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(result)); } catch (_) {}
        if (window.VBApp && window.VBApp.progress) window.VBApp.progress.claw_result = result;

        const targetSlot = HEART_SLOTS[result.heart_slot] || HEART_SLOTS[0];
        // Smoothly align claw over target heart
        rig.style.transition = "left 0.4s ease";
        setClawX(targetSlot.x);

        setTimeout(() => {
          // Descend cable
          const targetCableH = Math.round((targetSlot.y / 100) * 265) - 18;
          cable.style.height = `${Math.max(95, targetCableH)}px`;

          setTimeout(() => {
            // Grab heart
            head.classList.add("closed");
            const hEl = document.getElementById(`claw-heart-${result.heart_slot}`);
            if (hEl) hEl.style.display = "none";
            carried.innerHTML = heartSvg(targetSlot.c1, targetSlot.c2, "carried", 32);
            carried.classList.remove("hidden");

            setTimeout(() => {
              // Lift up
              cable.style.height = "26px";
              setTimeout(() => {
                // Slide to prize tray (left: 14%)
                rig.style.transition = "left 0.85s ease-in-out";
                setClawX(14);
                setTimeout(() => {
                  // Drop into tray
                  head.classList.remove("closed");
                  carried.classList.add("hidden");
                  renderLockedPrize(result);
                }, 900);
              }, 750);
            }, 400);
          }, 720);
        }, 420);
      });

      return;
    }

    // 13, 14: Collections of Notes / Qualities / Memories
    if (id === 13 || id === 14) {
      const list = s.qualities || s.memories || s.observations || [];
      const cards = list.map((item, idx) => `
        <div class="paper-panel" style="background:${idx % 2 === 0 ? "var(--ivory)" : "#e8f0f7"};padding:1.25rem;transform:rotate(${idx % 2 === 0 ? -0.7 : 0.7}deg);">
          <div class="typewriter" style="font-size:0.8rem;color:var(--denim);margin-bottom:0.4rem;">✦ ${esc(item.title || item.label)}</div>
          <p class="hand" style="font-size:1.38rem;color:var(--navy);margin:0;">${multi(tpl(item.text))}</p>
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tr"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="cards-grid">${cards}</div>
          ${surpriseNav(id)}
        </article>`;
      return;
    }

    // 19: 22 Wishes for Your 22nd Year
    if (id === 19) {
      const wishesHtml = (s.wishes || []).map((w, idx) => `
        <div class="fold-card" data-wish="${idx}" tabindex="0" role="button" aria-expanded="false">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="typewriter" style="font-size:0.8rem;color:var(--denim);">WISH ${esc(w.num)}</span>
            <span>💙</span>
          </div>
          <h2 class="serif" style="font-size:1.15rem;margin:0.35rem 0;color:var(--navy);">${esc(w.title)}</h2>
          <div class="fold-hint hand" style="font-size:1.1rem;color:var(--ink-muted);">Tap to read wish...</div>
          <p class="fold-content hidden" style="font-size:0.94rem;margin:0.45rem 0 0;color:var(--ink);">${esc(w.body)}</p>
        </div>`).join("");
      root.innerHTML = `
        <article class="paper-panel">
          <div class="washi washi-tl"></div>
          ${headerBadge}
          <h1 class="serif" style="font-size:2.1rem;color:var(--navy);margin:0 0 0.4rem;">${esc(s.title)}</h1>
          <div class="cards-grid">${wishesHtml}</div>
          <p class="hand" style="text-align:center;font-size:1.5rem;color:var(--denim);margin:1.75rem 0 0;">${esc(s.closing)}</p>
          ${surpriseNav(19)}
        </article>`;
      document.querySelectorAll("[data-wish]").forEach((c) => {
        const toggle = () => {
          c.classList.toggle("open");
          c.querySelector(".fold-hint").classList.toggle("hidden");
          c.querySelector(".fold-content").classList.toggle("hidden");
          c.setAttribute("aria-expanded", c.classList.contains("open"));
        };
        c.addEventListener("click", toggle);
        c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
      });
      return;
    }

    // 21: The Final Surprise
    if (id === 21) {
      const mediaHtml = s.media_url
        ? (s.media_type === "video"
          ? `<video controls style="width:100%;max-height:420px;border-radius:3px;"><source src="${esc(s.media_url)}" /></video>`
          : `<div class="polaroid" style="max-width:420px;">${mediaBox(s.media_url, "FINAL SURPRISE", 240)}</div>`)
        : "";
      root.innerHTML = `
        <article class="paper-panel" style="background-color:#eaf1f8;">
          <div class="washi washi-top-center"></div>
          ${headerBadge}
          <h1 class="serif" style="text-align:center;font-size:2.3rem;color:var(--navy);margin:0 0 1rem;">${esc(s.title)}</h1>
          <div class="envelope-stage">
            <div class="sealed-envelope" id="final-gift-box">
              <button type="button" class="wax-seal" id="open-final-btn">22</button>
              <p class="hand" style="font-size:1.4rem;margin:0.8rem 0 0;color:var(--navy);">Tap to open the final surprise...</p>
            </div>
            <div id="final-reveal" class="hidden" style="margin-top:1.25rem;">
              ${mediaHtml}
              ${s.audio_url ? `<div style="margin:0.75rem auto 0;max-width:460px;background:var(--ivory);border:1px solid var(--dusty-blue);border-radius:6px;padding:0.85rem 1rem;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:0.6rem;margin-bottom:0.5rem;">
                  <span class="typewriter" style="font-size:0.88rem;color:var(--navy);">🎵 ${esc(s.song_title || "Our Song")}</span>
                  <button type="button" class="btn-small" id="s21-play-btn" style="background:var(--navy);color:var(--cream);border:0;border-radius:4px;padding:0.35rem 0.75rem;cursor:pointer;font-size:0.8rem;">▶ Play</button>
                </div>
                <audio id="s21-audio" controls playsinline preload="auto" src="${esc(s.audio_url)}" style="width:100%;"></audio>
                ${s.youtube_url ? `<div style="margin-top:0.5rem;text-align:center;"><a href="${esc(s.youtube_url)}" target="_blank" rel="noopener" style="font-size:0.82rem;color:var(--denim);text-decoration:underline;">🎵 Open on YouTube</a></div>` : ""}
              </div>` : ""}
              <div class="paper-lined" style="text-align:left;margin-top:1.25rem;">
                <p class="hand" style="font-size:1.5rem;color:var(--navy);margin:0;">${multi(tpl(s.message))}</p>
              </div>
              ${s.gift_link ? `<div style="margin-top:1.25rem;"><a href="${esc(s.gift_link)}" target="_blank" rel="noopener" class="btn">${esc(s.gift_label || "Open Your Gift 💙")}</a></div>` : ""}
              <h2 class="serif" style="color:var(--denim);margin-top:1.25rem;">${esc(s.birthday_message)}</h2>
            </div>
          </div>
          ${surpriseNav(21)}
        </article>`;
      const s21Audio = document.getElementById("s21-audio");
      const s21PlayBtn = document.getElementById("s21-play-btn");
      if (s21Audio && s21PlayBtn) {
        const syncS21Btn = () => {
          s21PlayBtn.textContent = s21Audio.paused ? "▶ Play" : "❚❚ Pause";
          if (!s21Audio.paused) {
            const bg = document.getElementById("bg-audio-el");
            const bgIcon = document.getElementById("bg-music-icon");
            if (bg && !bg.paused) { bg.pause(); if (bgIcon) bgIcon.textContent = "▶"; }
          }
        };
        s21PlayBtn.addEventListener("click", () => {
          if (s21Audio.paused) {
            s21Audio.play().then(syncS21Btn).catch(() => {});
          } else {
            s21Audio.pause();
            syncS21Btn();
          }
        });
        s21Audio.addEventListener("play", syncS21Btn);
        s21Audio.addEventListener("pause", syncS21Btn);
        s21Audio.addEventListener("ended", syncS21Btn);
      }
      document.getElementById("open-final-btn").addEventListener("click", () => {
        document.getElementById("final-gift-box").classList.add("hidden");
        document.getElementById("final-reveal").classList.remove("hidden");
        if (s21Audio) {
          s21Audio.play().catch(() => {});
        }
      });
    }
  };

  // ==================== FINAL CELEBRATION ====================
  window.VB_renderCelebration = async function () {
    const st = window.VBApp;
    const c = (st.content && st.content.celebration) || {};
    const root = document.getElementById("app-root");
    await window.VB_api("/api/progress/celebration", { method: "POST" });

    root.innerHTML = `
      <section class="paper-panel" style="text-align:center;position:relative;overflow:hidden;">
        <canvas id="confetti-canvas" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;"></canvas>
        <div style="position:relative;z-index:2;">
          <div class="wax-seal" style="margin:0 auto 1rem;cursor:default;">22</div>
          <h1 class="serif" style="font-size:clamp(2rem,4vw,2.8rem);color:var(--navy);margin:0 0 1rem;">${esc(c.heading)}</h1>
          <div style="max-width:620px;margin:0 auto 1.5rem;font-size:1.08rem;">${multi(tpl(c.message))}</div>
          <div class="cake-tiers" style="max-width:300px;margin:1.25rem auto;">
            <div class="cake-tier-top" style="height:34px;"></div>
            <div class="cake-tier-bottom serif" style="height:52px;font-size:1rem;">22 • 25 DEC 2026</div>
            <div class="cake-plate"></div>
          </div>
          <h2 class="serif" style="font-size:1.9rem;color:var(--denim);margin:1.25rem 0;">${esc(c.final_heading)}</h2>
          <a href="#/dashboard" class="btn">${esc(c.button_label || "REVISIT YOUR MEMORIES")}</a>
        </div>
      </section>`;

    const canvas = document.getElementById("confetti-canvas");
    if (canvas && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      const ctx = canvas.getContext("2d");
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      const colors = ["#1b2f4b", "#355070", "#6c88a6", "#b8cde0", "#cbd3dc", "#f5efe1"];
      const bits = Array.from({ length: 70 }, () => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height - canvas.height,
        w: Math.random() * 7 + 4,
        h: Math.random() * 5 + 3,
        vy: Math.random() * 1.6 + 0.8,
        vx: (Math.random() - 0.5) * 0.9,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));
      let frames = 0;
      function draw() {
        if (frames++ > 360 || !document.getElementById("confetti-canvas")) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        for (const b of bits) {
          b.y += b.vy; b.x += b.vx;
          if (b.y > canvas.height) { b.y = -10; b.x = Math.random() * canvas.width; }
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, b.y, b.w, b.h);
        }
        requestAnimationFrame(draw);
      }
      draw();
    }
  };
})();

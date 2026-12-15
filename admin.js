(function () {
  "use strict";

  function esc(s) { return window.VB_esc(s); }

  const adminState = {
    tab: "general",
    selectedSurprise: 1,
    draft: null,
    media: [],
    sessions: { guest: 0, admin: 0 },
  };

  async function fetchAdminData() {
    const { ok, data } = await window.VB_api("/api/admin/content");
    if (!ok) return false;
    adminState.draft = data.draft;
    adminState.media = data.media || [];
    adminState.sessions = data.sessions || { guest: 0, admin: 0 };
    return true;
  }

  window.VB_renderAdmin = async function () {
    const root = document.getElementById("app-root");
    const status = window.VBApp.status;

    if (!status || !status.is_admin) {
      root.innerHTML = `
        <section class="lock-wrapper">
          <div class="paper-panel">
            <h1 class="serif" style="color:var(--navy);margin:0 0 0.4rem;">Creator Admin Panel</h1>
            <p style="color:var(--ink-muted);margin:0 0 1.25rem;">Sign in with your admin password to edit all 21 surprises, upload photos/videos/music, and manage the SPL code.</p>
            <form id="admin-login-form" style="display:flex;gap:0.65rem;flex-wrap:wrap;">
              <input type="password" id="admin-pw-input" class="input-vintage" style="flex:1;min-width:200px;" placeholder="Enter admin password..." required />
              <button type="submit" class="btn">Sign In</button>
            </form>
            <div id="admin-login-fb"></div>
          </div>
        </section>`;
      document.getElementById("admin-login-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        const password = document.getElementById("admin-pw-input").value;
        const { ok, data } = await window.VB_api("/api/admin/login", {
          method: "POST",
          body: JSON.stringify({ password }),
        });
        if (!ok) {
          document.getElementById("admin-login-fb").innerHTML = `<div class="feedback-msg feedback-error">${esc(data.error || "Login failed")}</div>`;
          return;
        }
        window.VB_toast("Signed in to Admin Panel");
        window.VB_route();
      });
      return;
    }

    if (!adminState.draft) {
      await fetchAdminData();
    }
    const d = adminState.draft;

    const tabs = [
      ["general", "General & Lock"],
      ["memes", "Baby Memes"],
      ["welcome", "Welcome & Celebration"],
      ["surprises", "21 Surprises"],
      ["media", "Media Library"],
      ["security", "Security & Sessions"],
    ];

    const tabsHtml = tabs.map(([k, lbl]) =>
      `<button type="button" class="admin-tab ${adminState.tab === k ? "active" : ""}" data-tab="${k}">${esc(lbl)}</button>`
    ).join("");

    let bodyHtml = "";
    if (adminState.tab === "general") {
      bodyHtml = `
        <div class="admin-field"><label>Friend's Name</label><input class="input-vintage" data-path="settings.friend_name" value="${esc(d.settings.friend_name)}" /></div>
        <div class="admin-field"><label>My Name</label><input class="input-vintage" data-path="settings.my_name" value="${esc(d.settings.my_name)}" /></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.85rem;">
          <div class="admin-field"><label>Birthday Date (YYYY-MM-DD)</label><input class="input-vintage" data-path="settings.birthday_date" value="${esc(d.settings.birthday_date)}" /></div>
          <div class="admin-field"><label>Birthday Timezone</label><input class="input-vintage" data-path="settings.birthday_timezone" value="${esc(d.settings.birthday_timezone)}" /></div>
        </div>
        <div class="admin-field"><label>Background Music Title</label><input class="input-vintage" data-path="settings.bg_music_title" value="${esc(d.settings.bg_music_title)}" /></div>
        <div class="admin-field"><label>Background Music URL (upload in Media Library and paste URL)</label><input class="input-vintage" data-path="settings.bg_music_url" value="${esc(d.settings.bg_music_url)}" /></div>
        <div class="admin-field"><label>Lock Screen Heading</label><input class="input-vintage" data-path="lock_screen.heading" value="${esc(d.lock_screen.heading)}" /></div>
        <div class="admin-field"><label>Lock Screen Subheading</label><input class="input-vintage" data-path="lock_screen.subheading" value="${esc(d.lock_screen.subheading)}" /></div>
        <div class="admin-field"><label>Christmas Message</label><input class="input-vintage" data-path="lock_screen.christmas_message" value="${esc(d.lock_screen.christmas_message)}" /></div>
      `;
    } else if (adminState.tab === "memes") {
      const m = d.baby_memes;
      bodyHtml = `
        <div class="admin-field"><label>First Meme Image URL</label><input class="input-vintage" data-path="baby_memes.first_image" value="${esc(m.first_image)}" /></div>
        <div class="admin-field"><label>First Heading</label><input class="input-vintage" data-path="baby_memes.first_heading" value="${esc(m.first_heading)}" /></div>
        <div class="admin-field"><label>NO Meme Image URL</label><input class="input-vintage" data-path="baby_memes.no_image" value="${esc(m.no_image)}" /></div>
        <div class="admin-field"><label>NO Response Heading</label><input class="input-vintage" data-path="baby_memes.no_heading" value="${esc(m.no_heading)}" /></div>
        <div class="admin-field"><label>YES Meme Image URL</label><input class="input-vintage" data-path="baby_memes.yes_image" value="${esc(m.yes_image)}" /></div>
        <div class="admin-field"><label>YES Response Heading</label><input class="input-vintage" data-path="baby_memes.yes_heading" value="${esc(m.yes_heading)}" /></div>
        <div class="admin-field"><label>Final Meme Image URL</label><input class="input-vintage" data-path="baby_memes.final_image" value="${esc(m.final_image)}" /></div>
        <div class="admin-field"><label>Final Heading</label><input class="input-vintage" data-path="baby_memes.final_heading" value="${esc(m.final_heading)}" /></div>
      `;
    } else if (adminState.tab === "welcome") {
      bodyHtml = `
        <div class="admin-field"><label>Welcome Photo URL ([FRIEND_PHOTO])</label><input class="input-vintage" data-path="welcome.photo_url" value="${esc(d.welcome.photo_url)}" /></div>
        <div class="admin-field"><label>Welcome Photo Caption</label><input class="input-vintage" data-path="welcome.photo_caption" value="${esc(d.welcome.photo_caption)}" /></div>
        <div class="admin-field"><label>Welcome Heading</label><input class="input-vintage" data-path="welcome.heading" value="${esc(d.welcome.heading)}" /></div>
        <div class="admin-field"><label>Welcome Message</label><textarea rows="6" class="textarea-vintage" data-path="welcome.message">${esc(d.welcome.message)}</textarea></div>
        <div class="admin-field"><label>Final Celebration Heading</label><input class="input-vintage" data-path="celebration.heading" value="${esc(d.celebration.heading)}" /></div>
        <div class="admin-field"><label>Final Celebration Message</label><textarea rows="4" class="textarea-vintage" data-path="celebration.message">${esc(d.celebration.message)}</textarea></div>
      `;
    } else if (adminState.tab === "surprises") {
      const sid = String(adminState.selectedSurprise);
      const s = d.surprises[sid];
      const opts = Array.from({ length: 21 }, (_, i) => {
        const k = String(i + 1);
        return `<option value="${k}" ${k === sid ? "selected" : ""}>Surprise ${k.padStart(2, "0")}: ${esc(d.surprises[k].label)}</option>`;
      }).join("");
      bodyHtml = `
        <div class="admin-field">
          <label>Select Surprise to Edit</label>
          <select id="admin-surprise-select" class="select-vintage">${opts}</select>
        </div>
        <div class="admin-field"><label>Dashboard Label</label><input class="input-vintage" data-surp="label" value="${esc(s.label || "")}" /></div>
        <div class="admin-field"><label>Page Title</label><input class="input-vintage" data-surp="title" value="${esc(s.title || "")}" /></div>
        <div class="admin-field">
          <label>Full Surprise Content (JSON — edit text, photo URLs, items, wishes, or timeline events)</label>
          <textarea id="admin-surp-json" rows="12" class="textarea-vintage typewriter" style="font-size:0.84rem;">${esc(JSON.stringify(s, null, 2))}</textarea>
        </div>
      `;
    } else if (adminState.tab === "media") {
      const items = adminState.media.map((m) => `
        <div class="media-item">
          ${m.mime_type.startsWith("image/") ? `<img src="/api/media/${esc(m.id)}" alt="${esc(m.original_name)}" />`
            : m.mime_type.startsWith("video/") ? `<video src="/api/media/${esc(m.id)}" muted></video>`
            : `<div style="height:110px;display:flex;align-items:center;justify-content:center;background:#e5edf5;">🎵 Audio</div>`}
          <div style="word-break:break-all;font-weight:600;">${esc(m.original_name)}</div>
          <div class="typewriter" style="font-size:0.7rem;color:var(--denim);margin:0.25rem 0;">/api/media/${esc(m.id)}</div>
          <div style="display:flex;gap:0.35rem;margin-top:0.35rem;">
            <button type="button" class="btn-small copy-media-btn" data-url="/api/media/${esc(m.id)}">Copy URL</button>
            <button type="button" class="btn-small del-media-btn" data-id="${esc(m.id)}" style="background:#7b241c;border-color:#7b241c;">Delete</button>
          </div>
        </div>`).join("");
      bodyHtml = `
        <form id="media-upload-form" style="display:flex;gap:0.65rem;flex-wrap:wrap;align-items:center;margin-bottom:1rem;">
          <input type="file" id="media-file-input" accept="image/*,video/*,audio/*" required />
          <button type="submit" class="btn">Upload Media</button>
        </form>
        <div class="media-grid">${items || `<p class="typewriter">No media uploaded yet.</p>`}</div>
      `;
    } else if (adminState.tab === "security") {
      bodyHtml = `
        <p class="typewriter">Active Sessions — Birthday Boy: <strong>${adminState.sessions.guest}</strong> | Admin: <strong>${adminState.sessions.admin}</strong></p>
        <div class="admin-field" style="margin-top:1rem;">
          <label>Change SPL Code (Birthday Boy Secret)</label>
          <div style="display:flex;gap:0.5rem;">
            <input type="password" id="new-spl-input" class="input-vintage" placeholder="New SPL code (min 3 chars)" />
            <button type="button" class="btn" id="save-spl-btn">Update SPL</button>
          </div>
        </div>
        <div class="admin-field">
          <label>Change Admin Password</label>
          <div style="display:flex;gap:0.5rem;">
            <input type="password" id="new-admin-pw" class="input-vintage" placeholder="New admin password (min 6 chars)" />
            <button type="button" class="btn" id="save-admin-pw-btn">Update Password</button>
          </div>
        </div>
        <div style="display:flex;gap:0.75rem;flex-wrap:wrap;margin-top:1.25rem;">
          <button type="button" class="btn btn-secondary" id="revoke-guest-btn">Revoke Birthday Boy Sessions</button>
          <button type="button" class="btn btn-secondary" id="reset-progress-btn">Reset Surprise Progress</button>
          <button type="button" class="btn btn-secondary" id="admin-logout-btn">Sign Out Admin</button>
        </div>
      `;
    }

    root.innerHTML = `
      <section class="admin-layout">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem;margin-bottom:1rem;">
          <h1 class="serif" style="margin:0;color:var(--navy);font-size:2rem;">Creator Admin Panel</h1>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary" id="admin-save-btn">Save Draft</button>
            <a href="#/preview" class="btn btn-dusty" id="admin-preview-btn">Preview</a>
            <button type="button" class="btn btn-secondary" id="admin-cancel-btn">Cancel</button>
            <button type="button" class="btn" id="admin-publish-btn">Publish Live</button>
          </div>
        </div>
        <div class="admin-tabs">${tabsHtml}</div>
        <div id="admin-tab-body">${bodyHtml}</div>
      </section>
    `;

    // Sync inputs back to adminState.draft
    document.querySelectorAll("[data-path]").forEach((el) => {
      el.addEventListener("input", () => {
        const parts = el.dataset.path.split(".");
        let obj = adminState.draft;
        for (let i = 0; i < parts.length - 1; i++) obj = obj[parts[i]];
        obj[parts[parts.length - 1]] = el.value;
      });
    });

    document.querySelectorAll(".admin-tab").forEach((t) => {
      t.addEventListener("click", () => { adminState.tab = t.dataset.tab; window.VB_renderAdmin(); });
    });

    const surpSel = document.getElementById("admin-surprise-select");
    if (surpSel) {
      surpSel.addEventListener("change", () => { adminState.selectedSurprise = parseInt(surpSel.value, 10); window.VB_renderAdmin(); });
    }
    document.querySelectorAll("[data-surp]").forEach((el) => {
      el.addEventListener("input", () => {
        const sid = String(adminState.selectedSurprise);
        adminState.draft.surprises[sid][el.dataset.surp] = el.value;
        const jsonBox = document.getElementById("admin-surp-json");
        if (jsonBox) jsonBox.value = JSON.stringify(adminState.draft.surprises[sid], null, 2);
      });
    });
    const jsonBox = document.getElementById("admin-surp-json");
    if (jsonBox) {
      jsonBox.addEventListener("change", () => {
        try {
          adminState.draft.surprises[String(adminState.selectedSurprise)] = JSON.parse(jsonBox.value);
        } catch (_) {
          window.VB_toast("Invalid JSON syntax in surprise editor.");
        }
      });
    }

    async function saveDraft() {
      const { ok } = await window.VB_api("/api/admin/draft", {
        method: "PUT",
        body: JSON.stringify({ content: adminState.draft }),
      });
      if (ok) window.VB_toast("Draft saved!");
      return ok;
    }

    document.getElementById("admin-save-btn").addEventListener("click", saveDraft);
    document.getElementById("admin-publish-btn").addEventListener("click", async () => {
      await saveDraft();
      const { ok } = await window.VB_api("/api/admin/publish", { method: "POST" });
      if (ok) { window.VBApp.content = JSON.parse(JSON.stringify(adminState.draft)); window.VB_toast("Published live!"); }
    });
    document.getElementById("admin-cancel-btn").addEventListener("click", async () => {
      const { ok, data } = await window.VB_api("/api/admin/discard", { method: "POST" });
      if (ok) { adminState.draft = data.draft; window.VB_toast("Draft changes discarded."); window.VB_renderAdmin(); }
    });

    // Media handlers
    const uploadForm = document.getElementById("media-upload-form");
    if (uploadForm) {
      uploadForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const file = document.getElementById("media-file-input").files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append("file", file);
        const { ok, data } = await window.VB_api("/api/admin/media", { method: "POST", body: fd });
        if (ok) {
          window.VB_toast("Uploaded " + data.media.original_name);
          await fetchAdminData();
          window.VB_renderAdmin();
        } else {
          window.VB_toast(data.error || "Upload failed");
        }
      });
    }
    document.querySelectorAll(".copy-media-btn").forEach((b) => {
      b.addEventListener("click", () => {
        navigator.clipboard.writeText(b.dataset.url).catch(() => {});
        window.VB_toast("Copied: " + b.dataset.url);
      });
    });
    document.querySelectorAll(".del-media-btn").forEach((b) => {
      b.addEventListener("click", async () => {
        await window.VB_api("/api/admin/media/" + b.dataset.id, { method: "DELETE" });
        await fetchAdminData();
        window.VB_renderAdmin();
      });
    });

    // Security handlers
    const bindSec = (id, action, payloadFn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("click", async () => {
        const { ok, data } = await window.VB_api("/api/admin/security", {
          method: "POST",
          body: JSON.stringify({ action, ...payloadFn() }),
        });
        window.VB_toast(ok ? data.message : (data.error || "Failed"));
        if (ok) { await fetchAdminData(); window.VB_renderAdmin(); }
      });
    };
    bindSec("save-spl-btn", "change_spl", () => ({ new_code: document.getElementById("new-spl-input").value }));
    bindSec("save-admin-pw-btn", "change_admin_password", () => ({ new_password: document.getElementById("new-admin-pw").value }));
    bindSec("revoke-guest-btn", "revoke_guest_sessions", () => ({}));
    bindSec("reset-progress-btn", "reset_progress", () => ({}));

    const logoutBtn = document.getElementById("admin-logout-btn");
    if (logoutBtn) {
      logoutBtn.addEventListener("click", async () => {
        await window.VB_api("/api/admin/logout", { method: "POST" });
        adminState.draft = null;
        window.VBApp.previewMode = false;
        window.VB_toast("Signed out");
        window.VB_route();
      });
    }
  };
})();

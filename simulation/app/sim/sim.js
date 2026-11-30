/* SharpEye digital twin — runtime router.
   Every page in this folder is a snapshot of the REAL platform rendered by
   simulation/build/snapshot.py. This script only:
     - routes link clicks and form posts to the snapshot that the real
       platform produced for that step (sim/manifest.js),
     - replays the recorded live-terminal stream to the page's own polling JS,
     - prefills the demo credentials / wizard step 1,
     - shows a small step guide (the "mission" panel) that can be hidden.
   Nothing is sent anywhere: there is no server behind these pages. */
(function () {
  "use strict";
  var M = window.SIM_MANIFEST;
  if (!M) return;
  var STORE = "sharpeye-twin";

  /* ---------------------------------------------------------- state --- */
  function load() {
    try { return JSON.parse(sessionStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function save() { try { sessionStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* private mode */ } }
  var st = load();
  st.runs = st.runs || {};
  var meta = function (n) { var m = document.querySelector('meta[name="' + n + '"]'); return m ? m.content : null; };
  var pagePhase = Number(meta("sim-phase") || 0);
  var pageKey = meta("sim-key") || "/login";
  if (typeof st.phase !== "number") st.phase = pagePhase;
  if (pagePhase > st.phase) st.phase = pagePhase;
  save();

  /* -------------------------------------------------------- resolve --- */
  function resolve(key, phase) {
    if (M.texts[key]) return M.texts[key];
    var vers = M.pages[key];
    if (!vers || !vers.length) return null;
    var best = null;
    for (var i = 0; i < vers.length; i++) if (vers[i][0] <= phase) best = vers[i][1];
    return best || vers[0][1];
  }
  function go(key, phase) {
    var file = resolve(key, phase);
    if (file) { window.location.href = file; return true; }
    return false;
  }

  /* ----------------------------------------------------------- story --- */
  var S = M.story;
  var runView = function (launch) {
    var e = M.posts["POST " + launch];
    return e ? e[0].page.split("#")[0] : null;
  };
  var orgRun = runView("/engagements/" + S.eid + "/osint/quick");
  var cellRun = runView("/cells/" + S.cid + "/osint/quick");
  var cellFind = "/cells/" + S.cid + "/findings";
  var STEPS = [
    { t: "Sign in as the Leader. The demo credentials and MFA code are already filled in — press Sign in.", where: "/login", sel: 'form[action*="/login"] button[type="submit"]' },
    { t: "Create the engagement: Engagements → New engagement. Walk the 4-step wizard (step 1 is prefilled) and press Save engagement.", where: "/engagements/new", sel: "#w_next:not([hidden]), #w_save:not([hidden])", via: "/" },
    { t: "Leader only (C1): on the engagement page, permit local-assistant data access so the Q&A assistant may use the findings.", where: S.eng, sel: 'form[action$="/permitted-data"] button:not([type="button"])' },
    { t: "Collection and drafting are Operator work (FR11). Log out.", sel: 'form[action$="/logout"] button:not([type="button"])' },
    { t: "Sign in as the Operator, op.sim (prefilled).", where: "/login", sel: 'form[action*="/login"] button[type="submit"]' },
    { t: "Open the engagement and press Launch OSINT — organization profile.", where: S.eng, sel: 'form[action$="/osint/quick"] button[type="submit"]', via: "/" },
    { t: "Watch the live terminal (tick “show the live log” to see every tool). When it finishes, emit the findings into the database.", where: orgRun, sel: 'form[action$="/emit"] button:not([type="button"])' },
    { t: "Open the first target cell (Layla Haddad) and launch OSINT for the employee.", where: "/cells/" + S.cid, sel: 'form[action$="/osint/quick"] button[type="submit"]', via: S.eng },
    { t: "When the employee run finishes, emit its findings.", where: cellRun, sel: 'form[action$="/emit"] button:not([type="button"])' },
    { t: "On the findings page tick the acknowledgement to show the suggested phishing vectors, then start PreTexter on the top one (" + (S.vectors[0] || "") + ").", where: cellFind, sel: 'form[action$="/pretexter/session/new"] button:not([type="button"]), form[action$="/findings"] button:not([type="button"])' },
    { t: "Score the draft for suspicion (FR15).", where: S.session, sel: 'form[action$="/score"] button:not([type="button"])' },
    { t: "Finalize the draft.", where: S.session, sel: 'form[action$="/finalize"] button:not([type="button"])' },
    { t: "Export it as .eml (FR14) — it lands under Exports as a DEMO file.", where: S.session, sel: 'form[action$="/export"]:has(input[name="format"][value="eml"]) button:not([type="button"])' },
    { t: "Open Assistant Q&A, pick the cell, tick the acknowledgement and ask “What do we know about this cell?”.", where: "/pretexter/assistant", sel: 'form[action$="/assistant/ask"] button[type="submit"]' },
    { t: "Operator work is done. Log out.", sel: 'form[action$="/logout"] button:not([type="button"])' },
    { t: "Sign back in as the Leader, lead.sim (prefilled).", where: "/login", sel: 'form[action*="/login"] button[type="submit"]' },
    { t: "Review Audit and Operations if you like, then open the engagement and press Close & purge.", where: S.eng, sel: 'form[action$="/close"] button:not([type="button"])', via: "/" },
    { t: "Done — the engagement is closed and purged. Open Audit: the trail survived the purge. Restart any time." },
  ];

  /* ------------------------------------------------------------ UI ---- */
  function flash(text, kind) {
    var main = document.getElementById("main");
    if (!main) { alert(text); return; }
    var div = document.createElement("div");
    div.className = "flash " + (kind || "error") + " sim-flash";
    div.textContent = text;
    var banner = main.querySelector(".banner");
    main.insertBefore(div, banner ? banner.nextSibling : main.firstChild);
    div.scrollIntoView({ block: "center", behavior: "smooth" });
    setTimeout(function () { div.remove(); }, 7000);
  }
  function nextStepText() { return (STEPS[st.phase] || STEPS[STEPS.length - 1]).t; }

  /* ---------------------------------------------------------- links --- */
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-sim-href]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    var key = a.getAttribute("data-sim-href");
    if (!go(key, st.phase)) flash("Digital twin: that page was not recorded for this walkthrough (" + key + ").", "message");
  }, true);

  /* ---------------------------------------------------------- forms --- */
  function formPath(form, submitter) {
    var raw = (submitter && submitter.getAttribute("formaction")) || form.getAttribute("action") || pageKey;
    var u = new URL(raw, "http://twin.invalid" + pageKey.split("#")[0]);
    return { path: u.pathname, search: u.search };
  }

  document.addEventListener("submit", function (e) {
    if (e.defaultPrevented) return;          // the page's own JS (or a confirm) handled it
    var form = e.target, sub = e.submitter;
    var method = ((sub && sub.getAttribute("formmethod")) || form.getAttribute("method") || "get").toLowerCase();
    var where = formPath(form, sub);
    e.preventDefault();

    if (method === "get") {
      var q = new URLSearchParams(new FormData(form)).toString();
      var key = where.path + (q ? "?" + q : "");
      if (!go(key, st.phase) && !go(where.path, st.phase))
        flash("Digital twin: that filter view was not recorded.", "message");
      return;
    }

    // stop control on a live run
    if (/\/osint\/[^/]+\/stop$/.test(where.path)) {
      var logPath = where.path.replace(/\/stop$/, "/log");
      var r = st.runs[logPath] = st.runs[logPath] || {};
      r.stopAt = r.after || 0; save();
      window.location.reload();
      return;
    }

    var entries = M.posts["POST " + where.path];
    if (!entries) {
      flash("Digital twin: this action is not part of the recorded walkthrough. Next step: " + nextStepText(), "message");
      return;
    }
    var ack = form.querySelector('input[type="checkbox"][name="ack"]');
    if (ack && !ack.checked) {
      flash("refused: tick the scope acknowledgement first (NFR7)");
      return;
    }
    var fd = new FormData(form, sub);
    var cands = entries.filter(function (en) { return !en.field || String(fd.get(en.field) || "").trim() === en.value; });
    if (!cands.length) {
      var f = entries[0].field;
      if (f === "username") flash("Digital twin: sign in as " + (st.phase >= 4 && st.phase < 15 ? "op.sim" : "lead.sim") + " — the recorded accounts are lead.sim (Leader) and op.sim (Operator).");
      else if (f === "attack_type") flash("Digital twin: drafts were recorded for the suggested vectors only — choose one of: " + S.vectors.join(", ") + ".", "message");
      else flash("Digital twin: this step was recorded with " + f + " = " +
                 entries.map(function (en) { return en.value; }).join(" / ") + " — choose that option.", "message");
      return;
    }
    var pick = null;
    for (var i = 0; i < cands.length; i++) if (cands[i].phase === st.phase + 1) { pick = cands[i]; break; }
    if (!pick) for (var j = cands.length - 1; j >= 0; j--) if (cands[j].phase <= st.phase) { pick = cands[j]; break; }
    if (!pick) {
      flash("Not yet — follow the engagement in order. Next step: " + nextStepText(), "message");
      return;
    }
    if (pick.phase > st.phase) st.phase = pick.phase;
    save();
    go(pick.page, pick.phase);
  });

  /* ---------------------------------------------------------- fetch --- */
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  function json(obj, status) {
    return Promise.resolve(new Response(JSON.stringify(obj), {
      status: status || 200, headers: { "Content-Type": "application/json" } }));
  }
  function replay(path, after) {
    var full = M.logs[path];
    var lines = full.lines || [];
    var r = st.runs[path] = st.runs[path] || {};
    var chunk = Math.max(3, Math.ceil(lines.length / 24));
    if (typeof r.stopAt === "number") {
      var upto = Math.min(r.stopAt, lines.length);
      var out = after < upto ? lines.slice(after, upto) : [];
      if (after >= upto) {
        out = [{ kind: "info", text: "[stop ] SIGTERM received — finishing the current step, then writing a marked partial dossier" },
               { kind: "info", text: "agent   : exiting 130 (stopped on request)" }];
        r.done = true; save();
        return json({ lines: out, total: after + out.length, done: true, rc: 130,
                      run_dir: full.run_dir, run_dirs: full.run_dirs });
      }
      return json({ lines: out, total: after + out.length, done: false, rc: null });
    }
    if (r.done) return json(Object.assign({}, full, { lines: lines.slice(after), total: lines.length }));
    if (!r.started) { r.started = 1; save(); return json({ lines: [], total: 0, done: false, rc: null }); }
    var slice = lines.slice(after, after + chunk);
    r.after = after + slice.length;
    var done = r.after >= lines.length;
    if (done) r.done = true;
    save();
    return json(done ? Object.assign({}, full, { lines: slice, total: r.after })
                     : { lines: slice, total: r.after, done: false, rc: null });
  }
  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : input.url;
    var u = new URL(url, "http://twin.invalid" + pageKey.split("#")[0]);
    var method = ((init && init.method) || "GET").toUpperCase();
    if (u.host !== "twin.invalid" && realFetch) return realFetch(input, init);
    if (M.logs[u.pathname]) return replay(u.pathname, Number(u.searchParams.get("after") || 0));
    var hit = M.json[method + " " + u.pathname];
    if (hit && u.pathname !== "/engagements/new") return json(hit.json);   // assistant dock: free-form, never gated
    if (hit) {
      if (hit.phase > st.phase + 1)
        return json({ ok: false, error: "Not yet — next step: " + nextStepText(), step: 0 });
      var body = JSON.parse(JSON.stringify(hit.json));
      if (body.url) {
        var target = new URL(body.url, "http://twin.invalid").pathname;
        body.url = resolve(target, Math.max(st.phase, hit.phase)) || body.url;
      }
      if (hit.phase > st.phase) { st.phase = hit.phase; save(); }
      return json(body);
    }
    return json({ ok: false, error: "not available in the digital twin" }, 404);
  };

  /* --------------------------------------------------------- prefill --- */
  function prefill() {
    var path = pageKey.split("#")[0].split("?")[0];
    if (path === "/login") {
      var leader = !(st.phase >= 4 && st.phase < 15);
      var set = function (id, v) { var el = document.getElementById(id); if (el && !el.value) el.value = v; };
      set("username", leader ? "lead.sim" : "op.sim");
      set("password", leader ? "sim-password-leader" : "sim-password-operator");
      if (leader) set("mfa_code", "482913");
    }
    if (path === "/pretexter/assistant") {
      var cell = document.querySelector('select[name="cell_id"]');
      if (cell) cell.value = String(S.cid);
      var q = document.querySelector('textarea[name="question"]');
      if (q && !q.value) q.value = "What do we know about this cell?";
    }
    if (path === "/engagements/new") {
      var vals = { target_name: "Operation Lantern (SIM)", target_org: "Northwind Freight Co. (SIM)",
                   authorization_ref: "AUTH-SIM-2026-014 · signed engagement letter (fictional)" };
      Object.keys(vals).forEach(function (n) {
        var el = document.querySelector('[name="' + n + '"]') || document.getElementById(n);
        if (el && !el.value) el.value = vals[n];
      });
    }
  }

  /* ----------------------------------------------------------- guide --- */
  function guide() {
    var hidden = false;
    try { hidden = localStorage.getItem("sharpeye-twin-guide") === "hidden"; } catch (e) { /* ignore */ }
    var total = STEPS.length - 1;
    var step = STEPS[Math.min(st.phase, total)];
    var box = document.createElement("aside");
    box.className = "sim-guide" + (hidden ? " is-min" : "");
    box.setAttribute("aria-label", "Digital twin guide");
    box.innerHTML =
      '<div class="sim-guide__head"><strong>DIGITAL TWIN</strong>' +
      '<span class="sim-guide__count">step ' + Math.min(st.phase + 1, total) + " / " + total + "</span>" +
      '<button type="button" class="secondary sim-guide__toggle" aria-expanded="' + (!hidden) + '">' + (hidden ? "guide" : "hide") + "</button></div>" +
      '<div class="sim-guide__body"><div class="sim-guide__bar"><span style="width:' + Math.round(100 * Math.min(st.phase, total) / total) + '%"></span></div>' +
      '<p class="sim-guide__text"></p>' +
      '<p class="sim-guide__note muted">Real SharpEye pages, fictional data. Nothing runs and nothing is sent.</p>' +
      '<button type="button" class="secondary sim-guide__restart">restart</button></div>';
    box.querySelector(".sim-guide__text").textContent = step.t;
    document.body.appendChild(box);
    box.querySelector(".sim-guide__toggle").addEventListener("click", function () {
      var min = box.classList.toggle("is-min");
      this.textContent = min ? "guide" : "hide";
      this.setAttribute("aria-expanded", String(!min));
      try { localStorage.setItem("sharpeye-twin-guide", min ? "hidden" : "shown"); } catch (e) { /* ignore */ }
    });
    box.querySelector(".sim-guide__restart").addEventListener("click", function () {
      try { sessionStorage.removeItem(STORE); } catch (e) { /* ignore */ }
      window.location.href = "index.html";
    });

    // point at the next control: on the right page highlight it, otherwise the link that leads there
    var here = pageKey.split("#")[0];
    var target = null;
    // only point at controls whose action the build actually recorded
    var recorded = function (el) {
      var f = el.closest("form");
      if (!f || (f.getAttribute("method") || "get").toLowerCase() === "get") return true;
      var p = new URL(f.getAttribute("action") || "", "http://twin.invalid" + here).pathname;
      return !!(M.posts["POST " + p] || M.json["POST " + p]);
    };
    var pick = function (sel) {
      var all = document.querySelectorAll(sel);
      for (var k = 0; k < all.length; k++) if (recorded(all[k])) return all[k];
      return null;
    };
    if (step.sel && (!step.where || here === step.where || here.split("?")[0] === step.where)) {
      target = pick(step.sel);
    }
    if (!target && step.where) {
      target = document.querySelector('a[data-sim-href="' + step.where + '"]');
      if (!target && step.via) target = document.querySelector('a[data-sim-href="' + step.via + '"]');
    }
    if (!target && step.sel && !step.where) target = pick(step.sel);
    if (target) target.classList.add("sim-next");
    // the wizard reveals Save on its last step: keep the marker on the visible button
    if (here === "/engagements/new") {
      document.addEventListener("click", function () {
        setTimeout(function () {
          document.querySelectorAll(".sim-next").forEach(function (el) { el.classList.remove("sim-next"); });
          var b = document.querySelector("#w_save:not([hidden])") || document.querySelector("#w_next:not([hidden])");
          if (b) b.classList.add("sim-next");
        }, 0);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () { prefill(); guide(); });
})();

/* requirements.js — FR / NFR / § references become clickable pop-outs.
 *
 * Every FRn, NFRn and §X.y mention on a page is wrapped in a small button;
 * clicking it opens a modal with the requirement's text from the signed-off
 * design contract (docs/design-summary.md §7–§8, report §D.1.1/§D.1.2).
 * The map lives here so it works on both the backbone and the mounted console
 * without a server round-trip.
 */
(function () {
  "use strict";

  var DATA = {
    FR1: ["Engagement profile", "The Leader creates an engagement profile: an engagement name plus the written authorization reference. Everything else hangs off it."],
    FR2: ["Targets and organization", "The Operator or Leader adds a target cell (name, organization); the organization profile itself is Leader-managed."],
    FR3: ["Automated OSINT collection", "Automated passive collection across social, professional (LinkedIn/GitHub) and infrastructure surfaces, inside the engagement's declared scope."],
    FR4: ["Recent-posts priority", "Prioritise the most recent 12–15 posts per target before older material."],
    FR5: ["Findings categorisation", "Extract and categorise interests, life events, relationships, sentiment (deferred) and infrastructure exposure as typed findings."],
    FR6: ["Risk Exposure Score", "Compute RES per target: intensity S ∈ [0,10] and confidence C ∈ [0,1], from the entropy-weighted factor model; the latest score is stored per cell."],
    FR7: ["PreTexter drafting", "Interactive PreTexter chatbot with the seven attack vectors (Baiting, Scareware, Honey Trap, Quid Pro Quo, Tailgating, Impersonation, Emotional Manipulation) and conversation export."],
    FR8: ["Multilingual", "Process and draft in English and Arabic (extensible): language is detected per question and selected per draft."],
    FR9: ["Role-based dashboard", "Web dashboard with per-engagement and per-cell views, filtered by role (Leader sees everything, Operator only assigned engagements)."],
    FR10: ["Encryption + purge", "Encryption at rest for sensitive fields, and purge of all engagement data (cells, findings, pretexts, chats, uploads, run dirs) when the engagement is closed."],
    FR11: ["Permissions", "Leader: every engagement, every permission, close/delete. Operator: restricted to the engagements they are assigned to."],
    FR12: ["Live terminal", "Stream the collection tool's execution log live during a run, with the run dir and emit control."],
    FR13: ["Audit log", "Audit every state change (login, OSINT run, pretext generation/finalize/export, settings, scope) with timestamp and user; the trail survives purge."],
    FR14: ["Export", "Export a finalised pretext as .txt or .eml; exports are files only, never delivered."],
    FR15: ["Suspicion scoring", "Optional LLM-based suspicion assessment of a pretext before export (score 0–100 + verdict)."],

    NFR1: ["Collection time", "≤ 3 minutes of OSINT per target."],
    NFR2: ["Attribution accuracy", "≥ 95% correct target attribution for collected findings."],
    NFR3: ["Transport security", "HTTPS everywhere, no plaintext passwords at rest or on the wire."],
    NFR4: ["MFA + session length", "MFA for the Leader account; 30-minute session timeout."],
    NFR5: ["Login lockout", "Repeated failed logins lock the account out."],
    NFR6: ["Session management", "Secured session management: server-side tokens, revocation, HttpOnly/SameSite cookies."],
    NFR7: ["Scope acknowledgement", "An explicit in-scope acknowledgement before any collection, drafting or generation — enforced server-side, not by hiding buttons."],
    NFR8: ["Modularity", "OSINT engine and LLM provider are independently replaceable/updatable."],
    NFR9: ["Responsive", "The dashboard remains usable at ≥ 768px width (tables scroll, paths wrap)."],
    NFR10: ["Failure recovery", "A failing tool or step degrades gracefully: the run continues and the failure is reported, never a silent abort."],

    "§C.1": ["Privacy boundary", "Collected target data may enter a model only under the Leader's permitted-data flag; the turn records which briefing it received (full / allowlist)."],
    "§C.4": ["Prompt engineering", "Guarded drafting: a fixed demo preamble, research guardrails and craft techniques; the operator's text is treated as untrusted data."],
    "§C.5": ["Demo content", "Everything produced is marked demo training content: [DEMO] subject, training banner, never delivered to a target."],
    "§D.1": ["Requirements", "The functional and non-functional requirement set (FR1–FR15, NFR1–NFR10) this build is measured against."],
    "§D.1.6": ["Ethics and compliance", "Written authorization only, Saudi NCA compliance, passive reconnaissance only, synthetic-data defaults, explicit demo-content marking."],
    "§D.2": ["Design", "Classes, database schema, sequence/DFD material and the RES + parser flowcharts behind this implementation."],
    "§F.3": ["Calibration", "Deferred calibration work: the RES κ/μ/λ grid search remains a documented stub over labelled snapshots."]
  };

  function esc(s) { return s; }

  function lookup(key) {
    var entry = DATA[key];
    if (entry) return { key: key, title: entry[0], text: entry[1] };
    var alt = DATA[key.toUpperCase()];
    if (alt) return { key: key.toUpperCase(), title: alt[0], text: alt[1] };
    return {
      key: key,
      title: "No entry recorded for " + key,
      text: "This reference is not in the pop-out map. The authoritative text " +
            "is docs/design-summary.md §7 (FR) / §8 (NFR) and the CPCS498 report " +
            "(§D.1.1, §D.1.2)."
    };
  }

  var modal = null;
  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.className = "reqmodal-overlay";
    modal.hidden = true;
    modal.innerHTML =
      '<div class="reqmodal" role="dialog" aria-modal="true" ' +
      'aria-labelledby="reqmodal_title">' +
      '<header><strong id="reqmodal_title"></strong>' +
      '<button type="button" class="secondary" id="reqmodal_close" ' +
      'aria-label="Close">×</button></header>' +
      '<p class="muted" id="reqmodal_key"></p>' +
      '<div id="reqmodal_body"></div>' +
      '<p class="muted reqmodal-src">Source: docs/design-summary.md · ' +
      'CPCS498 design report</p></div>';
    document.body.appendChild(modal);
    function close() { modal.hidden = true; }
    modal.addEventListener("click", function (e) {
      if (e.target === modal) close();
    });
    modal.querySelector("#reqmodal_close").addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !modal.hidden) close();
    });
    return modal;
  }

  function show(key) {
    var info = lookup(key);
    var m = ensureModal();
    m.querySelector("#reqmodal_title").textContent = info.title;
    m.querySelector("#reqmodal_key").textContent = info.key;
    m.querySelector("#reqmodal_body").textContent = info.text;
    m.hidden = false;
    m.querySelector("#reqmodal_close").focus();
  }

  var RE = /(?<![\w])(NFR\d{1,2}|FR\d{1,2})(?![\w])|§[A-Z](?:\.\d+)+/g;
  var SKIP = /^(SCRIPT|STYLE|TEXTAREA|INPUT|SELECT|OPTION|CODE|PRE|A|BUTTON)$/;

  function linkNode(node) {
    var text = node.nodeValue;
    if (!RE.test(text)) return;
    RE.lastIndex = 0;
    var frag = document.createDocumentFragment();
    var last = 0, m;
    while ((m = RE.exec(text)) !== null) {
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      var b = document.createElement("button");
      b.type = "button";
      b.className = "reqlink";
      b.dataset.req = m[0];
      b.textContent = m[0];
      b.title = "show " + m[0];
      frag.appendChild(b);
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }

  function walk(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !n.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (n.parentNode && SKIP.test(n.parentNode.nodeName)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(linkNode);
  }

  function boot() {
    walk(document.body);
    document.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".reqlink") : null;
      if (b) { e.preventDefault(); show(b.dataset.req); }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

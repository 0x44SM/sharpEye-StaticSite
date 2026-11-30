/* SharpEye executive demo.
   Every number on these screens comes from one real run of the SharpEye
   platform against a fictional company (Northwind Freight Co.): 89 graded
   findings, risk scores from the real scoring engine, the ranked training
   scenarios and the suspicion score of the drafted scenario. The demo only
   replays that run as a guided story; nothing is collected or sent. */
(function () {
    "use strict";

    var DATA = {
        client: "Northwind Freight Co. (SIM)",
        engagement: "Operation Lantern",
        authorization: "AUTH-SIM-2026-014 · signed engagement letter",
        scope: [
            ["fa-globe", "northwind-sim.example"],
            ["fa-link", "careers portal"],
            ["fa-server", "203.0.113.0/28"],
            ["fa-envelope", "public mailbox"],
        ],
        people: ["Layla Haddad · IT Service Desk Lead", "Omar Rahimi · Finance Officer", "Sara Kanaan · HR Coordinator"],
        checks: 39,
        recovered: 1,
        lanes: [
            { name: "Domains & infrastructure", n: 33, icon: "fa-network-wired",
              insights: ["7 subdomains publicly mapped — including the VPN and the staff sign-in portal",
                         "Hosting provider and IP block identified",
                         "Web stack fingerprinted: CMS and server versions are visible",
                         "Email-spoofing protection is weak (DMARC policy: none)"] },
            { name: "Email exposure", n: 21, icon: "fa-at",
              insights: ["4 public mailboxes found: info, careers, IT help, press",
                         "Employee address pattern confirmed from public sources"] },
            { name: "Social & web presence", n: 19, icon: "fa-share-nodes",
              insights: ["Company page and staff roles visible on professional networks",
                         "Target employee active on 5 platforms; recent posts mention the company"] },
            { name: "People & relationships", n: 6, icon: "fa-users",
              insights: ["Interests and associates of the employee are publicly linkable"] },
            { name: "Breach exposure", n: 10, icon: "fa-unlock-keyhole",
              insights: ["The company domain appears in 3 breach corpora",
                         "The employee's work address appears in 2 historic breaches"] },
        ],
        ticker: [
            [0, "Mapped 7 public subdomains, including a staff sign-in portal"],
            [4, "Company domain found in 3 breach corpora"],
            [0, "Identified the hosting provider and IP block"],
            [1, "4 public contact mailboxes discovered"],
            [0, "Email-spoofing protection is weak (DMARC: none)", "warn"],
            [0, "Public documents leak author and software metadata"],
            [2, "Staff roles listed on professional networks"],
            [2, "Employee active on 5 platforms"],
            [3, "Associates and interests linkable to the employee"],
            [4, "Employee work address present in 2 historic breaches"],
            [0, "1 source timed out — skipped automatically, run continued", "warn"],
        ],
        confidence: { a: 31, b: 54, c: 4 },
        org: { s: 6.7, c: 50 },
        person: { name: "Layla Haddad", role: "IT Service Desk Lead", s: 4.0, c: 38,
                  drivers: [["Online activity", 5.5], ["Account footprint", 3.3], ["Identity linkability", 3.3]] },
        scenarios: [
            ["Impersonation", 32, "7 social posts · 8 reachable contact points"],
            ["Baiting", 27, "2 breach records · active social presence"],
            ["Honey Trap", 24, "6 named associates · active social presence"],
            ["Emotional Manipulation", 21, "breach exposure · named associates"],
            ["Quid Pro Quo", 14, "named associates"],
        ],
        suspicion: 20,
        total: 89,
    };

    var STEPS = ["Scope", "Discover", "Analyze", "Score", "Act", "Close"];
    var st = { step: 0, reached: 0, discovered: false, scored: false, trained: false, closed: false, lane: 0 };
    var timers = [];
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    function clearTimers() { timers.forEach(clearTimeout); timers = []; }
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pace = reduced ? 0.15 : 1;

    function kpi(id, value) {
        var el = document.getElementById(id);
        el.textContent = value;
        el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    }
    function count(el, to, ms, fmt) {
        var t0 = performance.now();
        fmt = fmt || function (v) { return Math.round(v); };
        (function tick(now) {
            var p = Math.min(1, (now - t0) / (ms * pace || 1));
            el.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
            if (p < 1) requestAnimationFrame(tick);
        })(t0);
    }

    function stepper() {
        $("#stepper").innerHTML = STEPS.map(function (s, i) {
            var cls = i === st.step ? "is-on" : i <= st.reached ? "is-done" : "";
            return '<li class="' + cls + '"' + (i <= st.reached && i !== st.step ? ' role="button" tabindex="0" data-go="' + i + '"' : "") +
                   '><b>0' + (i + 1) + '</b><span class="t">' + s + "</span></li>";
        }).join("");
    }
    function go(i) {
        clearTimers();
        st.step = i;
        if (i > st.reached) st.reached = i;
        stepper();
        $("#stage").innerHTML = SCENES[i]();
        if (BIND[i]) BIND[i]();
        window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
        var b = $(".btn-primary:not(:disabled)", $("#stage"));
        if (b) b.classList.add("pulse");
    }
    function next() { go(Math.min(st.step + 1, STEPS.length)); }

    function scene(kicker, title, lead, points, actions, right) {
        return '<section class="scene"><div>' +
            '<p class="kicker">' + kicker + "</p><h1>" + title + '</h1><p class="lead">' + lead + "</p>" +
            (points ? '<ul class="points">' + points.map(function (p) { return '<li><i class="fa-solid ' + p[0] + '"></i><span>' + p[1] + "</span></li>"; }).join("") + "</ul>" : "") +
            '<div class="btn-row">' + actions + "</div></div><div>" + right + "</div></section>";
    }
    function termCard(title, inner, label) {
        return '<div class="card"><div class="term-head"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span><span>' +
               (label || "sharpeye://engagement") + "</span></div><h3>" + title + "</h3>" + inner + "</div>";
    }

    /* ------------------------------------------------------------ scenes */
    var SCENES = [];

    SCENES[0] = function () {
        return scene("Step 01 · Scope", "Start from a <span>signed</span> mandate",
            "Every engagement begins with written authorization and a locked scope. SharpEye never looks outside it.",
            [["fa-file-signature", "Authorization reference required before anything runs"],
             ["fa-crosshairs", "Only declared assets and people are in scope"],
             ["fa-user-lock", "Leader sets up, operators execute — roles are enforced"]],
            '<button class="btn btn-primary" id="go">[ AUTHORIZE &amp; START ]</button>',
            termCard('<i class="fa-solid fa-briefcase"></i> ' + DATA.engagement,
                '<dl class="kv"><dt>Client</dt><dd>' + DATA.client + "</dd><dt>Authorization</dt><dd>" + DATA.authorization +
                '</dd><dt>Assets in scope</dt><dd><div class="chips">' +
                DATA.scope.map(function (s) { return '<span class="chip"><i class="fa-solid ' + s[0] + '"></i>' + s[1] + "</span>"; }).join("") +
                "</div></dd><dt>People in scope</dt><dd>" + DATA.people.join("<br>") + "</dd></dl>") +
            '<div class="card"><h3><i class="fa-solid fa-shield-halved"></i> Built-in assurance</h3><div class="badges">' +
            '<div class="badge"><i class="fa-solid fa-key"></i>Multi-factor sign-in</div>' +
            '<div class="badge"><i class="fa-solid fa-user-shield"></i>Role-based access</div>' +
            '<div class="badge"><i class="fa-solid fa-lock"></i>Encrypted at rest</div>' +
            '<div class="badge"><i class="fa-solid fa-clipboard-list"></i>Every action audited</div></div></div>');
    };

    SCENES[1] = function () {
        return scene("Step 02 · Discover", "Passive intelligence, <span>fully automated</span>",
            "One click runs the whole collection across the organization and its people, from public sources and within the authorized scope.",
            [["fa-bolt", DATA.checks + " automated checks in one sweep"],
             ["fa-eye-slash", "Passive collection — no contact with any person"],
             ["fa-rotate", "A failing source is skipped; the run never stops"]],
            '<button class="btn btn-primary" id="run"' + (st.discovered ? " disabled" : "") + '>[ RUN DISCOVERY ]</button>' +
            '<button class="btn btn-secondary" id="go"' + (st.discovered ? "" : " disabled") + ">[ SEE FINDINGS ]</button>",
            termCard('<i class="fa-solid fa-satellite-dish"></i> Intelligence collected',
                '<div class="lanes">' + DATA.lanes.map(function (l, i) {
                    return '<div class="lane"><div class="lane__head"><span><i class="fa-solid ' + l.icon + '" style="color:var(--primary);margin-right:8px"></i>' +
                        l.name + '</span><b id="ln' + i + '">' + (st.discovered ? l.n : 0) + '</b></div><div class="lane__track"><div class="lane__fill" id="lf' + i +
                        '" style="width:' + (st.discovered ? Math.round(100 * l.n / 33) : 0) + '%"></div></div></div>';
                }).join("") + '</div><div class="ticker" id="ticker">' +
                (st.discovered ? '<div><i class="fa-solid fa-check"></i>Sweep complete — ' + DATA.total + " findings in " + DATA.checks + " checks</div>"
                               : '<div class="muted small">Waiting for launch…</div>') + "</div>", "sharpeye://discovery"));
    };

    SCENES[2] = function () {
        var c = DATA.confidence, t = DATA.total;
        return scene("Step 03 · Analyze", "<span>" + DATA.total + "</span> findings, graded and explained",
            "Raw results become evidence: deduplicated, categorized and graded by how strongly each one is corroborated.",
            [["fa-layer-group", "Grouped into business-readable categories"],
             ["fa-scale-balanced", "Every finding carries a confidence grade"],
             ["fa-magnifying-glass-chart", "Click a category to see what it means"]],
            '<button class="btn btn-primary" id="go">[ NEXT: RISK SCORE ]</button>',
            '<div class="stats">' +
            '<div class="stat"><strong>' + t + "</strong><span>verified findings</span></div>" +
            '<div class="stat"><strong>' + Math.round(100 * c.a / t) + "%</strong><span>high confidence</span></div>" +
            '<div class="stat"><strong>5</strong><span>exposure categories</span></div>' +
            '<div class="stat"><strong>0</strong><span>out-of-scope records</span></div></div>' +
            termCard('<i class="fa-solid fa-chart-column"></i> Exposure by category',
                '<div class="bars">' + DATA.lanes.map(function (l, i) {
                    return '<button type="button" class="barrow' + (i === st.lane ? " is-on" : "") + '" data-lane="' + i + '"><span>' + l.name +
                        '</span><span class="track"><span class="fill" style="display:block" data-w="' + Math.round(100 * l.n / 33) + '"></span></span><b>' + l.n + "</b></button>";
                }).join("") + '</div><ul class="insight" id="insight"></ul>' +
                '<p class="small muted" style="margin-top:14px">Confidence mix</p><div class="conf">' +
                '<span class="a" style="width:' + (100 * c.a / t) + '%"></span><span class="b" style="width:' + (100 * c.b / t) + '%"></span><span class="c" style="width:' + (100 * c.c / t) + '%"></span></div>' +
                '<div class="legend"><span><i style="background:var(--primary)"></i>High · ' + c.a + '</span><span><i style="background:var(--primary-dark)"></i>Medium · ' + c.b +
                '</span><span><i style="background:#2c4a3c"></i>Low · ' + c.c + "</span></div>", "sharpeye://findings"));
    };

    function gauge(id, value, label, amber) {
        var r = 80, circ = Math.PI * r;
        return '<div class="gauge"><svg viewBox="0 0 200 120" role="img" aria-label="' + label + " risk " + value + ' out of 10">' +
            '<path class="track" d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke-width="14"/>' +
            '<path class="arc' + (amber ? " amber" : "") + '" id="' + id + '" d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke-width="14" stroke-linecap="round" stroke-dasharray="' + circ +
            '" stroke-dashoffset="' + (st.scored ? circ * (1 - value / 10) : circ) + '"/>' +
            '<text x="100" y="92" font-size="34" id="' + id + 't">' + (st.scored ? value.toFixed(1) : "—") + '</text><text x="100" y="114" font-size="11" fill="#7c9c8d" style="fill:#7c9c8d">OUT OF 10</text></svg>' +
            '<div class="lbl">' + label + "</div></div>";
    }

    SCENES[3] = function () {
        var o = DATA.org, p = DATA.person;
        return scene("Step 04 · Score", "One <span>explainable</span> risk number",
            "The Risk Exposure Score turns the evidence into a 0–10 rating with a confidence level. Same evidence, same score — every point traces back to a finding.",
            [["fa-gauge-high", "Organization and per-person scores"],
             ["fa-list-check", "Top risk drivers shown, not hidden"],
             ["fa-chart-line", "History kept, so improvement is measurable"]],
            '<button class="btn btn-primary" id="score"' + (st.scored ? " disabled" : "") + '>[ CALCULATE RISK ]</button>' +
            '<button class="btn btn-secondary" id="go"' + (st.scored ? "" : " disabled") + ">[ TURN INTO TRAINING ]</button>",
            termCard('<i class="fa-solid fa-gauge-high"></i> Risk Exposure Score',
                '<div class="gauges">' + gauge("g1", o.s, "Organization", true) + gauge("g2", p.s, p.name + " · employee") + "</div>" +
                '<div class="gauges" style="margin-top:10px"><div style="text-align:center"><span class="level elev">Elevated · confidence ' + o.c +
                '%</span></div><div style="text-align:center"><span class="level mod">Moderate · confidence ' + p.c + "%</span></div></div>" +
                '<p class="small muted" style="margin:18px 0 8px">Top risk drivers · ' + p.name + "</p>" +
                '<div class="bars">' + p.drivers.map(function (d) {
                    return '<div class="barrow" style="cursor:default"><span>' + d[0] + '</span><span class="track"><span class="fill" style="display:block" data-w="' +
                        (st.scored ? d[1] * 10 : 0) + '"></span></span><b>' + d[1].toFixed(1) + "</b></div>";
                }).join("") + '</div><p class="small muted" style="margin-top:12px"><i class="fa-solid fa-circle-info" style="color:var(--primary)"></i> Confidence is honest: factors with no evidence yet lower it instead of being guessed.</p>',
                "sharpeye://risk-score"));
    };

    SCENES[4] = function () {
        var p = DATA.person;
        return scene("Step 05 · Act", "Turn exposure into <span>awareness training</span>",
            "SharpEye ranks the social-engineering scenarios this employee is most exposed to, and drafts a training example grounded in the actual findings.",
            [["fa-ranking-star", "Scenarios ranked from the evidence, with reasons"],
             ["fa-shield-heart", "Guardrails: every draft is DEMO-marked and never sent"],
             ["fa-language", "English and Arabic"]],
            '<button class="btn btn-primary" id="train"' + (st.trained ? " disabled" : "") + '>[ GENERATE TRAINING SCENARIO ]</button>' +
            '<button class="btn btn-secondary" id="go"' + (st.trained ? "" : " disabled") + ">[ CLOSE ENGAGEMENT ]</button>",
            termCard('<i class="fa-solid fa-ranking-star"></i> Recommended scenarios · ' + p.name,
                DATA.scenarios.map(function (s, i) {
                    return '<div class="scen' + (i === 0 ? " is-top" : "") + '"><span class="rank">#' + (i + 1) + "</span><span>" + s[0] + (i === 0 ? ' <span class="chip" style="margin-left:6px">selected</span>' : "") +
                        "<small>" + s[2] + '</small></span><span class="track"><span class="fill" style="display:block" data-w="' + Math.round(100 * s[1] / 32) + '"></span></span></div>';
                }).join(""), "sharpeye://pretexter") +
            '<div class="card" id="tcard"' + (st.trained ? "" : ' style="display:none"') + '><h3><i class="fa-solid fa-envelope-open-text"></i> Training scenario · ' + DATA.scenarios[0][0] + "</h3>" +
            '<div class="checks">' +
            ['Grounded in this employee\'s findings', "Safety guardrails passed · DEMO-marked",
             "Suspicion check: " + DATA.suspicion + "/100 — realistic enough to train on", "Exported for the awareness platform (.eml)"].map(function (t, i) {
                return '<div class="check' + (st.trained ? " is-done" : "") + '" id="ck' + i + '"><i class="fa-solid ' + (st.trained ? "fa-circle-check" : "fa-circle") + '"></i>' + t + "</div>";
            }).join("") + '</div><div class="withheld"><i class="fa-solid fa-lock"></i><span>Scenario content is available to authorized operators only and is not shown in this public demo.</span></div></div>');
    };

    SCENES[5] = function () {
        if (st.closed) return summary();
        return scene("Step 06 · Close", "Close cleanly, <span>keep the proof</span>",
            "When the engagement ends, the collected data is backed up encrypted and purged. The audit trail stays, so every action remains accountable.",
            [["fa-box-archive", "Encrypted backup, kept for 30 days"],
             ["fa-trash-can", "All engagement data removed in one step"],
             ["fa-clipboard-check", "Audit trail survives the purge"]],
            '<button class="btn btn-primary" id="close">[ CLOSE &amp; PURGE ]</button>',
            termCard('<i class="fa-solid fa-power-off"></i> Close engagement · ' + DATA.engagement,
                '<div class="checks">' + ["Encrypted backup created (kept 30 days)", DATA.total + " findings purged", "3 target profiles purged",
                    "Scope, run data and drafts purged", "Audit trail preserved"].map(function (t, i) {
                    return '<div class="check" id="cl' + i + '"><i class="fa-solid fa-circle"></i>' + t + "</div>";
                }).join("") + "</div>", "sharpeye://close"));
    };

    function summary() {
        return '<section class="scene summary" style="grid-template-columns:1fr"><div>' +
            '<p class="kicker">Engagement complete</p><h1>From mandate to <span>measurable risk</span> — end to end</h1>' +
            '<p class="lead">What one SharpEye engagement delivered for ' + DATA.client.replace(" (SIM)", "") + ' (fictional):</p>' +
            '<div class="stats">' +
            '<div class="stat"><strong>' + DATA.checks + '</strong><span>automated checks</span></div>' +
            '<div class="stat"><strong>' + DATA.total + '</strong><span>graded findings</span></div>' +
            '<div class="stat"><strong>' + DATA.org.s.toFixed(1) + '</strong><span>organization risk / 10</span></div>' +
            '<div class="stat"><strong>' + DATA.scenarios.length + '</strong><span>ranked training scenarios</span></div>' +
            '<div class="stat"><strong>0</strong><span>engagement records left after close</span></div></div>' +
            '<div class="values">' +
            '<div class="value"><h4>Automated discovery</h4>One click replaces manual searching across public sources — without contacting anyone.</div>' +
            '<div class="value"><h4>Explainable risk</h4>A repeatable 0–10 score with its drivers and confidence — easy to report, easy to track.</div>' +
            '<div class="value"><h4>Training that fits</h4>Awareness scenarios built from each person\'s real exposure, in English and Arabic.</div>' +
            '<div class="value"><h4>Privacy by design</h4>MFA, role-based access, encryption at rest, full audit trail and purge on close.</div></div>' +
            '<div class="btn-row" style="margin-top:24px"><button class="btn btn-primary" id="replay">[ REPLAY DEMO ]</button></div></div></section>';
    }

    /* ------------------------------------------------------------ binds */
    var BIND = [];
    BIND[0] = function () { $("#go").onclick = next; };

    BIND[1] = function () {
        if ($("#go")) $("#go").onclick = next;
        var run = $("#run");
        if (!run) return;
        run.onclick = function () {
            run.disabled = true; run.classList.remove("pulse");
            var ticker = $("#ticker"); ticker.innerHTML = "";
            var per = 900 * pace;
            DATA.lanes.forEach(function (l, i) {
                later(function () {
                    $("#lf" + i).style.width = Math.round(100 * l.n / 33) + "%";
                    count($("#ln" + i), l.n, 1600);
                }, 350 * pace + i * per);
            });
            DATA.ticker.forEach(function (e, i) {
                later(function () {
                    var d = document.createElement("div");
                    if (e[2]) d.className = e[2];
                    d.innerHTML = '<i class="fa-solid ' + (e[2] ? "fa-triangle-exclamation" : "fa-check") + '"></i>' + e[1];
                    ticker.appendChild(d);
                    while (ticker.children.length > 6) ticker.removeChild(ticker.firstChild);
                }, 300 * pace + i * (per * DATA.lanes.length / DATA.ticker.length));
            });
            later(function () {
                st.discovered = true;
                var d = document.createElement("div");
                d.innerHTML = '<i class="fa-solid fa-flag-checkered"></i><b>Sweep complete — ' + DATA.total + " findings from " + DATA.checks + " checks</b>";
                ticker.appendChild(d);
                kpi("k-findings", DATA.total);
                var g = $("#go"); g.disabled = false; g.classList.add("pulse");
            }, 600 * pace + DATA.lanes.length * per);
        };
    };

    BIND[2] = function () {
        $("#go").onclick = next;
        later(function () { $$(".fill[data-w]").forEach(function (f) { f.style.width = f.getAttribute("data-w") + "%"; }); }, 80);
        function show(i) {
            st.lane = i;
            $$(".barrow").forEach(function (b) { b.classList.toggle("is-on", Number(b.getAttribute("data-lane")) === i); });
            $("#insight").innerHTML = DATA.lanes[i].insights.map(function (t) { return "<li>" + t + "</li>"; }).join("");
        }
        $$(".barrow").forEach(function (b) { b.onclick = function () { show(Number(b.getAttribute("data-lane"))); }; });
        show(st.lane);
    };

    BIND[3] = function () {
        if ($("#go")) $("#go").onclick = next;
        var btn = $("#score");
        if (st.scored) { $$(".fill[data-w]").forEach(function (f) { f.style.width = f.getAttribute("data-w") + "%"; }); return; }
        btn.onclick = function () {
            btn.disabled = true; btn.classList.remove("pulse");
            var circ = Math.PI * 80;
            [["g1", DATA.org.s], ["g2", DATA.person.s]].forEach(function (g, i) {
                later(function () {
                    $("#" + g[0]).style.strokeDashoffset = circ * (1 - g[1] / 10);
                    count($("#" + g[0] + "t"), g[1], 1500, function (v) { return v.toFixed(1); });
                }, 150 + i * 500 * pace);
            });
            later(function () {
                $$(".fill[data-w]").forEach(function (f, i) {
                    f.setAttribute("data-w", DATA.person.drivers[i][1] * 10);
                    f.style.width = DATA.person.drivers[i][1] * 10 + "%";
                });
            }, 900 * pace);
            later(function () {
                st.scored = true;
                kpi("k-risk", DATA.org.s.toFixed(1) + " / 10");
                var g = $("#go"); g.disabled = false; g.classList.add("pulse");
            }, 1900 * pace);
        };
    };

    BIND[4] = function () {
        if ($("#go")) $("#go").onclick = next;
        later(function () { $$(".fill[data-w]").forEach(function (f) { f.style.width = f.getAttribute("data-w") + "%"; }); }, 80);
        var btn = $("#train");
        if (st.trained) return;
        btn.onclick = function () {
            btn.disabled = true; btn.classList.remove("pulse");
            var card = $("#tcard"); card.style.display = "";
            card.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
            [0, 1, 2, 3].forEach(function (i) {
                later(function () {
                    var c = $("#ck" + i); c.className = "check is-run"; $("i", c).className = "fa-solid fa-spinner fa-spin";
                }, i * 900 * pace);
                later(function () {
                    var c = $("#ck" + i); c.className = "check is-done"; $("i", c).className = "fa-solid fa-circle-check";
                }, i * 900 * pace + 750 * pace);
            });
            later(function () {
                st.trained = true;
                kpi("k-train", "1 ready");
                var g = $("#go"); g.disabled = false; g.classList.add("pulse");
            }, 3700 * pace);
        };
    };

    BIND[5] = function () {
        if (st.closed) { $("#replay").onclick = restart; return; }
        var btn = $("#close");
        btn.onclick = function () {
            btn.disabled = true; btn.classList.remove("pulse");
            [0, 1, 2, 3, 4].forEach(function (i) {
                later(function () {
                    var c = $("#cl" + i); c.className = "check is-run"; $("i", c).className = "fa-solid fa-spinner fa-spin";
                }, i * 650 * pace);
                later(function () {
                    var c = $("#cl" + i); c.className = "check is-done"; $("i", c).className = "fa-solid fa-circle-check";
                }, i * 650 * pace + 550 * pace);
            });
            later(function () {
                st.closed = true;
                kpi("k-data", "Purged ✓");
                st.reached = STEPS.length - 1;
                go(5);
            }, 5 * 650 * pace + 700 * pace);
        };
    };

    function restart() {
        st = { step: 0, reached: 0, discovered: false, scored: false, trained: false, closed: false, lane: 0 };
        ["k-findings", "k-risk", "k-train", "k-data"].forEach(function (id) { document.getElementById(id).textContent = "—"; });
        go(0);
    }

    document.addEventListener("click", function (e) {
        var li = e.target.closest && e.target.closest("[data-go]");
        if (li) go(Number(li.getAttribute("data-go")));
    });
    document.addEventListener("keydown", function (e) {
        var li = e.target.closest && e.target.closest("[data-go]");
        if (li && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(Number(li.getAttribute("data-go"))); }
    });

    go(0);
})();

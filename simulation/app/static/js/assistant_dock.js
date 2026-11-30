(function () {
  "use strict";
  var btn = document.getElementById("adock_btn");
  if (!btn) return;
  var panel = document.getElementById("adock_panel");
  var log = document.getElementById("adock_log");
  var form = document.getElementById("adock_form");
  var input = document.getElementById("adock_q");
  var where = document.getElementById("adock_where");
  var close = document.getElementById("adock_close");
  var send = form.querySelector("button[type=submit]");

  function setOpen(open) {
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && !log.dataset.hello) {
      log.dataset.hello = "1";
      addBot("Ask me anything — platform help, security concepts, general " +
             "questions — or give me a seed to collect: “check +9665…”, " +
             "“run email ada@example.com”.");
      where.textContent = location.pathname;
    }
    if (open) input.focus();
  }

  function bubble(text, cls) {
    var div = document.createElement("div");
    div.className = "adock-msg " + (cls || "bot");
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }
  function addBot(text) { return bubble(text, "bot"); }
  function addUser(text) { return bubble(text, "user"); }

  function typing() {
    var div = document.createElement("div");
    div.className = "adock-msg bot adock-typing-bubble";
    div.innerHTML = '<span class="adock-typing" role="status" ' +
      'aria-label="assistant is typing">' +
      '<span class="dot"></span><span class="dot"></span>' +
      '<span class="dot"></span><span class="label">thinking…</span></span>';
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
    return div;
  }

  function render(data) {
    var msg = addBot(data.answer || "(no answer)");
    (data.links || []).forEach(function (l) {
      var a = document.createElement("a");
      a.href = l.url;
      a.textContent = l.label;
      a.className = "adock-link";
      msg.appendChild(document.createElement("br"));
      msg.appendChild(a);
    });
    if (data.action && data.action.url) {
      var go = document.createElement("a");
      go.href = data.action.url;
      go.textContent = data.action.label || "open \u2192";
      go.className = "btn adock-go";
      msg.appendChild(document.createElement("br"));
      msg.appendChild(go);
    }
    if (data.needs_ack) {
      var note = document.createElement("div");
      note.className = "muted adock-note";
      note.textContent = "Tip: tick “scope acknowledged (NFR7)” and send again.";
      msg.appendChild(note);
    }
  }

  function busy(on) {
    send.disabled = on;
    input.readOnly = on;
    btn.classList.toggle("adock-busy", on);
  }

  btn.addEventListener("click", function () {
    setOpen(panel.hidden);
  });
  close.addEventListener("click", function () { setOpen(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !panel.hidden) setOpen(false);
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (send.disabled) return;
    var q = (input.value || "").trim();
    if (!q) return;
    addUser(q);
    input.value = "";
    busy(true);
    var wait = typing();
    var fd = new FormData(form);
    fd.set("question", q);
    fetch("/assistant/ask", { method: "POST", body: fd })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        wait.remove();
        render(data);
      })
      .catch(function (err) {
        wait.remove();
        addBot("assistant unavailable: " + err);
      })
      .then(function () {
        busy(false);
        input.focus();
      });
  });
})();

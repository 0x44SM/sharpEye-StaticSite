/* theme.js — the light/dark toggle (the boot script in base.html already set
   <html data-theme> before first paint). One button, one stored choice; the
   stylesheet does the rest, so a new component needs no theme code of its own. */
(function () {
  var root = document.documentElement;
  var btn = document.querySelector("[data-theme-toggle]");
  if (!btn) return;

  function paint() {
    var light = root.dataset.theme === "light";
    btn.setAttribute("aria-pressed", light ? "true" : "false");
    var label = btn.querySelector("[data-theme-label]");
    if (label) label.textContent = light ? "light" : "dark";
  }

  btn.addEventListener("click", function () {
    var next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;                    // stylesheet switches here
    try { localStorage.setItem("sharpeye-theme", next); } catch (e) { /* private mode */ }
    paint();
  });

  paint();
})();

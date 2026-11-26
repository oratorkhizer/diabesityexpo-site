/* Bot protection for the forms on this site: Cloudflare Turnstile, rendered
   invisibly ('interaction-only'), plus the time the form has been on screen.
   Usage: var g = BotGuard(emptyDivInsideForm); ... token = await g.wait(); g.ms(); g.reset(); */
(function () {
  if (typeof window === "undefined") return;
  var SITEKEY = "0x4AAAAAAFZJWkXyld4s97kl";
  var loading = null;
  function load() {
    if (window.turnstile) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res) {
      var s = document.createElement("script");
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      s.async = true; s.onload = function () { res(); }; s.onerror = function () { res(); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function Guard(el) {
    var g = this; g.t0 = Date.now(); g.token = ""; g.id = null; g.on = !!(SITEKEY && el);
    g.el = el; g.started = false;
    if (!g.on) return;
    // Turnstile is about 1.5 MB, so it is fetched only when the visitor starts
    // on this form (focus, tap or typing), not with the page. A submit before
    // that starts it too (see wait), and so does scrolling to near the form.
    var form = el.closest ? el.closest("form") : null;
    if (!form) { g.start(); return; }
    var kick = function () { g.start(); };
    ["focusin", "pointerdown", "input", "touchstart"].forEach(function (ev) {
      form.addEventListener(ev, kick, { once: true, passive: true });
    });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (es) {
        if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); g.start(); }
      }, { rootMargin: "800px 0px" });
      io.observe(form);
    }
  }
  Guard.prototype.start = function () {
    var g = this;
    if (g.started || !g.on) return;
    g.started = true;
    var el = g.el;
    load().then(function () {
      if (!window.turnstile) { g.on = false; return; }
      try {
        g.id = window.turnstile.render(el, {
          sitekey: SITEKEY, appearance: "interaction-only",
          callback: function (t) { g.token = t; },
          "expired-callback": function () { g.token = ""; },
          "error-callback": function () { g.token = ""; }
        });
      } catch (e) { g.on = false; }
    });
  };
  Guard.prototype.ms = function () { return Date.now() - this.t0; };
  Guard.prototype.wait = function () {
    var g = this, end = Date.now() + 8000;
    g.start();
    return new Promise(function (res) {
      (function poll() { if (g.token || !g.on || Date.now() >= end) return res(g.token); setTimeout(poll, 200); })();
    });
  };
  Guard.prototype.reset = function () {
    this.token = "";
    try { if (window.turnstile && this.id != null) window.turnstile.reset(this.id); } catch (e) {}
  };
  window.BotGuard = function (el) { return new Guard(el); };
  window.BotGuard.MSG = "We could not confirm this was sent by a person. Please refresh the page and try again.";
})();

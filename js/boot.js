// BOOT_ERROR guard, moved out of index.html (review T10, 2026-12-13) so the page can carry a Content-Security-Policy with
// script-src 'self' (no inline script). A classic script, loaded at the end of <body> before the module: it runs first,
// shows the error screen instead of a blank page when the app cannot start, and says so on a browser too old for it.
// index.html then loads js/app.js as a module; app.js calls window.__oudBooted() as its last line ("boot" section).
// tools/lab/ui-tests/code-boot-error.cjs tests it.
(function () {
  // RELOAD_NEW (2026-12-22, off): after a build that cannot start, Reload also puts a repaired build in charge. Off: the
  // repaired one is fetched but keeps waiting, and the same broken build comes back until the app is closed and opened again
  // (measured: three taps on Reload, still the broken build).
  var RELOAD_NEW = false;
  var box = document.getElementById('bootError'), booted = false, tooOld = false;
  var put = function (id, text) { if (text != null) document.getElementById(id).textContent = text; };
  function show(title, text, detail) {
    if (booted) return;
    put('bootErrorTitle', title); put('bootErrorText', text); put('bootErrorDetail', detail);
    box.hidden = false;
  }
  // js/app.js is loaded as a module after this script; when it has run to its end (every screen ready) it calls __oudBooted
  window.__oudBooted = function () { booted = window.__oudStarted = true; if (!tooOld) box.hidden = true; };
  window.__oudFailed = function (e) { show(null, null, 'Details: ' + String(e && (e.message || e.name) || e).slice(0, 300)); };
  // an error before the start finished: shown if the app has still not started 3 s later
  function failed(detail) { setTimeout(function () { if (!booted) show(null, null, detail ? 'Details: ' + String(detail).slice(0, 300) : ''); }, 3000); }
  window.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && (t.src || t.href)) { if (/\.js(\?|$)/.test(t.src || '')) failed('could not load ' + t.src.split('/').pop()); }
    else failed((e.message || 'error') + (e.filename ? ' (' + e.filename.split('/').pop() + ':' + e.lineno + ')' : ''));
  }, true);
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; failed(r && (r.message || r.name) || String(r)); });
  document.getElementById('bootErrorReload').addEventListener('click', function () {
    var go = function () { location.reload(); };
    if (RELOAD_NEW && navigator.serviceWorker) {
      var button = this; button.disabled = true; button.textContent = 'Loading…';
      navigator.serviceWorker.addEventListener('controllerchange', go);
      setTimeout(go, 15000);
      navigator.serviceWorker.getRegistration().then(function (r) {
        if (!r) return go();
        return r.update().then(function () {
          var w = r.waiting || r.installing;
          var ask = function () { if (w.state === 'installed') w.postMessage('activate-update'); else if (w.state === 'redundant') go(); };
          if (!w) return go();
          w.addEventListener('statechange', ask); ask();
        });
      }).catch(go);
      return;
    }
    try { navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).then(go, go); setTimeout(go, 3000); } catch (_) { go(); }
  });
  // what the app's code needs: ES modules, and Array.prototype.at (Safari 15.4, iOS 15.4); without them nothing would work
  if (!('noModule' in HTMLScriptElement.prototype) || typeof [].at !== 'function' || !window.indexedDB || !window.Promise) {
    tooOld = true;
    show('Please update your iPhone', 'Oud Coach needs iOS 15.4 or later (or a current Chrome, Firefox or Safari). On iPhone: Settings › General › Software Update, then open Oud Coach again.', navigator.userAgent);
    return;
  }
  // a start that never finishes (a file that never arrives): after 12 s; hidden again if the app starts later
  setTimeout(function () { if (!booted && box.hidden) show(null, 'It is taking too long to start. Check the connection, then tap Reload.', ''); }, 12000);
})();

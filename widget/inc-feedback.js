/* INC feedback widget - drop-in, no dependencies.
   Configure before loading, or with data-* on the <script> tag:
     <script src="inc-feedback.js"
             data-endpoint="https://inc-feedback.<sub>.workers.dev/feedback"
             data-app="inc-plotter-app"
             data-key="<FEEDBACK_KEY>"
             data-user="greg"></script>
   or set window.INC_FEEDBACK = { endpoint, app, key, user, version } first. */
(function () {
  var cfg = window.INC_FEEDBACK || {};
  var s = document.currentScript;
  if (s) ["endpoint", "app", "key", "user", "version"].forEach(function (k) {
    cfg[k] = cfg[k] || s.getAttribute("data-" + k);
  });
  if (!cfg.endpoint || !cfg.app || !cfg.key) { console.warn("[inc-feedback] endpoint, app and key required"); return; }
  cfg.version = cfg.version || (document.querySelector('meta[name="app-version"]') || {}).content || "";

  var css = '\
.incfb-btn{position:fixed;right:16px;bottom:16px;z-index:2147483000;background:#1f2937;color:#fff;border:none;border-radius:999px;padding:10px 16px;font:600 13px system-ui,sans-serif;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.2)}\
.incfb-btn:hover{background:#111827}\
.incfb-ov{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center}\
.incfb-card{background:#fff;color:#111;border-radius:12px;width:min(420px,92vw);padding:18px;font:14px system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.3)}\
.incfb-card h3{margin:0 0 10px;font-size:16px}\
.incfb-seg{display:flex;gap:8px;margin:0 0 10px}\
.incfb-seg label{flex:1;text-align:center;border:1px solid #d1d5db;border-radius:8px;padding:8px;cursor:pointer}\
.incfb-seg input{display:none}\
.incfb-seg input:checked+span{font-weight:700}\
.incfb-seg label:has(input:checked){border-color:#1f2937;background:#f3f4f6}\
.incfb-card input[type=text],.incfb-card textarea{width:100%;box-sizing:border-box;border:1px solid #d1d5db;border-radius:8px;padding:9px;font:inherit;margin:0 0 10px}\
.incfb-card textarea{min-height:90px;resize:vertical}\
.incfb-ctx{font-size:12px;color:#6b7280;margin:0 0 10px;word-break:break-all}\
.incfb-row{display:flex;gap:8px;justify-content:flex-end}\
.incfb-row button{border-radius:8px;padding:8px 14px;font:600 13px system-ui;cursor:pointer}\
.incfb-cancel{background:#fff;border:1px solid #d1d5db}\
.incfb-send{background:#1f2937;color:#fff;border:none}\
.incfb-msg{font-size:13px;margin:6px 0 0}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var btn = document.createElement("button");
  btn.className = "incfb-btn"; btn.textContent = "Feedback";
  btn.onclick = open; document.body.appendChild(btn);

  function esc(x){var d=document.createElement("div");d.textContent=x==null?"":x;return d.innerHTML;}
  function open() {
    var ov = document.createElement("div"); ov.className = "incfb-ov";
    ov.innerHTML =
      '<div class="incfb-card" role="dialog" aria-label="Send feedback">' +
      '<h3>Send feedback</h3>' +
      '<div class="incfb-seg">' +
      '<label><input type="radio" name="incfb-type" value="bug" checked><span>Bug</span></label>' +
      '<label><input type="radio" name="incfb-type" value="suggestion"><span>Suggestion</span></label>' +
      '</div>' +
      '<input type="text" class="incfb-title" placeholder="Short title (optional)">' +
      '<textarea class="incfb-message" placeholder="What happened, or what would you like?"></textarea>' +
      '<div class="incfb-ctx">Page: ' + esc(location.href) + (cfg.user ? ' - from ' + esc(cfg.user) : '') + '</div>' +
      '<div class="incfb-row"><button class="incfb-cancel">Cancel</button><button class="incfb-send">Send</button></div>' +
      '<div class="incfb-msg"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", function (e) { if (e.target === ov) ov.remove(); });
    ov.querySelector(".incfb-cancel").onclick = function () { ov.remove(); };
    ov.querySelector(".incfb-send").onclick = function () { send(ov); };
  }
  function send(ov) {
    var msg = ov.querySelector(".incfb-message").value.trim();
    var out = ov.querySelector(".incfb-msg");
    if (!msg) { out.textContent = "Please add a message."; out.style.color = "#b91c1c"; return; }
    var btnEl = ov.querySelector(".incfb-send"); btnEl.disabled = true; btnEl.textContent = "Sending...";
    fetch(cfg.endpoint, {
      method: "POST",
      headers: { "content-type": "application/json", "x-feedback-key": cfg.key },
      body: JSON.stringify({
        app: cfg.app,
        type: ov.querySelector('input[name="incfb-type"]:checked').value,
        title: ov.querySelector(".incfb-title").value.trim(),
        message: msg,
        user: cfg.user || "",
        url: location.href,
        version: cfg.version,
        meta: { ua: navigator.userAgent, w: innerWidth, h: innerHeight },
      }),
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.ok) { out.style.color = "#065f46"; out.textContent = "Thanks, logged it."; setTimeout(function(){ov.remove();}, 1200); }
      else { out.style.color = "#b91c1c"; out.textContent = "Could not send: " + (d.error || "error"); btnEl.disabled = false; btnEl.textContent = "Send"; }
    }).catch(function () { out.style.color = "#b91c1c"; out.textContent = "Network error, try again."; btnEl.disabled = false; btnEl.textContent = "Send"; });
  }
})();

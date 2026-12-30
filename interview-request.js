// "Request your LEO interview" (Dec 30, 2026): name, work email, business. Sent to LEO, which emails the Enrichify team.
// A visitor who opens /interview with a private link (?k=...) never sees this page: vercel.json sends them to interview.html.
(function () {
  var f = document.getElementById('rq'), msg = document.getElementById('msg'), sb = document.getElementById('sb'), done = document.getElementById('rqDone');
  var token = null, widget = null, needsCheck = false, LABEL = sb.textContent;
  var say = function (t, bad) { msg.className = 'msg' + (bad ? ' err' : ''); msg.textContent = t || ''; };
  var again = function () { token = null; if (window.turnstile && widget !== null) turnstile.reset(widget); };

  // The human check (Cloudflare Turnstile). The site key comes from LEO; with no key the check is off.
  fetch('/leo/api/edition', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) {
    if (!j.turnstile) return;
    needsCheck = true; document.getElementById('tsNote').hidden = false;
    var stuck = 'The check did not load. Refresh the page, or email support@enrichifydata.com and we will send your link.';
    window.onTs = function () {
      widget = turnstile.render('#ts', { sitekey: j.turnstile, theme: 'light', callback: function (t) { token = t; if (msg.className.indexOf('err') > -1) say(''); }, 'expired-callback': function () { token = null; }, 'error-callback': function () { token = null; say(stuck, true); return true; } });
    };
    var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTs'; s.async = true;
    s.onerror = function () { say(stuck, true); };
    document.head.appendChild(s);
  });

  f.addEventListener('submit', function (e) {
    e.preventDefault(); say('');
    if (!f.checkValidity()) { say('Please add your name, a valid work email and your business.', true); f.reportValidity(); return; }
    if (needsCheck && !token) { say('One moment: please finish the check above, then press the button again.', true); return; }
    var fd = new FormData(f), body = { token: token };
    ['name', 'email', 'orgName', 'company_site'].forEach(function (k) { body[k] = fd.get(k) || ''; });
    sb.disabled = true; sb.textContent = 'Sending...';
    fetch('/leo/api/interview-request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (!r.ok) { again(); throw new Error(r.j.error || 'That did not send. Please try again, or email support@enrichifydata.com.'); }
        var first = String(body.name).trim().split(/\s+/)[0];
        document.getElementById('rqName').textContent = first ? ', ' + first : '';
        f.hidden = true; done.hidden = false; done.focus();
      })
      .catch(function (x) { say(x instanceof TypeError ? 'That did not send. Check your connection and try again.' : x.message, true); })
      .then(function () { sb.disabled = false; sb.textContent = LABEL; });
  });
})();

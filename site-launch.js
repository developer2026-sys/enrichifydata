// When LEO public sign-up opens (from the super admin console's launch switch), every
// "Apply for a beta seat" / "Join the waitlist" link on this page becomes a sign-up link.
// Until then nothing changes. Links marked data-keep are never touched.
(function () {
  var SIGNUP = '/leo/#/signup';
  fetch('/leo/api/edition', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.signup) return;
      document.querySelectorAll('a[href="/interview"]:not([data-keep])').forEach(function (a) {
        a.href = SIGNUP;
        if (/waitlist|early access|beta seat|interview/i.test(a.textContent)) a.textContent = 'Start your free trial';
      });
      var w = document.getElementById('launch-open');
      if (w) w.hidden = false;
    })
    .catch(function () { /* waitlist stays as is */ });
})();

// Beta seats (Dec 23, 2026): elements marked data-seats show how many of the beta seats are left.
// data-seats="pill" | "line" | "meter" | "cta". They stay hidden until the count loads, and once sign-up opens.
(function () {
  var els = document.querySelectorAll('[data-seats]');
  if (!els.length) return;
  Promise.all([
    fetch('/leo/api/beta/seats', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }),
    fetch('/leo/api/edition', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
  ]).then(function (v) {
    var s = v[0], ed = v[1] || {};
    if (!s || !s.total || ed.signup) return;
    var gone = s.left <= 0, pct = Math.round(100 * s.taken / s.total);
    var txt = gone ? 'All ' + s.total + ' beta seats are taken' : s.left + ' of ' + s.total + ' beta seats left';
    els.forEach(function (el) {
      var k = el.getAttribute('data-seats');
      if (k === 'pill') el.textContent = txt;
      if (k === 'line') el.textContent = txt + (gone ? '.' : '. Grab yours.');
      if (k === 'meter') el.innerHTML = '<div class="seats-top"><b>' + (gone ? 0 : s.left) + '</b> of ' + s.total + ' beta seats left</div><div class="seats-bar" role="progressbar" aria-label="Beta seats taken" aria-valuemin="0" aria-valuemax="' + s.total + '" aria-valuenow="' + s.taken + '"><span style="width:' + pct + '%"></span></div><div class="seats-note">' + (gone ? 'Apply anyway: you go to the front of the line for the next group.' : 'Each application holds a seat while we review it. When they are gone, they are gone.') + '</div>';
      if (k === 'cta') el.textContent = gone ? 'All seats are taken. Apply to be first in line for the next group.' : s.left + (s.left === 1 ? ' seat left.' : ' seats left.') + ' Grab yours.';
      el.hidden = false;
    });
  }).catch(function () { /* the count is optional */ });
})();

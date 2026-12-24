// When LEO public sign-up opens (from the super admin console's launch switch), every
// "Apply for a beta seat" / "Join the waitlist" link on this page becomes a sign-up link.
// Until then nothing changes. Links marked data-keep are never touched.
(function () {
  var SIGNUP = '/leo/#/signup';
  fetch('/leo/api/edition', { cache: 'no-store' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (j) {
      if (!j || !j.signup) return;
      document.querySelectorAll('a[href="/waitlist"]:not([data-keep])').forEach(function (a) {
        a.href = SIGNUP;
        if (/waitlist|early access|beta seat/i.test(a.textContent)) a.textContent = 'Start your free trial';
      });
      var w = document.getElementById('launch-open');
      if (w) w.hidden = false;
    })
    .catch(function () { /* waitlist stays as is */ });
})();

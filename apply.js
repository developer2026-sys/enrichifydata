// Beta application (Dec 30, 2026): enrichifydata.com/interview without a private link. Every "Apply for a beta seat" button
// lands here. One page: who they are, each location with its yearly revenue and employees, goals, channels, tools, then
// a thank-you. Sent to LEO (/leo/api/access-request), which checks it, saves it for the admin console and emails the team.
// A visitor with a private link (?k=...) never sees this page: vercel.json sends them to interview.html.
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var f = $('ap'), msg = $('msg'), sb = $('sb'), LABEL = sb.textContent, KEY = 'leo-apply';
  var CHANS = [['google', 'Google reviews'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['threads', 'Threads'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['x', 'X (Twitter)'], ['linkedin', 'LinkedIn'], ['yelp', 'Yelp'], ['trustpilot', 'Trustpilot'], ['reddit', 'Reddit']];
  var STATES = 'Alabama,Alaska,Arizona,Arkansas,California,Colorado,Connecticut,Delaware,District of Columbia,Florida,Georgia,Hawaii,Idaho,Illinois,Indiana,Iowa,Kansas,Kentucky,Louisiana,Maine,Maryland,Massachusetts,Michigan,Minnesota,Mississippi,Missouri,Montana,Nebraska,Nevada,New Hampshire,New Jersey,New Mexico,New York,North Carolina,North Dakota,Ohio,Oklahoma,Oregon,Pennsylvania,Puerto Rico,Rhode Island,South Carolina,South Dakota,Tennessee,Texas,Utah,Vermont,Virginia,Washington,West Virginia,Wisconsin,Wyoming,Outside the US'.split(',');
  var FIELDS = ['name', 'role', 'email', 'phone', 'orgName', 'orgType', 'website', 'win', 'google', 'toolsOther'];
  var blank = function () { return { name: '', city: '', state: '', revenueRange: '', revenueExact: '', employeesRange: '', employeesExact: '' }; };
  var C = null, sites = [blank()], goals = [], chans = [], tools = [];
  var pass = null, widget = null, needsCheck = false, checking = false;
  var say = function (t, bad) { msg.className = 'msg' + (bad ? ' err' : ''); msg.textContent = t || ''; };

  // A refresh does not lose what they typed. Kept in this browser tab only, and cleared once it is sent.
  function remember() { try { var o = { sites: sites, goals: goals, chans: chans, tools: tools }; FIELDS.forEach(function (k) { o[k] = f.elements[k].value; }); sessionStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* private browsing */ } }
  function recall() {
    try {
      var o = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (!o) return;
      FIELDS.forEach(function (k) { if (typeof o[k] === 'string') f.elements[k].value = o[k]; });
      if (Array.isArray(o.sites) && o.sites.length) sites = o.sites.map(function (s) { return Object.assign(blank(), s); });
      goals = Array.isArray(o.goals) ? o.goals : []; chans = Array.isArray(o.chans) ? o.chans : []; tools = Array.isArray(o.tools) ? o.tools : [];
    } catch (e) { /* nothing saved */ }
  }

  // ---------- Locations ----------
  function pick(i, k, label, list) {
    var s = sites[i], cur = s[k + 'Range'], id = 'ap-' + k + '-' + i, o = function (v, t) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    return '<label>' + label + '<select id="' + id + '" data-i="' + i + '" data-f="' + k + 'Range" required>' + o('', 'Choose one') + list.map(function (x) { return o(x.key, x.label); }).join('') + o('exact', 'Type the exact number') + o('unsure', "I don't know yet") + '</select>' +
      '<input data-i="' + i + '" data-f="' + k + 'Exact" inputmode="numeric" maxlength="20" placeholder="' + (k === 'revenue' ? 'For example 1,500,000' : 'For example 18') + '" aria-label="' + label + ', exact number" value="' + esc(s[k + 'Exact']) + '"' + (cur === 'exact' ? ' required' : ' hidden') + '></label>';
  }
  function drawSites() {
    $('apSites').innerHTML = sites.map(function (s, i) {
      return '<div class="ap-site" role="group" aria-label="Location ' + (i + 1) + '"><div class="ap-site-top"><b>Location ' + (i + 1) + '</b>' + (sites.length > 1 ? '<button type="button" class="ap-link" data-del="' + i + '">Remove</button>' : '') + '</div>' +
        '<label>Name<input data-i="' + i + '" data-f="name" required maxlength="120" value="' + esc(s.name) + '" placeholder="For example Downtown"></label>' +
        '<div class="row2 ap-two"><label>City<input data-i="' + i + '" data-f="city" required maxlength="120" value="' + esc(s.city) + '"></label><label>State<select data-i="' + i + '" data-f="state" required><option value="">Choose one</option>' + STATES.map(function (x) { return '<option' + (x === s.state ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label></div>' +
        '<div class="row2">' + pick(i, 'revenue', 'Yearly revenue', C.sites.revenue) + pick(i, 'employees', 'Employees', C.sites.employees) + '</div></div>';
    }).join('');
    $('apAdd').hidden = sites.length >= C.maxSites;
    $('apSiteNote').textContent = sites.length >= C.maxSites ? 'That is ' + C.maxSites + '. We will add the rest with you.' : '';
  }
  $('apSites').addEventListener('input', function (e) {
    var t = e.target, s = sites[t.dataset.i]; if (!s) return; s[t.dataset.f] = t.value; t.removeAttribute('aria-invalid');
    if (/Range$/.test(t.dataset.f)) { var x = t.parentNode.querySelector('input'); x.hidden = t.value !== 'exact'; x.required = t.value === 'exact'; if (!x.hidden) x.focus(); }
    remember();
  });
  $('apSites').addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (!b) return; sites.splice(Number(b.dataset.del), 1); drawSites(); remember(); $('apAdd').focus(); });
  $('apAdd').onclick = function () { var last = sites[sites.length - 1]; sites.push(Object.assign(blank(), { state: last ? last.state : '' })); drawSites(); remember(); document.querySelector('[data-i="' + (sites.length - 1) + '"][data-f="name"]').focus(); };

  // ---------- Taps ----------
  function drawPicks(id, list, on, ranked) {
    var had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.v : null, box = $(id), inside = box.contains(document.activeElement);
    box.innerHTML = list.map(function (x) { var i = on.indexOf(x[0]); return '<button type="button" class="ap-pick" data-v="' + esc(x[0]) + '" aria-pressed="' + (i >= 0) + '">' + (ranked && i >= 0 ? '<i>' + (i + 1) + '</i>' : '') + '<span>' + esc(x[1]) + '</span></button>'; }).join('');
    if (inside && had != null) [].some.call(box.children, function (b) { if (b.dataset.v === had) { b.focus(); return true; } return false; });
  }
  function wire(id, list, on, max, note) {
    $(id).addEventListener('click', function (e) {
      var b = e.target.closest('[data-v]'); if (!b) return; var i = on().indexOf(b.dataset.v);
      if (note) note.textContent = '';
      if (i >= 0) on().splice(i, 1); else if (max && on().length >= max()) { note.textContent = 'That is ' + max() + '. Tap one to take it off first.'; return; } else on().push(b.dataset.v);
      drawPicks(id, list(), on(), Boolean(max)); remember();
    });
  }
  var goalList = function () { return C.goals.map(function (g) { return [g.key, g.label]; }); }, toolList = function () { return C.tools.map(function (t) { return [t, t]; }); };
  wire('apGoals', goalList, function () { return goals; }, function () { return C.maxGoals; }, $('apGoalNote'));
  wire('apChans', function () { return CHANS; }, function () { return chans; });
  wire('apTools', toolList, function () { return tools; });
  f.addEventListener('input', function (e) { if (e.target.name) { e.target.removeAttribute('aria-invalid'); remember(); } });

  // ---------- The lists, then the human check (Cloudflare Turnstile; the site key comes from LEO) ----------
  var down = 'This page could not load. Refresh it, or email support@enrichifydata.com and we will take it from there.';
  fetch('/leo/api/beta/form').then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(function (j) {
    C = j; recall();
    $('apGoogle').insertAdjacentHTML('beforeend', C.google.map(function (g) { return '<option value="' + esc(g.key) + '">' + esc(g.label) + '</option>'; }).join(''));
    recall(); drawSites(); drawPicks('apGoals', goalList(), goals, true); drawPicks('apChans', CHANS, chans); drawPicks('apTools', toolList(), tools);
  }).catch(function () { say(down, true); sb.disabled = true; });
  // The check is traded for a 45 minute pass as soon as it goes through, so nobody has to rush the form.
  function trade(token) {
    checking = true;
    return fetch('/leo/api/beta/pass', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: token }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error); pass = j.pass; checking = false; if (/check/i.test(msg.textContent)) say(''); }); })
      .catch(function () { checking = false; pass = null; say('The check did not go through. Please try it again.', true); again(); });
  }
  function again() { pass = null; if (window.turnstile && widget !== null) turnstile.reset(widget); }
  fetch('/leo/api/edition', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) {
    if (!j.turnstile) return;
    needsCheck = true; $('tsNote').hidden = false;
    var stuck = 'The check did not load. If you opened this inside Facebook or Instagram, open it in your browser instead, or email support@enrichifydata.com.';
    window.onTs = function () { widget = turnstile.render('#ts', { sitekey: j.turnstile, theme: 'light', callback: trade, 'expired-callback': function () { if (!pass) again(); }, 'error-callback': function () { say(stuck, true); return true; } }); };
    var s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=onTs'; s.async = true; s.onerror = function () { say(stuck, true); }; document.head.appendChild(s);
  });

  // ---------- Send ----------
  f.addEventListener('submit', function (e) {
    e.preventDefault(); say(''); if (!C) return;
    var bad = [].filter.call(f.querySelectorAll('input,select,textarea'), function (x) { var no = !x.hidden && !x.checkValidity(); if (no) x.setAttribute('aria-invalid', 'true'); else x.removeAttribute('aria-invalid'); return no; });
    if (bad.length) { say(bad.length === 1 ? 'One answer still needs you. It is marked in red.' : bad.length + ' answers still need you. They are marked in red.', true); bad[0].focus(); bad[0].scrollIntoView({ block: 'center' }); return; }
    if (needsCheck && !pass) { say(checking ? 'One moment, finishing the check. Then press the button again.' : 'Please finish the check above, then press the button again.', true); return; }
    var body = { pass: pass, company_site: f.elements.company_site.value, channels: { used: chans }, setup: { sites: sites, goals: goals, win: f.elements.win.value, google: f.elements.google.value, tools: tools, toolsOther: f.elements.toolsOther.value } };
    ['name', 'role', 'email', 'phone', 'orgName', 'orgType', 'website'].forEach(function (k) { body[k] = f.elements[k].value; });
    sb.disabled = true; sb.textContent = 'Sending...';
    fetch('/leo/api/access-request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (!r.ok) { if (r.j.recheck) { again(); throw new Error('The check timed out. Please finish it again, then press the button. Your answers are still here.'); } throw new Error(r.j.error || 'That did not send. Please try again, or email support@enrichifydata.com.'); }
        try { sessionStorage.removeItem(KEY); } catch (x) { /* private browsing */ }
        try { if (window.adroll && adroll.track) adroll.track('pageView', { segment_name: 'leo_waitlist_signup', conversion_value: 0 }); } catch (x) { /* tracking is optional */ }
        var first = body.name.trim().split(/\s+/)[0], sl = r.j.seats;
        $('apName').textContent = first ? ', ' + first : ''; $('apSeats').textContent = sl ? (sl.left > 0 ? sl.left + ' of ' + sl.total + ' beta seats left.' : 'That was the last beta seat. You are first in line for the next group.') : '';
        document.querySelector('.ap-hero').hidden = true; f.hidden = true; $('apThanks').hidden = false; document.title = 'Thank you | LEO by Enrichify'; window.scrollTo(0, 0); $('apThanks').focus();
      })
      .catch(function (x) { say(x instanceof TypeError ? 'That did not send. Check your connection and try again.' : x.message, true); })
      .then(function () { sb.disabled = false; sb.textContent = LABEL; });
  });
})();

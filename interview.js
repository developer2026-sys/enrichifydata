// The Leo interview page: locations and people for one workspace, saved as a draft until Go live.
// Talks to /leo/api/interview/<private link> (or /leo-church/... for the church edition).
(function () {
  var q = new URLSearchParams(location.search);
  var key = q.get('k') || '';
  var API = (q.get('ed') === 'church' ? '/leo-church' : '/leo') + '/api/interview/' + encodeURIComponent(key);
  var LEVELS = [['viewer', 'Viewer (free)'], ['responder', 'Responder'], ['manager', 'Store manager'], ['lead', 'Manager'], ['admin', 'Admin']];
  var LABEL = {}; LEVELS.forEach(function (l) { LABEL[l[0]] = l[1]; });
  var state = null, rows = [], dirty = false, timer = null, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var newId = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); };

  // Same rules as the server (src/interview.js suggest): least access that fits, never Admin.
  function suggest(title) {
    var t = ' ' + String(title || '').toLowerCase() + ' ';
    if (/\b(ceo|president|coo|cfo|cmo|chief|vp|vice president|executive director|board|trustee|owner|founder)\b/.test(t)) return 'viewer';
    if (/\b(store|shop|branch|outlet|location)\b.*\b(manager|lead|supervisor)\b|\bassistant manager\b|\bshift (lead|supervisor)\b|\bkey ?holder\b/.test(t)) return 'manager';
    if (/\b(district|regional|area|retail|operations|marketing|communications|it|director|manager|head)\b/.test(t)) return 'lead';
    return 'responder';
  }
  function err(msg) { var e = $('ivErr'); e.textContent = msg || ''; e.style.display = msg ? 'block' : 'none'; if (msg) e.scrollIntoView({ block: 'nearest' }); }
  function call(method, path, body) {
    return fetch(API + (path || ''), { method: method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'omit' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw new Error(j.error || 'Something went wrong. Try again.'); return j; }); });
  }
  var pin = '<svg viewBox="-13 -37 26 38" aria-hidden="true"><path d="M0 0C-9-12-12-17-12-23A12 12 0 0 1 12-23C12-17 9-12 0 0Z"/></svg>';
  function drawLocs() {
    $('ivLocs').innerHTML = state.locations.length ? state.locations.map(function (l) { return '<span class="iv-loc">' + pin + esc(l.name) + (l.storeNumber ? ' <small>#' + esc(l.storeNumber) + '</small>' : '') + (l.city ? ' <small>' + esc(l.city) + (l.state ? ', ' + esc(l.state) : '') + '</small>' : '') + '</span>'; }).join('') : '<span class="iv-note">No locations yet. Add your first one below.</span>';
  }
  function locOptions(sel) {
    return '<option value="">All locations</option>' + state.locations.map(function (l) { return '<option value="' + esc(l.id) + '"' + (sel === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('');
  }
  function rowHtml(p, i) {
    var dis = p.invited ? ' disabled' : '';
    var sug = suggest(p.title);
    return '<div class="iv-row" data-i="' + i + '">' +
      '<input data-f="name" value="' + esc(p.name) + '" placeholder="Name" maxlength="80" aria-label="Name"' + dis + '>' +
      '<input data-f="email" type="email" value="' + esc(p.email) + '" placeholder="name@company.org" maxlength="120" aria-label="Work email"' + dis + '>' +
      '<input data-f="title" value="' + esc(p.title) + '" placeholder="Job title" maxlength="80" aria-label="Title"' + dis + '>' +
      '<input data-f="owns" value="' + esc(p.owns) + '" placeholder="Optional: what they own" maxlength="160" aria-label="What they are responsible for"' + dis + '>' +
      '<span><select data-f="role" aria-label="Access"' + dis + '>' + LEVELS.map(function (l) { return '<option value="' + l[0] + '"' + (p.role === l[0] ? ' selected' : '') + '>' + l[1] + '</option>'; }).join('') + '</select>' +
        (p.title && !p.invited ? '<span class="sug">' + (p.role === sug ? 'Leo suggests this' : 'Leo suggests ' + esc(LABEL[sug])) + '</span>' : '') + '</span>' +
      '<select data-f="loc" aria-label="Location they run"' + dis + '>' + locOptions((p.locations || [])[0] || '') + '</select>' +
      (p.invited ? '<span></span>' : '<button type="button" class="iv-x" data-x="' + i + '" aria-label="Remove this person" title="Remove">&times;</button>') +
      (p.invited ? '<span class="sent">Invited. They have their sign-in email.</span>' : p.problem ? '<span class="bad">' + esc(p.problem) + '</span>' : '') +
      '</div>';
  }
  function drawRows() {
    $('ivRows').innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p class="iv-note" style="margin:10px 0 0">No one yet. Add a person, or paste a list.</p>';
  }
  function status() {
    var pending = rows.filter(function (p) { return !p.invited && (p.name || p.email); });
    var working = pending.filter(function (p) { return p.role !== 'viewer'; }).length;
    var s = state.seats; var parts = [];
    parts.push(state.status === 'live' ? 'Live' : 'Draft');
    parts.push(rows.length + (rows.length === 1 ? ' person' : ' people'));
    if (pending.length && state.status === 'live') parts.push(pending.length + ' not invited yet');
    if (s.limit) parts.push(working + ' working seats needed, ' + s.left + ' left (Viewers are free)');
    parts.push(dirty ? 'Unsaved changes' : state.savedAt ? 'Saved ' + new Date(state.savedAt).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Not saved yet');
    $('ivStatus').textContent = parts.join(' · ');
    $('ivLive').textContent = state.status === 'live' ? (pending.length ? 'Invite ' + pending.length + ' new ' + (pending.length === 1 ? 'person' : 'people') : 'Everyone is invited') : 'Go live';
    $('ivLive').disabled = busy || !pending.length;
  }
  function load(v) {
    state = v; rows = (v.people || []).map(function (p) { return Object.assign({ touched: p.role !== p.suggested }, p); });
    $('ivTitle').textContent = 'Tell Leo who is on the ' + v.org.name + ' team.';
    drawLocs(); drawRows(); status();
  }
  function save() {
    clearTimeout(timer);
    var body = { coverage: $('ivCover').value, people: rows.map(function (p) { return { id: p.id, name: p.name, email: p.email, title: p.title, owns: p.owns, role: p.role, locations: p.locations || [] }; }) };
    return call('PUT', '', body).then(function (v) { dirty = false; err(''); load(v); return v; }).catch(function (e) { err(e.message); throw e; });
  }
  function soon() { dirty = true; status(); clearTimeout(timer); timer = setTimeout(function () { save().catch(function () {}); }, 2500); }

  $('ivRows').addEventListener('input', function (e) {
    var row = e.target.closest('.iv-row'); if (!row) return; var p = rows[Number(row.dataset.i)]; var f = e.target.dataset.f;
    if (f === 'loc') p.locations = e.target.value ? [e.target.value] : [];
    else if (f === 'role') { p.role = e.target.value; p.touched = true; }
    else p[f] = e.target.value;
    if (f === 'title' && !p.touched) { p.role = suggest(p.title); row.querySelector('[data-f="role"]').value = p.role; }
    if (f === 'title' || f === 'role') { var s = row.querySelector('.sug'); var sug = suggest(p.title); if (s) s.textContent = p.role === sug ? 'Leo suggests this' : 'Leo suggests ' + LABEL[sug]; }
    soon();
  });
  $('ivRows').addEventListener('click', function (e) { var x = e.target.closest('[data-x]'); if (!x) return; rows.splice(Number(x.dataset.x), 1); drawRows(); soon(); });
  $('ivAdd').onclick = function () { rows.push({ id: newId(), name: '', email: '', title: '', owns: '', role: 'responder', locations: [] }); drawRows(); var r = $('ivRows').lastElementChild; if (r) r.querySelector('input').focus(); status(); };
  $('ivPasteBtn').onclick = function () { $('ivPaste').hidden = !$('ivPaste').hidden; };
  $('ivPasteAdd').onclick = function () {
    var lines = $('ivPasteText').value.split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    lines.forEach(function (l) {
      var c = l.split(/\t|,/).map(function (x) { return x.trim(); });
      var email = c.find(function (x) { return /@/.test(x); }) || ''; var rest = c.filter(function (x) { return x !== email; });
      rows.push({ id: newId(), name: rest[0] || '', email: email, title: rest[1] || '', owns: rest.slice(2).join(', '), role: suggest(rest[1] || ''), locations: [] });
    });
    $('ivPasteText').value = ''; $('ivPaste').hidden = true; drawRows(); save().catch(function () {});
  };
  $('ivLocForm').onsubmit = function (e) {
    e.preventDefault(); var f = e.target; var body = {}; new FormData(f).forEach(function (v, k) { body[k] = v; });
    var go = function () { return call('POST', '/locations', body).then(function (v) { f.reset(); err(''); state.locations = v.locations; drawLocs(); drawRows(); f.querySelector('input').focus(); }).catch(function (x) { err(x.message); }); };
    (dirty ? save().then(go) : go()).catch(function () {});
  };
  $('ivCover').addEventListener('input', soon);
  $('ivSave').onclick = function () { save().catch(function () {}); };
  $('ivLive').onclick = function () {
    var pending = rows.filter(function (p) { return !p.invited && (p.name || p.email); }).length;
    if (!window.confirm('Send ' + pending + ' ' + (pending === 1 ? 'person' : 'people') + ' their LEO invite now? Each person gets an email to choose a password.')) return;
    busy = true; status(); $('ivLive').textContent = 'Sending...';
    save().then(function () { return call('POST', '/live', {}); }).then(function (v) {
      load(v); err(''); busy = false; status();
      var msg = v.added.length + ' invited.' + (v.skipped.length ? ' ' + v.skipped.length + ' skipped: ' + v.skipped.map(function (s) { return s.email + ' (' + s.why + ')'; }).join('; ') : '');
      $('ivStatus').textContent = msg + ' ' + $('ivStatus').textContent;
    }).catch(function (e) { busy = false; status(); err(e.message); });
  };
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  if (!/^[A-Za-z0-9_-]{30,80}$/.test(key)) { err('This page needs your private link from Enrichify. Check the link in your email, or ask support@enrichifydata.com.'); $('ivStatus').textContent = ''; $('ivSave').disabled = true; $('ivLive').disabled = true; return; }
  call('GET').then(function (v) { $('ivCover').value = v.coverage || ''; load(v); }).catch(function (e) { err(e.message); $('ivStatus').textContent = ''; $('ivSave').disabled = true; $('ivLive').disabled = true; });
})();

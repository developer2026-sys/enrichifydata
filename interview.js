// The Leo interview page: locations and people for one workspace, saved as a draft until Go live.
// Talks to /leo/api/interview/<private link> (or /leo-church/... for the church edition).
(function () {
  var q = new URLSearchParams(location.search);
  var key = q.get('k') || '';
  var API = (q.get('ed') === 'church' ? '/leo-church' : '/leo') + '/api/interview/' + encodeURIComponent(key);
  var LEVELS = [['viewer', 'Viewer (free)'], ['responder', 'Responder'], ['manager', 'Store manager'], ['lead', 'Manager'], ['admin', 'Admin']];
  var LABEL = {}; LEVELS.forEach(function (l) { LABEL[l[0]] = l[1]; });
  // What each access level can do (same as LEO's access spec). Shown above the list and under each person.
  var GUIDE = {
    admin: { who: 'For the people who run the whole account.', line: 'Everything, including settings, connections, billing and security.',
      can: ['Everything in LEO: settings, connections, billing and security', 'Add, pause and change anyone\'s access', 'Reply to customers, assign work and approve replies', 'Every report and dollar figure'],
      cant: ['Transfer ownership or close the account (owner only)'] },
    lead: { who: 'Runs the team day to day.', line: 'Replies, approves replies, assigns work, sees reports. No billing, connections or security.',
      can: ['Reply to customers and approve Responder replies', 'Assign and reassign tasks, and set who owns each responsibility', 'Add and pause Responders and Viewers', 'Reports, Pulse Tide, the leaderboard and dollar figures'],
      cant: ['Billing, connections, locations or security', 'Add Admins'] },
    manager: { who: 'Runs one or more stores.', line: 'Sees and answers customers at their own locations only.',
      can: ['See and answer customers at their own locations', 'Assign work at their locations', 'Their locations\' reports, alerts and standing'],
      cant: ['See other locations', 'Settings, billing or connections'] },
    responder: { who: 'Answers customers.', line: 'Answers customers with Leo\'s drafts and works their tasks. No dollar figures or settings.',
      can: ['Reply to customers with drafts Leo writes', 'Take tasks for themselves and work them', 'Send a signal to a teammate'],
      cant: ['Dollar figures, settings or billing', 'Assign work to other people'] },
    viewer: { who: 'Executives, board members and partners who watch.', line: 'Sees the dashboard, signals and reports. Changes nothing. Free.',
      can: ['See the dashboard, signals and reports', 'Get the daily brief', 'Send a signal to a teammate'],
      cant: ['Reply to customers', 'Assign tasks or change settings'] },
  };
  function guideHtml() {
    return '<details class="iv-levels"' + (window.matchMedia('(max-width: 640px)').matches ? '' : ' open') + '><summary>What each access level can do</summary><div class="iv-lv-grid">' + ['admin', 'lead', 'manager', 'responder', 'viewer'].map(function (k) {
      var g = GUIDE[k];
      return '<div class="iv-lv"><b>' + esc(LABEL[k]) + '</b><span class="iv-who">' + esc(g.who) + '</span><ul class="can">' + g.can.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul><ul class="cant">' + g.cant.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div></details>';
  }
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
  var locById = function (id) { return state.locations.find(function (l) { return l.id === id; }); };
  var locLabel = function (l) { return (l.storeNumber ? l.storeNumber + ' ' : '') + l.name; };
  // Each person's locations: a drop zone for store chips dragged from the tray, with a menu for keyboard and touch.
  function dropHtml(p, i) {
    var mine = (p.locations || []).filter(locById);
    var chips = mine.map(function (id) { var l = locById(id); return '<span class="iv-chip on">' + pin + esc(locLabel(l)) + (p.invited ? '' : '<button type="button" data-unloc="' + i + '|' + esc(id) + '" aria-label="Remove ' + esc(l.name) + '">&times;</button>') + '</span>'; }).join('');
    var left = state.locations.filter(function (l) { return mine.indexOf(l.id) < 0; });
    var menu = p.invited || !left.length ? '' : '<select data-addloc="' + i + '" aria-label="Add a location for this person"><option value="">+ Add a location</option>' + left.map(function (l) { return '<option value="' + esc(l.id) + '">' + esc(locLabel(l)) + '</option>'; }).join('') + '</select>';
    return '<div class="iv-drop' + (mine.length ? '' : ' empty') + '" data-drop="' + i + '">' + (chips || '<span class="iv-all">All locations</span>') + menu + '</div>';
  }
  // The tray: every location as a chip to drag onto a person. Locations nobody runs yet are flagged.
  function drawTray() {
    var tray = $('ivTray'); if (!tray) return;
    if (!state.locations.length) { tray.hidden = true; return; }
    tray.hidden = false;
    var hd = document.querySelector('header'); tray.style.top = (hd ? hd.offsetHeight : 0) + 'px'; // stays in view below the site header
    var used = {}; rows.forEach(function (p) { (p.locations || []).forEach(function (id) { used[id] = (used[id] || 0) + 1; }); });
    var open = state.locations.filter(function (l) { return !used[l.id]; }).length;
    $('ivTrayChips').innerHTML = state.locations.map(function (l) {
      return '<span class="iv-chip' + (used[l.id] ? ' has' : '') + (picked === l.id ? ' picked' : '') + '" draggable="true" data-loc="' + esc(l.id) + '" title="' + (used[l.id] ? used[l.id] + (used[l.id] === 1 ? ' person' : ' people') : 'No one yet') + '">' + pin + esc(locLabel(l)) + '</span>';
    }).join('');
    $('ivTrayNote').textContent = open ? open + (open === 1 ? ' location has' : ' locations have') + ' no one yet.' : 'Every location has someone.';
  }
  var picked = null; // tap a chip, then tap a person: the same as dragging, for phones and tablets
  function addLoc(i, id) {
    var p = rows[i]; if (!p || p.invited || !locById(id)) return;
    p.locations = p.locations || [];
    if (p.locations.indexOf(id) < 0) p.locations.push(id);
    picked = null; drawRows(); soon();
    var r = $('ivRows').querySelector('[data-i="' + i + '"]'); if (r) { r.classList.add('flash'); setTimeout(function () { r.classList.remove('flash'); }, 700); }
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
      dropHtml(p, i) +
      (p.invited ? '<span></span>' : '<button type="button" class="iv-x" data-x="' + i + '" aria-label="Remove this person" title="Remove">&times;</button>') +
      (p.invited ? '<span class="sent">Invited. They have their sign-in email.</span>' : p.problem ? '<span class="bad">' + esc(p.problem) + '</span>' : '') +
      (GUIDE[p.role] ? '<span class="lvl"><b>' + esc(LABEL[p.role]) + ':</b> ' + esc(GUIDE[p.role].line) + '</span>' : '') +
      '</div>';
  }
  function drawRows() {
    $('ivRows').innerHTML = rows.length ? rows.map(rowHtml).join('') : '<p class="iv-note" style="margin:10px 0 0">No one yet. Add a person, or paste a list.</p>';
    drawTray();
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
    if ($('ivLevels') && !$('ivLevels').firstChild) $('ivLevels').innerHTML = guideHtml();
    drawLocs(); drawRows(); status();
  }
  function save() {
    clearTimeout(timer);
    var used = Array.prototype.slice.call(document.querySelectorAll('#ivChans input:checked')).map(function (i) { return i.value; });
    var body = { coverage: $('ivCover').value, channels: { used: used, other: $('ivChanOther').value }, people: rows.map(function (p) { return { id: p.id, name: p.name, email: p.email, title: p.title, owns: p.owns, role: p.role, locations: p.locations || [] }; }) };
    return call('PUT', '', body).then(function (v) { dirty = false; err(''); load(v); return v; }).catch(function (e) { err(e.message); throw e; });
  }
  function soon() { dirty = true; status(); clearTimeout(timer); timer = setTimeout(function () { save().catch(function () {}); }, 2500); }

  $('ivRows').addEventListener('input', function (e) {
    var row = e.target.closest('.iv-row'); if (!row) return; var p = rows[Number(row.dataset.i)]; var f = e.target.dataset.f;
    if (!f) return;
    if (f === 'role') { p.role = e.target.value; p.touched = true; }
    else p[f] = e.target.value;
    if (f === 'title' && !p.touched) { p.role = suggest(p.title); row.querySelector('[data-f="role"]').value = p.role; }
    if (f === 'title' || f === 'role') { var s = row.querySelector('.sug'); var sug = suggest(p.title); if (s) s.textContent = p.role === sug ? 'Leo suggests this' : 'Leo suggests ' + LABEL[sug]; }
    if (f === 'title' || f === 'role') { var lv = row.querySelector('.lvl'); if (lv && GUIDE[p.role]) lv.innerHTML = '<b>' + esc(LABEL[p.role]) + ':</b> ' + esc(GUIDE[p.role].line); }
    soon();
  });
  $('ivRows').addEventListener('click', function (e) {
    var u = e.target.closest('[data-unloc]');
    if (u) { var k = u.dataset.unloc.split('|'); var p = rows[Number(k[0])]; p.locations = (p.locations || []).filter(function (id) { return id !== k[1]; }); drawRows(); soon(); return; }
    var d = e.target.closest('[data-drop]'); if (d && picked && !e.target.closest('select')) { addLoc(Number(d.dataset.drop), picked); return; }
    var x = e.target.closest('[data-x]'); if (!x) return; rows.splice(Number(x.dataset.x), 1); drawRows(); soon();
  });
  $('ivRows').addEventListener('change', function (e) { var a = e.target.closest('[data-addloc]'); if (a && a.value) addLoc(Number(a.dataset.addloc), a.value); });
  // Drag a location from the tray onto anywhere in a person's row.
  var tray = $('ivTrayChips');
  var el = function (e) { var t = e.target; return t && t.nodeType === 1 ? t : t && t.parentElement; }; // drag events can target a text node
  tray.addEventListener('dragstart', function (e) { var c = el(e) && el(e).closest('[data-loc]'); if (!c) return; e.dataTransfer.setData('text/plain', c.dataset.loc); e.dataTransfer.effectAllowed = 'copy'; document.body.classList.add('iv-dragging'); });
  tray.addEventListener('dragend', function () { document.body.classList.remove('iv-dragging'); $('ivRows').querySelectorAll('.over').forEach(function (r) { r.classList.remove('over'); }); });
  tray.addEventListener('click', function (e) { var c = el(e) && el(e).closest('[data-loc]'); if (!c) return; picked = picked === c.dataset.loc ? null : c.dataset.loc; drawTray(); });
  var rowOf = function (e) { var t = el(e); var r = t && t.closest('.iv-row[data-i]'); return r && !rows[Number(r.dataset.i)].invited ? r : null; };
  $('ivRows').addEventListener('dragover', function (e) { var r = rowOf(e); if (!r) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; $('ivRows').querySelectorAll('.over').forEach(function (x) { if (x !== r) x.classList.remove('over'); }); r.classList.add('over'); });
  $('ivRows').addEventListener('dragleave', function (e) { var r = rowOf(e); if (r && !r.contains(e.relatedTarget)) r.classList.remove('over'); });
  $('ivRows').addEventListener('drop', function (e) { var r = rowOf(e); if (!r) return; e.preventDefault(); r.classList.remove('over'); document.body.classList.remove('iv-dragging'); addLoc(Number(r.dataset.i), e.dataTransfer.getData('text/plain')); });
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
  // Step 4: which channels they use today (Dec 23, 2026).
  var CHANS = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['threads', 'Threads'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn'], ['x', 'X (Twitter)'], ['tiktok', 'TikTok'], ['google', 'Google reviews'], ['trustpilot', 'Trustpilot'], ['yelp', 'Yelp'], ['reddit', 'Reddit']];
  $('ivChans').innerHTML = CHANS.map(function (c) { return '<label class="iv-chan"><input type="checkbox" value="' + c[0] + '"> ' + c[1] + '</label>'; }).join('');
  $('ivChans').addEventListener('change', soon);
  $('ivChanOther').addEventListener('input', soon);
  function showChans(ch) {
    var on = (ch && ch.used) || [];
    Array.prototype.forEach.call(document.querySelectorAll('#ivChans input'), function (i) { i.checked = on.indexOf(i.value) !== -1; });
    $('ivChanOther').value = (ch && ch.other) || '';
  }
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
  call('GET').then(function (v) { $('ivCover').value = v.coverage || ''; showChans(v.channels); load(v); }).catch(function (e) { err(e.message); $('ivStatus').textContent = ''; $('ivSave').disabled = true; $('ivLive').disabled = true; });
})();

// The setup page (Dec 29, 2026): a client checks what Enrichify already knows, fills in what is missing, and presses
// Send to Enrichify. A few short parts and one folded optional section. It saves as they go and sends only the part
// they touched, so opening the page changes nothing. Go live (creates logins, emails everyone) shows only when
// Enrichify allows it for this client; the server refuses it otherwise.
// Talks to /leo/api/interview/<private link> (or /leo-church/... for the church edition), src/interview.js in LEO.
(function () {
  var q = new URLSearchParams(location.search);
  var key = q.get('k') || '';
  var API = (q.get('ed') === 'church' ? '/leo-church' : '/leo') + '/api/interview/' + encodeURIComponent(key);
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var newId = function () { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); };
  var n = function (k, one, many) { return k + ' ' + (k === 1 ? one : many); };
  var quiet = function () {}; // save() already shows what went wrong

  var W = {};                 // this edition's words, from LEO
  var goals = [], choices = null, people = [], locs = [], tools = [], toolInfo = null, work = null, otherOn = false;
  var emailsOk = false, locsOk = false, showEmails = false, open = null, sentAt = null, changed = false, goLive = false, removed = null;

  // What a person can do, in a few words (row) and in one line ("What does this mean?").
  var ACCESS = ['admin', 'lead', 'manager', 'responder', 'viewer'];
  function access(r) {
    return { admin: ['Can change everything', 'runs LEO: settings, billing and people'], lead: ['Leads the team', 'answers ' + W.custs + ', hands out work and sees reports'],
      manager: ['Runs their ' + W.store, 'sees and answers only at the ' + W.stores + ' they run'], responder: ['Answers ' + W.custs, 'replies and does the tasks they are given'],
      viewer: ['View only', 'sees the dashboard and reports, changes nothing'] }[r] || ['', ''];
  }

  // ---------- Saving: only the parts someone touched, one save at a time ----------
  var dirty = {}, timer = null, saving = null;
  var body = {
    goals: function () { return { list: goals.map(function (g) { return { key: g.key, topic: g.topic, target: g.target, by: g.by }; }), win: $('suWin').value }; },
    google: function () { return G.value(); }, toolsContact: function () { return C.value(); }, toolsOther: function () { return otherOn ? $('suOther').value : ''; },
    emailsOk: function () { return emailsOk; }, locationsOk: function () { return locsOk; }, locationsNote: function () { return $('suLocNote').value; }, coverage: function () { return $('suCover').value; },
    sites: function () { return Object.keys(siteTouched).map(function (id) { var l = locs.find(function (x) { return x.id === id; }) || {}, o = { id: id }; Object.keys(siteTouched[id]).forEach(function (k) { o[k + 'Range'] = l[k + 'Range']; o[k + 'Exact'] = l[k + 'Exact']; }); return o; }); },
    channels: function () { return { used: [].map.call(document.querySelectorAll('#suChans input:checked'), function (i) { return i.value; }), other: $('suChanOther').value }; },
    // The level goes along only when someone picked it here; otherwise LEO keeps the saved one, or suggests one from a new title.
    people: function () { return people.map(function (p) { var o = { id: p.id, name: p.name, email: p.email, title: p.title, owns: p.owns, locations: p.locations || [] }; if (p.picked) o.role = p.role; return o; }); },
    tools: function () { return { list: tools.filter(function (t) { return (t.tool || '').trim(); }) }; },
  };
  function call(method, path, data, keepalive) {
    return fetch(API + (path || ''), { method: method, headers: data ? { 'content-type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined, credentials: 'omit', keepalive: Boolean(keepalive) })
      .catch(function () { throw new Error('We could not reach LEO. Check your connection and try again.'); })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Try again.'), { status: r.status }); return j; }); });
  }
  function err(msg) { $('suErr').textContent = msg || ''; $('suErr').hidden = !msg; if (msg) $('suErr').scrollIntoView({ block: 'center' }); }
  function touch(part) { dirty[part] = true; if (sentAt) changed = true; $('suSaved').textContent = 'Saving...'; bar(); clearTimeout(timer); timer = setTimeout(function () { save().catch(quiet); }, 900); }
  function take() { var out = {}, any = false; Object.keys(dirty).forEach(function (k) { out[k] = body[k](); any = true; }); dirty = {}; return any ? out : null; }
  function save() {
    clearTimeout(timer);
    if (saving) return saving.then(save, save);
    var data = take(); if (!data) return Promise.resolve();
    saving = call('PUT', '', data).then(function (v) {
      saving = null; if (data.people && !dirty.people) merge(v.people);
      var secret = v.toolsRemoved || (data.toolsOther && data.toolsOther.trim() && !v.setup.work.other);
      if (!Object.keys(dirty).length) $('suSaved').textContent = secret ? 'Saved, without what looked like a password' : 'Saved';
    }, function (e) {
      saving = null; Object.keys(data).forEach(function (k) { dirty[k] = true; });
      if (e.status && e.status < 500 && e.status !== 429) { $('suSaved').textContent = 'Not saved'; err(e.message); } else { $('suSaved').textContent = 'Not saved. Trying again...'; timer = setTimeout(function () { save().catch(quiet); }, 5000); }
      throw e;
    });
    return saving;
  }
  // LEO answers with the level it suggests for a new title. Take that, and nothing someone may still be typing.
  function merge(list) {
    var by = {}, diff = false; (list || []).forEach(function (p) { by[p.id] = p; });
    people.forEach(function (p) { var s = by[p.id]; if (s && !p.picked && p.role !== s.role) { p.role = s.role; diff = true; } });
    if (diff) drawPeople();
  }
  window.addEventListener('pagehide', function () { var d = take(); if (d) call('PUT', '', d, true).catch(quiet); });

  // ---------- Progress ----------
  function need(p) { return p.invited ? '' : !p.name ? 'name' : !EMAIL.test(p.email || '') ? 'email' : people.find(function (x) { return x.email && x.email.trim().toLowerCase() === p.email.trim().toLowerCase(); }) !== p ? 'twice' : !p.title ? 'title' : p.role === 'manager' && !(p.locations || []).length ? 'site' : ''; }
  function usesTools() { return tools.some(function (t) { return (t.tool || '').trim(); }) || (otherOn && Boolean($('suOther').value.trim())); }
  function done() {
    var d = { goals: goals.length > 0, google: G.done(), people: people.length > 0 && emailsOk && !people.some(need), locs: locs.length > 0 && locsOk };
    if (work) { d.work = usesTools() && C.done(); $('suWho').hidden = !usesTools(); }
    var all = Object.keys(d), k = 0;
    all.forEach(function (x) { if (d[x]) k++; document.querySelector('[data-done="' + x + '"]').hidden = !d[x]; });
    $('suProg').textContent = k === all.length ? 'All done' : k + ' of ' + all.length + ' done'; bar();
    var c = pending().length; $('live').hidden = !goLive; $('suLive').disabled = !c;
    $('suLiveText').textContent = c ? 'This creates the logins and emails ' + n(c, 'person', 'people') + ' an invite.' : 'Everyone listed is already invited.';
  }
  function bar() { var sent = Boolean(sentAt && !changed); $('suSend').textContent = sent ? 'Sent' : sentAt ? 'Send the changes' : 'Send to Enrichify'; $('suSend').disabled = sent; }
  function pending() { return people.filter(function (p) { return !p.invited && (p.name || p.email); }); }
  // Redraw without losing the keyboard's place: whatever had focus gets it back.
  function keep(fn) {
    var a = document.activeElement; var k = a && a.dataset ? a.dataset.k : ''; var at = null; try { at = a.selectionStart; } catch (e) { at = null; }
    fn(); if (!k) return; var b = document.querySelector('[data-k="' + k + '"]'); if (!b || b === document.activeElement) return;
    b.focus({ preventScroll: true }); try { if (at != null) b.setSelectionRange(at, at); } catch (e) { /* email fields have no caret position */ }
  }

  // ---------- A name and a work email, or "I am not sure" (Google Business Profile, and who connects the tools) ----------
  function contact(id, part) {
    var v = { name: '', email: '', unsure: false }, auto = false; var N = $(id + 'Name'), E = $(id + 'Email'), U = $(id + 'Unsure');
    function draw() { N.value = v.name; E.value = v.email; U.checked = v.unsure; $(id + 'Two').hidden = v.unsure; }
    N.addEventListener('input', function () {
      v.name = N.value; var p = people.find(function (x) { return x.name && x.name === v.name && x.email; });
      if (p && (!v.email || auto)) { v.email = p.email; auto = true; E.value = p.email; } // someone on the list: their email fills in
      touch(part); done();
    });
    E.addEventListener('input', function () { v.email = E.value.trim(); auto = false; touch(part); done(); });
    U.addEventListener('change', function () { v = { name: '', email: '', unsure: U.checked }; draw(); touch(part); done(); });
    return { set: function (x) { v = { name: x.name || '', email: x.email || '', unsure: Boolean(x.unsure) }; draw(); }, value: function () { return v; }, done: function () { return v.unsure || Boolean(v.name.trim() && EMAIL.test(v.email)); } };
  }
  var G = contact('suG', 'google'), C = contact('suW', 'toolsContact');

  // ---------- Goals ----------
  function drawGoals() {
    keep(function () {
      $('suGoals').innerHTML = choices.goals.map(function (c) {
        var i = goals.findIndex(function (g) { return g.key === c.key; });
        return '<button type="button" class="su-pick" data-k="g-' + esc(c.key) + '" data-goal="' + esc(c.key) + '" aria-pressed="' + (i >= 0) + '">' + (i >= 0 ? '<i><span class="sr">Number </span>' + (i + 1) + '</i>' : '') + '<span>' + esc(c.label) + '</span></button>';
      }).join('');
    });
    done();
  }
  $('suGoals').addEventListener('click', function (e) {
    var b = e.target.closest('[data-goal]'); if (!b) return; var k = b.dataset.goal; var i = goals.findIndex(function (g) { return g.key === k; });
    if (i >= 0) goals.splice(i, 1);
    else if (goals.length >= choices.max) { $('suGoalNote').textContent = 'That is ' + choices.max + '. Tap one to take it off first.'; return; }
    else goals.push({ key: k, topic: null, target: null, by: null });
    $('suGoalNote').textContent = ''; drawGoals(); touch('goals');
  });

  // ---------- Tools they use for work: a tap adds the tool to the list below, where the detail is optional ----------
  var parked = {}; // a tool tapped off by mistake gets its detail back when tapped on again
  var lower = function (s) { return String(s || '').trim().toLowerCase(); };
  function drawWork() {
    if (!work) return;
    keep(function () {
      $('suWork').innerHTML = work.choices.map(function (c) { return '<button type="button" class="su-pick" data-k="w-' + esc(c) + '" data-work="' + esc(c) + '" aria-pressed="' + tools.some(function (t) { return lower(t.tool) === lower(c); }) + '">' + esc(c) + '</button>'; }).join('') +
        '<button type="button" class="su-pick" data-k="w-other" data-other aria-pressed="' + otherOn + '">Something else</button>';
    });
    $('suOtherBox').hidden = !otherOn;
  }
  $('suWork').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if ('other' in b.dataset) { otherOn = !otherOn; drawWork(); if (otherOn) $('suOther').focus(); touch('toolsOther'); return done(); }
    var c = b.dataset.work; var mine = tools.filter(function (t) { return lower(t.tool) === lower(c); });
    if (mine.length) { parked[c] = mine; tools = tools.filter(function (t) { return mine.indexOf(t) < 0; }); }
    else { if (tools.length >= toolInfo.max) return; tools = tools.concat(parked[c] || [{ id: newId(), team: '', tool: c, use: '', pays: 'unsure' }]); }
    drawWork(); drawTools(); touch('tools'); done();
  });
  $('suOther').addEventListener('input', function () { touch('toolsOther'); done(); });

  // ---------- People ----------
  var MISS = {};
  function personHtml(p) {
    if (open === p.id) return '<li data-id="' + esc(p.id) + '"><div class="su-form" role="group" aria-label="Edit ' + esc(p.name || 'person') + '"><div class="su-two">' +
      field(p, 'name', 'Name', 80) + field(p, 'title', 'Job title', 80) + field(p, 'email', 'Work email', 120, 'email') +
      '<label>What they can do<select data-k="f-role" data-f="role">' + ACCESS.map(function (r) { return '<option value="' + r + '"' + (p.role === r ? ' selected' : '') + '>' + esc(access(r)[0]) + '</option>'; }).join('') + '</select></label></div>' +
      (p.role === 'manager' && locs.length ? '<label>Which ' + esc(W.store) + ' do they run?<select data-k="f-loc" data-f="loc"><option value="">Pick one</option>' + locs.map(function (l) { return '<option value="' + esc(l.id) + '"' + ((p.locations || [])[0] === l.id ? ' selected' : '') + '>' + esc(l.name) + '</option>'; }).join('') + '</select></label>' : '') +
      '<div class="su-ask"><button type="button" class="su-btn main" data-k="f-done" data-act="done">Done</button><button type="button" class="su-link" data-k="f-del" data-act="remove">Remove</button></div></div></li>';
    var m = need(p);
    return '<li data-id="' + esc(p.id) + '"><div class="su-line"><span class="su-who"><b>' + esc(p.name || 'No name') + '</b> <span class="ti">' + esc(p.title) + '</span> <span class="' + (m ? 'su-need' : 'do') + '">' + esc(m ? MISS[m][2] : p.invited ? 'Has their invite' : access(p.role)[0]) + '</span>' + (showEmails ? '<span class="em">' + esc(p.email || 'No email') + '</span>' : '') + '</span>' +
      (p.invited ? '' : '<button type="button" class="su-link" data-k="e-' + esc(p.id) + '" data-act="edit" aria-label="Edit ' + esc(p.name || p.email || 'this person') + '">Edit</button>') + '</div></li>';
  }
  function field(p, f, label, max, type) { return '<label>' + label + '<input data-k="f-' + f + '" data-f="' + f + '"' + (type ? ' type="' + type + '"' : '') + ' maxlength="' + max + '" value="' + esc(p[f]) + '" autocomplete="off"></label>'; }
  // Whoever needed something when the page opened comes first; a long list folds to the first 8 (or to all who need something).
  var FEW = 8, first = {}, all = false;
  function drawPeople() {
    var list = people.filter(function (p) { return first[p.id]; }).concat(people.filter(function (p) { return !first[p.id]; })); var few = Math.max(FEW, Object.keys(first).length);
    var fold = !all && list.length > few + 1; var rest = fold ? list.slice(few).filter(function (p) { return p.id !== open && !need(p); }) : [];
    $('suAll').hidden = !rest.length; $('suAll').textContent = 'Show all ' + people.length + ' people';
    list = list.filter(function (p) { return rest.indexOf(p) < 0; });
    keep(function () { $('suPeople').innerHTML = list.map(personHtml).join('') || '<li><p class="su-help" style="padding:10px 0">No one yet.</p></li>'; });
    facts();
  }
  // Only what is missing, counted once per person. The person being edited is left out until they press Done.
  function facts() {
    var c = {}; people.forEach(function (p) { var m = p.id === open ? '' : need(p); if (m) c[m] = (c[m] || 0) + 1; });
    var out = Object.keys(MISS).filter(function (m) { return c[m]; }).map(function (m) { return n(c[m], MISS[m][0], MISS[m][1]) + '.'; });
    $('suFix').hidden = !out.length; $('suFix').textContent = out.join(' ');
    $('suEmails').hidden = !people.length; $('suEmailsYes').setAttribute('aria-pressed', String(emailsOk));
    $('suNames').innerHTML = people.filter(function (p) { return p.name; }).map(function (p) { return '<option value="' + esc(p.name) + '">'; }).join('');
    done();
  }
  function person(id) { return people.find(function (p) { return p.id === id; }); }
  function edit(id) { open = id; drawPeople(); var f = $('suPeople').querySelector('.su-form'); if (!f) return; (f.querySelector('[data-f="' + ({ email: 'email', twice: 'email', title: 'title', site: 'loc' }[need(person(id))] || 'name') + '"]') || f.querySelector('input')).focus(); }
  function close() { var id = open; open = null; people = people.filter(function (p) { return p.name || p.email || p.title; }); drawPeople(); drawRuns(); (document.querySelector('[data-k="e-' + id + '"]') || $('suAdd')).focus(); }
  $('suPeople').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return; var id = b.closest('li').dataset.id;
    if (b.dataset.act === 'edit') return edit(id);
    if (b.dataset.act === 'done') { save().catch(quiet); return close(); }
    var p = person(id); removed = { p: p, at: people.indexOf(p) }; people.splice(removed.at, 1); touch('people'); close();
    if (!(p.name || p.email || p.title)) return;
    $('suPeopleNote').innerHTML = esc(p.name || 'That person') + ' is off the list. <button type="button" class="su-link" id="suUndo">Undo</button>'; $('suUndo').focus();
  });
  $('suPeopleNote').addEventListener('click', function (e) {
    if (e.target.id !== 'suUndo' || !removed) return; people.splice(removed.at, 0, removed.p); var id = removed.p.id; removed = null; $('suPeopleNote').textContent = '';
    drawPeople(); drawRuns(); touch('people'); var b = document.querySelector('[data-k="e-' + id + '"]'); if (b) b.focus();
  });
  $('suPeople').addEventListener('input', function (e) {
    var f = e.target.dataset.f; var p = person(open); if (!f || !p) return;
    if (f === 'loc') { var rest = (p.locations || []).slice(1).filter(function (x) { return x !== e.target.value; }); p.locations = e.target.value ? [e.target.value].concat(rest) : rest; }
    else if (f === 'role') { p.role = e.target.value; p.picked = true; drawPeople(); } else p[f] = e.target.value;
    touch('people'); facts();
  });
  $('suPeople').addEventListener('keydown', function (e) { if (open && (e.key === 'Escape' || (e.key === 'Enter' && e.target.tagName === 'INPUT'))) { e.preventDefault(); save().catch(quiet); close(); } });
  $('suAdd').onclick = function () { $('suPeopleNote').textContent = ''; var p = { id: newId(), name: '', email: '', title: '', owns: '', role: 'responder', locations: [] }; people = people.filter(function (x) { return x.name || x.email || x.title; }); people.push(p); edit(p.id); };
  $('suAll').onclick = function () { var at = $('suPeople').children.length; all = true; drawPeople(); var b = $('suPeople').children[at]; b = b && b.querySelector('button'); if (b) b.focus(); };
  $('suMeanBtn').onclick = function () { var on = $('suMean').hidden; $('suMean').hidden = !on; this.setAttribute('aria-expanded', String(on)); };
  $('suEmailsYes').onclick = function () { emailsOk = !emailsOk; facts(); touch('emailsOk'); };
  $('suEmailsShow').onclick = function () { showEmails = !showEmails; if (showEmails) all = true; this.textContent = showEmails ? 'Hide the emails' : 'Show the emails'; this.setAttribute('aria-expanded', String(showEmails)); drawPeople(); };

  // ---------- Locations ----------
  // Yearly revenue and employees for each location (business edition). Same lists as the Locations page in LEO.
  var siteChoices = null, siteTouched = {};
  function siteSelect(l, k, label) {
    var cur = l[k + 'Range'], exact = cur === 'exact', o = function (v, t) { return '<option value="' + esc(v) + '"' + (v === (cur || '') ? ' selected' : '') + '>' + esc(t) + '</option>'; };
    return '<label>' + label + '<select data-k="s-' + k + '-' + esc(l.id) + '" data-site="' + esc(l.id) + '" data-f="' + k + '">' + o('', 'Choose one') + siteChoices[k].map(function (c) { return o(c.key, c.label); }).join('') + o('exact', 'Type the exact number') + o('unsure', "I don't know yet") + '</select>' +
      '<input data-k="x-' + k + '-' + esc(l.id) + '" data-site="' + esc(l.id) + '" data-x="' + k + '" inputmode="numeric" maxlength="20" aria-label="' + label + ' for ' + esc(l.name) + ', exact number" value="' + esc(l[k + 'Exact'] || '') + '"' + (exact ? '' : ' hidden') + '></label>';
  }
  function drawSites() {
    $('suSiteBox').hidden = !siteChoices || !locs.length; if (!siteChoices) return;
    keep(function () { $('suSites').innerHTML = locs.map(function (l) { return '<div class="su-site"><b>' + esc(l.name) + '</b>' + siteSelect(l, 'revenue', 'Yearly revenue') + siteSelect(l, 'employees', 'Employees') + '</div>'; }).join(''); });
  }
  function siteChange(e) {
    var t = e.target, l = locs.find(function (x) { return x.id === t.dataset.site; }); if (!l) return; var k = t.dataset.f || t.dataset.x;
    if (t.dataset.f) { l[k + 'Range'] = t.value; var x = document.querySelector('[data-k="x-' + k + '-' + l.id + '"]'); x.hidden = t.value !== 'exact'; if (t.value === 'exact') { x.focus(); if (!x.value) return; } } else l[k + 'Exact'] = t.value;
    if (l[k + 'Range'] === 'exact' && !(Number(String(l[k + 'Exact']).replace(/[$,\s]/g, '')) > 0)) return; // not a number yet: nothing to save
    (siteTouched[l.id] = siteTouched[l.id] || {})[k] = true; touch('sites');
  }
  $('suSites').addEventListener('change', siteChange); $('suSites').addEventListener('input', function (e) { if (e.target.dataset.x) siteChange(e); });

  function toggleLocs(on) { $('suLocBox').hidden = !on; $('suLocChange').setAttribute('aria-expanded', String(on)); }
  function drawLocs() {
    $('suLocAsk').textContent = locs.length ? n(locs.length, W.location, W.locations) + '. Is this right?' : 'No ' + W.locations + ' yet. Add your first one.';
    $('suLocYes').hidden = $('suLocChange').hidden = !locs.length; if (!locs.length) $('suLocBox').hidden = false;
    $('suLocYes').setAttribute('aria-pressed', String(locsOk));
    $('suLocList').innerHTML = locs.map(function (l) { return '<li>' + esc(l.name) + (l.city && l.city !== l.name ? ', ' + esc(l.city) : '') + '</li>'; }).join('');
    drawSites(); drawRuns(); done();
  }
  $('suLocYes').onclick = function () { locsOk = !locsOk; if (locsOk) toggleLocs(false); drawLocs(); touch('locationsOk'); };
  $('suLocChange').onclick = function () { toggleLocs($('suLocBox').hidden); };
  $('suLocNote').addEventListener('input', function () { touch('locationsNote'); });
  $('suLocForm').onsubmit = function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector('button'); if (b.disabled) return; b.disabled = true;
    call('POST', '/locations', { name: f.elements.name.value, city: f.elements.city.value }).then(function (v) { locs = v.locations; if (sentAt) changed = true; f.reset(); err(''); $('suSaved').textContent = 'Saved'; drawLocs(); f.elements.name.focus(); }, function (x) { err(x.message); }).then(function () { b.disabled = false; });
  };

  // ---------- Optional ----------
  // Each location shows one person. Changing it moves only that person; anyone else there stays, listed as "Also".
  var shown = {};
  function drawRuns() {
    $('runs').hidden = !locs.length || !people.length;
    var able = people.filter(function (p) { return p.name && !p.invited; });
    keep(function () {
      $('suRuns').innerHTML = locs.map(function (l) {
        var on = people.filter(function (p) { return (p.locations || []).indexOf(l.id) >= 0; }); var first = on.find(function (p) { return p.id === shown[l.id]; }) || on[0]; shown[l.id] = first ? first.id : '';
        var list = first && able.indexOf(first) < 0 ? [first].concat(able) : able;
        return '<div class="su-run"><span id="r-' + esc(l.id) + '">' + esc(l.name) + '</span><select data-k="r-' + esc(l.id) + '" data-run="' + esc(l.id) + '" aria-labelledby="r-' + esc(l.id) + '"' + (first && first.invited ? ' disabled' : '') + '><option value="">Not sure yet</option>' + list.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p === first ? ' selected' : '') + '>' + esc(p.name || p.email) + '</option>'; }).join('') + '</select>' +
          (on.length > 1 ? '<span class="also">Also: ' + esc(on.filter(function (p) { return p !== first; }).map(function (p) { return p.name || p.email; }).join(', ')) + '</span>' : '') + '</div>';
      }).join('');
    });
  }
  $('suRuns').addEventListener('change', function (e) {
    var id = e.target.dataset.run; if (!id) return; var was = person(shown[id]), p = person(e.target.value);
    if (was) was.locations = was.locations.filter(function (x) { return x !== id; });
    if (p && (p.locations || []).indexOf(id) < 0) p.locations = (p.locations || []).concat(id);
    shown[id] = p ? p.id : ''; drawRuns(); drawPeople(); touch('people');
  });
  $('suCover').addEventListener('input', function () { touch('coverage'); });
  var CHANS = [['google', 'Google reviews'], ['facebook', 'Facebook'], ['instagram', 'Instagram'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['threads', 'Threads'], ['x', 'X (Twitter)'], ['yelp', 'Yelp'], ['trustpilot', 'Trustpilot'], ['reddit', 'Reddit']];
  $('suChans').addEventListener('change', function () { touch('channels'); });
  $('suChanOther').addEventListener('input', function () { touch('channels'); });
  $('suWin').addEventListener('input', function () { touch('goals'); });
  function drawTools() {
    keep(function () {
      $('suTools').innerHTML = tools.map(function (t, i) {
        var f = function (k, label, extra) { return '<label>' + label + '<input data-k="t-' + i + k + '" data-tf="' + k + '" maxlength="' + toolInfo.len[k] + '" value="' + esc(t[k]) + '"' + (extra || '') + '></label>'; };
        return '<div class="su-tool" data-ti="' + i + '">' + f('tool', 'Tool', ' list="suToolSug"') + f('team', 'Team') + f('use', 'What for') +
          '<label>Do you pay for it?<select data-k="t-' + i + 'pays" data-tf="pays">' + [['yes', 'Yes'], ['no', 'No'], ['unsure', 'Not sure']].map(function (p) { return '<option value="' + p[0] + '"' + (t.pays === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></label>' +
          '<div><button type="button" class="su-link" data-tdel aria-label="Remove ' + esc(t.tool || 'this tool') + '">Remove</button></div></div>';
      }).join('');
    });
    $('suToolAdd').disabled = tools.length >= toolInfo.max;
  }
  $('suToolAdd').onclick = function () { tools.push({ id: newId(), team: '', tool: '', use: '', pays: 'unsure' }); drawTools(); $('suTools').lastElementChild.querySelector('input').focus(); };
  $('suTools').addEventListener('click', function (e) { var b = e.target.closest('[data-tdel]'); if (!b) return; tools.splice(Number(b.closest('[data-ti]').dataset.ti), 1); drawTools(); drawWork(); touch('tools'); done(); $('suToolAdd').focus(); });
  $('suTools').addEventListener('input', function (e) { var f = e.target.dataset.tf; if (!f) return; tools[Number(e.target.closest('[data-ti]').dataset.ti)][f] = e.target.value; if (f === 'tool') drawWork(); touch('tools'); done(); });

  // ---------- Send, and Go live ----------
  function flush() { return save().then(function () { return Object.keys(dirty).length || saving ? flush() : null; }); }
  function intro() { $('suIntro').textContent = sentAt ? 'Sent ' + new Date(sentAt).toLocaleDateString([], { month: 'long', day: 'numeric' }) + '. You can still change things, then send again.' : 'About 5 minutes. We filled in what we already know. It saves as you go.'; }
  $('suSend').onclick = function () {
    var b = this; b.disabled = true; b.textContent = 'Sending...'; err('');
    flush().then(function () { return call('POST', '/send', {}); }).then(function (v) {
      sentAt = v.setup.sentAt; changed = false; $('suPage').hidden = $('suBar').hidden = true; $('suThanks').hidden = false; window.scrollTo(0, 0); $('suThanks').focus();
    }).catch(function (e) { err(e.message); }).then(bar);
  };
  $('suBack').onclick = function () { $('suThanks').hidden = true; $('suPage').hidden = $('suBar').hidden = false; intro(); bar(); window.scrollTo(0, 0); $('suGoals').querySelector('button').focus({ preventScroll: true }); };
  function askLive(on) { $('suLiveAsk').hidden = !on; $('suLive').hidden = on; }
  $('suLive').onclick = function () {
    var c = n(pending().length, 'person', 'people'); $('suLiveNote').textContent = '';
    $('suLiveQ').textContent = 'Email ' + c + ' now? Each one gets an invite to choose a password.'; $('suLiveYes').textContent = 'Yes, email ' + c; askLive(true); $('suLiveNo').focus();
  };
  $('suLiveNo').onclick = function () { askLive(false); $('suLive').focus(); };
  $('suLiveYes').onclick = function () {
    var b = this; b.disabled = true; err('');
    flush().then(function () { return call('POST', '/live', { count: pending().length }); }).then(function (v) {
      load(v); $('suLiveNote').textContent = n(v.added.length, 'person', 'people') + ' invited.' + (v.skipped.length ? ' Skipped: ' + v.skipped.map(function (s) { return s.email + ' (' + s.why.toLowerCase() + ')'; }).join(', ') + '.' : '');
    }).catch(function (e) { $('suLiveNote').textContent = e.message; }).then(function () { b.disabled = false; askLive(false); done(); });
  };

  // ---------- Open the page ----------
  function load(v) {
    W = v.setup.words; choices = v.goalChoices; toolInfo = v.toolChoices; work = v.setup.work;
    var who = W.church ? 'campus leader' : W.store + ' manager', a = W.church ? 'campus' : W.store;
    MISS = { name: ['person needs a name', 'people need a name', 'Needs a name'], email: ['person needs an email', 'people need an email', 'Needs an email'], twice: ['person has the same email as someone else', 'people have the same email as someone else', 'Same email as someone else'], title: ['person needs a title', 'people need a title', 'Needs a title'], site: [who + ' needs a ' + a, who + 's need a ' + a, 'Needs a ' + a] };
    goals = v.goals.list.slice(); locs = v.locations; siteChoices = v.siteChoices || null; people = v.people.map(function (p) { return Object.assign({}, p); }); tools = v.tools.list.map(function (t) { return Object.assign({}, t); });
    emailsOk = v.setup.emailsOk; locsOk = v.setup.locationsOk; sentAt = v.setup.sentAt; changed = v.setup.changed; goLive = v.setup.goLive; open = null; first = {}; 
    $('suTitle').textContent = 'Set up LEO for ' + v.org.name; intro();
    $('h-locs').textContent = 'Check your ' + W.locations; $('suLocNew').textContent = 'Add a ' + W.location; $('suRunH').textContent = 'Who runs each ' + W.location + '?'; $('suCoverH').textContent = 'Who looks after all your ' + W.locations + '?';
    $('suMean').innerHTML = ACCESS.map(function (r) { return '<li><b>' + esc(access(r)[0]) + ':</b> ' + esc(access(r)[1]) + '.</li>'; }).join('') + '<li>Not sure? Leave it. We will check it with you.</li>';
    $('suCover').value = v.coverage; $('suLocNote').value = v.setup.locationsNote; $('suWin').value = v.goals.win; $('suChanOther').value = v.channels.other;
    $('suChans').innerHTML = CHANS.map(function (c) { return '<label class="su-check"><input type="checkbox" value="' + c[0] + '"' + (v.channels.used.indexOf(c[0]) >= 0 ? ' checked' : '') + '> ' + c[1] + '</label>'; }).join('');
    $('suToolSug').innerHTML = toolInfo.suggestions.map(function (x) { return '<option value="' + esc(x.label) + '">'; }).join('');
    $('work').hidden = !work; if (work) { otherOn = Boolean(work.other); $('suOther').value = work.other; C.set(work.contact); }
    people.forEach(function (p) { if (need(p)) first[p.id] = true; });
    G.set(v.setup.google); drawWork(); drawTools(); drawGoals(); drawPeople(); drawLocs();
    $('suLoading').hidden = true; $('suPage').hidden = $('suBar').hidden = false;
  }
  function stop(msg) { $('suLoading').hidden = true; err(msg); }
  if (!/^[A-Za-z0-9_-]{30,80}$/.test(key)) return stop('This page needs your private link from Enrichify. Check the link in your email, or ask support@enrichifydata.com.');
  call('GET').then(function (v) { if (!v.setup) return stop('This page is being updated. Please try again in a few minutes.'); load(v); }).catch(function (e) { stop(e.message); });
})();

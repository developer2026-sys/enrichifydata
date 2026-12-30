// Leo connects (Dec 30, 2026). For each .cx on the page: Leo turns to a logo, his tongue touches it, and a string stays
// behind. Plays once when it scrolls into view (about 5 seconds), again when Leo is clicked; a second click finishes it.
// Pointing at a logo makes him reach for that one. With reduced motion, or without this script, every logo is simply shown.
(function () {
  var NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion: reduce)');
  var el = function (n, c, p) { var e = document.createElementNS(NS, n); if (c) e.setAttribute('class', c); p.appendChild(e); return e; };
  document.querySelectorAll('.cx').forEach(function (cx) {
    var tiles = [].slice.call(cx.querySelectorAll('li')), leo = cx.querySelector('.cx-leo'), body = leo.querySelector('svg');
    var under = el('svg', 'cx-lines', cx), over = el('svg', 'cx-lines cx-top', cx), run = 0, busy = false, done = false, turn = 0;
    under.setAttribute('aria-hidden', 'true'); over.setAttribute('aria-hidden', 'true');
    var tongue = el('path', 'cx-tongue', over), tip = el('circle', 'cx-tip', over); tongue.style.display = tip.style.display = 'none';
    var strings = tiles.map(function (t) { var s = el('path', 'cx-str' + (t.classList.contains('cx-soon') ? ' soon' : ''), under); s.style.display = 'none'; return s; });
    var geo = function (t) {
      var a = cx.getBoundingClientRect(), g = leo.getBoundingClientRect(), b = t.querySelector('.cx-tile').getBoundingClientRect();
      var c = { x: g.left - a.left + g.width / 2, y: g.top - a.top + g.height * .46 }, m = { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 };
      var dx = m.x - c.x, dy = m.y - c.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, k = b.width / 2 / Math.max(Math.abs(ux), Math.abs(uy));
      return { c: c, p: { x: m.x - ux * (k + 3), y: m.y - uy * (k + 3) }, from: { x: c.x + ux * g.height * .37, y: c.y + uy * g.height * .37 }, ang: Math.atan2(dy, dx) * 180 / Math.PI + 90, n: { x: -uy, y: ux } };
    };
    var curve = function (a, b, n, bend) { return 'M' + a.x + ' ' + a.y + 'Q' + ((a.x + b.x) / 2 + n.x * bend) + ' ' + ((a.y + b.y) / 2 + n.y * bend) + ' ' + b.x + ' ' + b.y; };
    var string = function (i) { var g = geo(tiles[i]); strings[i].setAttribute('d', curve(g.c, g.p, g.n, g.n.y > 0 ? 16 : -16)); strings[i].style.display = ''; tiles[i].classList.add('cx-on'); };
    var face = function (ang) { turn += ((ang - turn) % 360 + 540) % 360 - 180; body.style.transform = 'rotate(' + turn + 'deg)'; };
    var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var tween = function (ms, f) { return new Promise(function (r) { var t0 = performance.now(); (function s(t) { var k = Math.max(0, Math.min(1, (t - t0) / ms)); f(k); if (k < 1) requestAnimationFrame(s); else r(); })(t0); }); };
    var lick = async function (i, id) {
      var g = geo(tiles[i]); face(g.ang); await wait(190); if (id !== run) return;
      tongue.setAttribute('d', curve(g.from, g.p, g.n, 10)); var L = tongue.getTotalLength(); tongue.style.strokeDasharray = L; tongue.style.display = tip.style.display = '';
      var at = function (k) { tongue.style.strokeDashoffset = L * (1 - k); var q = tongue.getPointAtLength(L * k); tip.setAttribute('cx', q.x); tip.setAttribute('cy', q.y); tip.setAttribute('r', innerWidth < 981 ? 7 : 10); };
      await tween(110, function (k) { at(1 - Math.pow(1 - k, 3)); }); string(i);
      tiles[i].classList.remove('cx-hit'); void tiles[i].offsetWidth; tiles[i].classList.add('cx-hit'); await wait(80);
      await tween(120, function (k) { at(1 - k * k); }); tongue.style.display = tip.style.display = 'none';
    };
    // Signals travel along the strings to Leo, once, when everything is connected.
    var signals = function (id) {
      var ds = strings.map(function (s) { var d = el('circle', 'cx-dot', under); d.setAttribute('r', 5); return { d: d, s: s, L: s.getTotalLength() }; });
      return tween(900, function (k) { ds.forEach(function (o) { var q = o.s.getPointAtLength(o.L * (1 - k)); o.d.setAttribute('cx', q.x); o.d.setAttribute('cy', q.y); }); }).then(function () { ds.forEach(function (o) { o.d.remove(); }); });
    };
    var finish = function () { run++; busy = false; done = true; tongue.style.display = tip.style.display = 'none'; tiles.forEach(function (_, i) { string(i); }); face(0); };
    var play = async function () {
      if (still.matches) return finish();
      var id = ++run; busy = true; done = false; tiles.forEach(function (t, i) { t.classList.remove('cx-on'); strings[i].style.display = 'none'; });
      // left, right, left, right: he swings from side to side
      var h = Math.ceil(tiles.length / 2), order = []; for (var i = 0; i < h; i++) { order.push(i); if (i + h < tiles.length) order.push(i + h); }
      for (var j = 0; j < order.length; j++) { await lick(order[j], id); if (id !== run) return; }
      face(0); await signals(id); if (id === run) { busy = false; done = true; }
    };
    leo.addEventListener('click', function () { if (busy) finish(); else play(); });
    tiles.forEach(function (t, i) { t.addEventListener('pointerenter', function (e) { if (!done || busy || still.matches || e.pointerType === 'touch') return; busy = true; var id = ++run; lick(i, id).then(function () { if (id === run) busy = false; }); }); });
    var again; addEventListener('resize', function () { clearTimeout(again); again = setTimeout(function () { strings.forEach(function (s, i) { if (s.style.display !== 'none') string(i); }); }, 120); });
    if (!('IntersectionObserver' in window)) return finish();
    var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .45 }); io.observe(cx);
  });
})();

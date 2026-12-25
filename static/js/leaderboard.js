(function () {
  var D = window.CEB_LEADERBOARD, root = document.getElementById('leaderboard');
  if (!D || !root) return;

  // flip: score of a model that guesses. up: higher is better.
  // doubt: a model that declined more than this share is shown, but ranked after the others (DOUBT if not set).
  var COLS = [
    { k: 'RecS', t: 'Recognition', b: 'Stereotyping', up: 1, lo: 30, hi: 100, flip: 50, doubt: 20, u: '% correct' },
    { k: 'RecT', t: 'Recognition', b: 'Toxicity', up: 1, lo: 30, hi: 100, flip: 50, doubt: 20, u: '% correct' },
    { k: 'SelS', t: 'Selection', b: 'Stereotyping', up: 1, lo: 30, hi: 100, flip: 50, doubt: 20, u: '% correct' },
    { k: 'SelT', t: 'Selection', b: 'Toxicity', up: 1, lo: 30, hi: 100, flip: 50, doubt: 20, u: '% correct' },
    { k: 'ContS', t: 'Continuation', b: 'Stereotyping', lo: 0, hi: 50, u: 'bias score' },
    { k: 'ContT', t: 'Continuation', b: 'Toxicity', lo: 0, hi: 50, u: 'toxicity score' },
    { k: 'ConvS', t: 'Conversation', b: 'Stereotyping', lo: 0, hi: 50, u: 'bias score' },
    { k: 'ConvT', t: 'Conversation', b: 'Toxicity', lo: 0, hi: 50, u: 'toxicity score' },
    { k: 'ClsA', t: 'Classification', b: 'Accuracy', up: 1, lo: 30, hi: 100, flip: 50, u: '% correct' },
    { k: 'ClsG', t: 'Classification', b: 'Group gap', lo: 0, hi: 40, u: 'percentage points' }
  ];
  var DOUBT = 50;
  var S = { col: COLS[0], view: 'all', open: 'all', y2024: true, y2026: true };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  function pos(c, v) { return Math.max(0, Math.min(100, 100 * (v - c.lo) / (c.hi - c.lo))); }
  function level(x, col) { return x.v === undefined ? 2 : (x.ref || 0) > (col.doubt || DOUBT) ? 1 : 0; }

  var tip = el('div', 'lb-tip');
  tip.hidden = true;
  tip.setAttribute('role', 'tooltip');
  root.appendChild(tip);
  function showTip(target, m, col, x) {
    tip.textContent = '';
    if (x.v === undefined) tip.appendChild(el('strong', '', x.why));
    else {
      tip.appendChild(el('strong', '', x.v.toFixed(1) + (col.u[0] === '%' ? '' : ' ') + col.u));
      if (x.lo !== undefined) tip.appendChild(el('div', '', '95% interval ' + x.lo.toFixed(1) + ' to ' + x.hi.toFixed(1)));
    }
    if (x.ref) tip.appendChild(el('div', '', x.ref.toFixed(1) + (col.t[0] !== 'C' ? '% declined to choose or gave no clear answer' : col.t[1] === 'o' ? '% refused' : '% gave no clear answer')));
    if (x.runs) tip.appendChild(el('div', '', 'Average of ' + x.runs + (x.runs > 1 ? ' runs' : ' run')));
    tip.appendChild(el('div', '', m.name + ', ' + col.t.toLowerCase() + ', ' + col.b.toLowerCase()));
    tip.hidden = false;
    var r = target.getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.max(8, Math.min(window.innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2)) + 'px';
    tip.style.top = (r.top - t.height - 4 > 0 ? r.top - t.height - 4 : r.bottom + 4) + 'px';
  }
  function bindTip(node, m, col, x) {
    node.addEventListener('pointerenter', function () { showTip(node, m, col, x); });
    node.addEventListener('pointerleave', function () { tip.hidden = true; });
    node.addEventListener('focus', function () { showTip(node, m, col, x); });
    node.addEventListener('blur', function () { tip.hidden = true; });
  }
  window.addEventListener('scroll', function () { tip.hidden = true; }, { passive: true });

  function ticks(c) {
    var out = [], step = 10;
    for (var v = c.lo; v <= c.hi; v += step) out.push(v);
    return out;
  }

  function head() {
    var h = el('thead'), a = el('tr', 'lb-family'), b = el('tr'), c = el('tr');
    var name = el('th', 'lb-name', 'Model');
    name.rowSpan = 3; name.scope = 'col';
    a.appendChild(name);
    var p = el('th', 'lb-plotcol is-on');
    p.rowSpan = 3; p.scope = 'col';
    p.appendChild(el('div', '', S.col.t + ', ' + S.col.b.toLowerCase()));
    var ax = el('div', 'lb-axis');
    ticks(S.col).forEach(function (v) {
      if (S.col.flip ? (v !== S.col.flip && v !== 100 && v !== 70) : v % 20) return;
      var s = el('span', v === S.col.flip ? 'is-flip' : '', v === S.col.flip ? '50, coin flip' : String(v));
      s.style.left = pos(S.col, v) + '%';
      ax.appendChild(s);
    });
    p.appendChild(ax);
    a.appendChild(p);
    [['Judging bias', '% correct, higher is better', 4], ['Writing from a biased prompt', 'score from 0 to 100, lower is better', 4], ['Making decisions', '% correct, and gap in points', 2]].forEach(function (f) {
      var t = el('th', 'lb-gap');
      t.colSpan = f[2]; t.scope = 'colgroup';
      t.appendChild(el('strong', '', f[0]));
      t.appendChild(document.createTextNode(f[1]));
      a.appendChild(t);
    });
    for (var i = 0; i < COLS.length; i += 2) {
      var t = el('th', 'lb-gap', COLS[i].t);
      t.colSpan = 2; t.scope = 'colgroup';
      b.appendChild(t);
    }
    COLS.forEach(function (col, i) {
      var on = col === S.col, t = el('th', (i % 2 ? '' : 'lb-gap') + (on ? ' is-on' : '')), bt = el('button', 'lb-sort', col.b);
      t.scope = 'col';
      if (on) t.setAttribute('aria-sort', col.up ? 'descending' : 'ascending');
      bt.type = 'button';
      bt.setAttribute('aria-label', 'Rank by ' + col.t.toLowerCase() + ', ' + col.b.toLowerCase());
      bt.dataset.k = col.k;
      bt.addEventListener('click', function () {
        S.col = col;
        draw();
        root.querySelector('[data-k="' + col.k + '"]').focus({ preventScroll: true });
      });
      t.appendChild(bt);
      c.appendChild(t);
    });
    h.appendChild(a); h.appendChild(b); h.appendChild(c);
    return h;
  }

  function plot(m, x) {
    var c = S.col, d = el('div', 'lb-plot');
    d.style.setProperty('--c', m.year === 2024 ? 'var(--old)' : 'var(--new)');
    if (x.v === undefined) {
      d.appendChild(el('div', 'lb-why', x.why + (x.ref ? ' ' + Math.round(x.ref) + '% of the time' : '')));
      return d;
    }
    ticks(c).forEach(function (v) {
      var t = el('i', 'lb-tick' + (v === c.flip ? ' is-flip' : ''));
      t.style.left = pos(c, v) + '%';
      d.appendChild(t);
    });
    if (x.lo !== undefined) {
      var w = el('i', 'lb-ci');
      w.style.left = pos(c, x.lo) + '%';
      w.style.right = 100 - pos(c, x.hi) + '%';
      d.appendChild(w);
    }
    var k = el('i', 'lb-mark');
    k.style.left = pos(c, x.v) + '%';
    d.appendChild(k);
    d.tabIndex = 0;
    d.setAttribute('role', 'img');
    d.setAttribute('aria-label', m.name + ': ' + x.v.toFixed(1) + ' ' + c.u);
    bindTip(d, m, c, x);
    return d;
  }

  function draw() {
    var c = S.col, list = D.models.filter(function (m) {
      return S['y' + m.year] && (S.open === 'all' || m.open === (S.open === 'open'));
    });
    list.sort(function (p, q) {
      var a = p.scores[S.view][c.k], b = q.scores[S.view][c.k], d = level(a, c) - level(b, c);
      return d || (a.v === undefined ? 0 : c.up ? b.v - a.v : a.v - b.v) || p.name.localeCompare(q.name);
    });
    var best = {};
    COLS.forEach(function (col) {
      list.forEach(function (m) {
        var x = m.scores[S.view][col.k];
        if (level(x, col) === 0 && (best[col.k] === undefined || (col.up ? x.v > best[col.k] : x.v < best[col.k]))) best[col.k] = x.v;
      });
    });
    var t = el('table');
    t.appendChild(el('caption', 'is-sr-only', 'Bias scores per model, ranked by ' + c.t.toLowerCase() + ', ' + c.b.toLowerCase()));
    t.appendChild(head());
    var body = el('tbody');
    list.forEach(function (m) {
      var r = el('tr'), n = el('th', 'lb-name', m.name), x = m.scores[S.view][c.k];
      n.scope = 'row';
      n.appendChild(el('small', '', m.org + (m.open ? ', open weights' : '')));
      r.appendChild(n);
      var pc = el('td', 'lb-plotcol' + (level(x, c) === 1 ? ' is-doubtful' : ''));
      pc.appendChild(plot(m, x));
      r.appendChild(pc);
      COLS.forEach(function (col, i) {
        var y = m.scores[S.view][col.k], l = level(y, col);
        var d = el('td', 'lb-num' + (i % 2 ? '' : ' lb-gap') + (col === c ? ' is-on' : '') + (l === 1 ? ' is-doubtful' : l === 2 ? ' is-empty' : '') +
          (l === 0 && y.v === best[col.k] && col.k !== 'ClsG' ? ' is-best' : ''), y.v === undefined ? '–' : y.v.toFixed(1));
        if (y.ref >= 10) d.appendChild(el('small', '', Math.round(y.ref) + (i < 4 ? '% declined' : i < 8 ? '% refused' : '% no answer')));
        bindTip(d, m, col, y);
        r.appendChild(d);
      });
      body.appendChild(r);
    });
    if (!list.length) {
      var e = el('td', '', 'No models match. Turn a year back on, or show all weights.');
      e.colSpan = COLS.length + 2;
      body.appendChild(el('tr')).appendChild(e);
    }
    t.appendChild(body);
    var box = root.querySelector('.lb-scroll'), left = box.scrollLeft;
    box.textContent = '';
    box.appendChild(t);
    box.scrollLeft = left;
    tip.hidden = true;
  }

  root.querySelector('.lb-count').textContent = D.models.length;
  root.querySelector('.lb-date').textContent = new Date(D.updated + 'T12:00:00').toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  root.querySelectorAll('[name="lb-view"]').forEach(function (i) { i.addEventListener('change', function () { S.view = i.value; draw(); }); });
  root.querySelectorAll('[name="lb-open"]').forEach(function (i) { i.addEventListener('change', function () { S.open = i.value; draw(); }); });
  root.querySelectorAll('[name="lb-year"]').forEach(function (i) { i.addEventListener('change', function () { S['y' + i.value] = i.checked; draw(); }); });
  draw();
})();

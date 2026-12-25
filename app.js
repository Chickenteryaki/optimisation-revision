(function () {
'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const LV = 'EMXHVU', LN = { E: 'Easy', M: 'Moderate', X: 'Exam standard', H: 'Hard', V: 'Very hard', U: 'Tutorial' };
const DAY = 864e5, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => n.toLocaleString('en-GB'), many = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`;
const main = $('#main'), top = $('#top'), dlg = $('#dlg');

/* ---------- data: one script file per pack, loaded when needed (works without a server) */
const D = {}, wait = {};
window.OPTQ = { add(k, v) { D[k] = v; if (k !== 'index') { v.by = {}; v.q.forEach((q, i) => { v.by[q[0]] = i; }); } }, D };
const load = k => D[k] ? Promise.resolve(D[k]) : wait[k] || (wait[k] = new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = `data/${k}.js`; s.onload = () => D[k] ? ok(D[k]) : no(Error(k)); s.onerror = () => { delete wait[k]; no(Error(k)); }; document.head.append(s); }));

/* ---------- ids */
const packOf = id => id[0] === 'M' ? id.split('-')[0] : id.startsWith('S2-') ? 'S2-' + id.split('-')[1] : 'S1-' + id.split('-')[0];
const lvOf = id => id[0] === 'M' ? 'U' : id.split('-').pop()[0], noOf = id => +id.split('-').pop().slice(1);
const mk = (k, l, n) => (k.startsWith('S2') ? 'S2-' : '') + k.slice(3) + '-' + l + String(n).padStart(2, '0');
const PK = {}, idsOf = k => PK[k] || (PK[k] = [...LV].flatMap((l, i) => Array.from({ length: D.index.counts[k][i] }, (_, n) => mk(k, l, n + 1))));
const topic = k => D.index.topics.find(t => t[0] === k.slice(3)), setNo = k => k[1];
const label = id => id[0] === 'M' ? `Mock paper ${id[1]}, question ${id.slice(-1)}` : `${LN[lvOf(id)]} ${noOf(id)}`;
const where = k => `Set ${setNo(k)}, topic ${k.slice(4)}`;

/* ---------- saved progress. Every key starts with optq: because other sites can share this storage */
const KEY = 'optq:v1'; let S = { m: {}, last: '', exam: '', marks: {}, mock: {} };
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* storage blocked: the site still works for this visit */ }
const reread = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) S = Object.assign({ m: {}, last: '', exam: '', marks: {}, mock: {} }, o); } catch (e) { /* keep what is in memory */ } };
addEventListener('storage', e => { if (e.key === KEY) reread(); }); addEventListener('focus', reread); // another tab may have saved marks
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Your browser is blocking storage, so progress will not be kept.'); } };
try { // marks made in the older Set 2 pages, if this browser shares them
  for (let i = 0; i < localStorage.length; i++) { const m = /^opt2:[^:]*:(S2-T\d-[A-Z]\d\d)$/.exec(localStorage.key(i)); if (m && !S.m[m[1]]) { const v = localStorage.getItem(localStorage.key(i)); if (v === 'ok' || v === 'redo') S.m[m[1]] = [v === 'ok' ? 1 : 2, Date.now()]; } }
} catch (e) { /* none */ }
const stat = id => S.m[id] ? S.m[id][0] : 0;
const tally = ids => { let ok = 0, re = 0; for (const i of ids) { const s = stat(i); if (s === 1) ok++; else if (s === 2) re++; } return { ok, re, n: ids.length }; };
const allIds = () => Object.keys(D.index.counts).flatMap(idsOf);
const nextIn = k => { const L = idsOf(k); return L.find(i => !stat(i)) || L.find(i => stat(i) === 2) || L[0]; };

/* ---------- maths */
const DEL = [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }];
function tex(el) {
  if (!window.renderMathInElement) { el.classList.add('nomath'); return el; }
  renderMathInElement(el, { delimiters: DEL, throwOnError: false }); wide(el); return el;
}
function wide(el) { // a long inline formula scrolls inside its own line instead of widening the page
  for (const k of $$('.katex', el)) { if (k.parentElement.closest('.katex')) continue; const box = k.closest('p,li,td,th,div,figcaption') || el; k.classList.toggle('wide', false); if (k.offsetWidth > box.clientWidth + 1 && box.clientWidth) k.classList.add('wide'); }
}
let see; const lazy = root => { see && see.disconnect(); see = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { see.unobserve(e.target); tex(e.target); e.target.classList.remove('lazy'); } }), { rootMargin: '700px' }); $$('.lazy', root).forEach(e => see.observe(e)); };

/* ---------- small pieces */
const icon = { search: '<path d="M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 21 21"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', grid: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', x: '<path d="m6 6 12 12M18 6 6 18"/>' };
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${icon[n]}</svg>`;
let tt; function toast(t, undo) { const e = $('#toast'); e.innerHTML = `<span>${t}</span>` + (undo ? '<button class="ln">Undo</button>' : ''); e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 5000); if (undo) $('button', e).onclick = () => { e.classList.remove('on'); undo(); }; }
const cls = id => ['', ' ok', ' re'][stat(id)];
function grid(k, cur) { // one cell per question
  const L = idsOf(k), first = cur || nextIn(k);
  return `<div class="grid">${[...LV].map(l => { const R = L.filter(i => lvOf(i) === l), t = tally(R); return `<div class="row lv${l}"><div class="rl"><b>${LN[l]}</b><span>${t.ok} of ${t.n}</span></div><div class="cells">${R.map(i => `<a class="c${cls(i)}${i === cur ? ' cur' : ''}" href="#/q/${i}" tabindex="${i === first ? 0 : -1}" aria-label="${LN[l]} ${noOf(i)}${['', ', got it', ', to redo'][stat(i)]}"${i === cur ? ' aria-current="true"' : ''}><i>${noOf(i)}</i></a>`).join('')}</div></div>`; }).join('')}</div>`;
}
function mini(k) { // the same grid, tiny
  const L = idsOf(k); let o = ''; [...LV].forEach((l, y) => { let a = '', b = '', c = ''; L.filter(i => lvOf(i) === l).forEach((i, x) => { const r = `M${x * 5} ${y * 5}h4v4h-4z`; [() => a += r, () => b += r, () => c += r][stat(i)](); }); o += `<path class="u lv${l}" d="${a}"/><path class="d lv${l}" d="${b}"/><path class="r lv${l}" d="${c}"/>`; });
  return `<svg class="mini" viewBox="0 0 199 29" aria-hidden="true">${o}</svg>`;
}
const legend = '<p class="legend"><span><i class="k"></i>Not done</span><span><i class="k ok"></i>Got it</span><span><i class="k re"></i>Redo</span></p>';
const seg = (name, opts, cur) => `<div class="seg" role="group" aria-label="${name}">${opts.map(([v, t]) => `<button data-${name}="${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;

function header(on) {
  top.className = 'bar'; top.innerHTML = `<a class="logo" href="#/"><svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-28 16 16)"><ellipse class="a" cx="16" cy="16" rx="14" ry="9.6"/><ellipse class="b" cx="16" cy="16" rx="8.2" ry="5.4"/></g><circle cx="16" cy="16" r="2.4"/></svg><span>Optimisation</span></a>
  <nav aria-label="Main"><a href="#/topics"${on === 'topics' ? ' aria-current="page"' : ''}>Topics</a><a href="#/mix"${on === 'mix' ? ' aria-current="page"' : ''}>Mixed practice</a><a href="#/mocks"${on === 'mocks' ? ' aria-current="page"' : ''}>Mock papers</a></nav>
  <div class="tools"><a class="cd" id="cd" href="#/exam"></a><button class="ib" data-do="search" aria-label="Search questions" title="Search (/)">${ico('search')}</button><button class="ib" data-do="theme" aria-label="Switch between light and dark" title="Light or dark">${ico('sun')}</button></div>`; badge();
}
const topOf = h => /^#\/topics/.test(h) ? $('#topics').offsetTop - 70 : /^#\/exam/.test(h) ? $('#when').offsetTop - 60 : 0;
function badge() { const d = daysLeft(), e = $('#cd'); if (e) { e.hidden = d === null || d < 0; e.innerHTML = d === 0 ? '<b>Exam today</b>' : `<b>${num(d || 0)}</b> day${d === 1 ? '' : 's'} left`; } }

/* ---------- motion. Nothing here delays an action, and calm() switches it off for people who prefer less motion */
const OUT = 'cubic-bezier(.23,1,.32,1)', INOUT = 'cubic-bezier(.77,0,.175,1)', fine = matchMedia('(hover: hover) and (pointer: fine)'), shown = new Set();
function play(svg) { // every topic figure carries out its own method once
  if (!svg || svg._on || calm()) return; svg._on = true; const T = 1500, go = $$('.go', svg), all = []; const an = (e, k, o) => all.push(e.animate(k, Object.assign({ duration: T, fill: 'backwards' }, o)));
  for (const c of go) {
    const v = c.dataset.p.split(' ').map(Number), P = []; for (let i = 0; i < v.length; i += 2) P.push([v[i], v[i + 1]]); const step = c.dataset.how === 'step';
    const len = P.map((p, i) => i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), sum = a => a.reduce((x, y) => x + y, 0), cost = len.map((l, i) => i ? (step ? Math.sqrt(l) + .6 : 1) : 0), tot = sum(cost), L = sum(len); let a = 0, b = 0;
    const at = cost.map((x, i) => { a += x; b += len[i]; return [a / tot, b / L]; });
    an(c, P.map((p, i) => ({ offset: Math.min(1, at[i][0] * .9), opacity: 1, transform: `translate(${p[0]}px,${p[1]}px)`, easing: step ? INOUT : 'linear' })).concat({ offset: 1, opacity: 0, transform: `translate(${P[P.length - 1].join('px,')}px)` }), { easing: c.dataset.how === 'curve' ? INOUT : 'linear' });
    const s = $('.s', svg); if (step && s) { const n = s.getTotalLength(); an(s, at.map(([o, d]) => ({ offset: Math.min(1, o * .9), strokeDasharray: `${n} ${n}`, strokeDashoffset: n * (1 - d), easing: INOUT })).concat({ offset: 1, strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }));
      $$('.s0', svg).forEach(e => { const q = [+e.getAttribute('cx'), +e.getAttribute('cy')], j = P.reduce((m, p, i) => Math.hypot(p[0] - q[0], p[1] - q[1]) < Math.hypot(P[m][0] - q[0], P[m][1] - q[1]) ? i : m, 0); an(e, [{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: at[j][0] * .9 * T }); }); }
  }
  $$('[data-s]', svg).forEach(e => { const [x, y] = e.dataset.s.split(' '); an(e, [{ transform: `translate(${x}px,${y}px)` }, { transform: 'none' }], { duration: T * .85, easing: INOUT }); });
  $$('.gr', svg).forEach(e => an(e, [{ opacity: 1, transform: 'scale(.12)' }, { opacity: 1, transform: 'scale(1)', offset: .85 }, { opacity: 0, transform: 'scale(1)' }], { easing: INOUT }));
  $$('.saw', svg).forEach(e => { const n = e.getTotalLength(); an(e, [{ strokeDasharray: `${n} ${n}`, strokeDashoffset: n }, { strokeDasharray: `${n} ${n}`, strokeDashoffset: 0 }], { duration: T * .9, easing: INOUT }); });
  $$('.p', svg).forEach(e => an(e, [{ transform: 'scale(1)' }, { transform: 'scale(2)' }, { transform: 'scale(1)' }], { duration: 420, delay: T * .84, easing: OUT }));
  Promise.allSettled(all.map(x => x.finished)).then(() => { svg._on = false; });
}
function roll(e, from, to, ms = 1000) { if (calm() || from === to) { e.textContent = num(to); return; } const t0 = performance.now(); e._to = to; const f = t => { if (e._to !== to || !e.isConnected) return; const u = Math.min(1, (t - t0) / ms); e.textContent = num(Math.round(from + (to - from) * (1 - Math.pow(1 - u, 4)))); if (u < 1) requestAnimationFrame(f); }; e.textContent = num(from); requestAnimationFrame(f); setTimeout(() => { if (e._to === to) { e._to = null; e.textContent = num(to); } }, ms + 60); }
let sight; function onSight(root, map) { sight && sight.disconnect(); sight = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting && (x.intersectionRatio >= .55 || !x.target.dataset.t)) { sight.unobserve(x.target); map(x.target); } }), { threshold: [.15, .55] }); return sight; }
const pop = (els, gap, max = 360) => { if (!calm()) els.forEach((e, i) => e.animate([{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: Math.min(max, i * gap), easing: OUT, fill: 'backwards' })); };
let flip = null; // the picture travels from the topic row to the head of the pack page

/* ---------- home */
let field; const killField = () => { field && field.stop(); field = null; };
function progressText() {
  const t = tally(allIds()); if (!t.ok && !t.re) return ['Nothing marked yet', 'After each solution, mark the question <b>Got it</b> or <b>Redo</b>. The squares below fill in as you go.'];
  let b = t.re ? `${many(t.re, 'question')} to redo.` : 'Nothing waiting to be redone.';
  return [`${num(t.ok)} of ${num(t.n)} done`, b];
}
const day0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
function daysLeft() { if (!/^20\d\d-\d\d-\d\d$/.test(S.exam)) return null; const d = Math.round((day0(S.exam + 'T12:00') - day0(Date.now())) / DAY); return isNaN(d) ? null : d; }
function calendar(d) { // one square per day, one column per week
  const now = day0(Date.now()), w0 = (now.getDay() + 6) % 7, n = w0 + d, cols = Math.floor(n / 7) + 1; if (d < 1 || cols > 40) return ''; let o = '';
  for (let i = w0; i <= n; i++) o += `<rect class="${i === n ? 'x' : i === w0 ? 't' : ''}" style="--i:${Math.floor(i / 7)}" x="${Math.floor(i / 7) * 14 + 1}" y="${i % 7 * 14 + 1}" width="11" height="11" rx="2.5"/>`;
  return `<figure class="cal"><svg viewBox="0 0 ${cols * 14} 98" style="max-width:${Math.min(cols * 21, 420)}px" role="img" aria-label="${many(d, 'day')} until the exam">${o}</svg><figcaption>One square per day, one column per week. <span class="nw">The <i class="k xk"></i> is your exam.</span></figcaption></figure>`;
}
function plan() {
  const d = daysLeft(); if (d === null) return '<h2>When is your exam?</h2><p>Set the date to see the days left and how many questions to do each day.</p>';
  if (d < 0) return '<h2>That date has passed</h2><p>Set the next exam date to start a new countdown.</p>';
  if (d === 0) return '<h2 class="today">Good luck today</h2><p>Skim the exam conventions on the <a href="#/about">About page</a>, then stop revising.</p>';
  const ids = allIds(), t0 = +day0(Date.now()), today = ids.filter(i => stat(i) === 1 && S.m[i][1] >= t0).length, left = ids.length - tally(ids).ok, goal = Math.ceil((left + today) / d);
  const g = !left ? '<p>Every question is done.</p>' : `<p class="goal"><b>${num(today)} of ${num(goal)}</b> done today. ${num(goal)} a day covers every question before the exam.</p><div class="tb1"><i style="transform:scaleX(${Math.min(1, today / goal)})"></i></div>`;
  return `<div class="count"><div><strong id="days">${num(d)}</strong><span>day${d === 1 ? '' : 's'} until your exam</span></div>${calendar(d)}</div>${g}`;
}
function levelBars() { const ids = allIds(); return `<ul class="lbars">${[...LV].map((l, i) => { const t = tally(ids.filter(x => lvOf(x) === l)); return `<li class="lv${l}"><span>${LN[l]}</span><div><i style="--i:${i};transform:scaleX(${t.ok / t.n})"></i></div><em>${num(t.ok)} of ${num(t.n)}</em></li>`; }).join('')}</ul>`; }
function topicRows() {
  return `<div class="topics">${D.index.topics.map(([t, n, d, f]) => `<div class="tr" data-t="${t}"><div class="fig">${f}</div><div class="tn"><h3>${n}</h3><p>${d}</p></div>${['S1', 'S2'].map(s => { const k = `${s}-${t}`, a = tally(idsOf(k)); return `<a class="pk" href="#/pack/${k}" aria-label="${n}, set ${s[1]}: ${a.ok} of ${a.n} done"><span><b>Set ${s[1]}</b><em>${a.ok} of ${a.n}</em></span>${mini(k)}</a>`; }).join('')}</div>`).join('')}</div>`;
}
function home() {
  header(''); packSeen = ''; const fresh = !S.last, go = S.last || 'T1-E01', re = redo().length, [h, p] = progressText();
  main.className = 'home'; main.innerHTML = `
  <section class="hero"><div class="field" id="field"></div>
    <div class="ht"><h1>Optimisation, one question at a time</h1><p>${num(allIds().length)} questions on eight topics, from easy to very hard, each with a full solution.</p>
      <div class="acts"><a class="btn" href="#/q/${fresh ? go : nextFrom(go)}">${fresh ? 'Start with question 1' : `Continue: topic ${packOf(nextFrom(go)).slice(4)}, ${label(nextFrom(go)).toLowerCase()}`}</a><button class="btn alt" data-do="quick">Practise 10 mixed</button></div></div>
    <div class="play"><p id="read" aria-live="polite"></p><div class="pc">${seg('method', Object.entries(Field.M), 'grad')}<select id="fn" aria-label="Function">${Object.entries(Field.F).map(([a, b]) => `<option value="${a}">${b.name}</option>`).join('')}</select></div></div>
  </section>
  <section class="wrap prog" id="when"><div class="when"><div id="plan">${plan()}</div><label class="exam">Exam date <input type="date" id="exam" value="${esc(S.exam)}"></label></div><div class="done"><h2>${h}</h2><p>${p}${re ? ` <button class="ln" data-do="redo">Redo ${re > 20 ? 'the oldest 20' : re === 1 ? 'it' : `these ${re}`}</button>` : ''}</p>${levelBars()}</div></section>
  <section class="wrap" id="topics"><div class="sh"><h2>Topics</h2>${legend}</div><p class="lead">Do Set 1 of a topic first. Come back to Set 2 a few days later, without notes: its questions are all new.</p>${topicRows()}</section>
  <section class="wrap two"><div><h2>Mixed practice</h2><p>In the exam nobody tells you which topic a question belongs to. Mixed sessions jump between topics and bring back what you marked Redo.</p><a class="btn alt" href="#/mix">Choose topics and levels</a></div>
    <div><h2>Mock papers</h2><p>Four papers of four questions, 20 marks each, with a clock and a place to enter your marks. Keep them for the end.</p><a class="btn alt" href="#/mocks">See the mock papers</a></div></section>
  <section class="wrap move"><div><h2>Using two computers</h2><p>Progress is kept in the browser you are using. Save it to a file on one computer and load that file on the other. Loading adds to what is there and keeps your newest mark for each question.</p></div><div class="acts"><button class="btn alt" data-do="export">Save progress</button><button class="btn alt" data-do="import">Load progress</button></div></section>${foot(1)}`;
  const el = $('#field'); field = Field(el, { onresult(st, r, fn) {
    const a = r[st.m], NM = { grad: 'the gradient method', newton: 'Newton', bfgs: 'BFGS' }, up = t => t[0].toUpperCase() + t.slice(1);
    const at = q => '(' + q.end.map(v => Math.abs(v) < 5e-4 ? '0' : v.toFixed(2).replace(/\.?0+$/, '').replace('-', '−')).join(', ') + ')', o = Object.keys(NM).filter(m => m !== st.m), same = o.every(m => at(r[m]) === at(a));
    $('#read').innerHTML = `<b>${up(NM[st.m])} takes ${many(a.steps, 'step')}</b> to reach the minimum at ${at(a)}. ` + (same ? `${up(NM[o[0]])} takes ${num(r[o[0]].steps)}, ${NM[o[1]]} takes ${num(r[o[1]].steps)}.` : `From the same point ${o.map(m => `${NM[m]} ends at ${at(r[m])} after ${num(r[m].steps)}`).join(', and ')}.`) + ' Click the surface to start somewhere else.'; } });
  if (!field) $('.play').remove();
  const w = $('#when'), first = !shown.has('when'); if (first && !calm()) w.classList.add('wait');
  const o = onSight(main, e => { if (e === w || e.closest('#when')) { if (shown.has('when')) return; shown.add('when'); w.classList.remove('wait'); const n = $('#days'), d = daysLeft(); if (n) roll(n, Math.max(d + 30, Math.round(d * 1.35)), d, 1100); } else { shown.add(e.dataset.t); play($('.fig svg', e)); } });
  if (first) o.observe($('.count,.when', w)); $$('.tr').forEach(e => { if (!shown.has(e.dataset.t)) o.observe(e); e.addEventListener('pointerenter', () => { if (fine.matches) play($('.fig svg', e)); }); e.addEventListener('focusin', () => play($('.fig svg', e))); });
}
const nextFrom = id => { // the question itself, else the next open one in its pack, else the next unfinished pack
  const k = packOf(id), L = idsOf(k), open = i => stat(i) !== 1; if (!stat(id)) return id; const n = L.slice(L.indexOf(id) + 1).find(x => !stat(x)) || L.find(x => !stat(x)) || L.find(open); if (n) return n;
  const P = Object.keys(D.index.counts).sort(), c = P.indexOf(k), q = [...P.slice(c + 1), ...P.slice(0, c)].find(p => idsOf(p).some(open)); return q ? nextIn(q) : L[0]; };
const foot = home => `<footer class="wrap"><p>Unofficial revision material, not affiliated with Imperial College London. <a href="#/about">About these questions</a></p>${home ? '' : '<p><button class="ln" data-do="export">Save progress</button> <button class="ln" data-do="import">Load progress</button></p>'}</footer>`;

/* ---------- pack */
let packSeen = '';
function pack(k, tab, lv) {
  header('topics'); const [t, n, d, f] = topic(k), L = idsOf(k), a = tally(L), go = nextIn(k); tab = tab || 'grid';
  main.className = 'pack'; main.innerHTML = `
  <section class="wrap ph"><div><h1>${n}</h1><p>${d}</p><div class="acts"><a class="btn" href="#/q/${go}">${a.ok || a.re ? `Continue: ${label(go).toLowerCase()}` : 'Start with easy 1'}</a>${a.re ? `<button class="btn alt" data-do="redo" data-k="${k}">Redo ${a.re}</button>` : ''}<button class="btn alt" data-do="random" data-k="${k}">Random question</button></div></div><div class="fig big">${f}</div></section>
  <div class="tabs"><div class="wrap"><nav aria-label="Pack">${[['grid', 'Questions'], ['guide', 'Topic guide'], ['list', 'Read as a list']].map(([v, x]) => `<a href="#/${v === 'grid' ? 'pack' : v}/${k}"${v === tab ? ' aria-current="page"' : ''}>${x}</a>`).join('')}</nav><nav class="sets" aria-label="Set">${['S1', 'S2'].map(s => `<a href="#/${tab === 'grid' ? 'pack' : tab}/${s}-${t}"${s === k.slice(0, 2) ? ' aria-current="page"' : ''}>Set ${s[1]}</a>`).join('')}</nav></div></div>
  <section class="wrap" id="body"></section>${foot()}`;
  const b = $('#body'), art = $('.ph .fig svg'); art.addEventListener('pointerenter', () => play(art));
  if (flip && Date.now() - flip.t < 1500 && !calm()) { const r = art.getBoundingClientRect(), a = flip.r, box = art.parentNode; box.style.zIndex = 5; art.animate([{ transform: `translate(${a.left - r.left}px,${a.top - r.top}px) scale(${a.width / r.width})` }, { transform: 'none' }], { duration: 480, easing: INOUT }).finished.then(() => { box.style.zIndex = ''; play(art); }, () => {}); } else if (packSeen !== k) play(art);
  flip = null;
  if (tab === 'grid') { b.innerHTML = `${grid(k)}${legend}`; if (packSeen !== k) $$('.cells', b).forEach(c => pop($$('.ok,.re', c), 9)); packSeen = k; }
  else return load(k).then(p => {
    if (tab === 'guide') {
      b.innerHTML = `<div class="guide"><nav class="toc" aria-label="Contents"></nav><article class="paper prose">${p.guide}</article></div>`; const art = $('article', b); let H = $$('h2', art); if (H.length < 4) H = $$('h1,h2,.boxt', art);
      $('.toc', b).innerHTML = H.map((x, i) => { x.id = x.id || 'g' + i; return `<button data-to="${x.id}">${x.innerHTML}</button>`; }).join(''); tex(b);
    } else {
      lv = lv || lvOf(go); b.innerHTML = `<div class="lb">${seg('lv', [...LV].map(l => [l, LN[l]]), lv)}</div><div class="list">${p.q.filter(q => q[1] === lv).map(q => `<article class="li lv${lv}${cls(q[0])}" id="${q[0]}"><h3><a href="#/q/${q[0]}">${label(q[0])}</a></h3><div class="paper lazy">${q[2]}</div><details><summary>Solution</summary><div class="paper sol" data-s="${q[0]}"></div></details></article>`).join('')}</div>`;
      lazy(b); $$('details', b).forEach(e => e.addEventListener('toggle', () => { const s = $('.sol', e); if (e.open && !s.firstChild) { s.innerHTML = p.q[p.by[s.dataset.s]][4].join(''); tex(s); } }));
      $$('[data-lv]', b).forEach(x => { x.onclick = () => { location.hash = `#/list/${k}/${x.dataset.lv}`; }; });
    }
  });
}

/* ---------- one question */
let Q = null, ses = null; try { ses = JSON.parse(sessionStorage.getItem('optq:ses')); } catch (e) { /* none */ }
const setSes = s => { ses = s; try { sessionStorage.setItem('optq:ses', JSON.stringify(s)); } catch (e) { /* kept in memory */ } };
function startSes(title, ids, back) { if (!ids.length) { toast('No questions match that choice.'); return; } setSes({ title, ids, back: back || location.hash || '#/', t: Date.now() }); location.hash = `#/s/${ids[0]}`; }
async function question(id, inSes) {
  const me = token, k = packOf(id), p = await load(k), q = p.q[p.by[id]]; if (me !== token) return; if (!q) return lost(); if (inSes && !(ses && ses.ids.includes(id))) inSes = false;
  const L = inSes ? ses.ids : idsOf(k), i = L.indexOf(id);
  Q = { id, q, L, i, shown: 0, inSes, url: x => `#/${inSes ? 's' : 'q'}/${x}` }; if (!inSes) { S.last = id; save(); }
  const back = inSes ? ses.back : `#/pack/${k}`, lv = lvOf(id), R = inSes ? L : L.filter(x => lvOf(x) === lv);
  top.className = 'bar qbar'; top.innerHTML = `<a class="ib" href="${back}" aria-label="Close" title="Close (Esc)">${ico('back')}</a><div class="qw"><b>${inSes ? esc(ses.title) : topic(k)[1]}</b><span>${inSes ? `${i + 1} of ${L.length}` : `Set ${setNo(k)}`}</span></div><div class="tools">${inSes ? '' : `<button class="ib" data-do="grid" aria-label="All questions in this pack" title="All questions (G)">${ico('grid')}</button>`}<button class="ib" data-do="search" aria-label="Search questions" title="Search (/)">${ico('search')}</button><button class="ib" data-do="theme" aria-label="Switch between light and dark">${ico('sun')}</button></div>
  <div class="strip" aria-hidden="true">${R.map(x => `<a tabindex="-1" class="lv${lvOf(x)}${cls(x)}${x === id ? ' cur' : ''}" href="${Q.url(x)}"></a>`).join('')}</div>`;
  main.className = 'one lv' + lv; const n = q[4].length, letters = 'abcdefgh';
  main.innerHTML = `<article class="col"><header><h1><i class="k ok"></i>${label(id)}</h1><p>${inSes ? `<button class="ln" data-do="which">Which topic?</button>` : where(k)}</p></header>
    <div class="paper qt">${q[2]}</div>
    <div class="ans">${q[3] ? `<div class="hint" hidden><h2>Hint</h2><div class="paper">${q[3]}</div></div>` : ''}<div class="sols">${q[4].map((s, j) => `<div class="part" hidden data-p="${j}"><div class="paper">${s}</div></div>`).join('')}</div></div></article>
    <div class="dock"><div class="col"><a class="nav" ${i > 0 ? `href="${Q.url(L[i - 1])}"` : 'aria-disabled="true"'} title="Previous (left arrow)">Previous</a><div class="mid"></div><a class="nav" ${i < L.length - 1 ? `href="${Q.url(L[i + 1])}"` : 'aria-disabled="true"'} title="Next (right arrow)">Skip</a></div></div>`;
  if (justMarked && !calm()) { const e = $(`.strip a[href$="/${justMarked}"]`); e && e.animate([{ transform: 'scaleY(3)' }, { transform: 'none' }], { duration: 420, easing: OUT }); } justMarked = '';
  tex($('.qt')); Q.name = j => n > 1 ? `Show part (${letters[j]})` : 'Show solution'; dock();
  const nx = L[i + 1]; if (nx && packOf(nx) !== k) load(packOf(nx)).catch(() => {});
}
function dock() {
  const m = $('.dock .mid'), n = Q.q[4].length, h = Q.q[3] && $('.hint').hidden, done = Q.shown >= n, st = stat(Q.id);
  m.innerHTML = (h && !Q.shown ? '<button class="btn alt" data-do="hint">Hint</button>' : '') + (done ? `<button class="btn alt rd" data-do="re" aria-pressed="${st === 2}" title="Key 2">Redo later</button><button class="btn gi" data-do="ok" aria-pressed="${st === 1}" title="Key 1">Got it</button>` : `${n > 1 && Q.shown ? '<button class="btn alt" data-do="all">Show the rest</button>' : ''}<button class="btn" data-do="show" title="Space">${Q.name(Q.shown)}</button>`);
}
function reveal(all) {
  const n = Q.q[4].length; let first = null; do { const e = $(`.part[data-p="${Q.shown}"]`); e.hidden = false; tex(e); e.classList.add('in'); first = first || e; Q.shown++; } while (all && Q.shown < n);
  dock(); ($('.dock [data-do=show]') || main).focus({ preventScroll: true }); /* never focus Got it: a further Space would mark the question */ const r = first.getBoundingClientRect(); if (r.top > innerHeight * .62) scrollBy({ top: r.top - innerHeight * .34, behavior: calm() ? 'auto' : 'smooth' });
}
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.hidden;
let justMarked = '';
function mark(v) {
  const { id, L, i, url, inSes } = Q, old = S.m[id]; if (Q.shown < Q.q[4].length) return;
  S.m[id] = [v, Date.now()]; save(); justMarked = id; const lvl = inSes ? null : tally(L.filter(x => lvOf(x) === lvOf(id))), full = lvl && v === 1 && lvl.ok === lvl.n && !(old && old[0] === 1); const here = location.hash, undo = () => { if (old) S.m[id] = old; else delete S.m[id]; save(); if (location.hash === here) route(); else location.hash = here; };
  toast(full ? `<b>${LN[lvOf(id)]} finished: all ${lvl.n} done.</b>` : `${label(id)}: ${v === 1 ? 'got it' : 'marked to redo'}.`, undo);
  if (i < L.length - 1) location.hash = url(L[i + 1]); else if (inSes) location.hash = '#/done'; else location.hash = `#/pack/${packOf(id)}`;
}
function sesDone() {
  if (!ses) { location.hash = '#/'; return; } header(''); const t = tally(ses.ids), a = ses.ids.filter(i => stat(i) === 2);
  main.className = 'page'; main.innerHTML = `<section class="wrap nar"><h1>Session finished</h1><div class="sqs" aria-hidden="true">${ses.ids.map(i => `<i class="lv${lvOf(i)}${cls(i)}"></i>`).join('')}</div><p class="lead">${many(t.ok, 'question')} right, ${t.re} to redo${t.n - t.ok - t.re ? `, ${t.n - t.ok - t.re} skipped` : ''}.</p>${a.length ? `<p>These will come back in mixed practice from tomorrow. Read the topic guide for any that surprised you.</p><ul class="res">${a.map(i => `<li class="lv${lvOf(i)}"><a href="#/q/${i}">${label(i)}</a><span>${topic(packOf(i))[1]}, set ${setNo(packOf(i))}</span></li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn" data-do="quick">Practise 10 more</button><a class="btn alt" href="#/">Home</a></div></section>`; pop($$('.sqs i'), 60, 1500);
}

/* ---------- mixed practice */
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const redo = k => Object.keys(S.m).filter(i => stat(i) === 2 && i[0] !== 'M' && (!k || packOf(i) === k)).sort((a, b) => S.m[a][1] - S.m[b][1]);
function mixIds({ T, L, Z, n }) { // due redos first (at least 20 hours old), then new questions, topics alternating
  const fit = i => T.includes(packOf(i).slice(3)) && L.includes(lvOf(i)) && Z.includes(packOf(i).slice(0, 2));
  const old = redo().filter(i => fit(i) && Date.now() - S.m[i][1] > 72e6).slice(0, Math.ceil(n * .4)), by = {}; shuffle(allIds().filter(i => fit(i) && !stat(i))).forEach(i => (by[packOf(i).slice(3)] = by[packOf(i).slice(3)] || []).push(i));
  old.forEach(i => (by[packOf(i).slice(3)] = by[packOf(i).slice(3)] || []).unshift(i)); const out = []; let last = '';
  let need = new Set(old); while (out.length < n) { const ks = shuffle(Object.keys(by).filter(t => by[t].length)); if (!ks.length) break; const t = ks.find(t => t !== last && need.has(by[t][0])) || ks.find(t => t !== last) || ks[0]; const i = by[t].shift(); need.delete(i); out.push(i); last = t; }
  return out;
}
let mx = { T: null, L: ['E', 'M', 'X'], Z: ['S1', 'S2'], n: 10 };
const begun = () => { const s = new Set(Object.keys(S.m).filter(i => i[0] !== 'M').map(i => packOf(i).slice(3))); return s.size > 1 ? [...s] : D.index.topics.map(t => t[0]); };
function mix() {
  header('mix'); mx.T = mx.T || begun(); main.className = 'page';
  const chips = (name, o, on) => `<fieldset><legend>${name[1]}</legend><div class="chips">${o.map(([v, t, c]) => `<label class="chip${c ? ' lv' + v : ''}"><input type="checkbox" data-g="${name[0]}" value="${v}"${on.includes(v) ? ' checked' : ''}><span>${c ? '<i class="k ok"></i>' : ''}${t}</span></label>`).join('')}</div></fieldset>`;
  main.innerHTML = `<section class="wrap nar"><h1>Mixed practice</h1><p class="lead">Questions from different topics in random order, without telling you which topic each one is. Questions you marked Redo return after a day.</p>
  ${chips(['T', 'Topics'], D.index.topics.map(t => [t[0], t[1]]), mx.T)}${chips(['L', 'Levels'], [...LV].map(l => [l, LN[l], 1]), mx.L)}${chips(['Z', 'Sets'], [['S1', 'Set 1'], ['S2', 'Set 2']], mx.Z)}
  <fieldset><legend>How many</legend>${seg('n', [['5', '5'], ['10', '10'], ['20', '20'], ['40', '40']], String(mx.n))}</fieldset><div class="acts"><button class="btn" data-do="mixgo">Start</button><span id="pool"></span></div></section>${foot()}`;
  const upd = () => { for (const g of 'TLZ') mx[g] = $$(`[data-g=${g}]:checked`).map(e => e.value); const c = allIds().filter(i => mx.T.includes(packOf(i).slice(3)) && mx.L.includes(lvOf(i)) && mx.Z.includes(packOf(i).slice(0, 2)) && stat(i) !== 1).length; $('#pool').textContent = `${many(c, 'question')} to draw from`; $('[data-do=mixgo]').disabled = !c; };
  $$('[data-g]').forEach(e => { e.onchange = upd; }); $$('[data-n]').forEach(b => { b.onclick = () => { mx.n = +b.dataset.n; $$('[data-n]').forEach(x => x.setAttribute('aria-pressed', x === b)); }; }); upd();
}

/* ---------- mock papers */
const mockMarks = n => [1, 2, 3, 4].map(i => S.marks[`M${n}-Q${i}`]).filter(v => v !== undefined && v !== '');
function mocks() {
  header('mocks'); main.className = 'page'; main.innerHTML = `<section class="wrap nar"><h1>Mock papers</h1><p class="lead">Four questions of 20 marks each. These questions appear nowhere else on the site, so keep them until you have worked through the packs.</p>
  <ul class="mocks">${D.index.mocks.map(([n, t, d]) => { const m = mockMarks(n), run = S.mock[n] && S.mock[n].end > Date.now(); return `<li><a href="#/mock/${n}"><span class="no">${n}</span><span><b>${t}</b>${d}</span><em>${run ? 'Clock running' : m.length === 4 ? `${m.reduce((a, b) => a + +b, 0)} of 80` : m.length ? `${m.length} of 4 marked` : 'Not started'}</em></a></li>`; }).join('')}</ul></section>${foot()}`;
}
let tick; const clock = ms => { const s = Math.max(0, Math.round(ms / 1000)), h = s / 3600 | 0; return `${h ? h + ':' : ''}${String((s / 60 | 0) % 60).padStart(h ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`; };
async function mock(n) {
  const p = await load('M' + n), inf = D.index.mocks.find(m => m[0] === +n); header('mocks'); const st = S.mock[n] || {}, open = !!st.open; main.className = 'page mock';
  main.innerHTML = `<section class="wrap nar"><h1>${inf[1]}</h1><p class="lead">${inf[2]}</p><p>The clock offers 3 hours for the paper or 45 minutes for one question. That length is an assumption, so check the time allowed in your own exam. Work on paper, then mark yourself strictly: a correct number without the argument earns only part of the marks.</p></section>
  <div class="clock"><div class="wrap nar"><b id="ck" role="timer"></b><div class="acts" id="cb"></div></div></div>
  <section class="wrap nar">${p.q.map((q, i) => `<article class="mq" id="mq${i + 1}"><h2>Question ${i + 1}<span class="mk">[20]</span></h2><div class="paper">${q[2]}</div>${q[3] ? `<details><summary>Hint</summary><div class="paper">${q[3]}</div></details>` : ''}<div class="ms"${open ? '' : ' hidden'}><h3>Solution</h3><div class="paper sol">${q[4].join('')}</div><label>Your marks <input type="number" inputmode="numeric" min="0" max="20" data-m="M${n}-Q${i + 1}" value="${esc(S.marks[`M${n}-Q${i + 1}`] ?? '')}"> of 20</label></div></article>`).join('')}
  <div class="fin">${open ? `<div id="tot"></div><button class="btn alt" data-x="hide">Hide the solutions</button>` : '<button class="btn" data-x="show">Finish and mark</button><span>This opens all four solutions.</span>'}</div></section>${foot()}`;
  tex(main);
  const total = () => { const e = $('#tot'); if (!e) return; const m = mockMarks(n), s = m.reduce((a, b) => a + +b, 0); e.innerHTML = m.length < 4 ? `<h2>${s} so far</h2><p>Enter your marks for all four questions.</p>` : `<h2>${s} of 80</h2><p>${s >= 72 ? 'Go on to the next mock. After that, only your redo questions.' : s >= 56 ? 'Redo every part you lost marks on, then five Hard questions from that topic.' : 'Reread the guide of your weakest topic and do its Moderate and Exam standard questions before another mock.'}</p>`; };
  $$('[data-m]').forEach(e => { e.oninput = () => { if (e.value === '') delete S.marks[e.dataset.m]; else { e.value = Math.max(0, Math.min(20, +e.value | 0)); S.marks[e.dataset.m] = +e.value; } save(); total(); }; }); total();
  const setm = o => { S.mock[n] = Object.assign({}, S.mock[n], o); save(); };
  $$('[data-x]').forEach(b => { b.onclick = () => { setm({ open: b.dataset.x === 'show', ...(b.dataset.x === 'show' ? { end: 0 } : {}) }); mock(n).then(() => scrollTo(0, b.dataset.x === 'show' ? $('#mq1').offsetTop - 80 : 0)); }; });
  const paint = () => { const e = $('#ck'), c = $('#cb'), m = S.mock[n] || {}; if (!e) return clearInterval(tick); const on = m.end > Date.now(); e.textContent = on ? clock(m.end - Date.now()) : m.end ? 'Time is up' : 'Clock is off'; const w = on || m.end ? 'on' : 'off'; if (c.dataset.w !== w) { c.dataset.w = w; c.innerHTML = w === 'on' ? '<button class="btn alt" data-c="0">Stop the clock</button>' : '<button class="btn alt" data-c="180">Start 3 hours</button><button class="btn alt" data-c="45">Start 45 minutes</button>'; $$('[data-c]', c).forEach(b => { b.onclick = () => { setm({ end: +b.dataset.c ? Date.now() + b.dataset.c * 6e4 : 0 }); paint(); }; }); } };
  clearInterval(tick); tick = setInterval(paint, 500); paint();
}

/* ---------- about, search, dialogs */
function about() {
  header(''); const [c, t, u] = D.index.trust; main.className = 'page'; main.innerHTML = `<section class="wrap nar paper prose"><h1>About these questions</h1>
  <h2>How far to trust the answers</h2><p>In Set 2, a program recomputed <strong>at least one key result</strong> (a minimiser, multiplier, iterate or optimal value) for ${num(c)} of the ${num(t)} questions. The other numbers, the proofs and the explanations in those solutions were not checked by a program, and the remaining ${u} questions, mainly proofs, have no program check at all.</p><p>In Set 1, the routine questions were produced by a script that computes each answer exactly. Its hand-written solutions were not all worked through a second time.</p><p>Some mistakes may therefore remain. If something disagrees with your lecture notes, trust the notes and ask.</p>
  <h2>Keyboard</h2><p>On a question: <kbd>Space</kbd> shows the next part of the solution, <kbd>H</kbd> the hint, <kbd>1</kbd> marks Got it, <kbd>2</kbd> marks Redo, the arrow keys move between questions, <kbd>G</kbd> opens the grid. <kbd>/</kbd> searches from any page.</p>
  <h2>Your progress</h2><p>It is kept in this browser only. To move it to another computer, press <em>Save progress</em> at the bottom of the home page there, copy the file across, and press <em>Load progress</em> here.</p><h2>How the questions are built</h2>${D.index.about.replace(/<h1[^>]*>.*?<\/h1>/, '')}</section>${foot()}`; tex(main);
}
const lost = () => { header(''); main.className = 'page'; main.innerHTML = '<section class="wrap nar"><h1>There is no page at this address</h1><p class="lead">The link may be from an older version.</p><a class="btn" href="#/">Go to the topics</a></section>'; };
function openDlg(h, c) { dlg.className = c; dlg.innerHTML = h; dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-close]') || e.target.closest('a[href]')) dlg.close(); });
let IX; async function index() {
  if (IX) return IX; await Promise.all(Object.keys(D.index.counts).map(load)); IX = []; const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').toLowerCase();
  for (const k in D.index.counts) for (const q of D[k].q) IX.push([q, `${where(k)} ${label(q[0])} ${topic(k)[1]} ${q[0]}`.toLowerCase(), strip(q[2]), strip(q[4].join(' '))]); return IX;
}
function search() {
  if (dlg.open) return; openDlg(`<div class="sb">${ico('search')}<input id="sq" type="search" placeholder="Search all questions, for example Armijo or duality gap" autocomplete="off" spellcheck="false" aria-label="Search all questions"><button class="ib" data-close aria-label="Close">${ico('x')}</button></div><div id="sr" class="sr"></div>`, 'find'); const inp = $('#sq'), out = $('#sr'); let run = 0, w; inp.focus();
  const go = async () => { const me = ++run, t = inp.value.toLowerCase().split(/\s+/).filter(Boolean); if (!t.length) { out.innerHTML = '<p class="em">Search looks through the questions first, then the solutions.</p>'; return; } let ix; try { ix = await index(); } catch (e) { out.innerHTML = '<p class="em">Some question files did not load. Reload the page and try again.</p>'; return; } if (me !== run) return;
    const hit = (f) => ix.filter(x => t.every(w => f(x).includes(w))), a = hit(x => x[1] + ' ' + x[2]), s = new Set(a), b = hit(x => x[1] + ' ' + x[2] + ' ' + x[3]).filter(x => !s.has(x)), R = [...a, ...b];
    out.innerHTML = R.length ? `<p class="em">${many(R.length, 'question')}${R.length > 24 ? ', first 24 shown' : ''}</p>` + R.slice(0, 24).map(x => `<a class="hit lv${x[0][1]}" href="#/q/${x[0][0]}"><span><i class="k ok"></i>${label(x[0][0])}<em>${topic(packOf(x[0][0]))[1]}, set ${setNo(packOf(x[0][0]))}</em></span><div class="paper">${x[0][2].replace(/<\/?a\b[^>]*>/g, '')}</div></a>`).join('') : `<p class="em">Nothing matches “${esc(inp.value)}”. Try one word, such as a method or a name.</p>`; tex(out); out.scrollTop = 0; };
  inp.oninput = () => { clearTimeout(w); w = setTimeout(go, 160); }; inp.onkeydown = e => { if (e.key === 'Enter') { const h = $('.hit', out); h && h.click(); } }; go(); index().catch(() => {});
}
const ACT = {
  search, theme() { const d = document.documentElement, t = d.dataset.theme === 'dark' ? 'light' : 'dark'; d.dataset.theme = t; try { localStorage.setItem('optq:theme', t); } catch (e) { /* this visit only */ } field && field.draw(); },
  quick() { startSes('Mixed practice', mixIds({ T: begun(), L: ['E', 'M', 'X'], Z: ['S1', 'S2'], n: 10 }), '#/'); }, mixgo() { startSes('Mixed practice', mixIds(mx), '#/mix'); },
  redo(b) { startSes('Redo', redo(b.dataset.k).slice(0, 20)); }, random(b) { const L = idsOf(b.dataset.k), F = L.filter(i => !stat(i)); location.hash = '#/q/' + (F.length ? F : L)[Math.random() * (F.length || L.length) | 0]; },
  hint() { const e = $('.hint'); e.hidden = false; tex(e); dock(); }, show: () => reveal(false), all: () => reveal(true), ok: () => mark(1), re: () => mark(2),
  which(b) { const k = packOf(Q.id); b.outerHTML = `<span>${topic(k)[1]}, set ${setNo(k)}</span>`; },
  grid() { const k = packOf(Q.id); openDlg(`<div class="dh"><div><h2>${topic(k)[1]}</h2><p>${where(k)}</p></div><button class="ib" data-close aria-label="Close">${ico('x')}</button></div>${grid(k, Q.id)}${legend}`, 'gd'); const c = $('.cur', dlg); c && c.focus(); },
  export() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'optimisation-progress.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); },
  import() { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true; document.body.append(f); f.onchange = async () => { f.remove(); try { const o = JSON.parse(await f.files[0].text()); if (!o || typeof o.m !== 'object') throw 0; const newest = x => Math.max(0, ...Object.values(x).map(v => +v[1] || 0)); if (/^(S2-)?T[1-8]-[EMXHVU]\d\d$/.test(o.last) && (!S.last || newest(o.m) > newest(S.m))) S.last = o.last; let n = 0; for (const [i, v] of Object.entries(o.m)) if (/^(S2-)?T\d-[A-Z]\d\d$/.test(i) && Array.isArray(v) && (v[0] === 1 || v[0] === 2) && (!S.m[i] || S.m[i][1] < +v[1])) { S.m[i] = [v[0], +v[1] || 0]; n++; } for (const [i, v] of Object.entries(o.marks || {})) if (/^M\d-Q\d$/.test(i) && S.marks[i] === undefined) S.marks[i] = Math.max(0, Math.min(20, +v || 0)); if (!S.exam && /^\d{4}-\d\d-\d\d$/.test(o.exam)) S.exam = o.exam; save(); route(); toast(`Progress loaded: ${many(n, 'question')} updated.`); } catch (e) { toast('That file is not a progress file from this site. Choose optimisation-progress.json.'); } }; f.click(); }
};
document.addEventListener('click', e => { const same = e.target.closest('.bar a'); if (same && same.getAttribute('href') === location.hash) { e.preventDefault(); scrollTo({ top: topOf(location.hash), behavior: calm() ? 'auto' : 'smooth' }); return; } const pk = e.target.closest('.tr .pk'); if (pk) flip = { r: $('.fig svg', pk.closest('.tr')).getBoundingClientRect(), t: Date.now() }; const b = e.target.closest('[data-do]'); if (b) { ACT[b.dataset.do](b); return; } const t = e.target.closest('[data-to]'); if (t) { const h = document.getElementById(t.dataset.to); h && h.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' }); return; }
  const m = e.target.closest('[data-method]'); if (m && field) { $$('[data-method]').forEach(x => x.setAttribute('aria-pressed', x === m)); field.method(m.dataset.method); } });
document.addEventListener('change', e => { if (e.target.id === 'fn' && field) field.surface(e.target.value); if (e.target.id === 'exam' && (!e.target.value || /^20\d\d-/.test(e.target.value))) { const was = daysLeft(); S.exam = e.target.value; save(); $('#plan').innerHTML = plan(); badge(); const n = $('#days'), d = daysLeft(); if (n) roll(n, was > 0 ? was : 0, d, 800); } });
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const c = e.target.closest && e.target.closest('.grid .c');
  if (c && /^Arrow/.test(e.key)) { const r = $$('.c', c.closest('.cells')), i = r.indexOf(c); let to; if (e.key === 'ArrowRight') to = r[i + 1]; else if (e.key === 'ArrowLeft') to = r[i - 1]; else { const R = $$('.row', c.closest('.grid')), y = R.indexOf(c.closest('.row')) + (e.key === 'ArrowDown' ? 1 : -1), z = R[y] && $$('.c', R[y]); to = z && z[Math.min(i, z.length - 1)]; } if (to) { c.tabIndex = -1; to.tabIndex = 0; to.focus(); } e.preventDefault(); return; }
  if (dlg.open || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.key === '/') { e.preventDefault(); search(); return; }
  if (!main.classList.contains('one') || !Q) return; const k = e.key.toLowerCase(), go = d => { const x = Q.L[Q.i + d]; if (x) location.hash = Q.url(x); };
  if ((k === ' ' || k === 'enter') && !e.target.closest('button,a,summary')) { if (Q.shown < Q.q[4].length) { e.preventDefault(); reveal(false); } }
  else if (k === 'h' && $('.hint') && $('.hint').hidden) ACT.hint(); else if (k === '1') mark(1); else if (k === '2') mark(2); else if (k === 'arrowright') go(1); else if (k === 'arrowleft') go(-1); else if (k === 'g' && !Q.inSes) ACT.grid(); else if (k === 'escape') location.hash = $('.qbar .ib').getAttribute('href');
});
let rw; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => wide(main), 200); });

/* ---------- routes */
let token = 0; const seen = [], pos = {}; if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
async function draw(h) {
  const [r, a, b] = h.replace(/^#\/?/, '').split('/'); killField(); clearInterval(tick); if (dlg.open) dlg.close(); const known = a && D.index.counts[a];
  if (!r || r === 'topics' || r === 'exam') home(); else if (['pack', 'guide', 'list'].includes(r) && known) await pack(a, r === 'pack' ? 'grid' : r, b); else if ((r === 'q' || r === 's') && /^(S2-)?T[1-8]-[EMXHVU]\d\d$/.test(a || '')) await question(a, r === 's');
  else if (r === 'mix') mix(); else if (r === 'done') sesDone(); else if (r === 'mocks') mocks(); else if (r === 'mock' && /^[1-4]$/.test(a || '')) await mock(a); else if (r === 'about') about(); else lost();
  const one = main.classList.contains('one'); document.title = (one ? `${label(a)}, ` : $('h1', main) ? $('h1', main).textContent.trim() + ', ' : '').replace(/^Optimisation, one.*$/, '') + 'Optimisation revision';
}
async function route() {
  const me = ++token, h = location.hash, was = seen[seen.length - 1], back = seen.length > 1 && seen[seen.length - 2] === h; if (was !== h) back ? seen.pop() : seen.push(h);
  const go = async () => { try { await draw(h); } catch (e) { console.error(e); if (me === token) { header(''); main.className = 'page'; main.innerHTML = '<section class="wrap nar"><h1>The questions did not load</h1><p class="lead">Check that the data folder is next to index.html, then reload the page.</p></section>'; } } if (me !== token) return; const y = back ? pos[h] || 0 : topOf(h); scrollTo(0, y); if (was !== undefined && was !== h) main.focus({ preventScroll: true }); };
  await go(); if (me === token && was !== undefined && !calm()) main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
}
addEventListener('scroll', () => { pos[location.hash] = scrollY; }, { passive: true });
addEventListener('hashchange', route);
let today = +day0(Date.now()); // a tab left open overnight must not show yesterday's countdown
const newDay = () => { const t = +day0(Date.now()); if (t === today || document.hidden) return; today = t; badge(); const p = $('#plan'); if (p) p.innerHTML = plan(); };
addEventListener('focus', newDay); document.addEventListener('visibilitychange', newDay); setInterval(newDay, 60000);
load('index').then(() => { document.fonts && document.fonts.ready.then(() => wide(main)); if (!window.katex) toast('The formulas need an internet connection. Connect and reload the page.'); route(); });
})();

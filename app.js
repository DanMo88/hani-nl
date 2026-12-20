/* Hani NL — Dutch A0–A2 for Persian speakers */
'use strict';
const VERSION = '3';
const $app = document.getElementById('app');
const FA = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FLAGS = '<div class="flags"><img src="img/nl.svg" alt="Nederlands"><img src="img/shir-o-khorshid.svg" alt="فارسی"></div>';
const LEVEL_INFO = {
  A0: { name: 'سطح A0 · شروع از صفر', desc: 'برای کسی که هیچ هلندی بلد نیست' },
  A1: { name: 'سطح A1 · پایه', desc: 'لغات پایهٔ زندگی روزمره' },
  A2: { name: 'سطح A2 · مقدماتی', desc: 'لغات بیشتر برای گفتگو و کار' },
};

/* ---------- progress (saved on this device) ---------- */
const PKEY = 'hani-nl-progress-v1';
let PROG = {};
try { PROG = JSON.parse(localStorage.getItem(PKEY) || '{}') || {}; } catch (e) { PROG = {}; }
// migrate the sample's single flag
try { if (localStorage.getItem('hani-done-A0-1') === '1') PROG['A0-1'] = 1; } catch (e) {}
const saveProg = () => { try { localStorage.setItem(PKEY, JSON.stringify(PROG)); } catch (e) {} };
const key = (lv, n) => lv + '-' + n;
const isDone = (lv, n) => !!PROG[key(lv, n)];
const isUnlocked = (lv, n) => n === 1 || isDone(lv, n - 1);
function markDone(lv, n) { PROG[key(lv, n)] = 1; saveProg(); }

let DATA = null;
const levelOf = lv => DATA.levels.find(l => l.id === lv);
const lessonOf = (lv, n) => levelOf(lv).lessons[n - 1];

/* ---------- audio: one shared element, unlocked on the first tap (iPhone) ---------- */
const au = new Audio(); au.preload = 'auto'; au.setAttribute('playsinline', '');
const sfx = new Audio(); sfx.preload = 'auto';
let unlocked = false, aToken = 0;
function unlockAudio() {
  if (unlocked) return;
  try {
    au.src = 'audio/silence.mp3';
    const p = au.play();
    if (p && p.then) p.then(() => { unlocked = true; }).catch(() => {}); else unlocked = true;
    sfx.src = 'audio/sfx-correct.mp3'; sfx.load();
  } catch (e) {}
}
document.addEventListener('pointerdown', unlockAudio, { capture: true });
document.addEventListener('touchend', unlockAudio, { capture: true });
document.addEventListener('click', unlockAudio, { capture: true });

let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

// plays src; resolves true when it ends (false if superseded). Falls back to a timer if playback is blocked.
function play(src) {
  const tok = ++aToken;
  return new Promise(resolve => {
    let done = false, guard = null;
    const finish = () => { if (done) return; done = true; clearTimeout(guard); setPlaying(false); resolve(tok === aToken); };
    au.onended = finish;
    au.onerror = () => later(finish, 1200);
    au.src = src;
    const p = au.play();
    setPlaying(true);
    if (p && p.catch) p.catch(() => later(finish, 1800));
    const arm = () => { const d = isFinite(au.duration) && au.duration > 0 ? au.duration : 4; guard = setTimeout(finish, (d + 2.5) * 1000); };
    if (au.readyState >= 1) arm(); else au.onloadedmetadata = arm;
  });
}
function stopAudio() { aToken++; try { au.pause(); } catch (e) {} au.onended = null; setPlaying(false); }
function setPlaying(on) { document.querySelectorAll('.spk').forEach(b => b.classList.toggle('playing', on)); }
function playSfx(name) { try { sfx.src = 'audio/sfx-' + name + '.mp3'; sfx.currentTime = 0; const p = sfx.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
const vibrate = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

function screen(html, cls) { $app.innerHTML = '<div class="screen ' + (cls || '') + '">' + html + '</div>'; }
function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function toast(msg) { document.querySelectorAll('.toast').forEach(t => t.remove()); const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }
const bare = nl => nl.replace(/^(de|het|een) /, '');

/* ---------- home ---------- */
function home() {
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'home';
  const total = DATA.levels.reduce((a, l) => a + l.lessons.length, 0);
  const doneAll = DATA.levels.reduce((a, l) => a + l.lessons.filter(x => isDone(l.id, x.n)).length, 0);
  const cards = DATA.levels.map(L => {
    const info = LEVEL_INFO[L.id];
    const done = L.lessons.filter(x => isDone(L.id, x.n)).length;
    const words = L.lessons.reduce((a, x) => a + x.words.length, 0);
    let next = L.lessons.find(x => !isDone(L.id, x.n));
    const sub = done === L.lessons.length ? '✓ همهٔ درس‌ها تمام شده' : (done ? FA(done) + ' از ' + FA(L.lessons.length) + ' درس تمام شده' : FA(L.lessons.length) + ' درس · ' + FA(words) + ' لغت');
    return `<button class="lvcard" data-lv="${L.id}">
      <span class="tag nl">${L.id}</span>
      <span class="t"><b>${info.name}</b><span>${info.desc}</span><span class="sub">${sub}</span></span>
      <span class="go">‹</span>
    </button>`;
  }).join('');
  // continue button: first unfinished unlocked lesson in order
  let cont = null;
  for (const L of DATA.levels) { const x = L.lessons.find(y => !isDone(L.id, y.n)); if (x) { cont = { lv: L.id, n: x.n }; break; } }
  screen(`
    <div class="home-head">
      <div style="display:flex;align-items:center;gap:3vw">
        <img class="appicon" src="icons/icon-192.png" alt="Hani NL">
        <div class="logo"><span class="nl">Hani NL</span><small>هلندی از صفر تا <span class="nl">A2</span></small></div>
      </div>
      ${FLAGS}
    </div>
    <div class="hero"><b>هر درس ۵ لغت جدید</b><span>لغت و جمله با صدا، آزمون، و یک متن کوتاه در پایان</span>
      <div class="hero-prog"><div class="bar"><i style="width:${Math.round(doneAll / total * 100)}%"></i></div><span>${FA(doneAll)} از ${FA(total)} درس</span></div></div>
    ${cont ? `<button class="btn" id="cont">${doneAll ? 'ادامهٔ یادگیری' : 'شروع یادگیری'} · ${cont.lv} درس ${FA(cont.n)}</button>` : '<div class="hero"><b>آفرین! همهٔ درس‌ها را تمام کردی 🎉</b></div>'}
    <div class="levels">${cards}</div>
    <button class="btn ghost installbtn" id="install">📲 نصب روی گوشی</button>
    <div class="foot nl">Hani NL</div>`, 'scroll home');
  $app.querySelectorAll('.lvcard').forEach(b => b.onclick = () => { unlockAudio(); levelScreen(b.dataset.lv); });
  const c = $app.querySelector('#cont'); if (c) c.onclick = () => { unlockAudio(); startLesson(cont.lv, cont.n); };
  $app.querySelector('#install').onclick = installGuide;
}

/* ---------- level: lesson list ---------- */
let lastLevel = 'A0';
function levelScreen(lv) {
  stopAudio(); clearTimers();
  lastLevel = lv;
  document.body.dataset.phase = 'level';
  const L = levelOf(lv), info = LEVEL_INFO[lv];
  const done = L.lessons.filter(x => isDone(lv, x.n)).length;
  const rows = L.lessons.map(x => {
    const d = isDone(lv, x.n), u = isUnlocked(lv, x.n);
    const title = x.title ? ': ' + esc(x.title) : '';
    const words = x.words.map(w => w.nl).join(' · ');
    return `<button class="lesson ${d ? 'done' : ''} ${u ? '' : 'locked'}" data-n="${x.n}">
      <span class="num">${d ? '✓' : u ? FA(x.n) : '🔒'}</span>
      <span class="t"><b>درس ${FA(x.n)}${title}</b><span class="nl wl">${esc(words)}</span></span>
      <span class="go">${u ? '‹' : ''}</span>
    </button>`;
  }).join('');
  screen(`
    <div class="top"><button class="x" id="back" aria-label="بازگشت">›</button><div class="lvl-title"><b>${info.name}</b><span>${FA(done)} از ${FA(L.lessons.length)} درس تمام شده</span></div>${FLAGS}</div>
    <div class="lessonlist">${rows}</div>`, 'scroll level');
  $app.querySelector('#back').onclick = home;
  $app.querySelectorAll('.lesson').forEach(b => b.onclick = () => {
    const n = +b.dataset.n;
    if (!isUnlocked(lv, n)) { b.classList.add('shake'); vibrate(60); toast('اول درس ' + FA(n - 1) + ' را تمام کن'); later(() => b.classList.remove('shake'), 400); return; }
    unlockAudio(); startLesson(lv, n);
  });
  // scroll to the current lesson
  const cur = L.lessons.find(x => !isDone(lv, x.n)) || L.lessons[L.lessons.length - 1];
  const el = $app.querySelector(`.lesson[data-n="${cur.n}"]`);
  if (el && cur.n > 3) el.scrollIntoView({ block: 'center' });
}

/* ---------- install guide ---------- */
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const SHARE_SVG = '<svg class="shareic" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
function installGuide() {
  document.body.dataset.phase = 'install';
  const ios = `
    <li><span>در مرورگر <b class="nl">Safari</b> دکمهٔ اشتراک‌گذاری ${SHARE_SVG} را بزن (پایین صفحه).</span></li>
    <li><span>در فهرست پایین برو و گزینهٔ <b class="nl">Add to Home Screen</b> (افزودن به صفحه اصلی) را انتخاب کن.</span></li>
    <li><span>بالا سمت راست <b class="nl">Add</b> را بزن. آیکون <b class="nl">Hani NL</b> روی صفحهٔ اصلی گوشی می‌آید.</span></li>`;
  const android = `
    <li><span>منوی <b>⋮</b> مرورگر <b class="nl">Chrome</b> را باز کن.</span></li>
    <li><span>گزینهٔ <b class="nl">Install app</b> یا <b class="nl">Add to Home screen</b> (افزودن به صفحه اصلی) را بزن.</span></li>
    <li><span>تأیید کن. آیکون <b class="nl">Hani NL</b> روی صفحهٔ اصلی گوشی می‌آید.</span></li>`;
  screen(`
    <div class="top"><button class="x" id="back" aria-label="بازگشت">›</button><div class="lvl-title"><b>📲 نصب روی گوشی</b><span>${isIOS ? 'آیفون' : 'اندروید و آیفون'}</span></div>${FLAGS}</div>
    <div class="card installcard">
      <img class="appicon big" src="icons/icon-192.png" alt="Hani NL">
      ${isStandalone() ? '<div class="end-s">اپ همین حالا به‌صورت نصب‌شده باز شده است ✓</div>' : ''}
      <div class="inst-sec"><b>${isIOS ? 'آیفون' : 'اندروید'}</b><ol>${isIOS ? ios : android}</ol></div>
      <div class="end-s">بعد از نصب، پیشرفتت روی گوشی ذخیره می‌ماند.</div>
    </div>`, 'scroll install');
  $app.querySelector('#back').onclick = home;
}

/* ---------- lesson ---------- */
let L = null, curLv = null, curN = 0, run = 0;
function startLesson(lv, n) {
  curLv = lv; curN = n; L = lessonOf(lv, n); run++;
  L.words.forEach(w => { fetch(w.wa).catch(() => {}); fetch(w.sa).catch(() => {}); });
  fetch(L.ta).catch(() => {});
  showWord(0);
}
function quit() { run++; stopAudio(); clearTimers(); home(); }
function topBar(pct, label) {
  return `<div class="top"><button class="x" aria-label="خروج">✕</button><div class="bar"><i style="width:${pct}%"></i></div><span class="pill">${label}</span>${FLAGS}</div>`;
}
function bindQuit() { const x = $app.querySelector('.x'); if (x) x.onclick = quit; }
// bottom navigation: «قبلی» (secondary) and «بعدی» (primary). Every tap stops audio + timers first.
function navBar(prevOn) {
  return '<div class="navbar"><button class="btn ghost nb" id="pv"' + (prevOn ? '' : ' disabled') + '>› قبلی</button><button class="btn nb" id="nx">بعدی ‹</button></div>';
}
function bindNav(onPrev, onNext) {
  const go = fn => () => { run++; stopAudio(); clearTimers(); unlockAudio(); fn(); };
  const pv = $app.querySelector('#pv'), nx = $app.querySelector('#nx');
  if (pv && onPrev) pv.onclick = go(onPrev);
  if (nx) nx.onclick = go(onNext);
}
function hl(sentence, word) {
  const bw = bare(word);
  const first = bw.split(' ')[0];
  const stem = first.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (!stem) return esc(sentence);
  const re = new RegExp('\\b(' + stem.slice(0, Math.max(3, stem.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[a-zà-ÿ]*)', 'i');
  return esc(sentence).replace(re, '<mark>$1</mark>');
}
const wsize = nl => nl.length > 16 ? 'xsmall' : nl.length > 9 ? 'small' : '';

async function showWord(i) {
  const my = ++run, w = L.words[i], N = L.words.length;
  stopAudio(); clearTimers();
  const dots = L.words.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
  screen(`
    ${topBar(Math.round(i / (N + 2) * 100), 'لغت ' + FA(i + 1) + ' از ' + FA(N))}
    <div class="card" id="card">
      <div class="step">گوش کن و تکرار کن</div>
      <div class="wbox">
        <div class="word nl ${wsize(w.nl)}">${esc(w.nl)}</div>
        <div class="fa ${w.fa.length > 22 ? 'small' : ''}">${esc(w.fa)}</div>
      </div>
      <button class="spk" aria-label="پخش دوباره">🔊</button>
      <div class="divider sbox" id="div"></div>
      <div class="sbox" id="sbox">
        <div class="sent nl ${w.s.length > 34 ? 'small' : ''}">${hl(w.s, w.nl)}</div>
        <div class="sfa ${w.sfa.length > 40 ? 'small' : ''}">${esc(w.sfa)}</div>
      </div>
    </div>
    <div class="dots">${dots}</div>
    ${navBar(i > 0)}`);
  bindQuit();
  bindNav(i > 0 ? () => showWord(i - 1) : null, () => { if (i + 1 < N) showWord(i + 1); else startQuiz(); });
  fitCard($app.querySelector('.card'));
  let phase = 'word';
  $app.querySelector('.spk').onclick = () => { play(phase === 'word' ? w.wa : w.sa); };
  document.body.dataset.phase = 'word';
  await play(w.wa);
  if (my !== run) return;
  await pause(900); if (my !== run) return;
  phase = 'sentence'; document.body.dataset.phase = 'sentence';
  $app.querySelector('#div').classList.add('on');
  $app.querySelector('#sbox').classList.add('on');
  await pause(350); if (my !== run) return;
  await play(w.sa);
  if (my !== run) return;
  // no auto-advance: the learner taps «بعدی»
  $app.querySelector('#nx').classList.add('ready');
}
// shrink the card's text until everything fits inside the card (no scrolling, no clipping)
function fitCard(card) {
  if (!card) return;
  const els = [...card.querySelectorAll('.text-nl, .text-fa, .word, .fa, .sent, .sfa')];
  const base = els.map(e => parseFloat(getComputedStyle(e).fontSize));
  let k = 1;
  const over = () => card.scrollHeight > card.clientHeight + 1 || els.some(e => e.scrollWidth > e.clientWidth + 1);
  while (over() && k > 0.5) { k -= 0.04; els.forEach((e, i) => { e.style.fontSize = (base[i] * k).toFixed(2) + 'px'; }); }
}
function pause(ms) { return new Promise(r => later(r, ms)); }

/* ---------- quiz: match Dutch <-> Persian ---------- */
function startQuiz() {
  const my = ++run, N = L.words.length;
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'quiz';
  const idx = L.words.map((_, k) => k);
  let left = shuffle(idx), right = shuffle(idx), guard = 0;
  while (N > 1 && right.some((v, k) => v === left[k]) && guard++ < 20) right = shuffle(idx);
  const osize = s => s.length > 22 ? 'xs' : s.length > 13 ? 'sm' : '';
  const col = (arr, kind) => arr.map(k => { const t = kind === 'd' ? L.words[k].nl : L.words[k].fa; return `<button class="opt ${kind} ${osize(t)}" data-k="${k}"><span>${esc(t)}</span></button>`; }).join('');
  screen(`
    ${topBar(Math.round(N / (N + 2) * 100), 'آزمون')}
    <div class="qtitle"><b>هر لغت را به ترجمه‌اش وصل کن</b><span>روی یک لغت هلندی و معنی فارسی آن بزن</span></div>
    <div class="cols"><div class="col" id="dl" style="grid-template-rows:repeat(${N},1fr)">${col(left, 'd')}</div><div class="col" id="pr" style="grid-template-rows:repeat(${N},1fr)">${col(right, 'p')}</div></div>
    <div class="dots">${L.words.map(() => '<i></i>').join('')}</div>
    ${navBar(true)}`);
  bindQuit();
  bindNav(() => showWord(N - 1), showText);
  let sel = null, matched = 0, lock = false;
  const opts = [...$app.querySelectorAll('.opt')];
  opts.forEach(b => b.onclick = () => {
    if (lock || b.classList.contains('ok')) return;
    const kind = b.classList.contains('d') ? 'd' : 'p';
    if (!sel) { sel = b; b.classList.add('sel'); if (kind === 'd') play(L.words[+b.dataset.k].wa); return; }
    if (sel === b) { b.classList.remove('sel'); sel = null; return; }
    const selKind = sel.classList.contains('d') ? 'd' : 'p';
    if (selKind === kind) { sel.classList.remove('sel'); sel = b; b.classList.add('sel'); if (kind === 'd') play(L.words[+b.dataset.k].wa); return; }
    const a = sel; sel = null; a.classList.remove('sel');
    if (a.dataset.k === b.dataset.k) {
      a.classList.add('ok'); b.classList.add('ok'); matched++; playSfx('correct'); vibrate(30);
      const d = $app.querySelectorAll('.dots i'); if (d[matched - 1]) d[matched - 1].classList.add('on');
      if (matched === N) { lock = true; later(() => { if (my !== run) return; const q = $app.querySelector('.qtitle'); if (q) q.innerHTML = '<b>آفرین! همه درست بود 🎉</b><span>برای متن درس «بعدی» را بزن</span>'; const nx = $app.querySelector('#nx'); if (nx) nx.classList.add('ready'); }, 500); }
    } else {
      lock = true; a.classList.add('bad'); b.classList.add('bad'); playSfx('wrong'); vibrate(80);
      later(() => { a.classList.remove('bad'); b.classList.remove('bad'); lock = false; }, 650);
    }
  });
}

/* ---------- end text ---------- */
async function showText() {
  const my = ++run;
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'text';
  const total = L.text.reduce((a, t) => a + t[0].length, 0);
  const tsize = total > 230 ? 'xs' : total > 150 ? 'sm' : '';
  screen(`
    ${topBar(Math.round((L.words.length + 1) / (L.words.length + 2) * 100), 'متن درس')}
    <div class="card">
      <div class="tlabel">متن پایان درس</div>
      <div class="text-nl nl ${tsize}">${L.text.map((t, k) => `<span class="ln" data-k="${k}">${esc(t[0])}</span>`).join('')}</div>
      <button class="spk" aria-label="پخش دوباره">🔊</button>
      <div class="divider"></div>
      <div class="text-fa ${tsize}">${L.text.map(t => `<span class="ln">${esc(t[1])}</span>`).join('')}</div>
    </div>
    ${navBar(true)}`);
  bindQuit();
  bindNav(startQuiz, showEnd);
  fitCard($app.querySelector('.card'));
  $app.querySelector('.spk').onclick = () => play(L.ta);
  await pause(400); if (my !== run) return;
  await play(L.ta);
  if (my !== run) return;
  $app.querySelector('#nx').classList.add('ready');
}

/* ---------- end ---------- */
function nextLesson() {
  const L0 = levelOf(curLv);
  if (curN < L0.lessons.length) return { lv: curLv, n: curN + 1 };
  const li = DATA.levels.findIndex(l => l.id === curLv);
  if (li + 1 < DATA.levels.length) return { lv: DATA.levels[li + 1].id, n: 1 };
  return null;
}
function showEnd() {
  run++; stopAudio(); clearTimers();
  document.body.dataset.phase = 'end';
  markDone(curLv, curN);
  const nx = nextLesson();
  screen(`
    ${topBar(100, 'پایان')}
    <div class="card">
      <div class="end-ic">🎉</div>
      <div class="end-t">آفرین! درس تمام شد</div>
      <div class="end-s">درس ${FA(curN)} · سطح <span class="nl">${curLv}</span> · ${FA(L.words.length)} لغت</div>
      <div class="wbox endlist">${L.words.map(w => `<div class="er"><span class="nl">${esc(w.nl)}</span><span class="ef">${esc(w.fa)}</span></div>`).join('')}</div>
      <div class="endbtns">
        <button class="btn" id="next">${nx ? 'درس بعد ›' : 'پایان دوره 🎉'}</button>
        <button class="btn ghost" id="exit">خروج از درس</button>
      </div>
    </div>`);
  bindQuit();
  $app.querySelector('#next').onclick = () => { unlockAudio(); if (nx) startLesson(nx.lv, nx.n); else { home(); } };
  $app.querySelector("#exit").onclick = home;
}

/* ---------- boot ---------- */
fetch('data/lessons.json?v=' + VERSION).then(r => r.json()).then(d => {
  DATA = d;
  document.body.dataset.ready = '1';
  home();
}).catch(() => { $app.innerHTML = '<div class="screen"><div class="card">بارگذاری نشد. صفحه را دوباره باز کن.</div></div>'; });

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

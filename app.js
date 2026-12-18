/* Hani NL — Dutch A0–A2 for Persian speakers (sample: A0 lesson 1) */
'use strict';
const $app = document.getElementById('app');
const FA = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const LESSONS = {
  'A0-1': {
    level: 'A0', n: 1, title: 'سلام و احوال‌پرسی',
    words: [
      { id: 'hallo', nl: 'hallo', fa: 'سلام', s: 'Hallo, hoe gaat het?', sfa: 'سلام، حالت چطور است؟' },
      { id: 'goedemorgen', nl: 'goedemorgen', fa: 'صبح بخیر', s: 'Goedemorgen, meneer.', sfa: 'صبح بخیر، آقا.' },
      { id: 'dank-je', nl: 'dank je', fa: 'ممنون', s: 'Dank je wel!', sfa: 'خیلی ممنون!' },
      { id: 'ja', nl: 'ja', fa: 'بله', s: 'Ja, graag!', sfa: 'بله، لطفاً!' },
      { id: 'tot-ziens', nl: 'tot ziens', fa: 'خداحافظ', s: 'Tot ziens, fijne dag!', sfa: 'خداحافظ، روز خوبی داشته باشی!' },
    ],
    text: [
      ['Hallo!', 'سلام!'],
      ['Goedemorgen.', 'صبح بخیر.'],
      ['Dank je wel.', 'خیلی ممنون.'],
      ['Ja, graag.', 'بله، لطفاً.'],
      ['Tot ziens!', 'خداحافظ!'],
    ],
    textAudio: 'audio/text.mp3',
  },
};
const FLAGS = '<div class="flags"><img src="img/nl.svg" alt="Nederlands"><img src="img/shir-o-khorshid.svg" alt="فارسی"></div>';

/* ---------- audio: one element, unlocked on the first tap (iPhone) ---------- */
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

let timers = [];
const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

// plays src; resolves when it ends. Falls back to a timer if playback is blocked.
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
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 2200); }

/* ---------- home ---------- */
function home() {
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'home';
  const done = localStorage.getItem('hani-done-A0-1') === '1';
  screen(`
    <div class="home-head">
      <div style="display:flex;align-items:center;gap:3vw">
        <img class="appicon" src="icons/icon-192.png" alt="Hani NL">
        <div class="logo"><span class="nl">Hani NL</span><small>هلندی از صفر تا <span class="nl">A2</span></small></div>
      </div>
      ${FLAGS}
    </div>
    <div class="hero"><b>هر درس ۵ لغت جدید</b><span>لغت و جمله با صدا، آزمون، و یک متن کوتاه در پایان</span></div>
    <div class="levels">
      <div class="lv">
        <h3><span>سطح A0 · شروع از صفر</span><span class="tag nl">A0</span></h3>
        <p>برای کسی که هیچ هلندی بلد نیست</p>
        <button class="lesson" data-lesson="A0-1">
          <span class="num">${FA(1)}</span>
          <span class="t"><b>درس ${FA(1)}: سلام و احوال‌پرسی</b><span>${done ? '✓ تمام شده · ' : ''}۵ لغت · نمونه</span></span>
          <span class="go">‹</span>
        </button>
      </div>
      <div class="lv off"><h3><span>سطح A1</span><span class="soon">به‌زودی</span></h3></div>
      <div class="lv off"><h3><span>سطح A2</span><span class="soon">به‌زودی</span></h3></div>
    </div>
    <div class="foot">Hani NL · نمونه</div>`, 'scroll home');
  $app.querySelector('[data-lesson]').onclick = () => { unlockAudio(); startLesson('A0-1'); };
}

/* ---------- lesson ---------- */
let L = null, run = 0;
function startLesson(key) {
  L = LESSONS[key]; run++;
  L.words.forEach(w => { fetch('audio/w-' + w.id + '.mp3').catch(() => {}); fetch('audio/s-' + w.id + '.mp3').catch(() => {}); });
  fetch(L.textAudio).catch(() => {});
  showWord(0);
}
function quit() { run++; stopAudio(); clearTimers(); home(); }
function topBar(pct, label) {
  return `<div class="top"><button class="x" aria-label="خروج">✕</button><div class="bar"><i style="width:${pct}%"></i></div><span class="pill">${label}</span>${FLAGS}</div>`;
}
function bindQuit() { const x = $app.querySelector('.x'); if (x) x.onclick = quit; }
function hl(sentence, word) {
  const first = word.split(' ')[0];
  const re = new RegExp('\\b(' + first.replace(/[^a-z]/gi, '') + '[a-z]*)', 'i');
  return esc(sentence).replace(re, '<mark>$1</mark>');
}

async function showWord(i) {
  const my = run, w = L.words[i], N = L.words.length;
  clearTimers();
  const dots = L.words.map((_, k) => `<i class="${k < i ? 'done' : k === i ? 'on' : ''}"></i>`).join('');
  screen(`
    ${topBar(Math.round(i / (N + 2) * 100), 'لغت ' + FA(i + 1) + ' از ' + FA(N))}
    <div class="card" id="card">
      <div class="step">گوش کن و تکرار کن</div>
      <div class="wbox">
        <div class="word nl ${w.nl.length > 9 ? 'small' : ''}">${esc(w.nl)}</div>
        <div class="fa">${esc(w.fa)}</div>
      </div>
      <button class="spk" aria-label="پخش دوباره">🔊</button>
      <div class="divider sbox" id="div"></div>
      <div class="sbox" id="sbox">
        <div class="sent nl">${hl(w.s, w.nl)}</div>
        <div class="sfa">${esc(w.sfa)}</div>
      </div>
    </div>
    <div class="dots">${dots}</div>`);
  bindQuit();
  let phase = 'word';
  $app.querySelector('.spk').onclick = () => { play(phase === 'word' ? 'audio/w-' + w.id + '.mp3' : 'audio/s-' + w.id + '.mp3'); };
  document.body.dataset.phase = 'word';
  await play('audio/w-' + w.id + '.mp3');
  if (my !== run) return;
  await pause(900); if (my !== run) return;
  phase = 'sentence'; document.body.dataset.phase = 'sentence';
  $app.querySelector('#div').classList.add('on');
  $app.querySelector('#sbox').classList.add('on');
  await pause(350); if (my !== run) return;
  await play('audio/s-' + w.id + '.mp3');
  if (my !== run) return;
  await pause(1700); if (my !== run) return;
  if (i + 1 < N) showWord(i + 1); else startQuiz();
}
function pause(ms) { return new Promise(r => later(r, ms)); }

/* ---------- quiz: match Dutch <-> Persian ---------- */
function startQuiz() {
  const my = run, N = L.words.length;
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'quiz';
  const idx = L.words.map((_, k) => k);
  let left = shuffle(idx), right = shuffle(idx), guard = 0;
  while (right.some((v, k) => v === left[k]) && guard++ < 20) right = shuffle(idx);
  const col = (arr, kind) => arr.map(k => `<button class="opt ${kind}" data-k="${k}">${esc(kind === 'd' ? L.words[k].nl : L.words[k].fa)}</button>`).join('');
  screen(`
    ${topBar(Math.round(N / (N + 2) * 100), 'آزمون')}
    <div class="qtitle"><b>هر لغت را به ترجمه‌اش وصل کن</b><span>روی یک لغت هلندی و معنی فارسی آن بزن</span></div>
    <div class="cols"><div class="col" id="dl">${col(left, 'd')}</div><div class="col" id="pr">${col(right, 'p')}</div></div>
    <div class="dots">${L.words.map(() => '<i></i>').join('')}</div>`);
  bindQuit();
  let sel = null, matched = 0, lock = false;
  const opts = [...$app.querySelectorAll('.opt')];
  opts.forEach(b => b.onclick = () => {
    if (lock || b.classList.contains('ok')) return;
    const kind = b.classList.contains('d') ? 'd' : 'p';
    if (!sel) { sel = b; b.classList.add('sel'); if (kind === 'd') play('audio/w-' + L.words[+b.dataset.k].id + '.mp3'); return; }
    if (sel === b) { b.classList.remove('sel'); sel = null; return; }
    const selKind = sel.classList.contains('d') ? 'd' : 'p';
    if (selKind === kind) { sel.classList.remove('sel'); sel = b; b.classList.add('sel'); if (kind === 'd') play('audio/w-' + L.words[+b.dataset.k].id + '.mp3'); return; }
    const a = sel; sel = null; a.classList.remove('sel');
    if (a.dataset.k === b.dataset.k) {
      a.classList.add('ok'); b.classList.add('ok'); matched++; playSfx('correct'); vibrate(30);
      const d = $app.querySelectorAll('.dots i'); if (d[matched - 1]) d[matched - 1].classList.add('on');
      if (matched === N) { lock = true; later(() => { if (my === run) showText(); }, 1300); }
    } else {
      lock = true; a.classList.add('bad'); b.classList.add('bad'); playSfx('wrong'); vibrate(80);
      later(() => { a.classList.remove('bad'); b.classList.remove('bad'); lock = false; }, 650);
    }
  });
}

/* ---------- end text ---------- */
async function showText() {
  const my = run;
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'text';
  screen(`
    ${topBar(Math.round((L.words.length + 1) / (L.words.length + 2) * 100), 'متن درس')}
    <div class="card">
      <div class="tlabel">متن پایان درس</div>
      <div class="text-nl nl">${L.text.map((t, k) => `<span class="ln" data-k="${k}">${esc(t[0])}</span>`).join('')}</div>
      <button class="spk" aria-label="پخش دوباره">🔊</button>
      <div class="divider"></div>
      <div class="text-fa">${L.text.map(t => `<span class="ln">${esc(t[1])}</span>`).join('')}</div>
    </div>`);
  bindQuit();
  $app.querySelector('.spk').onclick = () => play(L.textAudio);
  await pause(400); if (my !== run) return;
  await play(L.textAudio);
  if (my !== run) return;
  await pause(1200); if (my !== run) return;
  showEnd();
}

/* ---------- end ---------- */
function showEnd() {
  stopAudio(); clearTimers();
  document.body.dataset.phase = 'end';
  try { localStorage.setItem('hani-done-A0-1', '1'); } catch (e) {}
  screen(`
    ${topBar(100, 'پایان')}
    <div class="card">
      <div class="end-ic">🎉</div>
      <div class="end-t">آفرین! درس تمام شد</div>
      <div class="end-s">درس ${FA(L.n)} · سطح ${L.level} · ${FA(L.words.length)} لغت</div>
      <div class="wbox" style="gap:.2dvh">${L.words.map(w => `<div style="display:flex;gap:3vw;justify-content:center;align-items:baseline"><span class="nl" style="font-weight:700;font-size:clamp(16px,2.5dvh,22px)">${esc(w.nl)}</span><span style="color:var(--pri);font-weight:700;font-size:clamp(15px,2.3dvh,20px)">${esc(w.fa)}</span></div>`).join('')}</div>
      <div class="endbtns">
        <button class="btn" id="next">درس بعد ›</button>
        <button class="btn ghost" id="exit">خروج از درس</button>
      </div>
    </div>`);
  bindQuit();
  $app.querySelector('#next').onclick = () => toast('درس بعد به‌زودی اضافه می‌شود');
  $app.querySelector('#exit').onclick = home;
}

home();

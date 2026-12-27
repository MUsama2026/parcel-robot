{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const show = v => typeof v === 'string' ? v : Python.repr(v);
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Saved progress (only in this browser) ---------- */
const empty = () => ({ stars: {}, drafts: {}, sound: true, open: false, exam: null, theme: 'coral',
  asked: {},      // for each question: how often asked, how often right, right last time, in which session
  skills: {},     // for each skill: the last answers, 1 = right, 0 = wrong
  sessions: [],   // the results of finished sessions
  number: 0 });   // counts the sessions
let save = empty();
try {
  const old = JSON.parse(localStorage.getItem('parcel-robot'));
  if (old && typeof old === 'object') {
    save = { ...empty(), ...old, stars: { ...old.stars }, drafts: { ...old.drafts }, asked: { ...old.asked }, skills: { ...old.skills }, sessions: Array.isArray(old.sessions) ? old.sessions : [] };
    if (save.stars.boss) { save.stars.boss2 ??= save.stars.boss; delete save.stars.boss; }   // name from the first version
  }
} catch {}
const store = () => { try { localStorage.setItem('parcel-robot', JSON.stringify(save)); } catch {} };
const starsOf = id => Number(save.stars[id]) || 0;
const idsOf = w => [...w.levels.map(l => l.id), w.boss.id];
const sum = ids => ids.reduce((n, id) => n + starsOf(id), 0);
const ALL = [...WORLDS.flatMap(idsOf), 'exam'], MAX = ALL.length * 3;
const allStars = () => sum(ALL);
const UPGRADES = [[4, 'a delivery cap'], [9, 'a propeller'], [14, 'golden armour'], [35, 'rocket boots'], [65, 'a crown']];
const earn = (id, n) => {
  const before = allStars(); save.stars[id] = Math.max(starsOf(id), n); store();
  return UPGRADES.find(([need]) => before < need && allStars() >= need);
};

/* ---------- Colours ---------- */
const THEMES = { coral: 'Coral', sky: 'Sky blue', mint: 'Mint', lilac: 'Lilac', sunny: 'Sunny', night: 'Night' };
$('theme').innerHTML = Object.entries(THEMES).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
const paintPage = () => { if (!Object.hasOwn(THEMES, save.theme)) save.theme = 'coral'; document.body.dataset.theme = save.theme; $('theme').value = save.theme; };
$('theme').onchange = e => { save.theme = e.target.value; store(); paintPage(); Sound.play('tap'); };

/* ---------- Drawing ---------- */
const star = (x, on) => `<path transform="translate(${x} 0)" d="M9 1l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L9 13.6l-5.1 2.8L5 10.8.8 6.9l5.7-.7z" fill="${on ? 'var(--star)' : 'none'}" stroke="currentColor" stroke-width="1.4"/>`;
const starRow = n => `<svg viewBox="0 0 58 18" role="img" aria-label="${n} of 3 stars">${[0, 1, 2].map(i => star(i * 20, i < n)).join('')}</svg>`;

const ICONS = {
  book: '<path d="M-13-30h11q2 0 2 2 0-2 2-2h11v19H2q-2 0-2 2 0-2-2-2h-11z" fill="#fff" stroke="#2c1a35" stroke-width="2"/><path d="M0-28v18" stroke="#2c1a35" stroke-width="2"/>',
  lamp: '<path d="M-7-32H7l6 12h-26z" fill="#ffd23f" stroke="#2c1a35" stroke-width="2"/><path d="M0-20v10M-7-9H7" stroke="#2c1a35" stroke-width="3"/>',
  shoes: '<path d="M-14-28h9q1 7 9 8 10 1 10 9h-28z" fill="#f4775a" stroke="#2c1a35" stroke-width="2"/>',
  toy: '<circle cy="-20" r="11" fill="#0f7f86" stroke="#2c1a35" stroke-width="2"/><path d="M-10-24q10 7 20 0" fill="none" stroke="#fff" stroke-width="3"/>',
  gold: '<path d="M0-34l4 9 10 1-7 6 2 10-9-5-9 5 2-10-7-6 10-1z" fill="#fff6ea" stroke="#2c1a35" stroke-width="2"/>',
  broken: '<path d="M-22-34l14 9-7 7 13 6-5 11" fill="none" stroke="#2c1a35" stroke-width="3"/><path d="M12-32v12M12-15v3" stroke="#b3202c" stroke-width="5"/>'
};
function parcelArt(v) {
  const gold = v === 'gold', icon = typeof v === 'string' && Object.hasOwn(ICONS, v) ? ICONS[v] : null;
  const text = esc(show(v)).slice(0, 12);
  return `<rect x="-24" y="-44" width="48" height="44" rx="4" fill="${gold ? '#ffd23f' : '#c98c52'}"/>
    <path d="M12-44h8q4 0 4 4v36q0 4-4 4h-8z" fill="${gold ? '#e5ac12' : '#a96d38'}"/>
    <path d="M-20-44h40" stroke="#ffe3bd" stroke-width="3"/>
    <rect x="-24" y="-44" width="48" height="44" rx="4" fill="none" stroke="#2c1a35" stroke-width="3"/>
    ${icon || `<text y="-13" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="${text.length > 2 ? 13 : 26}" fill="#2c1a35">${text}</text>`}`;
}
function vanArt(id, x, w, label) {
  const wheel = X => `<rect x="${X}" y="252" width="22" height="26" rx="5" fill="#2c1a35"/>`;
  return `<g class="van" id="van-${id}">${wheel(x + 8)}${wheel(x + w - 30)}
    <path d="M${x} 262V112q0-16 16-16h${w - 32}q16 0 16 16v150z" fill="#17a3a8" stroke="#2c1a35" stroke-width="3"/>
    <path d="M${x + w - 12} 100q8 3 8 12v146h-10z" fill="#0f7f86"/>
    <rect x="${x + 10}" y="128" width="${w - 24}" height="122" rx="4" fill="#3b2547" stroke="#2c1a35" stroke-width="3"/>
    <path d="M${x + 12} 236h${w - 28}v12h-${w - 28}z" fill="#5b4168"/>
    <text x="${x + w / 2}" y="119" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="20" fill="#fff">${esc(label)}</text>
    <circle cx="${x + 9}" cy="244" r="4" fill="#ff5b4a"/><circle cx="${x + w - 7}" cy="244" r="4" fill="#ff5b4a"/></g>`;
}
const room = (screen = false) => `
  <path d="M-600 0h1840v226H-600z" fill="var(--wall)"/><path d="M-600 0h1840v26H-600z" fill="var(--beam)"/>
  ${(screen ? [316] : [36, 176, 316]).map(x => `<rect x="${x}" y="44" width="104" height="74" rx="8" fill="#a9e4e8"/><path d="M${x} 98q26-22 52-8t52-6v26q0 8-8 8H${x + 8}q-8 0-8-8z" fill="#5fbfb0"/><circle cx="${x + 78}" cy="62" r="9" fill="#fff2b8"/><rect x="${x}" y="44" width="104" height="74" rx="8" fill="none" stroke="#a65d3f" stroke-width="5"/><path d="M${x + 52} 44v74" stroke="#a65d3f" stroke-width="4"/>`).join('')}
  <path d="M-600 226h1840v74H-600z" fill="#b8604a"/><path d="M-600 226h1840v7H-600z" fill="#8f4538"/>
  ${screen ? '<path d="M150 26v14" stroke="#2c1a35" stroke-width="8"/><rect x="14" y="36" width="278" height="108" rx="12" fill="#5b4168" stroke="#2c1a35" stroke-width="3"/><rect x="24" y="46" width="258" height="88" rx="6" fill="#221329"/><g id="screen"></g>' : ''}`;
/* the wall screen shows the last four printed lines */
function drawScreen(text) {
  const s = $('screen'); if (!s) return;
  const rows = text.replace(/\n$/, '').split('\n').slice(-4);
  s.innerHTML = rows.map((l, i) => `<text x="34" y="${66 + i * 20}" xml:space="preserve" font-family="JetBrains Mono,monospace" font-size="16" font-weight="700" fill="#8ff3ee">${esc(l.length > 24 ? l.slice(0, 23) + '…' : l)}</text>`).join('');
}
const belt = `
  <path d="M34 214v56M150 214v56M262 214v56" stroke="#2c1a35" stroke-width="9"/>
  <rect x="-620" y="196" width="918" height="24" rx="12" fill="#5b4168" stroke="#2c1a35" stroke-width="3"/>
  <path class="tread" d="M-620 201h908" stroke="#d9c3e4" stroke-width="4"/>
  ${[-300, -256, -212, -168, -124, -80, -36, 8, 52, 96, 140, 184, 228, 272].map(x => `<circle cx="${x}" cy="208" r="6" fill="#d9c3e4"/>`).join('')}`;
/* some levels only calculate and print. There the robot works at a desk */
const desk = `
  <path d="M22 214v72M296 214v72" stroke="#2c1a35" stroke-width="10"/>
  <rect x="0" y="198" width="318" height="20" rx="8" fill="#a96d38" stroke="#2c1a35" stroke-width="3"/><path d="M10 203h298" stroke="#d59a5f" stroke-width="4"/>
  <path d="M112 198l10-20h104l10 20z" fill="#5b4168" stroke="#2c1a35" stroke-width="3"/>
  <path d="M128 184h92M124 191h100" stroke="#d9c3e4" stroke-width="4" stroke-dasharray="7 4"/>
  <path d="M34 198v-20h30v20z" fill="#f4775a" stroke="#2c1a35" stroke-width="3"/><path d="M64 182q12 1 0 12" fill="none" stroke="#2c1a35" stroke-width="3"/>
  <path d="M254 198v-10h44v10z" fill="#0f7f86" stroke="#2c1a35" stroke-width="3"/><path d="M250 188q0-14 26-14t26 14l-10 2-4-6h-24l-4 6z" fill="#0f7f86" stroke="#2c1a35" stroke-width="3"/>`;
const shelfArt = `
  <rect x="468" y="96" width="150" height="180" rx="8" fill="#a96d38" stroke="#2c1a35" stroke-width="4"/>
  ${[106, 162, 218].map((y, r) => `<rect x="478" y="${y}" width="130" height="48" fill="#6b4022"/>${[0, 1, 2, 3, 4].map(i => (i + r) % 5 === 3 ? '' : `<rect x="${482 + i * 25}" y="${y + 7}" width="21" height="41" rx="2" fill="${['#ffd23f', '#17a3a8', '#f4775a', '#fff6ea', '#8a2f5b'][(i + r * 2) % 5]}" stroke="#2c1a35" stroke-width="2"/><path d="M${487 + i * 25} ${y + 18}h11" stroke="#2c1a35" stroke-width="3"/>`).join('')}`).join('')}`;
const box = `<path d="M176 256h104l-8 38h-88z" fill="#8a5a34" stroke="#2c1a35" stroke-width="3"/><text x="228" y="282" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="15" fill="#fff">Not taken</text>`;
function robotArt(stars) {
  const gold = stars >= UPGRADES[2][0], skin = gold ? '#ffd23f' : '#fff6ea', dark = gold ? '#e5ac12' : '#dcc7d6';
  const boots = stars >= UPGRADES[3][0] ? '<path d="M340 282l10 18 10-18zM384 282l10 18 10-18z" fill="#ffd23f" stroke="#f4775a" stroke-width="3"/>' : '';
  const hat = stars >= UPGRADES[4][0] ? '<path d="M346 72l-6-30 18 14 14-20 14 20 18-14-6 30z" fill="#ffd23f" stroke="#2c1a35" stroke-width="3"/><circle cx="372" cy="60" r="5" fill="#f4775a"/>'
    : stars >= UPGRADES[1][0]
    ? '<path d="M372 60v-14" stroke="#2c1a35" stroke-width="4"/><ellipse cx="354" cy="44" rx="18" ry="5" fill="#0f7f86" stroke="#2c1a35" stroke-width="2"/><ellipse cx="390" cy="44" rx="18" ry="5" fill="#f4775a" stroke="#2c1a35" stroke-width="2"/>'
    : stars >= UPGRADES[0][0] ? '<path d="M342 72q0-22 30-22t30 22z" fill="#0f7f86" stroke="#2c1a35" stroke-width="3"/><path d="M394 72h22" stroke="#2c1a35" stroke-width="6" stroke-linecap="round"/>'
    : '<path d="M372 66v-14" stroke="#2c1a35" stroke-width="4"/><circle cx="372" cy="48" r="7" fill="#f4775a" stroke="#2c1a35" stroke-width="3"/>';
  return `<ellipse cx="372" cy="286" rx="52" ry="8" fill="#8f4538"/>
  <g class="bot">
    <g class="smoke" fill="#fff"><circle cx="336" cy="46" r="13"/><circle cx="352" cy="28" r="17"/><circle cx="398" cy="34" r="15"/></g>
    ${boots}<path d="M352 236v38M392 236v38" stroke="#2c1a35" stroke-width="12"/><path d="M336 280q0-14 14-14h14v14zM380 280v-14h14q14 0 14 14z" fill="#0f7f86" stroke="#2c1a35" stroke-width="3"/>
    <g class="arm l" style="--ox:332px"><path d="M332 158v48" stroke="#2c1a35" stroke-width="15" stroke-linecap="round"/><path d="M332 158v48" stroke="${dark}" stroke-width="9" stroke-linecap="round"/><circle cx="332" cy="210" r="10" fill="#f4775a" stroke="#2c1a35" stroke-width="3"/></g>
    <g class="arm r" style="--ox:412px"><path d="M412 158v48" stroke="#2c1a35" stroke-width="15" stroke-linecap="round"/><path d="M412 158v48" stroke="${dark}" stroke-width="9" stroke-linecap="round"/><circle cx="412" cy="210" r="10" fill="#f4775a" stroke="#2c1a35" stroke-width="3"/></g>
    <rect x="332" y="144" width="80" height="96" rx="18" fill="${skin}"/><path d="M392 144h2q18 0 18 18v60q0 18-18 18h-10q8-40 8-96z" fill="${dark}"/><rect x="332" y="144" width="80" height="96" rx="18" fill="none" stroke="#2c1a35" stroke-width="3"/>
    <rect x="348" y="166" width="40" height="28" rx="6" fill="#0f7f86" stroke="#2c1a35" stroke-width="3"/><path d="M356 174l7 6-7 6M367 187h12" fill="none" stroke="#fff" stroke-width="3"/>
    <rect x="322" y="70" width="100" height="70" rx="22" fill="${skin}"/><path d="M398 70h2q22 0 22 22v26q0 22-22 22h-10q10-34 8-70z" fill="${dark}"/><rect x="322" y="70" width="100" height="70" rx="22" fill="none" stroke="#2c1a35" stroke-width="3"/>
    <rect x="334" y="82" width="76" height="46" rx="14" fill="#2c1a35"/>
    <circle cx="355" cy="100" r="7" fill="#8ff3ee"/><circle cx="389" cy="100" r="7" fill="#8ff3ee"/>
    <g fill="none" stroke="#8ff3ee" stroke-width="3" stroke-linecap="round"><path class="mouth m-idle" d="M364 117h16"/><path class="mouth m-happy" d="M360 113q12 11 24 0"/><path class="mouth m-sad" d="M362 120q10-9 20 0"/></g>
    ${hat}
  </g>`;
}
const jamArt = (who, health) => `<g class="jam">
  <path d="M452 276l16-34M604 276l-16-34" stroke="#2c1a35" stroke-width="14"/>
  <path d="M446 246V126q0-40 40-40h84q40 0 40 40v120z" fill="${who.color}" stroke="#2c1a35" stroke-width="4"/><path d="M586 92q22 8 22 34v118h-30q14-70 8-152z" fill="${who.dark}"/>
  ${{ boss1: '<path d="M528 86V62" stroke="#2c1a35" stroke-width="5"/><path d="M500 62h22M534 62h22" stroke="#ffd23f" stroke-width="8"/><circle cx="528" cy="60" r="8" fill="#f4775a" stroke="#2c1a35" stroke-width="3"/>',
      boss2: '<path d="M476 88l-14-34 30 24M580 88l14-34-30 24" fill="#ffd23f" stroke="#2c1a35" stroke-width="3"/>',
      boss3: '<path d="M484 86q-30-34 4-40t30 24q6-34 28-24t4 40M556 86q34-22 22-40" fill="none" stroke="#2c1a35" stroke-width="9"/><path d="M484 86q-30-34 4-40t30 24q6-34 28-24t4 40M556 86q34-22 22-40" fill="none" stroke="#7fd08f" stroke-width="4"/>',
      boss4: '<path d="M500 88l-8-22 16 6 6-26 14 22 14-22 4 26 18-6-8 22z" fill="#ffd23f" stroke="#2c1a35" stroke-width="3"/>',
      boss5: '<path d="M480 86l8-18 12 18 8-18 12 18 8-18 12 18 8-18 12 18 8-18 12 18" fill="#d9d9e6" stroke="#2c1a35" stroke-width="3"/>' }[who.id]}
  <path d="M474 124l36 12-32 14zM582 124l-36 12 32 14z" fill="#ffd23f" stroke="#2c1a35" stroke-width="3"/>
  <path d="M470 162h116v34H470z" fill="#2c1a35"/><path d="M472 164l12 13 12-13 12 13 12-13 12 13 12-13 12 13 12-13 12 13 4-6M472 194l12-11 12 11 12-11 12 11 12-11 12 11 12-11 12 11 12-11" fill="none" stroke="#fff6ea" stroke-width="4"/>
  ${Array.from({ length: who.total }, (_, i) => `<circle cx="${470 + (i % 6) * 23}" cy="${212 + Math.floor(i / 6) * 20}" r="7" fill="${i < health ? '#ffd23f' : '#3b2547'}" stroke="#2c1a35" stroke-width="3"/>`).join('')}</g>`;

const scene = $('scene');
const mood = (...names) => { scene.setAttribute('class', names.join(' ')); };

/* ---------- The question pool ---------- */
/* each question gets a short name made from its text, so saved answers stay right when questions are added */
const nameOf = q => { let h = 5381; for (const c of (q.c || '') + '|' + (q.q || '')) h = (Math.imul(h, 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const QUESTIONS = TOPICS.flatMap(t => t.questions.map(x => ({ ...x, topic: t.id, id: nameOf(x) })));
const SKILLS = TOPICS.flatMap(t => t.skills.map(s => ({ ...s, topic: t.id, all: QUESTIONS.filter(x => x.s === s.id) })));
const Q = Object.fromEntries(QUESTIONS.map(x => [x.id, x])), SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));

/* ---------- Level state ---------- */
let world = WORLDS[0], level, mode, filled, pick, guess, runs, hintsShown, script = null, at = 0, playing = false, token = 0;
let view = null;   // what the scene shows right now: belt, parcels in vans, messages
let boss = null, page = 'world', clock = 0, stopSoon = false;
let past = [];     // what happened on the belts that are already finished
const vansOf = () => level.vans || { van: 'Van' };
const beltsOf = () => level.belts || [[]];
/* no belt and no van needed: only calculating and printing */
const office = () => !level.belts && !Object.keys(vansOf()).some(k => level.goal?.[k]) && !(mode === 'lab' && /\bdeliver\b/.test($('editor').value));

const unlocked = (w, i) => i === 0 || save.open || starsOf(idsOf(w)[i - 1]) > 0;
function drawMap() {
  $('worlds').innerHTML = WORLDS.map((w, i) => `<button data-w="${i}" ${w === world && page === 'world' ? 'aria-current="true"' : ''}>${esc(w.name)}<small>${sum(idsOf(w))} of ${idsOf(w).length * 3}</small></button>`).join('')
    + [['practice', 'Practice session', `${QUESTIONS.length} questions`], ['exam', 'Final exam', `${starsOf('exam')} of 3`], ['report', 'My report', `${save.sessions.length} session${save.sessions.length === 1 ? '' : 's'}`]]
      .map(([id, name, small]) => `<button data-w="${id}" ${page === id ? 'aria-current="true"' : ''}>${name}<small>${small}</small></button>`).join('');
  const here = boss ? world.boss.id : level?.id;
  $('map').hidden = page !== 'world';
  $('map').innerHTML = idsOf(world).map((id, i) => `<button data-i="${i}" ${unlocked(world, i) ? '' : 'disabled title="Finish the level before this one"'} ${id === here ? 'aria-current="step"' : ''}>${esc(world.levels[i]?.idea || world.boss.name + ' (boss)')}${starRow(starsOf(id))}</button>`).join('');
  $('total').textContent = `${allStars()} of ${MAX} stars`;
  $('sound').textContent = Sound.on ? 'Sound on' : 'Sound off'; $('sound').setAttribute('aria-pressed', Sound.on);
  $('unlock').textContent = save.open ? 'Lock the levels again' : 'Unlock all levels';
}
const firstOpen = w => { const i = idsOf(w).findIndex(id => !starsOf(id)); return i < 0 ? 0 : i; };
$('worlds').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  Sound.play('tap');
  const special = { exam: openExam, practice: openPractice, report: openReport }[b.dataset.w];
  if (special) return special();
  world = WORLDS[b.dataset.w]; open(firstOpen(world));
};
$('map').onclick = e => { const b = e.target.closest('button'); if (b) { Sound.play('tap'); open(Number(b.dataset.i)); } };
$('sound').onclick = () => { Sound.on = save.sound = !Sound.on; store(); drawMap(); if (Sound.on) Sound.play('right'); };
$('unlock').onclick = () => { save.open = !save.open; store(); drawMap(); };

function halt() {
  token++; playing = false; stopSoon = false; script = null; Sound.belt(false); $('depot').classList.remove('running'); clearInterval(clock); clock = 0;
}
function open(i) {
  halt(); page = 'world'; boss = null;
  $('result').hidden = true; $('depot').hidden = $('memory').hidden = false;
  if (i >= world.levels.length) return openBoss();
  level = world.levels[i];
  filled = level.gaps.map(() => null); pick = 0; guess = null; runs = 0; hintsShown = 0;
  mode = 'gaps';
  $('work').hidden = false; $('quiz').hidden = true;
  $('name').textContent = level.name; $('mission').textContent = level.mission;
  $('ask').textContent = level.ask;
  $('hints').innerHTML = ''; $('hint').hidden = false; $('hint').textContent = 'Show a hint';
  $('expect').value = '';
  drawNumbers(); drawMap(); clearDepot(); drawCode(); buttons();
  $('status').textContent = 'Fill the gaps, make your prediction, then press Run.';
}
function drawNumbers() {
  $('numbers').innerHTML = (level.options || [0, 1, 2, 3, 4, 5]).map((n, i) => `<button aria-pressed="${guess === n}" data-n="${i}">${esc(n)}</button>`).join('');
}
$('numbers').onclick = e => {
  const b = e.target.closest('button'); if (!b || playing || script) return;
  const i = Number(b.dataset.n); guess = level.options ? level.options[i] : i; Sound.play('tap'); drawNumbers(); $('numbers').children[i].focus();
};

/* ---------- Code panel ---------- */
const filledCode = () => { let i = 0; return level.code.replace(/____/g, () => filled[i++] ?? '____'); };
const code = () => mode === 'lab' ? $('editor').value : filledCode();
const emptyGap = () => filled.findIndex(x => !x || !x.trim());
const labOpen = () => save.open || starsOf(level.id) > 0;
const paint = s => s.replace(/(#.*)|([fF]?"(?:[^"\\]|\\.)*"|[fF]?'(?:[^'\\]|\\.)*')|\b(for|in|if|elif|else|while|break|continue|pass|and|or|not|def|return|global|try|except|finally|with|as|import|from|raise|del|is)\b|[&<>]/g,
  (m, c, t, k) => c ? `<span class="cm">${esc(c)}</span>` : t ? `<span class="st">${esc(t)}</span>` : k ? `<span class="kw">${k}</span>` : esc(m));
function drawCode(on = 0, err = 0) {
  const busy = Boolean(script), lab = mode === 'lab', typing = mode === 'type' && !busy;
  $('modes').innerHTML = [['gaps', 'Choose'], ['type', 'Type the gaps'], ['lab', 'Practice lab']].map(([m, t]) => `<button data-m="${m}" aria-pressed="${mode === m}" ${busy || (m === 'lab' && !labOpen()) ? 'disabled' : ''}>${t}</button>`).join('');
  $('note').textContent = lab ? `Change anything you like. There are no stars and no wrong answers here. Idea: ${level.tryNext}`
    : mode === 'type' ? 'You type only in the gaps. The other code is locked.'
    : labOpen() ? '' : 'The practice lab opens when you finish this level. There you can change all of the code.';
  $('editor').hidden = !lab || busy; $('lines').hidden = lab && !busy; $('chips').hidden = typing || busy;
  $('numbers').hidden = lab; $('expect').hidden = !lab;
  $('ask').textContent = lab ? 'What do you expect to see? (you can leave this empty)' : level.ask;
  let g = 0;
  const text = lab ? $('editor').value : level.code;
  $('lines').innerHTML = text.split('\n').map((l, i) => {
    const html = lab ? paint(l) : l.split('____').map(paint).reduce((a, b) => {
      const n = g++, v = filled[n] || '';
      return a + (typing ? `<input class="gap" data-g="${n}" value="${esc(v)}" style="width:${Math.max(8, v.length + 2)}ch" aria-label="Gap ${n + 1}" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off">`
        : `<button class="gap ${v ? 'full' : ''} ${!busy && pick === n ? 'pick' : ''}" data-g="${n}" ${busy ? 'disabled' : ''} aria-label="Gap ${n + 1}: ${esc(v || 'empty')}">${esc(v || '    ')}</button>`) + b;
    });
    return `<div class="line ${i + 1 === err ? 'err' : i + 1 === on ? 'on' : ''}"><i>${i + 1}</i><span class="src">${html}</span></div>`;
  }).join('');
  $('chips').innerHTML = lab
    ? level.gaps.map((os, n) => `<div><span>Gap ${n + 1}:</span>${os.map(o => `<button data-n="${n}" data-o="${esc(o)}" aria-pressed="${filled[n] === o && $('editor').value === filledCode()}">${esc(o)}</button>`).join('')}</div>`).join('')
    : `<span>Gap ${pick + 1}:</span>` + level.gaps[pick].map(o => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('');
}
$('lines').onclick = e => {
  const b = e.target.closest('button.gap'); if (!b || script) return;
  pick = Number(b.dataset.g); drawCode(); $('chips').querySelector('button').focus();
};
$('lines').oninput = e => { const b = e.target; filled[b.dataset.g] = b.value; b.style.width = Math.max(8, b.value.length + 2) + 'ch'; };
$('lines').onkeydown = e => {
  if (e.key !== 'Enter' || e.isComposing || e.target.tagName !== 'INPUT') return;
  const next = $('lines').querySelector(`input[data-g="${Number(e.target.dataset.g) + 1}"]`);
  if (next) next.focus(); else $('run').click();
};
$('chips').onclick = e => {
  const b = e.target.closest('button'); if (!b || script) return;
  Sound.play('tap');
  if (mode === 'lab') {   // swap one gap and keep the rest of the solution
    const n = Number(b.dataset.n), o = b.dataset.o;
    filled[n] = o; $('editor').value = filledCode(); keepDraft(); drawCode();
    return [...$('chips').querySelectorAll('button')].find(x => x.dataset.n === String(n) && x.dataset.o === o).focus({ preventScroll: true });
  }
  filled[pick] = b.dataset.o;
  const next = emptyGap();
  if (next >= 0) pick = next;
  drawCode();
  $('chips').querySelector('button').focus({ preventScroll: true });
};
$('modes').onclick = e => { const b = e.target.closest('button'); if (b && !script) { Sound.play('tap'); setMode(b.dataset.m); $('modes').querySelector(`[data-m="${mode}"]`).focus({ preventScroll: true }); } };
function setMode(m) {
  halt(); $('result').hidden = true;
  if (m === 'lab') { filled = filled.map((x, i) => x && x.trim() ? x : level.solution[i]); $('editor').value = save.drafts[level.id] || filledCode(); }
  mode = m; clearDepot(); drawCode(); buttons();
  $('status').textContent = m === 'lab' ? 'Change the code, then press Run.' : 'Fill the gaps, make your prediction, then press Run.';
}
const keepDraft = () => { save.drafts[level.id] = $('editor').value; store(); };
$('editor').oninput = () => { keepDraft(); $('chips').querySelectorAll('[aria-pressed=true]').forEach(b => b.setAttribute('aria-pressed', false)); };
$('editor').onkeydown = e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  if (e.ctrlKey || e.metaKey) return $('run').click();
  const t = e.target, line = t.value.slice(0, t.selectionStart).split('\n').pop();
  const pad = line.match(/^ */)[0] + (line.trimEnd().endsWith(':') ? '    ' : '');
  t.setRangeText('\n' + pad, t.selectionStart, t.selectionEnd, 'end'); t.oninput();
};
$('hint').onclick = () => {
  const li = document.createElement('li'); li.textContent = level.hints[hintsShown++]; $('hints').append(li);
  if (hintsShown >= level.hints.length) $('hint').hidden = true; else $('hint').textContent = 'Show another hint';
};

/* ---------- Depot ---------- */
const vanBox = id => {
  const ids = Object.keys(vansOf());
  return ids.length === 1 ? { x: 468, w: 150 } : ids[0] === id ? { x: 432, w: 100 } : { x: 536, w: 100 };
};
/* The next belt waits on a shelf above the working belt */
function shelf(b) {
  const next = beltsOf()[b + 1];
  if (beltsOf().length < 2) return '';
  return `<rect x="-620" y="138" width="840" height="11" rx="5" fill="#5b4168" stroke="#2c1a35" stroke-width="3"/>
    <rect x="22" y="104" width="72" height="26" rx="8" fill="#2c1a35"/><text x="58" y="122" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="800" font-size="16" fill="#fff">${next ? 'Belt ' + (b + 2) : 'Empty'}</text>
    ${(next || []).map((v, i) => `<g transform="translate(${190 - i * 44} 137) scale(.8)">${parcelArt(v)}</g>`).join('')}`;
}
function setBelt(list, b = 0) {
  if (b === 0) past = []; else past[b - 1] = view.where;
  view = { office: office(), list, belt: b, where: list.map(() => 'belt'), now: -1, vans: Object.fromEntries(Object.keys(vansOf()).map(k => [k, []])), box: 0 };
  scene.innerHTML = room(level.screen) + (view.office ? shelfArt : '') + (view.office ? [] : Object.keys(vansOf())).map(k => vanArt(k, vanBox(k).x, vanBox(k).w, vansOf()[k])).join('') + (view.office ? desk : shelf(b) + belt + (level.belts ? box : '')) + robotArt(allStars())
    + list.map((v, i) => `<g class="parcel" id="p${i}">${parcelArt(v)}</g>`).join('');
  mood('idle'); place(); drawList();
}
const move = (i, x, y, s = 1) => { const p = $('p' + i); if (p) p.style.transform = `translate(${x}px,${y}px) scale(${s})`; };
function place() {
  view.list.forEach((_, i) => {
    if (view.where[i] !== 'belt') return;
    move(i, i === view.now ? 272 : 272 - (i - Math.max(view.now, -1)) * 54, 196);
  });
}
function drawList() {
  $('beltList').hidden = !level.belts && !view.office;
  if (view.office) { $('beltList').textContent = 'Office job: no parcels in this level. Watch the screen and the robot\'s memory.'; return; }
  const many = beltsOf().length > 1;
  $('beltList').innerHTML = beltsOf().map((own, b) => {
    const here = b === view.belt, list = here ? view.list : own, where = here ? view.where : past[b] || [];
    const chips = list.map((v, i) => `<span class="${here && i === view.now ? 'now' : (where[i] || 'belt') === 'belt' ? '' : 'off'}">${esc(show(v))}</span>`).join('') || 'empty';
    return `<div>${many ? `Belt ${b + 1}:` : 'Belt:'} ${chips}</div>`;
  }).join('');
}
let printed = '';
function show_(text) { printed += text; $('out').textContent = printed; drawScreen(printed); }
function clearDepot() { printed = ''; $('out').textContent = ''; $('memory').style.minHeight = ''; setBelt(beltsOf()[0]); drawMemory({ frames: [], boxes: {}, files: level.files || {} }); }

/* Memory: every list, tuple, set or dictionary is one box. All its names are tags on that box. */
function drawMemory(mem) {
  const seen = {};
  const frames = mem.frames.map(f => {
    const boxes = [], byId = {};
    for (const [name, v] of f.vars) {
      if (level.belts && !f.name && name === 'parcels') continue;
      if (v.id && byId[v.id]) { byId[v.id].tags.push(name); continue; }
      const b = { tags: [name], v }; if (v.id) byId[v.id] = b;
      boxes.push(b);
    }
    const html = boxes.map(({ tags, v }) => {
      let inside, note = '';
      if (v.id) {
        const o = mem.boxes[v.id];
        inside = o.items.length ? o.items.map(x => o.t === 'dict' ? `<span><small>${esc(x[0])}</small>${esc(x[1])}</span>` : `<span>${esc(x)}</span>`).join('') : '<span>empty</span>';
        note = seen[v.id] ? `${o.t}, the same box as "${esc(seen[v.id])}"` : o.t; seen[v.id] ||= tags[0];
      } else { inside = `<span>${esc(v.v)}</span>`; note = v.t === 'NoneType' ? 'nothing' : v.t; }
      return `<div class="box"><div class="tags">${tags.map(t => `<b>${esc(t)}</b>`).join('')}</div><div class="cells">${inside}</div><em>${note}</em></div>`;
    }).join('');
    return html || f.name ? `<div class="${f.name ? 'in' : ''}"><h3>${f.name ? `Inside ${esc(f.name)}()` : 'Robot memory'}</h3><div class="boxes">${html || '<span class="none">no names yet</span>'}</div></div>` : '';
  }).join('');
  const files = Object.entries(mem.files).map(([name, text]) => `<div class="box"><div class="tags"><b>${esc(name)}</b></div><div class="paper">${esc(text.replace(/\r?\n$/, '')) || 'empty'}</div></div>`).join('');
  const el = $('memory');
  el.innerHTML = (frames || '<div><h3>Robot memory</h3><p class="none">Empty until the robot stores something.</p></div>') + (files ? `<div><h3>Files</h3><div class="boxes">${files}</div></div>` : '');
  if (script) el.style.minHeight = Math.max(parseFloat(el.style.minHeight) || 0, el.offsetHeight) + 'px';   // no jumping while the robot works
}
function dropCurrent() {
  const i = view.now;
  if (i >= 0 && view.where[i] === 'belt') { view.where[i] = 'box'; move(i, 200 + (view.box++ % 3) * 28, 268, .5); const p = $('p' + i); p.style.opacity = '.95'; Sound.play('skip'); }
}

/* ---------- Run the player's code ---------- */
function prepare() {
  const text = code(), events = [], results = [], belts = beltsOf(), vans = Object.keys(vansOf());
  for (let b = 0; b < belts.length; b++) {
    const own = belts.length > 1, taken = new Set(), res = { belt: b };
    let made = 0;
    vans.forEach(k => res[k] = []);
    const loader = van => (v, vars, trace) => {
      if (v === null) return 'The robot got None: there is nothing in its hands.';
      if (Array.isArray(v)) return level.belts ? 'That is the whole belt! Give the robot one parcel at a time.' : 'That is a whole list. Give the robot one thing at a time.';
      if (!['int', 'float', 'str', 'bool'].includes(Python.typeName(v))) return `The robot cannot carry a ${Python.typeName(v)}. Give it one parcel.`;
      let i;
      if (level.belts) {
        const list = Array.isArray(vars.parcels) ? vars.parcels : [], last = trace.findLast(t => t.k === 'next' && t.onBelt);
        i = last && !taken.has(last.i) && Python.same(list[last.i], v) ? last.i : list.findIndex((x, n) => !taken.has(n) && Python.same(x, v));
        if (i < 0) return `There is no ${Python.repr(v)} left on the belt.`;
        taken.add(i);
      } else i = made++;
      res[van].push(v); trace.push({ k: 'act', van, i, v });
    };
    const robot = Object.fromEntries(vans.map(k => [k === 'van' ? 'deliver' : 'load_' + k, loader(k)]));
    const r = Python.run(text, { robot, start: own ? { parcels: [...belts[b]] } : {}, files: level.files, inputs: level.inputs });
    const list = own || !level.belts ? belts[b] : Array.isArray(r.vars.parcels) ? r.vars.parcels : belts[b];
    res.prints = r.trace.filter(t => t.k === 'print').map(t => t.text.replace(/\n$/, ''));
    res.vars = r.vars; res.error = r.error; res.sameBelt = Python.same(list, belts[b]);
    results.push(res);
    /* an endless loop has hundreds of steps: show the first ones, then the overheating */
    const steps = r.error?.type === 'Overheated' ? [...r.trace.slice(0, 24), r.trace.at(-1)] : r.trace;
    events.push({ k: 'belt', b, list }, ...steps, { k: 'end' });
    if (r.error) break;
  }
  return { events, results };
}
/* something is missing: say it, play the empty sound and shake the right place */
function nothing(el, text) {
  $('status').textContent = text; shake(el);
  (el.matches('input,textarea') ? el : el.querySelector('button') || el).focus({ preventScroll: true });
  el.scrollIntoView({ block: 'nearest' });
  return false;
}
function shake(el) { Sound.play('empty'); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 600); }
function start() {
  if (mode === 'lab' ? !code().trim() : emptyGap() >= 0) {
    if (mode === 'lab') return nothing($('editor'), 'There is no code yet. Write something first.');
    const n = emptyGap();
    if (mode === 'gaps') { pick = n; drawCode(); }
    return nothing($('lines').querySelector(`[data-g="${n}"]`), `Gap ${n + 1} is still empty. Fill it first.`);
  }
  if (mode !== 'lab' && guess === null) return nothing($('predict'), 'What do you think will happen? Choose your prediction first.');
  script = prepare(); at = 0; runs++;
  $('result').hidden = true; clearDepot();
  $('status').textContent = 'The robot is working…';
  drawCode();
  if (scene.getBoundingClientRect().top < 0) scene.scrollIntoView({ block: 'start' });
  return true;
}
const TIME = { line: 330, next: 480, act: 760, print: 380, vars: 130, belt: 420, end: 350, error: 300, loopEnd: 160, input: 700, call: 350, return: 350, caught: 500 };
async function play(one) {
  const mine = ++token; playing = true; stopSoon = false; buttons(); if (view.office) { if (at === 0) Sound.play('keys'); } else { Sound.belt(true); $('depot').classList.add('running'); }
  while (script && at < script.events.length) {
    const ev = script.events[at++];
    const speed = Number($('speed').value);
    scene.classList.toggle('quick', speed < 1);
    await act(ev, speed, mine);
    if (mine !== token) return;
    const next = script.events[at];
    if (one && next && next.k === 'line') break;
    if (stopSoon) break;   // Pause: the robot first finishes what it is doing
  }
  playing = stopSoon = false; buttons(); stopBelt();
  if (at >= script.events.length) finish();
  else { const next = script.events.slice(at).find(e => e.k === 'line'); $('status').textContent = next ? `Paused. Next: line ${next.n}.` : 'Paused.'; }
}
const stopBelt = () => { Sound.belt(false); $('depot').classList.remove('running'); };
function buttons() {
  $('run').textContent = stopSoon ? 'Pausing…' : playing ? 'Pause' : script ? 'Continue' : 'Run';
  $('run').disabled = stopSoon;
  $('step').disabled = playing;
}
async function act(ev, speed, mine) {
  if (ev.k === 'belt') { setBelt(ev.list, ev.b); drawScreen(printed); if (ev.b) $('status').textContent = 'Now the second belt…'; }
  if (ev.k === 'line') { drawCode(ev.n); const on = document.querySelector('.line.on'); on && ($('lines').scrollTop = on.offsetTop); }
  if (ev.mem) drawMemory(ev.mem);
  if (ev.k === 'input') { show_(ev.prompt + ev.text + '\n'); $('status').textContent = `The customer types: ${ev.text}`; Sound.play('print'); }
  if (ev.k === 'call') $('status').textContent = `The robot goes into ${ev.name}().`;
  if (ev.k === 'return') $('status').textContent = `${ev.name}() gives back ${ev.text}.`;
  if (ev.k === 'caught') { $('status').textContent = `${ev.type}! The robot looks for a matching except.`; Sound.play('caught'); }
  if (ev.k === 'next' && ev.onBelt) { dropCurrent(); view.now = ev.i; place(); drawList(); }
  if (ev.k === 'loopEnd' && ev.onBelt) { dropCurrent(); view.now = -1; view.done = true; drawList(); }
  if (ev.k === 'print') { show_(ev.text); Sound.play('print'); }
  if (ev.k === 'act') {
    if (ev.i >= view.list.length) {   // the robot makes this parcel itself: it rolls in on the belt
      view.list.push(ev.v); view.where.push('hand');
      scene.insertAdjacentHTML('beforeend', `<g class="parcel" id="p${ev.i}" style="transform:translate(-40px,196px)">${parcelArt(ev.v)}</g>`);
      $('p' + ev.i).getBoundingClientRect(); move(ev.i, 272, 196);
      await wait(480 * speed); if (mine !== token) return;
    }
    mood('idle', 'lift', speed < 1 ? 'quick' : ''); move(ev.i, 372, 60); Sound.play('lift');
    await wait(420 * speed); if (mine !== token) return;
    const van = view.vans[ev.van], { x, w } = vanBox(ev.van), n = van.length, cols = w > 120 ? 3 : 2;
    van.push(view.list[ev.i]); view.where[ev.i] = ev.van;
    mood('idle', 'throw', speed < 1 ? 'quick' : '');
    move(ev.i, x + 30 + (n % cols) * 38, 236 - Math.floor(n / cols) * 34, .72); drawList();
    setTimeout(() => { if (mine === token || !playing) Sound.play('drop'); }, 300 * Math.min(1, speed));
    if (level.limit && van.reduce((a, b) => a + (Number(b) || 0), 0) > level.limit) $('van-' + ev.van).classList.add('low');
  }
  if (ev.k === 'error') { stopBelt(); drawCode(0, ev.line); Sound.play(ev.type === 'Overheated' ? 'hot' : 'error'); mood('sad', ev.type === 'Overheated' ? 'hot' : ''); }
  await wait((TIME[ev.k] ?? 200) * speed);
  if (ev.k === 'act' && mine === token) mood('idle');
}
$('run').onclick = () => {
  if (Date.now() - ended < 500) return;   // a Pause that comes just after the end must not start again
  if (playing) { stopSoon = true; buttons(); $('status').textContent = 'The robot finishes this step…'; return; }
  if (script || start()) play(false);
};
$('step').onclick = () => { if (!playing && (script || start())) play(true); };
$('reset').onclick = () => {
  halt(); clearDepot(); drawCode(); buttons(); $('result').hidden = true;
  $('status').textContent = 'Ready. You can change your code or your prediction.';
};

let ended = 0;
function finish() {
  ended = Date.now();
  const { results } = script; script = null; buttons();
  const last = results.at(-1), err = last.error, goals = level.goals || [level.goal];
  const keys = [...Object.keys(vansOf()), 'prints'], alike = (a, b) => Python.repr(a) === Python.repr(b || []);
  const failed = results.findIndex((r, b) => r.error || !keys.every(k => alike(r[k], goals[b][k])));
  const played = results.every(r => r.sameBelt), done = starsOf(level.id) > 0;
  if (!err) drawCode(); else { drawCode(0, err.line); }

  if (mode === 'lab') return labReport(results, err);
  if (err) {
    mood('sad', err.type === 'Overheated' ? 'hot' : '');
    const real = { Overheated: 'Endless loop', RobotError: 'Robot problem', NotHere: 'Not in this game' }[err.type] || err.type, tip = mode !== 'lab' && level.tips?.[err.type];
    return report(false, 'The robot is confused', `<p><strong>Line ${err.line}, ${esc(real)}.</strong> ${esc(err.message)}</p>${tip && tip !== err.message ? `<p>${esc(tip)}</p>` : ''}`);
  }
  const true_ = results.length === 1 ? level.count(last) : results.reduce((n, r) => n + level.count(r), 0);
  const said = guess === true_ ? `You predicted ${guess}, and that is what happened.` : `You predicted ${guess}, but it was ${show(true_ ?? null)}. Use Step to see why.`;
  if (!played) { mood('happy'); return report(false, 'Experiment finished', `<p>You changed the parcels, so this run gives no stars. ${esc(said)}</p>`); }
  if (failed >= 0) {
    const r = results[failed], why = level.wrong?.(r) || 'The result is not what the mission asks for.';
    mood(done ? 'idle' : 'sad');
    const got = keys.filter(k => k !== 'prints' && (goals[failed][k] || r[k].length)).map(k => `${vansOf()[k]}: ${r[k].map(show).join(', ') || 'empty'}. `).join('') + (goals[failed].prints ? `On the screen: ${r.prints.join(' / ') || 'nothing'}. ` : '');
    return report(false, done ? 'A different result' : 'Not yet', `<p>${esc(why)}</p><p>${results.length > 1 ? `Belt ${failed + 1}. ` : ''}${esc(got)}${esc(said)}</p>`);
  }
  const first = runs === 1, right = guess === true_, n = 1 + first + right, up = earn(level.id, n);
  if (up) { $('scene').querySelectorAll('.bot').forEach(b => b.previousElementSibling.remove()); scene.querySelector('.bot').outerHTML = robotArt(allStars()); }
  mood('happy'); drawMap();
  report(true, 'Delivered!', `<div class="row">${starRow(n)}<ul><li>Mission complete: 1 star</li><li>${first ? 'Solved on your first run: 1 star' : 'No star for the first run this time'}</li><li>${right ? 'Prediction correct: 1 star' : `Prediction: you said ${guess}, it was ${true_}`}</li></ul></div>
    ${up ? `<p><strong>Your robot earned ${up[1]}!</strong></p>` : ''}
    <p><strong>What you learned:</strong> ${esc(level.learned)}</p><p><strong>Try this:</strong> ${esc(level.tryNext)}</p>`);
}
/* the practice lab: show what happened next to what the player expected */
function labReport(results, err) {
  const prints = results.flatMap(r => r.prints), vans = Object.keys(vansOf()), van = vans.map(k => results.flatMap(r => r[k]).map(show).join(' ')).filter(Boolean);
  const plain = t => String(t).replace(/[\s,;:'"\[\]()]+/g, ' ').trim().toLowerCase();
  const said = $('expect').value.trim(), screen = plain(prints.join(' ')), inVan = plain(van.join(' '));
  const match = said && [screen, inVan, `${screen} ${inVan}`, `${inVan} ${screen}`, err ? err.type : null].some(x => x !== null && x !== '' && plain(x) === plain(said));
  mood(err ? 'sad' : match || !said ? 'happy' : 'idle');
  if (!err) Sound.play(said ? match ? 'right' : 'wrong' : 'print');
  const real = err && ({ Overheated: 'Endless loop', RobotError: 'Robot problem', NotHere: 'Not in this game' }[err.type] || err.type);
  const row = (name, html) => `<div class="seen"><strong>${name}</strong><pre>${html}</pre></div>`;
  panel(false, said ? match ? 'Just as you expected!' : 'Not what you expected' : 'This is what happened',
    `<div class="seens">${said ? row('You expected', esc(said)) : ''}${prints.length ? row('On the screen', esc(prints.join('\n'))) : ''}${van.length ? vans.map(k => row(`In the van${vans.length > 1 ? ` (${esc(vansOf()[k])})` : ''}`, esc(results.flatMap(r => r[k]).map(show).join(', ')) || 'empty')).join('') : ''}${!prints.length && !van.length && !err ? row('Result', 'Nothing was printed or delivered.') : ''}</div>${err ? `<p><strong>Line ${err.line}, ${esc(real)}.</strong> ${esc(err.message)}</p>` : ''}`,
    [['Back to the mission', () => setMode('gaps')], ['Reset the code', () => { delete save.drafts[level.id]; filled = [...level.solution]; store(); setMode('lab'); }]]);
  $('status').textContent = 'Change something and run it again.';
}
function report(win, title, html) {
  const i = world.levels.indexOf(level);
  $('status').textContent = win ? 'Mission complete.' : 'Change something and run it again.';
  if (win) Sound.play('win'); else if (title === 'Not yet') Sound.play('wrong');
  panel(win, title, html, win ? [[i + 1 < world.levels.length ? 'Next level' : `Fight ${world.boss.name}`, () => go(() => open(i + 1))], ['Try it in the practice lab', () => { setMode('lab'); $('work').scrollIntoView({ block: 'nearest' }); $('editor').focus({ preventScroll: true }); }], ['Start this level again', () => open(i)]] : []);
}
const go = f => { f(); scrollTo({ top: 0 }); };
/* the box with the result. buttons: [text, what happens] */
function panel(win, title, html, choices) {
  const box = $('result');
  box.className = 'result' + (win ? ' win' : '');
  box.innerHTML = `<h2>${title}</h2>${html}<div class="row">${choices.map(([t], i) => `<button ${i ? '' : 'class="main"'}>${esc(t)}</button>`).join('')}</div>`;
  box.querySelectorAll('.row:last-child button').forEach((b, i) => { b.onclick = choices[i][1]; });
  box.hidden = false; box.focus({ preventScroll: true });
  box.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
}

/* ---------- Questions, for the bosses and the exam ---------- */
const mix = a => { a = [...a]; for (let n = a.length - 1; n > 0; n--) { const r = Math.floor(Math.random() * (n + 1)); [a[n], a[r]] = [a[r], a[n]]; } return a; };
const askOf = q => q.q || 'What does this program print?';
const codeOf = q => q.c ? `<pre tabindex="0">${q.c.split('\n').map(paint).join('\n')}</pre>` : '';
function outputOf(q) {
  if (!q.c) return '';
  const r = Python.run(q.c), end = r.error ? r.error.type === 'Overheated' ? 'This loop never stops.' : `The program stops: ${r.error.type}` : '';
  const text = r.error?.type === 'Overheated' ? r.text.split('\n').slice(0, 3).join('\n') + '\n…\n' : r.text;
  return `<p>Python shows:</p><pre>${esc((text + end).trimEnd() || 'nothing')}</pre>`;
}

/* ---------- Choosing questions: new ones first, more from weak skills, never the same as last time ---------- */
/* how well a skill is known, from 0 to 1. Without answers it is .5 */
const level_ = id => { const a = save.skills[id] || []; return (a.reduce((x, y) => x + y, 0) + 1) / (a.length + 2); };
function worth(q) {
  const s = save.asked[q.id], luck = Math.random() * .8, need = (1 - level_(q.s)) * 1.2;
  if (!s) return 3 + luck + need;
  const gap = save.number - s[3];
  return (s[2] ? 0 : 2) + Math.min(gap, 6) * .25 + luck + need - (gap <= 1 ? 4 : 0);
}
const best = (list, n) => list.map(q => [worth(q), q]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
/* for a boss or the exam: no skill gets more than 40% of the questions */
function fromTopic(topic, n) {
  const list = best(QUESTIONS.filter(q => q.topic === topic), 999), most = Math.ceil(n * .4), used = {};
  const out = list.filter(q => (used[q.s] = (used[q.s] || 0) + 1) <= most).slice(0, n);
  return mix([...out, ...list.filter(q => !out.includes(q)).slice(0, n - out.length)]);
}
function fromAll(n) {
  const out = [], used = {}, most = Math.max(2, Math.ceil(n * .3));
  while (out.length < n) {
    let open = SKILLS.filter(s => (used[s.id] || 0) < most && (used[s.id] || 0) < s.all.length);
    if (!open.length) open = SKILLS.filter(s => s.all.some(q => !out.includes(q)));
    const weights = open.map(s => (1 - level_(s.id)) ** 2 + .04);
    let r = Math.random() * weights.reduce((a, b) => a + b, 0), i = 0;
    while (i < open.length - 1 && (r -= weights[i]) > 0) i++;
    const s = open[i], q = best(s.all.filter(x => !out.includes(x)), 1)[0];
    used[s.id] = (used[s.id] || 0) + 1; out.push(q);
  }
  return mix(out);
}
/* remember one answer. Only the first try in a session counts */
function remember(q, ok) {
  const s = save.asked[q.id] || [0, 0, 0, 0];
  save.asked[q.id] = [s[0] + 1, s[1] + (ok ? 1 : 0), ok ? 1 : 0, save.number];
  save.skills[q.s] = [...(save.skills[q.s] || []), ok ? 1 : 0].slice(-8);
  store();
}

/* ---------- Reports ---------- */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const nice = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const pctOf = s => Math.round(s.right / s.total * 100);
const kindName = k => k === 'exam' ? 'Final exam' : k === 'practice' ? 'Practice session' : WORLDS.find(w => w.boss.id === k)?.boss.name || k;
const barRow = (name, share, text, extra = '') => `<div class="topic"><span>${esc(name)}</span><div><i style="width:${share * 100}%"></i></div><span>${text}</span>${extra}</div>`;
const whereIs = id => { const w = WORLDS.find(x => x.levels.some(l => l.id === id)); return [w, w.levels.findIndex(l => l.id === id)]; };
const levelButton = s => { const [w, i] = whereIs(s.level); return `<button data-go="${s.level}">Play "${esc(w.levels[i].name)}"</button>`; };
$('quiz').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { const [w, i] = whereIs(b.dataset.go); go(() => { world = w; open(i); }); } });

/* results = [[question, right?], ...]. Saves the session and returns the text for the report */
function endSession(kind, results) {
  const before = save.sessions.findLast(s => s.kind === kind), now = { kind, right: results.filter(r => r[1]).length, total: results.length, day: today() };
  save.sessions = [...save.sessions, now].slice(-60); store();
  const by = SKILLS.map(s => { const r = results.filter(x => x[0].s === s.id); return { s, n: r.length, ok: r.filter(x => x[1]).length }; }).filter(x => x.n).sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
  const weak = by.filter(x => x.ok < x.n).slice(0, 3), diff = before ? pctOf(now) - pctOf(before) : 0;
  return {
    now, then: before ? `Last time you had ${pctOf(before)}%, now ${pctOf(now)}%. ${diff > 0 ? `That is ${diff} points better.` : diff < 0 ? `That is ${-diff} points less. The report below shows why.` : 'Exactly the same.'}` : 'This is your first result here. Next time you can compare.',
    html: `<h2>${weak.length ? 'Focus on these next' : 'No weak areas this time'}</h2>
      ${weak.length ? `<div class="focus">${weak.map(({ s, n, ok }) => `<div><strong>${esc(s.name)}</strong><p>${ok} of ${n} right</p>${levelButton(s)}</div>`).join('')}</div><p>Your next sessions will ask more about these areas.</p>` : '<p>Everything was right on the first try.</p>'}
      <h2>Every area in this session</h2>${by.map(x => barRow(x.s.name, x.ok / x.n, `${x.ok} of ${x.n}`)).join('')}`
  };
}
const missed = list => list.length ? `<h2>Questions to look at again (${list.length})</h2>` + list.map(([q, p]) => `<div class="miss"><strong>${esc(askOf(q))}</strong><div class="cols ${q.c ? '' : 'one'}">${codeOf(q)}<div class="answers">${p === null ? '<p>You gave no answer.</p>' : `<p>Your answer:</p><button class="bad" disabled>${esc(q.a[p])}</button>`}<p>Right answer:</p><button class="good" disabled>${esc(q.a[0])}</button><p>${esc(q.w)}</p></div></div></div>`).join('') : '';

function special(name, title, text) {
  halt(); page = name; boss = null; level = null;
  $('result').hidden = true; $('work').hidden = true; $('quiz').hidden = false; $('depot').hidden = false; $('beltList').hidden = $('memory').hidden = true;
  $('name').textContent = title; $('mission').textContent = text; drawMap();
}

function openReport() {
  special('report', 'My report', 'What you know well, and what needs more practice.');
  const tried = SKILLS.filter(s => (save.skills[s.id] || []).length), weak = tried.filter(s => level_(s.id) < .8).sort((a, b) => level_(a.id) - level_(b.id)).slice(0, 3);
  scene.innerHTML = room() + belt + robotArt(allStars()) + chartArt(); mood(tried.length ? 'happy' : 'idle');
  const word = s => { const n = (save.skills[s.id] || []).length, l = level_(s.id); return !n ? 'Not tried' : l < .55 ? 'Practise' : l < .8 ? 'Getting there' : 'Strong'; };
  $('quiz').innerHTML = (tried.length ? `<h2>${weak.length ? 'Focus on these next' : 'You are strong in everything you tried'}</h2>${weak.length ? `<div class="focus">${weak.map(s => `<div><strong>${esc(s.name)}</strong><p>${save.skills[s.id].reduce((x, y) => x + y, 0)} of your last ${save.skills[s.id].length} right</p>${levelButton(s)}</div>`).join('')}</div>` : ''}`
    : '<h2>No answers yet</h2><p>Play a practice session, a boss or the final exam. Then your report appears here.</p>')
    + `<div class="row"><button class="main" id="toPractice">Start a practice session</button></div>`
    + TOPICS.map(t => `<h2>${esc(t.name)}</h2>${t.skills.map(s => { const a = save.skills[s.id] || []; return barRow(s.name, a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, word(s)); }).join('')}`).join('')
    + `<p>Each bar shows your last 8 answers in this area.</p>`
    + (save.sessions.length ? `<h2>Your last sessions</h2>${save.sessions.slice(-12).reverse().map(s => barRow(`${nice(s.day)}, ${kindName(s.kind)}`, s.right / s.total, `${pctOf(s)}%`)).join('')}` : '');
  $('toPractice').onclick = () => go(openPractice);
}
const chartArt = () => `<rect x="462" y="78" width="160" height="150" rx="10" fill="#fff" stroke="#2c1a35" stroke-width="4"/><path d="M500 228l-14 54M584 228l14 54" stroke="#2c1a35" stroke-width="8"/>
  ${[44, 66, 58, 92, 110].map((h, i) => `<rect x="${478 + i * 27}" y="${212 - h}" width="19" height="${h}" fill="${['#f4775a', '#17a3a8', '#17a3a8', '#17a3a8', '#ffd23f'][i]}" stroke="#2c1a35" stroke-width="3"/>`).join('')}`;

/* ---------- Practice session ---------- */
let practice = null;
function openPractice() {
  special('practice', 'Practice session', 'Fill the van! Each right answer loads one parcel. The questions change every time, and you get more from your weak areas.');
  practice = null; practiceScene('idle');
  const fresh = QUESTIONS.filter(q => !save.asked[q.id]).length, last = save.sessions.findLast(s => s.kind === 'practice'), weak = SKILLS.filter(s => (save.skills[s.id] || []).length && level_(s.id) < .8).sort((a, b) => level_(a.id) - level_(b.id)).slice(0, 3);
  $('quiz').innerHTML = `<h2>How many questions?</h2><div class="row">${[10, 20, 35].map((n, i) => `<button data-count="${n}" ${i ? '' : 'class="main"'}>${n} questions</button>`).join('')}</div>
    <p>${fresh ? `${fresh} of ${QUESTIONS.length} questions are still new for you.` : `You have seen all ${QUESTIONS.length} questions. Now the ones you missed come back first.`} ${weak.length ? `This session will ask more about: ${weak.map(s => esc(s.name)).join('; ')}.` : ''}</p>${last ? `<p>Last practice session: ${last.right} of ${last.total} right, ${pctOf(last)}%.</p>` : ''}`;
  $('quiz').querySelectorAll('[data-count]').forEach(b => { b.onclick = () => { save.number++; store(); practice = { list: fromAll(Number(b.dataset.count)), at: 0, results: [], picked: [] }; Sound.play('tap'); practiceScene('idle'); practicePage(); }; });
}
function practiceScene(m) {
  scene.innerHTML = room() + vanArt('van', 468, 150, 'Van') + belt + box + robotArt(allStars()); mood(m);
  if (practice) waiting();
}
/* the next parcel rolls in on the belt */
function waiting() {
  scene.insertAdjacentHTML('beforeend', `<g class="parcel" id="p${practice.at}" style="transform:translate(-40px,196px)">${parcelArt(practice.at + 1)}</g>`);
  $('p' + practice.at).getBoundingClientRect(); move(practice.at, 272, 196);
}
function practicePage() {
  const q = practice.list[practice.at];
  $('quiz').innerHTML = `<div class="row"><strong>Question ${practice.at + 1} of ${practice.list.length}</strong><span class="far">${practice.results.filter(r => r[1]).length} in the van</span></div><h2>${esc(askOf(q))}</h2><div class="cols ${q.c ? '' : 'one'}">${codeOf(q)}<div class="answers">${mix([0, 1, 2, 3]).map(n => `<button data-a="${n}">${esc(q.a[n])}</button>`).join('')}</div></div><div id="why" aria-live="polite"></div>`;
  $('quiz').querySelector('.answers').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) practiceAnswer(b, q); };
}
async function practiceAnswer(b, q) {
  const p = practice, i = p.at, ok = mark(b), n = p.results.filter(r => r[1]).length, mine = token;
  remember(q, ok); p.results.push([q, ok]); p.picked.push(Number(b.dataset.a));
  const end = i + 1 === p.list.length;
  $('why').innerHTML = `<p><strong>${ok ? 'Right! The parcel goes in the van.' : 'Not right, so this parcel stays here.'}</strong> ${esc(q.w)}</p>${outputOf(q)}<p style="margin-top:12px"><button class="main" id="on">${end ? 'See your report' : 'Next question'}</button></p>`;
  $('on').onclick = () => { if (end) return practiceEnd(); p.at++; mood('idle'); waiting(); practicePage(); $('depot').scrollIntoView({ block: 'nearest' }); $('quiz').scrollIntoView({ block: 'nearest' }); };
  $('on').focus({ preventScroll: true });
  Sound.play(ok ? 'right' : 'wrong');
  if (ok) {
    mood('happy', 'lift'); move(i, 372, 60); await wait(380); if (mine !== token || practice !== p) return;
    const cols = p.list.length > 20 ? 7 : p.list.length > 10 ? 5 : 4, size = 126 / cols;
    move(i, 480 + size / 2 + (n % cols) * size, 247 - Math.floor(n / cols) * size * .95, size / 52); Sound.play('drop'); mood('happy');
  } else { mood('sad'); move(i, 200 + (p.results.filter(r => !r[1]).length % 4) * 18, 268, .4); }
}
function practiceEnd() {
  const p = practice, r = endSession('practice', p.results), pct = pctOf(r.now); practice = null; drawMap();
  mood(pct >= 60 ? 'happy' : 'idle'); Sound.play(pct >= 60 ? 'big' : 'win');
  $('quiz').innerHTML = r.html + missed(p.results.map(([q, ok], i) => [q, ok ? 0 : p.picked[i]]).filter(x => x[1] !== 0));
  panel(pct >= 60, `${r.now.right} of ${r.now.total} parcels in the van`, `<p><strong>${pct}% right.</strong> ${r.then}</p>`, [['Start another session', () => go(openPractice)], ['See my full report', () => go(openReport)]]);
}
/* colours the answers and says if the chosen one is right */
function mark(b) {
  const ok = b.dataset.a === '0';
  $('quiz').querySelectorAll('.answers button').forEach(x => { x.disabled = true; if (x.dataset.a === '0') x.classList.add('good'); });
  if (!ok) b.classList.add('bad');
  return ok;
}

/* ---------- Boss ---------- */
function openBoss() {
  save.number++; store();
  const all = fromTopic(world.id, TOPICS.find(t => t.id === world.id).boss);
  level = null; boss = { who: { ...world.boss, total: all.length }, all, queue: all.map((_, i) => i), health: all.length, results: [] };
  $('work').hidden = true; $('quiz').hidden = false; $('beltList').hidden = false; $('memory').hidden = true;
  $('name').textContent = boss.who.name; $('mission').textContent = `${boss.who.text} Each right answer removes one of its ${all.length} bolts. A missed question comes back later.`;
  $('beltList').textContent = 'Read the code like the robot does: one line at a time.';
  drawMap(); drawBoss('idle'); question();
}
function drawBoss(...m) { scene.innerHTML = room() + belt + robotArt(allStars()) + (boss.health ? jamArt(boss.who, boss.health) : vanArt('v', 468, 150, 'Free!')); mood(...m); }
function question() {
  const i = boss.queue[0], q = boss.all[i];
  $('quiz').innerHTML = `<h2>${esc(askOf(q))}</h2><div class="cols ${q.c ? '' : 'one'}">${codeOf(q)}<div class="answers">${mix([0, 1, 2, 3]).map(n => `<button data-a="${n}">${esc(q.a[n])}</button>`).join('')}</div></div><div id="why" aria-live="polite"></div>`;
  $('quiz').querySelector('.answers').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) answer(b, q, i); };
}
function answer(b, q, i) {
  const ok = mark(b);
  boss.queue.shift();
  if (!boss.results.some(r => r[0] === q)) { boss.results.push([q, ok]); remember(q, ok); }
  if (ok) boss.health--; else boss.queue.push(i);
  if (ok) { drawBoss('happy', 'hit'); Sound.play('right'); setTimeout(() => Sound.play('bolt'), 260); } else { mood('sad'); Sound.play('wrong'); }
  $('why').innerHTML = `<p><strong>${ok ? 'Right, a bolt is gone.' : `${esc(boss.who.name)} blocked that one.`}</strong> ${esc(q.w)}</p>${outputOf(q)}<p style="margin-top:12px"><button class="main" id="on">${boss.queue.length ? `Next question (${boss.queue.length} left)` : 'See your result'}</button></p>`;
  $('on').onclick = () => boss.queue.length ? (mood('idle'), question(), $('quiz').scrollIntoView({ block: 'nearest' })) : won();
  $('on').focus({ preventScroll: true });
}
function won() {
  const all = boss.all.length, r = endSession(boss.who.id, boss.results), first = r.now.right, n = first === all ? 3 : first >= all * .6 ? 2 : 1, up = earn(boss.who.id, n), w = WORLDS.indexOf(world), next = WORLDS[w + 1];
  drawMap(); drawBoss('happy'); Sound.play('big'); $('quiz').innerHTML = r.html;
  panel(true, `${esc(boss.who.name)} is beaten!`, `<div class="row">${starRow(n)}<p>${first} of ${all} questions right on the first try. ${r.then}</p></div>${up ? `<p><strong>Your robot earned ${up[1]}!</strong></p>` : ''}<p>${allStars() === MAX ? 'You have every star in the game.' : `The next world is ${next ? `"${esc(next.name)}"` : 'the final exam'}.`}</p>`,
    [[next ? `Go to ${next.name}` : 'Go to the final exam', () => go(() => { if (next) { world = next; open(firstOpen(next)); } else openExam(); })], ['Fight again with other questions', () => go(() => { $('result').hidden = true; openBoss(); })]]);
}

/* ---------- Final exam ---------- */
const MINUTES = 50, PASS = 70, COUNT = TOPICS.reduce((n, t) => n + t.exam, 0);
let examAt = 0;
function openExam() {
  special('exam', 'Final exam', 'Show what you know. Every exam is different, but the split between the topics is always the same.');
  const ok = save.exam && Array.isArray(save.exam.order) && save.exam.order.length === COUNT && save.exam.order.every(id => Object.hasOwn(Q, id));
  if (ok) { examAt = Math.max(0, save.exam.picked.findIndex(x => x === null)); return examPage(); }
  save.exam = null; examScene('idle');
  const last = save.sessions.findLast(s => s.kind === 'exam');
  $('quiz').innerHTML = `<h2>${COUNT} questions, ${MINUTES} minutes</h2><p>You need ${PASS}% to pass: ${Math.ceil(COUNT * PASS / 100)} right answers. You can go back and change an answer. You see the right answers at the end. The clock keeps running if you close the page, and your answers stay saved in this browser.</p>
    <p>${TOPICS.map(t => `${esc(t.name)}: ${t.exam}`).join('. ')}.${last ? ` Your last exam: ${pctOf(last)}%.` : ''}</p><div class="row"><button class="main" id="begin">Start the exam</button></div>`;
  $('begin').onclick = () => {
    save.number++;
    save.exam = { order: mix(TOPICS.flatMap(t => fromTopic(t.id, t.exam))).map(q => q.id), mixed: Array.from({ length: COUNT }, () => mix([0, 1, 2, 3])), picked: Array(COUNT).fill(null), end: Date.now() + MINUTES * 60000 };
    store(); examAt = 0; Sound.play('win'); go(examPage);
  };
}
function examScene(m) {
  scene.innerHTML = room() + belt + robotArt(allStars()) + `<path d="M470 84h112l28 28v152H470z" fill="#fff" stroke="#2c1a35" stroke-width="4"/><path d="M582 84v28h28z" fill="#ffe0c2" stroke="#2c1a35" stroke-width="3"/><text x="538" y="142" text-anchor="middle" font-family="Lilita One,sans-serif" font-size="30" fill="#2c1a35">EXAM</text>${[168, 192, 216, 240].map((y, i) => `<circle cx="492" cy="${y}" r="7" fill="${i % 2 ? '#fff' : '#0f7f86'}" stroke="#2c1a35" stroke-width="3"/><path d="M510 ${y}h${i % 2 ? 60 : 78}" stroke="#d9c3e4" stroke-width="7" stroke-linecap="round"/>`).join('')}`;
  mood(m);
}
function examPage() {
  $('depot').hidden = true;
  const x = save.exam, q = Q[x.order[examAt]], left = x.picked.filter(p => p === null).length;
  $('quiz').innerHTML = `<div class="row"><strong>Question ${examAt + 1} of ${COUNT}</strong><span id="clock" class="far" role="timer"></span></div>
    <h2>${esc(askOf(q))}</h2><div class="cols ${q.c ? '' : 'one'}">${codeOf(q)}<div class="answers">${x.mixed[examAt].map(n => `<button data-a="${n}" aria-pressed="${x.picked[examAt] === n}">${esc(q.a[n])}</button>`).join('')}</div></div>
    <div class="row"><button id="back" ${examAt ? '' : 'disabled'}>Back</button><button id="fwd" class="main" ${examAt < COUNT - 1 ? '' : 'disabled'}>Next</button><button id="done" class="far">Finish the exam</button></div>
    <p id="sure" role="status">${left ? `${left} question${left === 1 ? ' has' : 's have'} no answer yet.` : 'Every question has an answer.'}</p>
    <div class="jump" aria-label="All questions">${x.order.map((_, i) => `<button data-j="${i}" class="${x.picked[i] === null ? '' : 'has'}" ${i === examAt ? 'aria-current="true"' : ''} aria-label="Question ${i + 1}, ${x.picked[i] === null ? 'no answer' : 'answered'}">${i + 1}</button>`).join('')}</div>`;
  const to = i => { examAt = i; examPage(); };
  $('back').onclick = () => to(examAt - 1);
  $('fwd').onclick = () => { if (x.picked[examAt] === null) Sound.play('empty'); to(examAt + 1); };
  $('quiz').querySelector('.jump').onclick = e => { const b = e.target.closest('button'); if (b) to(Number(b.dataset.j)); };
  $('quiz').querySelector('.answers').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    x.picked[examAt] = Number(b.dataset.a); store(); Sound.play('tap'); examPage(); $('quiz').querySelector(`[data-a="${b.dataset.a}"]`).focus({ preventScroll: true });
  };
  let asked = false;
  $('done').onclick = () => {
    if (left === COUNT) { $('sure').textContent = 'You have not answered anything yet.'; return shake($('quiz').querySelector('.answers')); }
    if (!asked) { asked = true; $('done').textContent = 'Press again to finish'; if (left) { $('sure').textContent = `Careful: ${left} without an answer. They count as wrong.`; Sound.play('empty'); } return; }
    examEnd(false);
  };
  clearInterval(clock); clock = setInterval(tick, 1000); tick();
}
function tick() {
  if (!save.exam || !$('clock')) return;
  const s = Math.max(0, Math.ceil((save.exam.end - Date.now()) / 1000));
  $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; $('clock').classList.toggle('late', s < 300);
  if (!s) examEnd(true);
}
function examEnd(late) {
  const x = save.exam, results = x.order.map((id, i) => [Q[id], x.picked[i] === 0]);
  save.exam = null; results.forEach((r, i) => { if (x.picked[i] !== null) remember(...r); });
  const right = results.filter(r => r[1]).length, pct = Math.round(right / COUNT * 100), pass = right / COUNT * 100 >= PASS;
  const n = pass ? pct >= 95 ? 3 : pct >= 80 ? 2 : 1 : 0, up = n ? earn('exam', n) : null, r = endSession('exam', results);
  special('exam', 'Final exam', pass ? 'You passed!' : 'Not passed this time. Practise your weak areas and try again.');
  examScene(pass ? 'happy' : 'sad'); Sound.play(pass ? 'big' : 'wrong');
  $('quiz').innerHTML = `<h2>Your result by topic</h2>${TOPICS.map(t => { const a = results.filter(y => y[0].topic === t.id), o = a.filter(y => y[1]).length; return barRow(t.name, o / a.length, `${o} of ${a.length}`); }).join('')}${r.html}${missed(results.map(([q], i) => [q, x.picked[i]]).filter(y => y[1] !== 0))}`;
  panel(pass, pass ? 'Passed!' : 'Not passed yet', `<div class="row">${n ? starRow(n) : ''}<p><strong>${right} of ${COUNT} right, ${pct}%.</strong> ${late ? 'The time was over. ' : ''}You need ${PASS}% to pass. ${r.then}</p></div>${up ? `<p><strong>Your robot earned ${up[1]}!</strong></p>` : ''}`, [['Practise my weak areas', () => go(openPractice)], ['Take a new exam', () => go(openExam)]]);
}

let sure = false;
$('wipe').onclick = () => {
  if (!sure) { sure = true; $('wipe').textContent = 'Press again to delete all stars, scores and code'; setTimeout(() => { sure = false; $('wipe').textContent = 'Delete my progress'; }, 4000); return; }
  sure = false; $('wipe').textContent = 'Delete my progress';
  save = { ...empty(), sound: save.sound, theme: save.theme }; store(); world = WORLDS[0]; go(() => open(0));
};

/* Start in the first world that is not finished */
Sound.on = save.sound; paintPage();
world = WORLDS.find(w => idsOf(w).some(id => !starsOf(id))) || WORLDS[0];
open(firstOpen(world));
}

/* PuffDown — count it, cut it, quit it.
   Everything is stored in localStorage on the device. No servers, no accounts. */
'use strict';
(function () {
  const KEY = 'puffdown:v1';
  const DAY = 864e5;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (v, d = 0) => { const n = parseFloat(v); return isFinite(n) ? n : d; };
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- content ---------- */
  const TRIGGERS = ['Waking up', 'Stress', 'Boredom', 'After eating', 'Coffee', 'Driving', 'Work break', 'Alcohol', 'Social', 'Scrolling', 'Bedtime', 'Autopilot'];
  const PHRASE = {
    'Waking up': 'I just woke up', 'Stress': "I'm stressed", 'Boredom': "I'm bored", 'After eating': "I've just eaten",
    'Coffee': "I'm having coffee", 'Driving': "I'm driving", 'Work break': "I'm on a break", 'Alcohol': "I'm drinking",
    'Social': "I'm around people who vape", 'Scrolling': "I'm scrolling my phone", 'Bedtime': "I'm getting ready for bed",
    'Autopilot': 'I reach for it without thinking'
  };
  const IDEAS = {
    'Waking up': 'leave the vape in another room and drink a full glass of water first',
    'Stress': 'step away and take 5 slow breaths before I decide',
    'Boredom': 'start the 5-minute SOS timer and keep my hands busy',
    'After eating': 'get up from the table and brush my teeth or chew gum',
    'Coffee': 'keep the vape out of reach until the cup is finished',
    'Driving': 'keep the vape in the trunk and put on a podcast',
    'Work break': 'take a short walk instead of a vape break',
    'Alcohol': 'hold my drink in my vape hand and tell a friend my plan',
    'Social': "tell people I'm cutting down and step away for 5 minutes",
    'Scrolling': 'put the phone down and stand up for a minute',
    'Bedtime': 'charge the vape outside the bedroom',
    'Autopilot': 'keep the vape in a bag, not my pocket, so every puff is a choice'
  };
  const REASON_IDEAS = ['My health', 'Save money', 'My family', 'Breathe easier', 'Not being controlled by it', 'Better sleep', 'Set an example', 'Feel proud of myself'];
  const MILESTONES = [
    [24, '1 day', 'One full day without nicotine. Levels in your blood are already dropping fast.'],
    [72, '3 days', 'Nicotine itself is out of your system. Withdrawal often peaks around now — it gets easier from here.'],
    [168, '1 week', 'Cravings usually start coming less often.'],
    [336, '2 weeks', 'Sleep, focus and mood are often settling down.'],
    [720, '1 month', 'Most physical withdrawal has usually faded by now.'],
    [2160, '3 months', 'Studies suggest brain nicotine receptors return to normal levels by about 6–12 weeks.'],
    [8760, '1 year', 'A full year nicotine-free.']
  ];
  const LEARN = [
    { t: 'Cutting down works — if it ends in a quit day',
      b: 'A Cochrane review of reduction-to-quit trials found that cutting down first worked about as well as stopping all at once (moderate-certainty evidence). The taper is the runway, not the destination: it has to land on a real quit date.',
      app: 'your step-down schedule always ends at 0 on a quit date.',
      src: [['Cochrane review CD013183', 'https://doi.org/10.1002/14651858.CD013183.pub2']] },
    { t: 'Space it out on a schedule',
      b: '“Scheduled reduction” means spreading use evenly across the day instead of whenever. It did best of four approaches in a 1995 trial, and a 2023 trial of 916 people found scheduled reduction plus nicotine patches beat quitting cold turkey early on. Other trials found no extra benefit, so treat it as a helpful habit, not magic.',
      app: 'the pace line on Today shows when your next puff fits your schedule.',
      src: [['Cinciripini et al. 1995', 'https://quittingschedule.mdanderson.org/Pdf/Smoking_1995.pdf'], ['JMIR Formative Research 2023', 'https://formative.jmir.org/2023/1/e39487']] },
    { t: 'Cravings are waves — they pass',
      b: 'A single craving usually eases within a few minutes (most quit programs say 3–5; some sources say up to 15–20). Delaying 5–10 minutes, slow breathing, water and switching activity all help. “Urge surfing”, a mindfulness technique from psychologist Alan Marlatt, means watching the craving rise and fall without acting on it.',
      app: 'SOS gives you a 3, 5 or 10-minute timer with paced breathing.',
      src: [['Smokefree.gov: managing cravings', 'https://smokefree.gov/challenges-when-quitting/cravings-triggers/how-manage-cravings']] },
    { t: 'Decide your if-then moves in advance',
      b: 'A meta-analysis of 12 studies found that people who wrote “If [situation], then I will [action]” plans for their high-risk moments quit more often (10.7% vs 4.9%; odds ratio 1.70).',
      app: 'tag your triggers, then make if-then plans for the top ones.',
      src: [['McWilliams et al. 2019, Health Psychology', 'https://eprints.whiterose.ac.uk/154864/']] },
    { t: 'Put something on the line',
      b: 'A 2025 Cochrane review found financial incentives raise long-term quit rates (high-certainty evidence). People who put their own money into a deposit they could win back did as well as or better than people in reward-only programs.',
      app: 'a reward you are saving toward, plus an optional promise to your partner if you go over.',
      src: [['Cochrane review CD004307', 'https://doi.org/10.1002/14651858.CD004307.pub7']] },
    { t: "Don't do it alone",
      b: 'Text-message programs may help people quit vaping (Cochrane, low-certainty evidence, mostly young adults). Quitlines give free coaching, and many states hand out free patches or gum. Telling someone and checking in every day adds accountability.',
      app: 'send your daily report to your accountability partner.',
      src: [['Cochrane review: quitting vaping', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12645533/']] },
    { t: 'Ask about medication',
      b: 'For cigarettes, varenicline and combination nicotine replacement (a patch plus gum or lozenges) are among the most effective quit aids, and early trials suggest varenicline helps vapers too. The Cochrane cut-down review found reduction worked best alongside medication. Patches, gum and lozenges are sold over the counter; ask a pharmacist or doctor what fits you.',
      app: '',
      src: [['Cochrane review: quitting vaping', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12645533/']] },
    { t: 'A slip is information, not failure',
      b: 'One puff after quit day does not erase your progress. The danger is the “I blew it, so who cares” spiral. Log it, tag the trigger, add an if-then plan for it, and go straight back to the plan.',
      app: 'slips are logged honestly without resetting your plan.',
      src: [] }
  ];

  /* ---------- state ---------- */
  const DEFAULTS = {
    v: 1, setupDone: false, phase: 'plan', measureStart: null,
    baseline: 0, price: 24.99, tax: 7, perWeek: 2,
    plans: [],
    wake: '07:00', sleep: '23:00', resetHour: 4,
    reasons: [], pledge: '', stakes: '',
    partnerName: '', partnerPhone: '',
    rewardName: '', rewardCost: 0,
    ifThen: [], puffs: [], tags: {}, wins: [], checkins: {}, stakesSeen: {},
    installDismissed: false
  };
  const fresh = () => JSON.parse(JSON.stringify(DEFAULTS));
  function normalize(o) {
    const s = Object.assign(fresh(), o || {});
    ['plans', 'reasons', 'ifThen', 'puffs', 'wins'].forEach(k => { if (!Array.isArray(s[k])) s[k] = []; });
    ['tags', 'checkins', 'stakesSeen'].forEach(k => { if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {}; });
    s.puffs = s.puffs.filter(t => typeof t === 'number' && isFinite(t)).sort((a, b) => a - b);
    s.plans = s.plans.filter(p => p && p.start).sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : 0));
    s.resetHour = clamp(Math.round(num(s.resetHour, 4)), 0, 6);
    return s;
  }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { /* fall through */ }
    return fresh();
  }
  let S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save. Is storage full?'); }
  }

  /* ---------- dates ---------- */
  const keyOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayKey = ts => keyOf(new Date(ts - (S.resetHour || 0) * 36e5));
  const today = () => dayKey(Date.now());
  function parseKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(k, n) { const d = parseKey(k); d.setDate(d.getDate() + n); return keyOf(d); }
  const daysBetween = (a, b) => Math.round((parseKey(b) - parseKey(a)) / DAY);
  function dayStartTs(k) { const d = parseKey(k); d.setHours(S.resetHour || 0, 0, 0, 0); return d.getTime(); }
  const fmtDate = (k, o = { month: 'short', day: 'numeric' }) => parseKey(k).toLocaleDateString(undefined, o);
  const fmtDay = k => fmtDate(k, { weekday: 'short', month: 'short', day: 'numeric' });
  function fmtRange(a, b) {
    if (a === b) return fmtDate(a);
    const A = parseKey(a), B = parseKey(b);
    return A.getMonth() === B.getMonth() ? `${fmtDate(a)}–${B.getDate()}` : `${fmtDate(a)} – ${fmtDate(b)}`;
  }
  const fmtTime = ts => new Date(ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function ago(ts) {
    const m = Math.floor((Date.now() - ts) / 6e4);
    if (m < 1) return 'just now';
    if (m < 60) return `${m} min ago`;
    const h = Math.floor(m / 60);
    return `${h} h ${m % 60} min ago`;
  }

  /* ---------- puff counts ---------- */
  let _counts = null;
  const dirty = () => { _counts = null; };
  function counts() {
    if (_counts) return _counts;
    const m = {};
    for (const t of S.puffs) { const k = dayKey(t); m[k] = (m[k] || 0) + 1; }
    return (_counts = m);
  }
  const countOn = k => counts()[k] || 0;
  const lastPuff = () => (S.puffs.length ? S.puffs[S.puffs.length - 1] : null);
  function trackStart() {
    const c = [];
    if (S.measureStart) c.push(S.measureStart);
    if (S.plans[0]) c.push(S.plans[0].start);
    if (S.puffs.length) c.push(dayKey(S.puffs[0]));
    return c.length ? c.sort()[0] : today();
  }

  /* ---------- the step-down schedule ---------- */
  const _sc = new Map();
  function sched(p) {
    const key = JSON.stringify([p.start, p.level, p.mode, p.quitDate, p.every, p.amount, p.percent, p.holds]);
    let r = _sc.get(key);
    if (!r) { if (_sc.size > 300) _sc.clear(); r = buildSchedule(p); _sc.set(key, r); }
    return r;
  }
  function buildSchedule(p) {
    const n = Math.max(1, Math.round(num(p.every, 7)));
    const B = Math.max(1, Math.round(num(p.level, 1)));
    const levels = [], lens = [];
    if (p.mode === 'date') {
      const total = Math.max(1, daysBetween(p.start, p.quitDate || addDays(p.start, 28)));
      const want = Math.ceil(total / n);
      const N = Math.max(1, Math.min(want, B - 1));
      for (let k = 0; k < N; k++) {
        levels.push(Math.max(1, Math.round(B * (N - k) / (N + 1))));
        if (N === want) lens.push(k < N - 1 ? n : total - n * (N - 1));
        else lens.push(Math.floor((k + 1) * total / N) - Math.floor(k * total / N));
      }
    } else if (p.mode === 'amount') {
      const X = Math.max(1, Math.round(num(p.amount, 10)));
      for (let k = 0; k < 500; k++) { const L = B - X * (k + 1); if (L <= 0) break; levels.push(L); lens.push(n); }
    } else {
      const r = clamp(num(p.percent, 20) / 100, 0.01, 0.9);
      let prev = B;
      for (let k = 0; k < 500; k++) {
        const L = Math.min(prev - 1, Math.round(B * Math.pow(1 - r, k + 1)));
        if (L < 3) break;
        levels.push(L); lens.push(n); prev = L;
      }
    }
    const holds = Array.isArray(p.holds) ? p.holds : [];
    const segs = [];
    let at = 0;
    levels.forEach((L, k) => {
      const len = lens[k] + holds.filter(h => h === k).length * n;
      segs.push({ k, start: at, end: at + len, limit: L });
      at += len;
    });
    return { segs, quitIdx: at, n };
  }
  function planFor(k) { let p = null; for (const q of S.plans) if (q.start <= k) p = q; return p; }
  const currentPlan = () => S.plans[S.plans.length - 1] || null;
  const quitKey = p => addDays(p.start, sched(p).quitIdx);
  function limitFor(k) {
    const p = planFor(k);
    if (!p) return null;
    const sc = sched(p), i = daysBetween(p.start, k);
    if (i >= sc.quitIdx) return 0;
    const seg = sc.segs.find(s => i >= s.start && i < s.end);
    return seg ? seg.limit : p.level;
  }
  function stepInfo(k) {
    const p = planFor(k);
    if (!p) return null;
    const sc = sched(p), i = daysBetween(p.start, k);
    if (i >= sc.quitIdx) return { p, sc, i, quit: true, idx: sc.segs.length };
    const idx = sc.segs.findIndex(s => i >= s.start && i < s.end);
    const seg = sc.segs[idx], next = sc.segs[idx + 1];
    return { p, sc, i, idx, seg, quit: false, daysLeft: seg.end - i, nextLimit: next ? next.limit : 0, nextKey: addDays(p.start, seg.end) };
  }
  function newDraft(level) {
    level = Math.max(1, Math.round(num(level, 1)));
    return { mode: 'date', quitDate: addDays(today(), 28), every: 3, amount: Math.max(1, Math.round(level * 0.15)), percent: 20, level };
  }
  function planErrors(d) {
    if (!(num(d.level) >= 1)) return 'Enter how many puffs a day you are starting from.';
    if (d.mode === 'date' && (!d.quitDate || d.quitDate <= today())) return 'Pick a quit date after today.';
    if (d.mode === 'amount' && !(num(d.amount) >= 1)) return 'Drop at least 1 puff per step.';
    if (d.mode === 'percent' && !(num(d.percent) >= 1 && num(d.percent) <= 90)) return 'Use a percent between 1 and 90.';
    return '';
  }
  const draftToPlan = (d, start) => ({
    start, level: Math.round(num(d.level, 1)), mode: d.mode, quitDate: d.quitDate,
    every: Math.round(num(d.every, 7)), amount: Math.round(num(d.amount, 10)), percent: num(d.percent, 20), holds: []
  });
  function commitPlan(d) {
    const k = today();
    S.plans = S.plans.filter(p => p.start < k);
    S.plans.push(draftToPlan(d, k));
    save();
  }

  /* ---------- pacing (scheduled reduction) ---------- */
  function hm(s) { const [h, m] = String(s || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); }
  function wakeWindow() {
    const reset = (S.resetHour || 0) * 60;
    const w = (hm(S.wake) - reset + 1440) % 1440;
    let s = (hm(S.sleep) - reset + 1440) % 1440;
    if (s <= w) s += 1440;
    return { w, s };
  }
  function dayFrac() {
    const { w, s } = wakeWindow();
    const m = (Date.now() - dayStartTs(today())) / 6e4;
    return clamp((m - w) / (s - w), 0, 1);
  }
  function pace(L, c) {
    const { w, s } = wakeWindow();
    const buf = Math.max(2, Math.ceil(L * 0.05));
    const allowed = Math.min(L, Math.floor(L * dayFrac()) + buf);
    let next = null;
    if (c >= allowed && c < L) next = dayStartTs(today()) + (w + ((c + 1 - buf) / L) * (s - w)) * 6e4;
    return { allowed, next };
  }

  /* ---------- money + streaks ---------- */
  function costs() {
    const dev = num(S.price) * (1 + num(S.tax) / 100);
    const daily = dev * num(S.perWeek) / 7;
    return { dev, daily, weekly: daily * 7, yearly: daily * 365, perPuff: S.baseline > 0 ? daily / S.baseline : 0 };
  }
  function savings() {
    const c = costs(), first = S.plans[0] && S.plans[0].start, t = today();
    let avoided = 0, todayAv = 0;
    if (first && first <= t && S.baseline > 0) {
      for (let k = first; k < t; k = addDays(k, 1)) avoided += S.baseline - countOn(k);
      todayAv = Math.max(0, S.baseline * dayFrac() - countOn(t));
      avoided += todayAv;
    }
    const m = avoided * c.perPuff;
    return { avoided: Math.round(avoided), money: m, todayMoney: todayAv * c.perPuff, devices: c.dev > 0 ? m / c.dev : 0 };
  }
  function dayResults() {
    const out = [], first = S.plans[0] && S.plans[0].start, t = today();
    if (!first) return out;
    for (let k = first; k < t; k = addDays(k, 1)) { const L = limitFor(k), c = countOn(k); out.push({ k, L, c, ok: c <= L }); }
    return out;
  }
  function streaks() {
    const r = dayResults();
    let run = 0, best = 0;
    for (const d of r) { if (d.ok) { run++; best = Math.max(best, run); } else run = 0; }
    return { cur: run, best, ok: r.filter(d => d.ok).length, total: r.length };
  }
  const winsOn = k => S.wins.filter(t => dayKey(t) === k).length;

  /* ---------- small UI helpers ---------- */
  const C = 2 * Math.PI * 46;
  function ringSVG(pct, color, id) {
    return `<svg class="ring"${id ? ` id="${id}"` : ''} viewBox="0 0 100 100" aria-hidden="true"><circle class="track" cx="50" cy="50" r="46"/><circle class="prog" cx="50" cy="50" r="46" style="stroke:${color};stroke-dasharray:${(clamp(pct, 0, 1) * C).toFixed(1)} ${C.toFixed(1)};opacity:${pct > 0 ? 1 : 0}"/></svg>`;
  }
  const isStandalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isTyping = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName); };
  const modalOpen = () => $('#modal-root').classList.contains('open');
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._h);
    t._h = setTimeout(() => t.classList.remove('show'), 2400);
  }
  function smsLink(numStr, body) {
    const n = String(numStr || '').replace(/[^\d+]/g, '');
    return `sms:${n}${isIOS() ? '&' : '?'}body=${encodeURIComponent(body)}`;
  }
  function modal(html) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="backdrop" data-act="closeModal"></div><div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
    root.classList.add('open');
    return root;
  }
  function closeModal() { const r = $('#modal-root'); r.classList.remove('open'); r.innerHTML = ''; }
  function confirmModal(title, bodyHTML, okLabel, onOk, danger) {
    modal(`<h2>${esc(title)}</h2><div class="muted">${bodyHTML}</div>
      <div class="setup-nav"><button class="ghost" data-act="closeModal">Cancel</button><button class="primary${danger ? ' danger-btn' : ''}" id="cm-ok" ${danger ? 'style="background:var(--bad);color:#fff"' : ''}>${esc(okLabel)}</button></div>`);
    $('#cm-ok').onclick = () => { closeModal(); onOk(); };
  }
  function numberModal(title, sub, def, onOk) {
    modal(`<h2>${esc(title)}</h2><p class="muted small">${sub}</p>
      <input id="nm" type="number" inputmode="numeric" min="0" value="${def}">
      <div class="setup-nav"><button class="ghost" data-act="closeModal">Cancel</button><button class="primary" id="nm-ok">Save</button></div>`);
    const inp = $('#nm');
    setTimeout(() => { inp.focus(); inp.select(); }, 60);
    const go = () => { const v = Math.round(num(inp.value, -1)); if (v < 0) return toast('Enter a number'); closeModal(); onOk(v); };
    $('#nm-ok').onclick = go;
    inp.onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  /* ---------- UI state ---------- */
  let view = 'today';
  let setupStep = 0;
  let setupMeasure = false;
  let draft = null;
  let draftFromBaseline = false;
  let tagUntil = 0;
  let tagMsg = null;
  let sos = null;
  let installEvt = null;
  let lastTap = 0;

  /* ---------- shared fragments ---------- */
  function tagChipsHTML() {
    if (tagMsg && Date.now() < tagMsg.until) {
      const plan = S.ifThen.find(x => x.trigger === tagMsg.t);
      return `<div class="card tagcard"><div class="top"><div class="lbl">Trigger: ${esc(tagMsg.t)}</div><button class="x" data-act="tagMsgClose" aria-label="Close">✕</button></div>
        ${plan ? `<p><b class="okc">Your plan:</b> If ${esc(plan.when)}, then I will ${esc(plan.action)}.</p>`
          : `<p class="small">Make an if-then plan for this moment so next time you already know what to do.</p><button class="ghost sm" data-act="addIfThen" data-t="${esc(tagMsg.t)}">Make a plan for “${esc(tagMsg.t)}”</button>`}</div>`;
    }
    if (Date.now() >= tagUntil) return '';
    return `<div class="card tagcard"><div class="top"><div class="lbl">What triggered that?</div><button class="x" data-act="tagClose" aria-label="Skip">✕</button></div>
      <div class="chips">${TRIGGERS.map(t => `<button class="chip" data-act="tag" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
  }
  function whyCard() {
    const r = S.reasons.filter(x => x && String(x).trim());
    if (!r.length && !S.pledge) return '';
    return `<div class="card"><div class="lbl">Why I'm quitting</div>${r.length ? `<ul class="reasons">${r.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${S.pledge ? `<div class="pledge">${esc(S.pledge)}</div>` : ''}</div>`;
  }
  function checkinCard(k) {
    const ci = S.checkins[k] || {};
    const moods = ['😫', '😟', '😐', '🙂', '😄'];
    const crave = ['None', 'Mild', 'Some', 'Strong', 'Intense'];
    return `<div class="card"><div class="lbl">Daily check-in${ci.mood && ci.crave ? ' ✓' : ''}</div>
      <div class="ci-row"><span>Mood</span><div class="ci">${moods.map((e, i) => `<button class="${ci.mood === i + 1 ? 'on' : ''}" data-act="ci" data-f="mood" data-v="${i + 1}" aria-label="Mood ${i + 1}">${e}</button>`).join('')}</div></div>
      <div class="ci-row"><span>Cravings</span><div class="ci words">${crave.map((e, i) => `<button class="${ci.crave === i + 1 ? 'on' : ''}" data-act="ci" data-f="crave" data-v="${i + 1}">${e}</button>`).join('')}</div></div></div>`;
  }
  function installBanner() {
    if (isStandalone() || S.installDismissed) return '';
    return `<div class="banner"><span>📲</span><span class="grow">Add PuffDown to your home screen so it works offline and your data stays safe.</span><button class="link" data-act="installHelp">How</button><button class="x" data-act="dismissInstall" aria-label="Dismiss">✕</button></div>`;
  }
  function installCardHTML() {
    if (installEvt) return `<p class="muted small">Installing makes PuffDown open like an app and work offline.</p><button class="primary block" data-act="install">Install app</button>`;
    if (isIOS()) return `<p class="muted small">On iPhone, apps on the home screen work offline and iOS will not clear their data.</p><ol class="small"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (square with an arrow).</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Open PuffDown from the new icon from now on.</li></ol>`;
    return `<p class="muted small">Installing makes PuffDown open like an app and work offline.</p><ol class="small"><li>Open the browser menu (⋮).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li></ol>`;
  }

  /* ---------- Today ---------- */
  function tapButton(c, L, color, label) {
    const pct = L ? c / L : 0;
    return `<div class="tapwrap"><button class="tap${L && c > L ? ' over' : ''}" data-act="puff" aria-label="Log one puff">
      ${ringSVG(L ? (c > L ? 1 : pct) : 0, color)}
      <span class="tap-inner"><span class="big">${c}</span><span class="of">${label}</span><span class="hint">Tap each puff</span></span></button></div>
      <div class="row-btns"><button class="ghost sm" data-act="undo">↶ Undo</button><button class="ghost sm" data-act="addSeveral">+ Add several</button></div>`;
  }
  function todayHTML() {
    const k = today();
    if (S.phase === 'measure') return measureHTML(k);
    const L = limitFor(k);
    if (L == null) return `<div class="empty"><h2>No plan yet</h2><p class="muted">Build your step-down plan to get a daily limit.</p><button class="primary" data-act="editPlan">Build my plan</button></div>`;
    if (L === 0) return quitHTML(k);
    const c = countOn(k), info = stepInfo(k), p = pace(L, c);
    const pct = c / L, over = c > L;
    const color = over ? 'var(--bad)' : pct >= 0.85 ? 'var(--warn)' : 'var(--accent)';
    const q = quitKey(info.p), toQuit = daysBetween(k, q);
    const dayNo = daysBetween(S.plans[0].start, k) + 1;
    const lp = lastPuff();
    const lastLine = lp && dayKey(lp) === k ? `<span class="sub">Last puff ${ago(lp)}</span>` : '';
    let paceLine, cls;
    if (over) { cls = 'bad'; paceLine = `Over today's limit by <b>${c - L}</b>. Keep logging honestly — every puff you skip still counts.${S.stakes ? `<span class="sub">Your promise: ${esc(S.stakes)}</span>` : ''}`; }
    else if (c === L) { cls = 'warn'; paceLine = `That's today's limit. Cravings from here? Tap <b>SOS</b> and outlast them.`; }
    else if (c < p.allowed) { cls = 'ok'; paceLine = `<b>${L - c}</b> left today · on pace`; }
    else { cls = 'warn'; paceLine = `<b>${L - c}</b> left today · ahead of pace<span class="sub">Next puff fits your schedule at <b>${fmtTime(p.next)}</b></span>`; }

    const sv = savings(), st = streaks();
    const y = addDays(k, -1), Ly = limitFor(y);
    let yCard = '';
    if (Ly != null) {
      const cy = countOn(y), ok = cy <= Ly;
      yCard = `<div class="card"><div class="lbl">Yesterday</div><div class="steprow"><div><b class="${ok ? 'okc' : 'badc'}">${cy}</b> of ${Ly} puffs</div><div>${ok ? '✅ Under limit' : '❌ Over limit'}</div></div>
        ${!ok && S.stakes && !S.stakesSeen[y] ? `<p class="small">You promised: <b>${esc(S.stakes)}</b>. Keep your word, then let it go — today is a fresh start.</p><button class="ghost sm" data-act="stakesDone" data-k="${y}">Done</button>` : ''}</div>`;
    }
    return `${installBanner()}
      <div class="hdr"><div><div class="eyebrow">Day ${dayNo} · Step ${info.idx + 1} of ${info.sc.segs.length}</div><h1>Today</h1></div><span class="chip-s accent">${toQuit === 1 ? 'Quit day tomorrow' : `${toQuit} days to quit`}</span></div>
      ${tapButton(c, L, color, `of ${L} puffs today`)}
      <div class="pace ${cls}">${paceLine}${lastLine}</div>
      ${tagChipsHTML()}
      <div class="tiles3">
        <div class="tile"><div class="tv">${money(Math.max(0, sv.money))}</div><div class="tl">saved so far</div></div>
        <div class="tile"><div class="tv">${st.cur}</div><div class="tl">day streak under limit</div></div>
        <div class="tile"><div class="tv">${winsOn(k)}</div><div class="tl">cravings beaten today</div></div>
      </div>
      <button class="sosbtn" data-act="goSOS">🌊 Craving? Ride it out with SOS</button>
      <div class="card"><div class="lbl">This step</div>
        <div class="steprow"><div><b>${L}</b> puffs/day</div><div class="muted">${info.daysLeft === 1 ? 'last day of this step' : `${info.daysLeft} days left`}</div></div>
        <div class="nextline">Next: ${info.nextLimit > 0 ? `<b>${info.nextLimit}</b>/day from ${fmtDay(info.nextKey)}` : `<b class="okc">Quit day 🎉</b> ${fmtDay(q)}`}</div></div>
      ${yCard}
      ${checkinCard(k)}
      ${whyCard()}`;
  }
  function measureHTML(k) {
    const start = S.measureStart || k;
    const dayNo = daysBetween(start, k) + 1;
    const c = countOn(k);
    const done = [];
    for (let d = start; d < k; d = addDays(d, 1)) done.push({ d, c: countOn(d) });
    const avg = done.length ? Math.round(done.reduce((a, b) => a + b.c, 0) / done.length) : 0;
    return `${installBanner()}
      <div class="hdr"><div><div class="eyebrow">Finding your baseline</div><h1>Day ${dayNo}${dayNo <= 3 ? ' of 3' : ''}</h1></div><span class="chip-s">No limit yet</span></div>
      ${tapButton(c, 0, 'var(--accent)', 'puffs today')}
      <div class="pace">Vape like you normally would and tap <b>every</b> puff. We need your real number to build a plan you can actually follow.</div>
      ${tagChipsHTML()}
      ${done.length ? `<div class="card"><div class="lbl">Baseline so far</div><ul class="pv-list">${done.map(x => `<li><span>${fmtDay(x.d)}</span><b>${x.c} puffs</b></li>`).join('')}</ul><p>Average: <b>${avg}</b> puffs/day</p></div>` : ''}
      ${done.length >= 3 && avg > 0 ? `<button class="primary block" data-act="buildFromBaseline">Build my plan from ${avg} puffs/day</button>`
        : done.length >= 1 && avg > 0 ? `<button class="ghost block" data-act="buildFromBaseline">Build my plan now (${plural(done.length, 'day')} of data)</button>`
        : `<p class="muted small center">Your plan unlocks after your first full day of counting.</p>`}
      <button class="sosbtn" data-act="goSOS">🌊 Craving? Try SOS anyway</button>
      ${whyCard()}`;
  }
  function quitHTML(k) {
    const p = currentPlan(), q = quitKey(p), qs = dayStartTs(q), lp = lastPuff();
    const since = lp != null && lp > qs - DAY ? lp : qs;
    const ms = Math.max(0, Date.now() - since), hrs = ms / 36e5;
    const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    const sv = savings();
    const ni = MILESTONES.findIndex(x => hrs < x[0]);
    const prevH = ni > 0 ? MILESTONES[ni - 1][0] : 0;
    let recent = 0;
    for (let i = 0; i < 3; i++) recent += countOn(addDays(k, -i));
    return `${installBanner()}
      <div class="hdr"><div><div class="eyebrow">Quit day was ${fmtDate(q)}</div><h1>Nicotine-free</h1></div><span class="chip-s accent">🎉 Quit mode</span></div>
      <div class="card center"><div class="freebig">${d}<small>d</small> ${h}<small>h</small> ${m}<small>m</small></div><div class="muted">since your last puff</div>
        ${ni >= 0 ? `<div class="bar" style="margin-top:14px"><i style="width:${(((hrs - prevH) / (MILESTONES[ni][0] - prevH)) * 100).toFixed(1)}%"></i></div><div class="small muted" style="margin-top:6px">Next milestone: <b>${MILESTONES[ni][1]}</b></div>` : ''}</div>
      ${tagChipsHTML()}
      <div class="tiles3">
        <div class="tile"><div class="tv">${money(Math.max(0, sv.money))}</div><div class="tl">saved so far</div></div>
        <div class="tile"><div class="tv">${S.wins.length}</div><div class="tl">cravings beaten</div></div>
        <div class="tile"><div class="tv">${countOn(k)}</div><div class="tl">slips today</div></div>
      </div>
      <button class="sosbtn" data-act="goSOS">🌊 Craving? Ride it out with SOS</button>
      ${recent > 15 ? `<div class="card"><div class="lbl">Back to a taper?</div><p class="small">You've logged ${recent} puffs in the last 3 days. No shame — a short new step-down plan can get you back to zero.</p><button class="ghost sm" data-act="editPlan">Start a short taper</button></div>` : ''}
      ${checkinCard(k)}
      <div class="card"><div class="lbl">Milestones</div>${MILESTONES.map(([hh, t, txt]) => `<div class="ms ${hrs >= hh ? 'done' : ''}"><span class="ic">${hrs >= hh ? '✓' : ''}</span><div><b>${t}</b>${esc(txt)}${hh === 8760 ? ` About ${money(costs().yearly)} kept in your pocket.` : ''}</div></div>`).join('')}</div>
      <div class="card"><div class="lbl">Normal withdrawal</div><p class="small">Irritability, restlessness, trouble focusing, poor sleep and a bigger appetite are common in the first few weeks and fade with time. They mean your brain is recalibrating.</p></div>
      ${whyCard()}
      <button class="ghost block" data-act="slip">Log a slip</button>`;
  }

  /* ---------- Plan ---------- */
  function stairSVG(p, withActual) {
    const sc = sched(p);
    const W = 340, H = 160, pl = 30, pb = 22, pt = 12, pr = 8;
    const total = Math.max(sc.quitIdx + Math.max(2, Math.round(sc.quitIdx * 0.08)), 7);
    const ti = daysBetween(p.start, today());
    let maxY = p.level;
    const acts = [];
    if (withActual) {
      for (let i = 0; i <= Math.min(ti, total - 1); i++) {
        const k = addDays(p.start, i), c = countOn(k);
        acts.push({ i, c, L: limitFor(k) });
        if (c > maxY) maxY = c;
      }
    }
    maxY = Math.max(1, maxY) * 1.08;
    const x = i => pl + (i / total) * (W - pl - pr);
    const y = v => pt + (1 - v / maxY) * (H - pt - pb);
    const f = v => v.toFixed(1);
    let d = sc.segs.length ? `M${f(x(0))},${f(y(sc.segs[0].limit))}` : `M${f(x(0))},${f(y(0))}`;
    sc.segs.forEach(s => { d += ` L${f(x(s.start))},${f(y(s.limit))} L${f(x(s.end))},${f(y(s.limit))}`; });
    d += ` L${f(x(sc.quitIdx))},${f(y(0))} L${f(x(total))},${f(y(0))}`;
    const area = `${d} L${f(x(0))},${f(y(0))} Z`;
    const slot = (W - pl - pr) / total, bw = Math.max(1.5, slot * 0.62);
    let bars = '';
    acts.forEach(a => {
      if (!a.c) return;
      const cls = a.L == null ? 'b-n' : a.c <= a.L ? 'b-ok' : 'b-bad';
      bars += `<rect class="${cls}${a.i === ti ? ' b-today' : ''}" x="${f(x(a.i) + (slot - bw) / 2)}" y="${f(y(a.c))}" width="${f(bw)}" height="${f(y(0) - y(a.c))}" rx="1"/>`;
    });
    const top = Math.round(maxY / 1.08);
    const qx = x(sc.quitIdx);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Step-down schedule">
      <line class="base" x1="${pl}" x2="${W - pr}" y1="${f(y(0))}" y2="${f(y(0))}"/>
      <path class="stair-area" d="${area}"/>${bars}<path class="stair" d="${d}"/>
      ${withActual && ti >= 0 && ti < total ? `<line class="todayline" x1="${f(x(ti + 0.5))}" x2="${f(x(ti + 0.5))}" y1="${pt}" y2="${f(y(0))}"/>` : ''}
      <text class="ax" x="${pl - 5}" y="${f(y(top) + 3)}" text-anchor="end">${top}</text>
      <text class="ax" x="${pl - 5}" y="${f(y(0) + 3)}" text-anchor="end">0</text>
      <text class="ax" x="${pl}" y="${H - 5}">${esc(fmtDate(p.start))}</text>
      <text class="ax" x="${f(Math.min(qx, W - pr - 20))}" y="${H - 5}" text-anchor="${qx > W - 60 ? 'end' : 'middle'}">Quit ${esc(fmtDate(quitKey(p)))}</text>
    </svg>`;
  }
  function planHTML() {
    const k = today();
    if (S.phase === 'measure') {
      return `<div class="hdr"><div><div class="eyebrow">Plan</div><h1>Measuring first</h1></div></div>
        <div class="card"><p>You're counting your normal puffs for a few days. Once you have at least one full day, you can build your step-down plan from your real average on the Today screen.</p></div>`;
    }
    const p = currentPlan();
    if (!p) return `<div class="empty"><h2>No plan yet</h2><button class="primary" data-act="editPlan">Build my plan</button></div>`;
    const sc = sched(p), q = quitKey(p), i = daysBetween(p.start, k), toQuit = daysBetween(k, q);
    const curIdx = sc.segs.findIndex(s => i >= s.start && i < s.end);
    const rows = sc.segs.map((s, j) => {
      const from = addDays(p.start, s.start), to = addDays(p.start, s.end - 1);
      const status = i >= s.end ? 'done' : j === curIdx ? 'now' : 'next';
      let res = '';
      if (status !== 'next') {
        let under = 0, n = 0, sum = 0;
        for (let dd = s.start; dd <= Math.min(s.end - 1, i - 1); dd++) { const c = countOn(addDays(p.start, dd)); n++; sum += c; if (c <= s.limit) under++; }
        res = n ? `${under}/${n} days under · avg ${Math.round(sum / n)}` : 'starts today';
      } else res = plural(s.end - s.start, 'day');
      return `<li class="${status}"><span class="sl">${s.limit}</span><span>${fmtRange(from, to)}${status === 'now' ? ' · <b>now</b>' : ''}</span><span class="sr">${res}</span></li>`;
    }).join('');
    const holds = (p.holds || []).length;
    const modeTxt = p.mode === 'date' ? `evenly down to your quit date, cutting every ${plural(p.every, 'day')}`
      : p.mode === 'amount' ? `down by ${p.amount} puffs every ${plural(p.every, 'day')}`
        : `down by ${p.percent}% every ${plural(p.every, 'day')}`;
    return `<div class="hdr"><div><div class="eyebrow">Quit date</div><h1>${esc(fmtDay(q))}</h1></div><span class="chip-s accent">${toQuit > 0 ? `${toQuit} days to go` : 'Reached 🎉'}</span></div>
      <div class="card">${stairSVG(p, true)}
        <div class="legend"><span><i style="background:var(--accent)"></i>Under limit</span><span><i style="background:var(--bad)"></i>Over limit</span><span><i style="background:transparent;border:2px solid var(--accent);height:3px;border-width:2px 0 0;border-radius:0"></i>Daily limit</span></div></div>
      ${curIdx >= 0 ? `<div class="row-btns"><button class="ghost" data-act="hold">⏸ Hold this step</button><button class="ghost" data-act="editPlan">✎ Change plan</button></div>`
        : `<div class="row-btns"><button class="ghost" data-act="editPlan">Start a new taper</button></div>`}
      ${holds ? `<p class="muted small center">You've held ${plural(holds, 'step')} — your quit date moved back ${plural(holds * sc.n, 'day')}.</p>` : ''}
      <div class="card"><div class="lbl">Steps · started at ${p.level}/day</div><ul class="steps">${rows}
        <li class="quit ${i >= sc.quitIdx ? 'now' : ''}"><span class="sl">0</span><span>${fmtDate(q)} onward</span><span class="sr">Quit day 🎉</span></li></ul></div>
      <div class="card"><div class="lbl">How this works</div><p class="small">Your limit steps ${modeTxt}. Stay at or under the limit each day. If a step feels truly impossible, <b>hold</b> it once rather than giving up — the quit date moves, but it never goes away.</p>
        <p class="small muted">Studies of cutting down to quit find it works about as well as stopping all at once, as long as it ends on a firm quit day. Pairing it with nicotine replacement or medication makes it work better.</p></div>`;
  }
  function planEditorHTML(d) {
    const ev = [1, 2, 3, 4, 5, 7, 10, 14];
    const evLabel = n => n === 1 ? 'Every day' : n === 7 ? 'Every week' : n === 14 ? 'Every 2 weeks' : `Every ${n} days`;
    return `<label class="fld"><span>Starting from (puffs per day)</span><input type="number" inputmode="numeric" min="1" data-plan="level" value="${esc(d.level)}"></label>
      <div class="seg">${[['date', 'Pick quit date'], ['amount', 'Drop by puffs'], ['percent', 'Drop by %']].map(([m, l]) => `<button class="${d.mode === m ? 'on' : ''}" data-act="planMode" data-m="${m}">${l}</button>`).join('')}</div>
      ${d.mode === 'date' ? `<label class="fld"><span>Quit date</span><input type="date" data-plan="quitDate" min="${addDays(today(), 1)}" value="${esc(d.quitDate)}"></label>` : ''}
      ${d.mode === 'amount' ? `<label class="fld"><span>Puffs to drop each step</span><input type="number" inputmode="numeric" min="1" data-plan="amount" value="${esc(d.amount)}"></label>` : ''}
      ${d.mode === 'percent' ? `<label class="fld"><span>Percent to drop each step (gets gentler near the end)</span><input type="number" inputmode="numeric" min="1" max="90" data-plan="percent" value="${esc(d.percent)}"></label>` : ''}
      <label class="fld"><span>How often the limit drops</span><select data-plan="every">${ev.map(n => `<option value="${n}" ${+d.every === n ? 'selected' : ''}>${evLabel(n)}</option>`).join('')}</select></label>
      <div class="preview" id="pe-preview">${planPreviewHTML(d)}</div>`;
  }
  function planPreviewHTML(d) {
    const err = planErrors(d);
    if (err) return `<p class="warnmsg">${err}</p>`;
    const p = draftToPlan(d, today()), sc = sched(p), q = quitKey(p);
    const list = sc.segs.slice(0, 6).map(s => `<li><span>${fmtDay(addDays(p.start, s.start))}</span><b>${s.limit}/day</b></li>`).join('')
      + (sc.segs.length > 6 ? `<li class="muted"><span>… ${plural(sc.segs.length - 6, 'more step')}</span><span></span></li>` : '')
      + `<li class="quitli"><span>${fmtDay(q)}</span><b>Quit day 🎉</b></li>`;
    const warns = [];
    if (!sc.segs.length) warns.push('This plan means quitting today — cold turkey.');
    else if (sc.segs[0].limit < p.level * 0.6) warns.push('Big first cut. Doable, but expect a rough few days.');
    if (sc.quitIdx > 90) warns.push("That's a long runway. Steady plans that land within a couple of months tend to keep their momentum.");
    return `<div class="pv-sum"><b>${plural(sc.segs.length, 'step')}</b> · quit in <b>${plural(sc.quitIdx, 'day')}</b></div>${stairSVG(p, false)}<ul class="pv-list">${list}</ul>${warns.map(w => `<p class="warnmsg">${w}</p>`).join('')}`;
  }
  function openPlanEditor(level, fromBaseline) {
    draft = newDraft(level);
    const cur = currentPlan();
    if (cur && !fromBaseline) {
      Object.assign(draft, { mode: cur.mode, every: cur.every, amount: cur.amount, percent: cur.percent });
      const q = quitKey(cur);
      if (q > today()) draft.quitDate = q;
    }
    draftFromBaseline = !!fromBaseline;
    modal(`<h2>${fromBaseline ? 'Build your plan' : 'Change your plan'}</h2>
      <p class="muted small">${fromBaseline ? `Your baseline is <b>${level}</b> puffs a day.` : 'The new plan starts today. Past days keep the limits they had.'}</p>
      <div id="pe-wrap">${planEditorHTML(draft)}</div>
      <div class="setup-nav"><button class="ghost" data-act="closeModal">Cancel</button><button class="primary" data-act="savePlan">Save plan</button></div>`);
  }

  /* ---------- SOS ---------- */
  function sosHTML() {
    const running = sos && !sos.done;
    const reasons = S.reasons.filter(x => x && String(x).trim());
    const partner = S.partnerPhone ? `<a class="ghost block center" style="text-decoration:none;margin-top:8px" href="${esc(smsLink(S.partnerPhone, "I'm fighting a craving right now. Can you text or call me for a few minutes?"))}">💬 Text ${esc(S.partnerName || 'my partner')} for backup</a>` : '';
    return `<div class="hdr"><div><div class="eyebrow">Craving SOS</div><h1>Ride the wave</h1></div><span class="chip-s">${S.wins.length} beaten</span></div>
      <p class="muted">A craving builds, peaks and fades — usually within minutes. You don't have to win an argument with it. Just outlast it.</p>
      <div class="sos-wrap">${ringSVG(running ? 1 : 0, 'var(--accent)', 'sos-ring')}
        <div class="breath" id="breath"><div class="breath-circle"></div><div class="breath-txt"><div id="breath-txt">${running ? 'Breathe in' : sos && sos.done ? 'You made it' : 'Pick a timer'}</div><div class="sos-time" id="sos-time">${running ? '' : 'Breathe with the circle'}</div></div></div></div>
      ${sos && sos.done ? `<div class="card center"><h2>Time's up. Did the craving pass?</h2><div class="row-btns"><button class="primary" data-act="sosWin">Yes — log the win</button><button class="ghost" data-act="sosStart" data-m="5">Still there, 5 more</button></div></div>`
        : running ? `<div class="row-btns"><button class="ghost" data-act="sosStop">Stop</button><button class="primary" data-act="sosWin">It passed — I won</button></div>`
          : `<div class="row-btns">${[3, 5, 10].map(m => `<button class="${m === 5 ? 'primary' : 'ghost'}" data-act="sosStart" data-m="${m}">${m} min</button>`).join('')}</div>
             <div class="center"><button class="ghost sm" data-act="sosWin">I already beat one — log it</button></div>`}
      <div class="card"><div class="lbl">The 4 D's</div><div class="dees">
        <div><b>Delay</b>Wait out the timer before you decide anything.</div>
        <div><b>Deep breathe</b>In 4, hold 4, out 4, hold 4.</div>
        <div><b>Drink water</b>A full glass, slowly. Cold is better.</div>
        <div><b>Do something else</b>Move, change rooms, use your hands.</div></div></div>
      ${reasons.length || S.pledge ? whyCard() : ''}
      ${S.ifThen.length ? `<div class="card"><div class="lbl">Your if-then plans</div>${S.ifThen.map(x => `<div class="it"><div><b>If</b> ${esc(x.when)}, <b>then</b> I will ${esc(x.action)}.</div></div>`).join('')}</div>` : ''}
      <div class="card"><div class="lbl">Quick distractions</div><ul class="list">
        <li>Walk around the block or up and down the stairs</li><li>10 push-ups or squats</li><li>Brush your teeth</li>
        <li>Chew gum, a toothpick or a straw</li><li>Splash cold water on your face</li><li>Text someone — anyone</li></ul></div>
      <details class="card learn"><summary>Urge surfing, step by step</summary><ol class="list small">
        <li>Notice where you feel the craving — mouth, chest, hands, stomach.</li>
        <li>Rate it from 1 to 10. Breathe slowly and just watch it.</li>
        <li>Picture it as a wave: it builds, crests and breaks. You're riding it, not fighting it.</li>
        <li>Re-rate it every minute. Notice it shrinking.</li></ol></details>
      ${partner}
      <a class="ghost block center" style="text-decoration:none;margin-top:8px" href="tel:18007848669">📞 Call 1-800-QUIT-NOW (free coaching)</a>`;
  }
  function sosTick() {
    if (!sos || sos.done || view !== 'sos') return;
    const el = (Date.now() - sos.start) / 1000, rem = sos.dur - el;
    if (rem <= 0) { sos.done = true; if (navigator.vibrate) navigator.vibrate([90, 60, 90]); render(); return; }
    const prog = $('#sos-ring .prog');
    if (prog) prog.style.strokeDasharray = `${((rem / sos.dur) * C).toFixed(1)} ${C.toFixed(1)}`;
    const ph = Math.floor(el / 4) % 4;
    const b = $('#breath');
    if (b && b.className !== 'breath ph' + ph) b.className = 'breath ph' + ph;
    const bt = $('#breath-txt');
    if (bt) bt.textContent = ['Breathe in', 'Hold', 'Breathe out', 'Hold'][ph];
    const t = $('#sos-time');
    if (t) { const r = Math.ceil(rem); t.textContent = `${Math.floor(r / 60)}:${pad(r % 60)} left`; }
  }

  /* ---------- Progress ---------- */
  function barsSVG(days) {
    const W = 340, H = 150, pl = 30, pb = 20, pt = 10, pr = 4, n = days.length;
    const maxY = Math.max(10, ...days.map(d => Math.max(d.c, d.L || 0))) * 1.1;
    const slot = (W - pl - pr) / n, bw = Math.max(4, slot * 0.62);
    const y = v => pt + (1 - v / maxY) * (H - pt - pb);
    const f = v => v.toFixed(1);
    const t = today();
    let g = `<line class="base" x1="${pl}" x2="${W - pr}" y1="${f(y(0))}" y2="${f(y(0))}"/>`;
    days.forEach((d, j) => {
      const x = pl + j * slot + (slot - bw) / 2;
      const cls = d.L == null ? 'b-n' : d.c <= d.L ? 'b-ok' : 'b-bad';
      if (d.c) g += `<rect class="${cls}${d.k === t ? ' b-today' : ''}" x="${f(x)}" y="${f(y(d.c))}" width="${f(bw)}" height="${f(y(0) - y(d.c))}" rx="2"/>`;
      if (d.L != null) g += `<line class="lim" x1="${f(x - 2)}" x2="${f(x + bw + 2)}" y1="${f(y(d.L))}" y2="${f(y(d.L))}"/>`;
      if (n <= 14 || j % 2 === 0) g += `<text class="ax" x="${f(x + bw / 2)}" y="${H - 5}" text-anchor="middle">${parseKey(d.k).getDate()}</text>`;
    });
    const top = Math.round(maxY / 1.1);
    g += `<text class="ax" x="${pl - 5}" y="${f(y(top) + 3)}" text-anchor="end">${top}</text><text class="ax" x="${pl - 5}" y="${f(y(0) + 3)}" text-anchor="end">0</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Puffs per day, last ${n} days">${g}</svg>`;
  }
  function calendarHTML() {
    const k = today(), ts = trackStart();
    const s0 = addDays(k, -28 - parseKey(k).getDay());
    let cells = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(d => `<div class="h">${d}</div>`).join('');
    for (let i = 0; i < 35; i++) {
      const d = addDays(s0, i), L = limitFor(d), c = countOn(d);
      let cls = 'none';
      if (d > k) cls = 'fut';
      else if (d >= ts) cls = L == null ? 'meas' : c <= L ? 'ok' : 'bad';
      if (d === k) cls += ' today';
      const click = d <= k && d >= ts;
      cells += `<${click ? 'button' : 'div'} class="c ${cls}" ${click ? `data-act="fixDay" data-k="${d}" aria-label="${esc(fmtDay(d))}: ${c} puffs"` : ''}>${parseKey(d).getDate()}</${click ? 'button' : 'div'}>`;
    }
    return `<div class="cal">${cells}</div>`;
  }
  function triggerStats(days) {
    const since = dayStartTs(addDays(today(), -(days - 1)));
    const m = {};
    let tagged = 0, total = 0;
    for (let j = S.puffs.length - 1; j >= 0; j--) {
      const t = S.puffs[j];
      if (t < since) break;
      total++;
      const g = S.tags[t];
      if (g) { m[g] = (m[g] || 0) + 1; tagged++; }
    }
    return { list: Object.entries(m).sort((a, b) => b[1] - a[1]), tagged, total };
  }
  function hoursSVG() {
    const since = dayStartTs(addDays(today(), -6));
    const h = new Array(24).fill(0);
    for (let j = S.puffs.length - 1; j >= 0 && S.puffs[j] >= since; j--) h[new Date(S.puffs[j]).getHours()]++;
    const max = Math.max(1, ...h), W = 340, H = 90, pb = 16, slot = W / 24;
    let g = '';
    h.forEach((v, i) => {
      const bh = (v / max) * (H - pb - 4);
      if (v) g += `<rect class="b-ok" x="${(i * slot + 1.5).toFixed(1)}" y="${(H - pb - bh).toFixed(1)}" width="${(slot - 3).toFixed(1)}" height="${bh.toFixed(1)}" rx="2"/>`;
    });
    [[0, '12a'], [6, '6a'], [12, '12p'], [18, '6p']].forEach(([i, l]) => { g += `<text class="ax" x="${(i * slot + 2).toFixed(1)}" y="${H - 3}">${l}</text>`; });
    return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Puffs by hour, last 7 days"><line class="base" x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}"/>${g}</svg>`;
  }
  function reportText() {
    const k = today(), lines = [`PuffDown check-in — ${fmtDay(k)}`];
    if (S.phase === 'measure') {
      lines.push(`Counting my baseline: ${countOn(k)} puffs so far today.`);
    } else {
      const L = limitFor(k), y = addDays(k, -1), Ly = limitFor(y), st = streaks(), p = currentPlan();
      if (L === 0) {
        const lp = lastPuff(), q = p ? dayStartTs(quitKey(p)) : Date.now();
        const since = lp != null && lp > q - DAY ? lp : q;
        lines.push(`Nicotine-free for ${Math.floor((Date.now() - since) / DAY)} days. Slips today: ${countOn(k)}.`);
      } else if (L != null) lines.push(`Today so far: ${countOn(k)} of ${L} puffs`);
      if (Ly != null) lines.push(`Yesterday: ${countOn(y)} of ${Ly} ${countOn(y) <= Ly ? '✅' : '❌'}`);
      lines.push(`Days under my limit: ${st.ok} of ${st.total} (streak: ${st.cur})`);
      lines.push(`Cravings beaten: ${S.wins.length}`);
      lines.push(`Money saved: ${money(Math.max(0, savings().money))}`);
      if (p) lines.push(`Quit date: ${fmtDay(quitKey(p))}`);
    }
    return lines.join('\n');
  }
  function statsHTML() {
    const k = today(), sv = savings(), st = streaks(), ts = trackStart();
    const days = [];
    for (let d = addDays(k, -13); d <= k; d = addDays(d, 1)) if (d >= ts) days.push({ k: d, c: countOn(d), L: limitFor(d) });
    const tr = triggerStats(14), trMax = tr.list.length ? tr.list[0][1] : 1;
    const reward = S.rewardName && S.rewardCost > 0 ? Math.max(0, sv.money) / S.rewardCost : null;
    const partnerBtn = S.partnerPhone ? `<a class="primary block center" style="text-decoration:none" href="${esc(smsLink(S.partnerPhone, reportText()))}">💬 Text my report to ${esc(S.partnerName || 'my partner')}</a>` : '';
    return `<div class="hdr"><div><div class="eyebrow">Since ${esc(fmtDate(ts))}</div><h1>Progress</h1></div></div>
      <div class="tiles2">
        <div class="tile"><div class="tv okc">${money(Math.max(0, sv.money))}</div><div class="tl">money saved</div></div>
        <div class="tile"><div class="tv">${Math.max(0, sv.avoided).toLocaleString()}</div><div class="tl">puffs avoided</div></div>
        <div class="tile"><div class="tv">${st.ok}<span class="muted" style="font-size:15px">/${st.total}</span></div><div class="tl">days under limit</div></div>
        <div class="tile"><div class="tv">${st.cur} <span class="muted" style="font-size:15px">best ${st.best}</span></div><div class="tl">current streak</div></div>
        <div class="tile"><div class="tv">${S.wins.length}</div><div class="tl">cravings beaten</div></div>
        <div class="tile"><div class="tv">${Math.max(0, sv.devices).toFixed(1)}</div><div class="tl">vapes you didn't buy</div></div>
      </div>
      ${reward != null ? `<div class="card"><div class="lbl">Saving for: ${esc(S.rewardName)}</div><div class="bar"><i style="width:${(clamp(reward, 0, 1) * 100).toFixed(1)}%"></i></div>
        <p class="small">${money(Math.max(0, sv.money))} of ${money(S.rewardCost)}${reward >= 1 ? ' — <b class="okc">you earned it! 🎉</b>' : ''}</p></div>` : ''}
      <div class="card"><div class="lbl">Last ${plural(days.length, 'day')}</div>${days.length ? barsSVG(days) : '<p class="muted">No data yet.</p>'}
        <div class="legend"><span><i style="background:var(--accent)"></i>Under</span><span><i style="background:var(--bad)"></i>Over</span><span><i style="background:var(--text);height:2px"></i>Limit</span></div></div>
      <div class="card"><div class="lbl">Calendar · tap a day to fix its count</div>${calendarHTML()}</div>
      <div class="card"><div class="lbl">Top triggers · last 14 days</div>
        ${tr.list.length ? tr.list.slice(0, 6).map(([t, n]) => `<div class="hb"><span>${esc(t)}</span><span class="trk"><i style="width:${((n / trMax) * 100).toFixed(0)}%"></i></span><span class="n">${n}</span></div>`).join('')
          + `<p class="muted small">${tr.tagged} of ${tr.total} puffs tagged. ${S.ifThen.length ? '' : 'Make if-then plans for your top triggers in More.'}</p>`
          : '<p class="muted small">After you log a puff, tap what triggered it. Patterns show up here.</p>'}</div>
      <div class="card"><div class="lbl">When you vape · last 7 days</div>${hoursSVG()}</div>
      <div class="card"><div class="lbl">Accountability</div>
        <p class="small">A daily check-in with someone you trust keeps you honest. Send it every evening.</p>
        ${partnerBtn}
        <button class="ghost block" style="margin-top:8px" data-act="share">Share report…</button>
        ${S.partnerPhone ? '' : '<p class="muted small">Add an accountability partner in More to text them in one tap.</p>'}</div>`;
  }

  /* ---------- More ---------- */
  function costsText() {
    const c = costs();
    return `Per vape with tax: <b>${money(c.dev)}</b> · per week: <b>${money(c.weekly)}</b> · per year: <b>${money(c.yearly)}</b>${c.perPuff ? ` · per puff: <b>$${c.perPuff.toFixed(3)}</b>` : ''}`;
  }
  function spendText() {
    const c = costs();
    return `That's about <b>${money(c.weekly)}</b> a week, <b>${money(c.yearly / 12)}</b> a month and <b>${money(c.yearly)}</b> a year on vapes.`;
  }
  const LIVE = { spend: spendText, costs: costsText };
  function moreHTML() {
    const ph = ['e.g. Breathe without coughing', 'e.g. Stop spending money on vapes', 'e.g. My kids'];
    return `<div class="hdr"><div><div class="eyebrow">Settings & help</div><h1>More</h1></div></div>
      ${isStandalone() ? '' : `<div class="card"><h2>Install on your home screen</h2>${installCardHTML()}</div>`}
      <div class="card"><h2>Your why</h2>
        ${[0, 1, 2].map(i => `<label class="fld"><span>Reason ${i + 1}</span><input data-bind="reasons.${i}" value="${esc(S.reasons[i] || '')}" placeholder="${esc(ph[i])}"></label>`).join('')}
        <label class="fld"><span>My pledge</span><textarea data-bind="pledge" rows="3" placeholder="I'm done with nicotine. I'll be vape-free by my quit date.">${esc(S.pledge)}</textarea></label></div>
      <div class="card"><h2>Accountability</h2>
        <div class="grid2"><label class="fld"><span>Partner's name</span><input data-bind="partnerName" value="${esc(S.partnerName)}" placeholder="Name"></label>
        <label class="fld"><span>Partner's phone</span><input data-bind="partnerPhone" type="tel" inputmode="tel" value="${esc(S.partnerPhone)}" placeholder="Mobile number"></label></div>
        <label class="fld"><span>If I go over my limit, I will…</span><input data-bind="stakes" value="${esc(S.stakes)}" placeholder="e.g. pay my partner $5"></label>
        <div class="grid2"><label class="fld"><span>Reward I'm saving for</span><input data-bind="rewardName" value="${esc(S.rewardName)}" placeholder="e.g. New headphones"></label>
        <label class="fld"><span>Its cost ($)</span><input data-bind="rewardCost" type="number" inputmode="decimal" step="1" value="${S.rewardCost || ''}" placeholder="250"></label></div></div>
      <div class="card"><h2>If-then plans</h2><p class="muted small">Decide now what you'll do in your riskiest moments.</p>
        ${S.ifThen.length ? S.ifThen.map((x, i) => `<div class="it"><div><b>If</b> ${esc(x.when)}, <b>then</b> I will ${esc(x.action)}.</div><button class="x" data-act="delIfThen" data-i="${i}" aria-label="Delete plan">✕</button></div>`).join('') : '<p class="muted small">No plans yet.</p>'}
        <button class="ghost block" style="margin-top:8px" data-act="addIfThen">+ Add a plan</button></div>
      <div class="card"><h2>Your day</h2><p class="muted small">Used to pace your puffs across your waking hours.</p>
        <div class="grid2"><label class="fld"><span>Wake up</span><input type="time" data-bind="wake" value="${esc(S.wake)}"></label>
        <label class="fld"><span>Bedtime</span><input type="time" data-bind="sleep" value="${esc(S.sleep)}"></label></div>
        <label class="fld"><span>New day starts at</span><select data-bind="resetHour" data-type="num">${[0, 1, 2, 3, 4, 5, 6].map(h => `<option value="${h}" ${S.resetHour === h ? 'selected' : ''}>${h === 0 ? 'Midnight' : `${h}:00 AM`}</option>`).join('')}</select></label>
        <p class="muted small">Puffs before this time count toward the day before — handy for late nights.</p></div>
      <div class="card"><h2>Habit & cost</h2>
        <div class="grid2"><label class="fld"><span>Price per vape ($)</span><input type="number" inputmode="decimal" step="0.01" data-bind="price" value="${S.price}"></label>
        <label class="fld"><span>Sales tax (%)</span><input type="number" inputmode="decimal" step="0.1" data-bind="tax" value="${S.tax}"></label>
        <label class="fld"><span>Vapes per week</span><input type="number" inputmode="decimal" step="0.5" data-bind="perWeek" value="${S.perWeek}"></label>
        <label class="fld"><span>Baseline puffs/day</span><input type="number" inputmode="numeric" data-bind="baseline" value="${S.baseline || ''}"></label></div>
        <p class="small muted" data-live="costs">${costsText()}</p></div>
      <div class="card"><h2>What the research says</h2>${LEARN.map(l => `<details class="learn"><summary>${esc(l.t)}</summary><p>${esc(l.b)}</p>${l.app ? `<p class="inapp small">In PuffDown: ${esc(l.app)}</p>` : ''}${l.src.length ? `<p class="src">${l.src.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>` : ''}</details>`).join('')}</div>
      <div class="card"><h2>Free help</h2>
        <a class="res" href="tel:18007848669"><span class="ic">📞</span><span><b>1-800-QUIT-NOW</b><small>Free quit coaching in every US state. Many states also send free patches or gum.</small></span></a>
        <a class="res" href="${esc(smsLink('88709', 'EXPROGRAM'))}"><span class="ic">💬</span><span><b>Text EXPROGRAM to 88709</b><small>Truth Initiative's free text program for quitting vaping.</small></span></a>
        <a class="res" href="https://smokefree.gov" target="_blank" rel="noopener"><span class="ic">🌐</span><span><b>smokefree.gov</b><small>US National Cancer Institute quit guides and tools.</small></span></a></div>
      <div class="card"><h2>Your data</h2><p class="muted small">Everything is stored only on this phone — nothing is uploaded anywhere. Back it up once in a while.</p>
        <div class="row-btns"><button class="ghost sm" data-act="export">Back up</button><button class="ghost sm" data-act="import">Restore</button><button class="ghost sm danger" data-act="reset">Reset everything</button></div>
        <input type="file" id="importFile" accept="application/json,.json" hidden></div>
      <p class="muted small center" style="margin:20px 8px">PuffDown is a self-help tracker, not medical advice. If you are pregnant or have heart disease or another health condition, talk with a doctor about the safest way to quit.</p>`;
  }
  function ifThenModal(trigger) {
    const t = TRIGGERS.includes(trigger) ? trigger : TRIGGERS[0];
    modal(`<h2>New if-then plan</h2><p class="muted small">Specific beats vague. Name the moment, then the exact thing you'll do instead.</p>
      <label class="fld"><span>Trigger</span><select id="it-t">${TRIGGERS.map(x => `<option ${x === t ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <label class="fld"><span>If…</span><input id="it-w" value="${esc(PHRASE[t])}"></label>
      <label class="fld"><span>…then I will</span><textarea id="it-a" rows="2">${esc(IDEAS[t])}</textarea></label>
      <div class="setup-nav"><button class="ghost" data-act="closeModal">Cancel</button><button class="primary" id="it-ok">Save plan</button></div>`);
    $('#it-t').onchange = e => { const v = e.target.value; $('#it-w').value = PHRASE[v] || ''; $('#it-a').value = IDEAS[v] || ''; };
    $('#it-ok').onclick = () => {
      const when = $('#it-w').value.trim(), action = $('#it-a').value.trim();
      if (!when || !action) return toast('Fill in both parts');
      S.ifThen.push({ trigger: $('#it-t').value, when, action });
      save(); closeModal(); if (tagMsg) tagMsg.until = Date.now() + 60000; toast('Plan saved'); render();
    };
  }

  /* ---------- setup ---------- */
  function setupNav(nextLabel) {
    return `<div class="setup-nav">${setupStep > 0 ? '<button class="ghost" data-act="setupBack">Back</button>' : ''}<button class="primary" data-act="setupNext">${nextLabel || 'Next'}</button></div>`;
  }
  const SETUP = [
    () => `<div class="setup-hero"><img src="icons/icon.svg" alt=""><h1>PuffDown</h1><p class="lead">Count it. Cut it. Quit it.</p></div>
      <div class="card"><p>You count every puff. Your daily limit steps down until it hits zero on your quit date. Along the way PuffDown adds methods that research backs up:</p>
      <ul class="checks"><li>A step-down plan that always ends on a real quit date</li><li>Pacing, so you don't burn the day's puffs by noon</li><li>A craving timer with paced breathing</li><li>If-then plans for your triggers</li><li>Money saved, streaks, and a partner you report to</li></ul>
      <p class="muted small">Everything stays on this phone. No account, no tracking.</p></div>${setupNav("Let's do this")}`,
    () => `<h1>What it costs you</h1><p class="muted">So you can watch the savings pile up.</p>
      <div class="card"><div class="grid2"><label class="fld"><span>Price per vape ($)</span><input type="number" inputmode="decimal" step="0.01" data-bind="price" value="${S.price}"></label>
      <label class="fld"><span>Sales tax (%)</span><input type="number" inputmode="decimal" step="0.1" data-bind="tax" value="${S.tax}"></label></div>
      <label class="fld"><span>Vapes per week</span><input type="number" inputmode="decimal" step="0.5" data-bind="perWeek" value="${S.perWeek}"></label>
      <p class="bigspend" data-live="spend">${spendText()}</p></div>${setupNav()}`,
    () => `<h1>Your starting point</h1><p class="muted">About how many puffs do you take on a normal day right now?</p>
      <div class="card"><label class="fld"><span>Puffs per day</span><input type="number" inputmode="numeric" min="1" data-bind="baseline" value="${S.baseline || ''}" placeholder="e.g. 200"></label>
      <p class="muted small">Counting is the whole method, so an honest number matters more than a good-looking one.</p></div>
      ${setupNav('Use this number')}
      <button class="ghost block" style="margin-top:10px" data-act="setupMeasure">I'm not sure — count for 3 days first</button>`,
    () => `<h1>Your step-down plan</h1><p class="muted">Choose how fast to cut. You can change it any time.</p><div class="card" id="pe-wrap">${planEditorHTML(draft)}</div>${setupNav()}`,
    () => `<h1>Your why</h1><p class="muted">You'll see these when cravings hit. Tap an idea or write your own.</p>
      <div class="card"><div class="chips" style="margin-bottom:6px">${REASON_IDEAS.map(r => `<button class="chip" data-act="reasonIdea" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
      ${[0, 1, 2].map(i => `<label class="fld"><span>Reason ${i + 1}</span><input data-bind="reasons.${i}" value="${esc(S.reasons[i] || '')}"></label>`).join('')}
      <label class="fld"><span>My pledge (optional)</span><textarea data-bind="pledge" rows="3" placeholder="I'm done with nicotine. I'll be vape-free by my quit date.">${esc(S.pledge)}</textarea></label></div>${setupNav()}`,
    () => `<h1>Accountability</h1><p class="muted">People who report to someone, and have something on the line, do better. All optional.</p>
      <div class="card"><div class="grid2"><label class="fld"><span>Partner's name</span><input data-bind="partnerName" value="${esc(S.partnerName)}" placeholder="Name"></label>
      <label class="fld"><span>Partner's phone</span><input data-bind="partnerPhone" type="tel" inputmode="tel" value="${esc(S.partnerPhone)}" placeholder="Mobile"></label></div>
      <p class="muted small">You'll be able to text them your daily report — or a call for backup — in one tap.</p>
      <label class="fld"><span>If I go over my limit, I will…</span><input data-bind="stakes" value="${esc(S.stakes)}" placeholder="e.g. pay my partner $5"></label>
      <div class="grid2"><label class="fld"><span>Reward I'm saving for</span><input data-bind="rewardName" value="${esc(S.rewardName)}" placeholder="e.g. Weekend trip"></label>
      <label class="fld"><span>Its cost ($)</span><input data-bind="rewardCost" type="number" inputmode="decimal" value="${S.rewardCost || ''}" placeholder="300"></label></div></div>${setupNav()}`,
    () => {
      let sum;
      if (setupMeasure) sum = `<p>For the next 3 days, vape like normal and <b>tap every puff</b>. Then PuffDown builds your plan from your real average.</p>`;
      else {
        const p = draftToPlan(draft, today()), sc = sched(p);
        sum = `<p>Today's limit: <b>${sc.segs.length ? sc.segs[0].limit : 0} puffs</b>.</p><p>Quit date: <b>${esc(fmtDay(quitKey(p)))}</b> (${plural(sc.quitIdx, 'day')} away).</p><p>At that point you'll be keeping about <b>${money(costs().yearly)}</b> a year.</p>`;
      }
      return `<h1>You're set</h1><div class="card">${sum}</div>
        ${isStandalone() ? '' : `<div class="card"><h2>One more thing: install it</h2>${installCardHTML()}</div>`}
        ${setupNav('Start')}`;
    }
  ];
  function setupHTML() {
    return `${setupStep > 0 ? `<div class="dots">${SETUP.map((_, i) => `<i class="${i === setupStep ? 'on' : ''}"></i>`).join('')}</div>` : ''}${SETUP[setupStep]()}`;
  }
  function finishSetup() {
    S.setupDone = true;
    if (setupMeasure) { S.phase = 'measure'; S.measureStart = today(); }
    else { S.phase = 'plan'; commitPlan(draft); }
    save();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    view = 'today';
    render();
    window.scrollTo(0, 0);
  }

  /* ---------- render ---------- */
  function render() {
    const root = $('#view');
    document.body.classList.toggle('setup', !S.setupDone);
    if (!S.setupDone) { $('#tabs').hidden = true; root.innerHTML = setupHTML(); return; }
    $('#tabs').hidden = false;
    const fn = { today: todayHTML, plan: planHTML, sos: sosHTML, stats: statsHTML, more: moreHTML }[view] || todayHTML;
    root.innerHTML = fn();
    $$('#tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === view));
    if (view === 'sos') sosTick();
  }

  /* ---------- actions ---------- */
  function addPuffsOn(k, n) {
    if (k === today()) { const now = Date.now(); for (let i = 0; i < n; i++) S.puffs.push(now - i * 1000); }
    else { const base = dayStartTs(k) + 8 * 36e5; for (let i = 0; i < n; i++) S.puffs.push(base + i * 1000); }
    S.puffs.sort((a, b) => a - b);
    dirty(); save();
  }
  function removePuffsOn(k, n) {
    for (let j = S.puffs.length - 1; j >= 0 && n > 0; j--) {
      if (dayKey(S.puffs[j]) === k) { delete S.tags[S.puffs[j]]; S.puffs.splice(j, 1); n--; }
    }
    dirty(); save();
  }
  const ACT = {
    tab: el => { view = el.dataset.tab; render(); window.scrollTo(0, 0); },
    goSOS: () => { view = 'sos'; render(); window.scrollTo(0, 0); },
    closeModal: () => closeModal(),
    puff: () => {
      const now = Date.now();
      if (now - lastTap < 450) return;
      lastTap = now;
      S.puffs.push(now);
      dirty(); save();
      tagUntil = now + 120000; tagMsg = null;
      if (navigator.vibrate) navigator.vibrate(12);
      render();
      const b = $('.tap');
      if (b) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
      const k = today(), L = limitFor(k), c = countOn(k);
      if (L && c === L) toast("That's your limit for today. You've got this.");
      else if (L && c === L + 1) toast('Over the limit. Log it honestly and keep going.');
    },
    undo: () => {
      const k = today();
      if (!countOn(k)) return toast('Nothing to undo today');
      removePuffsOn(k, 1); toast('Removed one puff'); render();
    },
    addSeveral: () => numberModal('Add several puffs', 'Forgot to tap? Add them now so your count stays honest.', 3, n => { if (n > 0) { addPuffsOn(today(), n); tagUntil = Date.now() + 120000; toast(`Added ${plural(n, 'puff')}`); render(); } }),
    tag: el => {
      const t = el.dataset.t, now = Date.now();
      let n = 0;
      for (let j = S.puffs.length - 1; j >= 0 && S.puffs[j] > now - 10 * 6e4; j--) { if (!S.tags[S.puffs[j]]) { S.tags[S.puffs[j]] = t; n++; } }
      if (!n && S.puffs.length) S.tags[S.puffs[S.puffs.length - 1]] = t;
      save(); tagUntil = 0; tagMsg = { t, until: now + 90000 }; render();
    },
    tagClose: () => { tagUntil = 0; render(); },
    tagMsgClose: () => { tagMsg = null; render(); },
    ci: el => { const k = today(); S.checkins[k] = Object.assign({}, S.checkins[k], { [el.dataset.f]: +el.dataset.v }); save(); render(); },
    stakesDone: el => { S.stakesSeen[el.dataset.k] = true; save(); render(); },
    installHelp: () => modal(`<h2>Install PuffDown</h2>${installCardHTML()}<div class="setup-nav"><button class="primary" data-act="closeModal">Got it</button></div>`),
    dismissInstall: () => { S.installDismissed = true; save(); render(); },
    install: async () => { if (!installEvt) return; installEvt.prompt(); try { await installEvt.userChoice; } catch (e) { /* ignore */ } installEvt = null; closeModal(); render(); },
    buildFromBaseline: () => {
      const k = today(), start = S.measureStart || k, done = [];
      for (let d = start; d < k; d = addDays(d, 1)) done.push(countOn(d));
      const avg = done.length ? Math.round(done.reduce((a, b) => a + b, 0) / done.length) : 0;
      if (avg < 1) return toast('Log at least one full day first');
      openPlanEditor(avg, true);
    },
    editPlan: () => {
      const k = today(), L = limitFor(k);
      let lvl = L > 0 ? L : 0;
      if (!lvl) { let s = 0; for (let i = 1; i <= 3; i++) s += countOn(addDays(k, -i)); lvl = Math.round(s / 3) || S.baseline || 20; }
      openPlanEditor(lvl, false);
    },
    planMode: el => { draft.mode = el.dataset.m; const w = $('#pe-wrap'); if (w) w.innerHTML = planEditorHTML(draft); },
    savePlan: () => {
      const err = planErrors(draft);
      if (err) return toast(err);
      if (draftFromBaseline) { S.baseline = Math.round(num(draft.level)); S.phase = 'plan'; }
      commitPlan(draft); closeModal(); view = 'today'; toast('Plan saved. Your new limit starts today.'); render();
    },
    hold: () => {
      const info = stepInfo(today());
      if (!info || info.quit || info.p !== currentPlan()) return;
      const n = info.sc.n, oldQ = quitKey(info.p), newQ = addDays(oldQ, n);
      confirmModal('Hold this step?', `<p>Stay at <b>${info.seg.limit}</b> puffs/day for ${plural(n, 'more day')}. Your quit date moves from ${esc(fmtDay(oldQ))} to <b>${esc(fmtDay(newQ))}</b>.</p><p class="small">Use a hold when a step is genuinely too hard — not as a habit. ${(info.p.holds || []).length >= 2 ? 'If you keep needing holds, nicotine patches or gum can make the steps easier — ask a pharmacist.' : ''}</p>`, 'Hold step', () => {
        info.p.holds = (info.p.holds || []).concat(info.idx); save(); toast('Step held'); render();
      });
    },
    sosStart: el => { sos = { start: Date.now(), dur: (+el.dataset.m || 5) * 60, done: false }; render(); },
    sosStop: () => { sos = null; render(); },
    sosWin: () => { S.wins.push(Date.now()); save(); sos = null; if (navigator.vibrate) navigator.vibrate(30); toast(`Craving beaten! That's ${S.wins.length} 💪`); render(); },
    slip: () => confirmModal('Log a slip?', '<p>One slip does not erase your progress. Log it honestly, tag what triggered it, and get straight back on track.</p>', 'Log slip', () => {
      S.puffs.push(Date.now()); dirty(); save(); tagUntil = Date.now() + 120000; tagMsg = null; render();
    }),
    fixDay: el => {
      const k = el.dataset.k, c = countOn(k), L = limitFor(k);
      numberModal(`Fix ${fmtDay(k)}`, `Logged: <b>${c}</b> puffs${L != null ? ` · limit was ${L}` : ''}. Enter the correct total.`, c, v => {
        if (v > c) addPuffsOn(k, v - c); else if (v < c) removePuffsOn(k, c - v);
        toast('Day updated'); render();
      });
    },
    share: async () => {
      const text = reportText();
      if (navigator.share) { try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text); toast('Report copied — paste it anywhere'); } catch (e) { modal(`<h2>Your report</h2><textarea rows="8" readonly>${esc(text)}</textarea><div class="setup-nav"><button class="primary" data-act="closeModal">Done</button></div>`); }
    },
    addIfThen: el => ifThenModal(el.dataset.t),
    delIfThen: el => { S.ifThen.splice(+el.dataset.i, 1); save(); render(); },
    reasonIdea: el => {
      const r = el.dataset.r;
      if (S.reasons.includes(r)) return;
      let i = [0, 1, 2].find(j => !S.reasons[j] || !String(S.reasons[j]).trim());
      if (i === undefined) return toast('All three are filled — edit one below');
      S.reasons[i] = r; save(); render();
    },
    export: async () => {
      const name = `puffdown-backup-${today()}.json`;
      const blob = new Blob([JSON.stringify(S)], { type: 'application/json' });
      try {
        const file = new File([blob], name, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'PuffDown backup' }); return; }
      } catch (e) { if (e && e.name === 'AbortError') return; }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    },
    import: () => { const f = $('#importFile'); if (f) f.click(); },
    reset: () => confirmModal('Reset everything?', '<p>This deletes every puff, plan and setting on this phone. It cannot be undone. Back up first if you might want it.</p>', 'Delete all', () => {
      localStorage.removeItem(KEY); S = fresh(); dirty(); _sc.clear(); view = 'today'; setupStep = 0; setupMeasure = false; render(); window.scrollTo(0, 0);
    }, true),
    setupNext: () => {
      if (setupStep === 2) {
        if (!(num(S.baseline) >= 1)) return toast('Enter your puffs per day, or choose to count first');
        S.baseline = Math.round(num(S.baseline)); save();
        setupMeasure = false;
        if (!draft || draft.level !== S.baseline) draft = newDraft(S.baseline);
      }
      if (setupStep === 3) { const err = planErrors(draft); if (err) return toast(err); }
      if (setupStep === SETUP.length - 1) return finishSetup();
      setupStep++;
      if (setupStep === 3 && setupMeasure) setupStep++;
      render(); window.scrollTo(0, 0);
    },
    setupBack: () => {
      setupStep = Math.max(0, setupStep - 1);
      if (setupStep === 3 && setupMeasure) setupStep--;
      render(); window.scrollTo(0, 0);
    },
    setupMeasure: () => { setupMeasure = true; setupStep = 4; render(); window.scrollTo(0, 0); }
  };

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const f = ACT[el.dataset.act];
    if (!f) return;
    e.preventDefault();
    f(el, e);
  });
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.bind) {
      const [a, i] = el.dataset.bind.split('.');
      let v = el.value;
      if (el.type === 'number' || el.dataset.type === 'num') v = num(el.value, 0);
      if (i !== undefined) { if (!Array.isArray(S[a])) S[a] = []; S[a][+i] = v; }
      else S[a] = v;
      if (a === 'resetHour') { S.resetHour = clamp(Math.round(num(v, 4)), 0, 6); dirty(); }
      save();
      $$('[data-live]').forEach(n => { const fn = LIVE[n.dataset.live]; if (fn) n.innerHTML = fn(); });
    } else if (el.dataset.plan && draft) {
      draft[el.dataset.plan] = el.type === 'number' || el.tagName === 'SELECT' ? num(el.value, 0) : el.value;
      const pv = $('#pe-preview');
      if (pv) pv.innerHTML = planPreviewHTML(draft);
    }
  });
  document.addEventListener('change', e => {
    if (e.target.id !== 'importFile' || !e.target.files || !e.target.files[0]) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!data || !Array.isArray(data.puffs)) throw new Error('bad');
        confirmModal('Restore this backup?', `<p>It has ${data.puffs.length.toLocaleString()} puffs logged. This replaces everything currently on this phone.</p>`, 'Restore', () => {
          S = normalize(data); dirty(); _sc.clear(); save(); view = 'today'; toast('Backup restored'); render();
        });
      } catch (err) { toast("That file isn't a PuffDown backup"); }
    };
    r.readAsText(e.target.files[0]);
    e.target.value = '';
  });

  /* ---------- timers ---------- */
  let lastDay = today();
  setInterval(() => { if (view === 'sos' && sos && !sos.done) sosTick(); }, 250);
  setInterval(() => {
    const k = today();
    const rolled = k !== lastDay;
    lastDay = k;
    if (!S.setupDone || modalOpen() || isTyping()) return;
    if (rolled || view === 'today') render();
  }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.setupDone && !modalOpen() && !isTyping()) render(); });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (!modalOpen() && !isTyping()) render(); });
  window.addEventListener('appinstalled', () => { installEvt = null; render(); });
  window.addEventListener('storage', e => { if (e.key === KEY) { S = load(); dirty(); render(); } });

  if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  render();
})();

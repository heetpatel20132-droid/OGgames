/* OGgames: site shell (intro, player name, hub) and the Verity Clicker. */
(function () {
  'use strict';
  var KEY = 'verity-clicker-v2', OLDKEY = 'verity-clicker-v1', NAMEKEY = 'oggames-player-name';
  var GROWTH = 1.15, CHIP_BASE = 1e8, IMG = '/verity-evil.png', MAX_NAME = 20;

  // ---------- helpers ----------
  var $ = function (id) { return document.getElementById(id); };
  var SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  function fmt(n) {
    if (!isFinite(n)) return '∞';
    if (n < 1000) return String(Math.floor(n));
    var i = Math.min(SUF.length - 1, Math.floor(Math.log10(n) / 3));
    var v = n / Math.pow(10, i * 3);
    return v.toFixed(v < 10 ? 2 : v < 100 ? 1 : 0) + SUF[i];
  }
  function fmtRate(n) { return n < 10 ? n.toFixed(1) : fmt(n); }
  function fmtTime(sec) {
    sec = Math.floor(sec);
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h > 0 ? h + 'h ' + m + 'm' : m + 'm ' + (sec % 60) + 's';
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // ---------- content: helpers (buildings) ----------
  var B = [
    { id: 'roller',   name: 'Roller',             base: 15,      cps: 0.1,     desc: 'Rolls Verity along the pavement.' },
    { id: 'physgun',  name: 'Physgun',            base: 100,     cps: 1,       desc: 'Grabs Verity and squeezes it for you.' },
    { id: 'spawner',  name: 'Prop Spawner',       base: 1100,    cps: 8,       desc: 'Spawns fresh Verity from the menu.' },
    { id: 'server',   name: 'Sandbox Server',     base: 12000,   cps: 47,      desc: 'Sixty-four players, all clicking.' },
    { id: 'addon',    name: 'Workshop Addon',     base: 130000,  cps: 260,     desc: 'Subscribed by everyone, loaded by default.' },
    { id: 'factory',  name: 'Smiley Factory',     base: 1.4e6,   cps: 1400,    desc: 'Molds Verity by the pallet.' },
    { id: 'portal',   name: 'Verity Portal',      base: 2e7,     cps: 7800,    desc: 'Pulls Verity in from other maps.' },
    { id: 'lua',      name: 'Lua Lab',            base: 3.3e8,   cps: 44000,   desc: 'Scripts that write more Verity while you sleep.' },
    { id: 'gravity',  name: 'Gravity Core',       base: 5.1e9,   cps: 260000,  desc: 'Pulls Verity out of thin air.' },
    { id: 'loop',     name: 'Time Loop',          base: 7.5e10,  cps: 1.6e6,   desc: 'Delivers yesterday\'s Verity. Again.' },
    { id: 'singular', name: 'Smiley Singularity', base: 1e12,    cps: 1e7,     desc: 'Every smiley, everywhere, at once.' },
    { id: 'cult',     name: 'Grin Cult',          base: 1.4e13,  cps: 6.5e7,   desc: 'Worshippers who never stop smiling. It is fine.' },
    { id: 'engine',   name: 'Nightmare Engine',   base: 2e14,    cps: 4e8,     desc: 'Runs on teeth.' },
    { id: 'overlord', name: 'Verity Overlord',    base: 3.3e15,  cps: 2.5e9,   desc: 'The original. It has been watching.' }
  ];
  var BMAP = {}; B.forEach(function (b) { BMAP[b.id] = b; });

  var tiers = [
    { n: 1,   mult: 10,    pre: 'Glossy' },
    { n: 5,   mult: 50,    pre: 'Polished' },
    { n: 25,  mult: 500,   pre: 'Gold-plated' },
    { n: 50,  mult: 50000, pre: 'Mythic' },
    { n: 100, mult: 5e6,   pre: 'Cosmic' },
    { n: 150, mult: 5e8,   pre: 'Eternal' },
    { n: 200, mult: 5e10,  pre: 'Infernal' }
  ];
  var clickUps = [
    { id: 'c1', name: 'Firm Grip',         cost: 100,    need: 50 },
    { id: 'c2', name: 'Both Hands',        cost: 1000,   need: 500 },
    { id: 'c3', name: 'Click Macro',       cost: 10000,  need: 5000 },
    { id: 'c4', name: 'Turbo Mouse',       cost: 5e5,    need: 2.5e5 },
    { id: 'c5', name: 'Quantum Click',     cost: 5e7,    need: 2.5e7 },
    { id: 'c6', name: 'Click Singularity', cost: 5e9,    need: 2.5e9 },
    { id: 'c7', name: 'Evil Grin',         cost: 5e11,   need: 2.5e11 },
    { id: 'c8', name: 'Nightmare Fingers', cost: 5e13,   need: 2.5e13 }
  ];
  var pctUps = [
    { id: 'p1', name: 'Steady Hands',   cost: 5e4,  need: 2.5e4, pct: 0.01 },
    { id: 'p2', name: 'Gentle Giant',   cost: 5e6,  need: 2.5e6, pct: 0.02 },
    { id: 'p3', name: 'Mega Squeeze',   cost: 5e8,  need: 2.5e8, pct: 0.05 },
    { id: 'p4', name: 'Crushing Grip',  cost: 5e10, need: 2.5e10, pct: 0.05 },
    { id: 'p5', name: 'Wrath of Verity', cost: 5e12, need: 2.5e12, pct: 0.10 }
  ];

  var U = [];
  function addU(id, name, cat, cost, desc, ok) { U.push({ id: id, name: name, cat: cat, cost: cost, desc: desc, ok: ok }); }
  clickUps.forEach(function (c) {
    addU(c.id, c.name, 'Click', c.cost, 'Each click is worth twice as much.', function (s) { return life(s) >= c.need; });
  });
  pctUps.forEach(function (p) {
    addU(p.id, p.name, 'Click', p.cost, 'Each click also gives ' + Math.round(p.pct * 100) + '% of your Verity per second.', function (s) { return life(s) >= p.need; });
  });
  B.forEach(function (b) {
    tiers.forEach(function (t, i) {
      addU(b.id + '_' + i, t.pre + ' ' + b.name, 'Helper', b.base * t.mult, b.name + ' output is doubled.', function (s) { return (s.b[b.id] || 0) >= t.n; });
    });
  });
  [
    { id: 'shiny',    name: 'Shiny Coat',     cost: 2e5,  need: 1e5,  desc: 'All helpers make 25% more.' },
    { id: 'mirror',   name: 'Mirror Finish',  cost: 2e7,  need: 1e7,  desc: 'All helpers make 25% more.' },
    { id: 'glaze',    name: 'Diamond Glaze',  cost: 2e9,  need: 1e9,  desc: 'All helpers make 50% more.' },
    { id: 'wax',      name: 'Reality Wax',    cost: 2e11, need: 1e11, desc: 'All helpers make twice as much.' },
    { id: 'obsidian', name: 'Obsidian Grin',  cost: 2e13, need: 1e13, desc: 'All helpers make 50% more.' },
    { id: 'hellfire', name: 'Hellfire Glaze', cost: 2e15, need: 1e15, desc: 'All helpers make twice as much.' }
  ].forEach(function (g) { addU(g.id, g.name, 'Boost', g.cost, g.desc, function (s) { return life(s) >= g.need; }); });
  [
    { id: 'fan1', name: 'Fan Club',       cost: 1e5,  ach: 5 },
    { id: 'fan2', name: 'Fan Convention', cost: 1e7,  ach: 15 },
    { id: 'fan3', name: 'Fan Nation',     cost: 1e9,  ach: 30 },
    { id: 'fan4', name: 'Fan Empire',     cost: 1e11, ach: 50 }
  ].forEach(function (f) {
    addU(f.id, f.name, 'Fans', f.cost, 'All helpers make 1% more for every milestone you have.', function (s) { return achCount(s) >= f.ach; });
  });
  addU('gold1', 'Gold Magnet',  'Golden', 1e6,  'Golden Verity shows up 30% sooner.',          function (s) { return s.gold >= 2; });
  addU('gold2', 'Gold Polish',  'Golden', 5e6,  'Golden Verity stays 50% longer.',             function (s) { return s.gold >= 4; });
  addU('gold3', 'Frenzy Fuel',  'Golden', 2e7,  'Frenzies last 50% longer.',                    function (s) { return s.gold >= 6; });
  addU('gold4', 'Lucky Charm',  'Golden', 5e8,  'Lucky payouts are 50% bigger.',                function (s) { return s.gold >= 8; });
  addU('gold5', 'Echo Gold',    'Golden', 1e10, 'Click frenzies last twice as long.',           function (s) { return s.gold >= 15; });
  addU('mag1', 'Mana Well',     'Magic',  1e7,  'Your mana pool is 50% larger.',                function (s) { return (s.b.server || 0) >= 5; });
  addU('mag2', 'Mana Spring',   'Magic',  5e8,  'Mana refills twice as fast.',                  function (s) { return (s.b.lua || 0) >= 3; });
  addU('mag3', 'Spell Echo',    'Magic',  1e11, 'Conjure Verity gives 50% more.',               function (s) { return s.casts >= 25; });
  addU('disc1', 'Bulk Order',   'Savings', 5e5, 'Helpers cost 4% less.',                        function (s) { return owned(s) >= 40; });
  addU('disc2', 'Wholesale',    'Savings', 5e9, 'Helpers cost another 4% less.',                function (s) { return owned(s) >= 150; });
  var UMAP = {}; U.forEach(function (u) { UMAP[u.id] = u; });

  // ---------- content: heaven ----------
  var H = [
    { id: 'h_start', name: 'Head Start',      cost: 1,  desc: 'Start every run with 777 Verity.' },
    { id: 'h_grip',  name: 'Eternal Grip',    cost: 2,  desc: 'Clicks are worth twice as much, forever.' },
    { id: 'h_luck',  name: 'Lucky Seven',     cost: 3,  desc: 'Golden Verity appears 25% sooner.' },
    { id: 'h_crit',  name: 'Lucky Clicks',    cost: 4,  desc: 'Every click has a 5% chance to be worth 10 times as much.' },
    { id: 'h_crew',  name: 'Starter Crew',    cost: 5,  desc: 'Start every run with 5 Rollers and 2 Physguns.' },
    { id: 'h_night', name: 'Night Shift',     cost: 6,  desc: 'Earn 10% of your production while you are away, for up to 8 hours.' },
    { id: 'h_halo',  name: 'Halo Polish',     cost: 8,  desc: 'All production is 10% higher.' },
    { id: 'h_bulk',  name: 'Bulk Discount',   cost: 9,  desc: 'Helpers cost 5% less.' },
    { id: 'h_rich',  name: 'Rich Start',      cost: 10, desc: 'Start every run with 1,000,000 Verity.' },
    { id: 'h_mana',  name: 'Deep Mana',       cost: 12, desc: 'Your mana pool is 50% larger.' },
    { id: 'h_halo2', name: 'Radiant Halo',    cost: 15, desc: 'All production is 25% higher.' },
    { id: 'h_gold',  name: 'Golden Heart',    cost: 20, desc: 'Golden Verity lucky payouts and frenzies are 50% stronger.' }
  ];
  var HMAP = {}; H.forEach(function (h) { HMAP[h.id] = h; });

  // ---------- state ----------
  function fresh() {
    return { v: 0, total: 0, clicks: 0, gold: 0, casts: 0, asc: 0, chips: 0, spent: 0, lifeBase: 0, mana: 20, crits: 0, play: 0, t: 0, b: {}, up: {}, ach: {}, heaven: {} };
  }
  var S = fresh();
  var C = { base: 0, cps: 0, click: 1, each: {} };
  var mode = 1;
  var frenzyUntil = 0, clickFrenzyUntil = 0, eyeUntil = 0, haggleUntil = 0;
  var goldEl = null, goldTimer = 0, nextGold = 0;

  function life(s) { return s.lifeBase + s.total; }
  function achCount(s) { var n = 0; for (var k in s.ach) { if (s.ach[k]) n++; } return n; }
  function owned(s) { var n = 0; B.forEach(function (b) { n += s.b[b.id] || 0; }); return n; }

  function recalc() {
    var now = Date.now();
    var fr = now < frenzyUntil ? 7 : 1;
    var g = 1;
    if (S.up.shiny) g *= 1.25;
    if (S.up.mirror) g *= 1.25;
    if (S.up.glaze) g *= 1.5;
    if (S.up.wax) g *= 2;
    if (S.up.obsidian) g *= 1.5;
    if (S.up.hellfire) g *= 2;
    var ac = achCount(S);
    ['fan1', 'fan2', 'fan3', 'fan4'].forEach(function (id) { if (S.up[id]) g *= 1 + 0.01 * ac; });
    g *= 1 + 0.01 * S.chips;
    if (S.heaven.h_halo) g *= 1.1;
    if (S.heaven.h_halo2) g *= 1.25;
    var base = 0, each = {};
    B.forEach(function (b) {
      var m = 1;
      for (var i = 0; i < tiers.length; i++) { if (S.up[b.id + '_' + i]) m *= 2; }
      var e = b.cps * m * g;
      each[b.id] = e;
      base += e * (S.b[b.id] || 0);
    });
    var cm = 1;
    clickUps.forEach(function (c) { if (S.up[c.id]) cm *= 2; });
    if (S.heaven.h_grip) cm *= 2;
    var pct = 0;
    pctUps.forEach(function (p) { if (S.up[p.id]) pct += p.pct; });
    C.base = base; C.each = each; C.cps = base * fr;
    C.click = (cm + base * pct) * fr * (now < clickFrenzyUntil ? 777 : 1) * (now < eyeUntil ? 25 : 1);
  }
  function discount() {
    var d = 1;
    if (S.up.disc1) d -= 0.04;
    if (S.up.disc2) d -= 0.04;
    if (S.heaven.h_bulk) d -= 0.05;
    if (Date.now() < haggleUntil) d *= 0.7;
    return d;
  }
  function cost(b, n) {
    var o = S.b[b.id] || 0;
    return Math.ceil(b.base * Math.pow(GROWTH, o) * (Math.pow(GROWTH, n) - 1) / (GROWTH - 1) * discount());
  }
  function maxN(b) {
    var o = S.b[b.id] || 0, unit = b.base * Math.pow(GROWTH, o) * discount();
    if (unit <= 0 || S.v < unit) return 0;
    var n = Math.min(1000, Math.floor(Math.log(1 + S.v * (GROWTH - 1) / unit) / Math.log(GROWTH)));
    while (n > 0 && cost(b, n) > S.v) n--;
    return n;
  }
  function qty(b) { return mode === 'max' ? Math.max(1, maxN(b)) : mode; }
  function maxMana() {
    return (20 + 3 * (S.b.server || 0) + 6 * (S.b.lua || 0)) * (S.heaven.h_mana ? 1.5 : 1) * (S.up.mag1 ? 1.5 : 1);
  }
  function frenzyDur() { return 30000 * (S.up.gold3 ? 1.5 : 1) * (S.heaven.h_gold ? 1.5 : 1); }
  function potential() {
    var n = Math.floor(Math.cbrt(life(S) / CHIP_BASE));
    return Math.max(0, n - S.chips);
  }

  // ---------- milestones ----------
  var M = [];
  function addM(id, name, desc, test) { M.push({ id: id, name: name, desc: desc, test: test }); }
  [[1, 'First squeeze'], [100, 'Hundred squeezes'], [1000, 'Thumb workout'], [10000, 'Carpal tunnel'], [100000, 'Squeeze champion'], [1e6, 'Million squeezes']].forEach(function (a) {
    addM('clk' + a[0], a[1], 'Click Verity ' + fmt(a[0]) + ' times.', function (s) { return s.clicks >= a[0]; });
  });
  [[1e3, 'Pocket change'], [1e5, 'Smiley stash'], [1e6, 'Millionaire'], [1e8, 'Hundred million smiles'], [1e9, 'Billion smiles'], [1e11, 'Verity vault'], [1e13, 'Verity cosmos'], [1e15, 'Past counting'], [1e18, 'Unholy abundance']].forEach(function (a) {
    addM('tot' + a[0], a[1], 'Make ' + fmt(a[0]) + ' Verity over all your runs.', function (s) { return life(s) >= a[0]; });
  });
  B.forEach(function (b) {
    [[1, 'Hello, ' + b.name], [25, b.name + ' crew'], [100, b.name + ' empire']].forEach(function (a) {
      addM('b_' + b.id + a[0], a[1], 'Own ' + a[0] + ' ' + b.name + (a[0] > 1 ? 's.' : '.'), function (s) { return (s.b[b.id] || 0) >= a[0]; });
    });
  });
  [[1, 'Lucky day'], [7, 'Lucky streak'], [27, 'Gold rush']].forEach(function (a) {
    addM('gold' + a[0], a[1], 'Click ' + a[0] + ' golden Verity.', function (s) { return s.gold >= a[0]; });
  });
  [[10, 'Trickle'], [1e3, 'Stream'], [1e5, 'Torrent'], [1e7, 'Flood'], [1e9, 'Ocean'], [1e11, 'Tsunami'], [1e13, 'Deluge']].forEach(function (a) {
    addM('cps' + a[0], a[1], 'Reach ' + fmt(a[0]) + ' Verity per second.', function () { return C.base >= a[0]; });
  });
  addM('cast1', 'Spellcaster', 'Cast a spell.', function (s) { return s.casts >= 1; });
  addM('cast25', 'Archmage', 'Cast 25 spells.', function (s) { return s.casts >= 25; });
  addM('asc1', 'Born again', 'Ascend for the first time.', function (s) { return s.asc >= 1; });
  addM('asc5', 'Many lives', 'Ascend 5 times.', function (s) { return s.asc >= 5; });
  addM('chip10', 'Halo', 'Hold 10 Heavenly Chips.', function (s) { return s.chips >= 10; });
  addM('chip100', 'Saint', 'Hold 100 Heavenly Chips.', function (s) { return s.chips >= 100; });
  addM('crit1', 'Critical hit', 'Land a lucky click.', function (s) { return s.crits >= 1; });
  addM('crit100', 'Crit machine', 'Land 100 lucky clicks.', function (s) { return s.crits >= 100; });
  addM('play1', 'Dedicated', 'Play for one hour.', function (s) { return s.play >= 3600; });
  addM('play10', 'Devoted', 'Play for ten hours.', function (s) { return s.play >= 36000; });
  var MMAP = {}; M.forEach(function (m) { MMAP[m.id] = m; });

  // ---------- save / load ----------
  function sanitize(d) {
    var s = fresh();
    if (!d || typeof d !== 'object') throw new Error('bad');
    ['v', 'total', 'clicks', 'gold', 'casts', 'asc', 'chips', 'spent', 'lifeBase', 'mana', 'crits', 'play', 't'].forEach(function (k) {
      if (typeof d[k] === 'number' && isFinite(d[k]) && d[k] >= 0) s[k] = d[k];
    });
    B.forEach(function (b) { var n = d.b && d.b[b.id]; if (typeof n === 'number' && n > 0) s.b[b.id] = Math.floor(n); });
    U.forEach(function (u) { if (d.up && d.up[u.id]) s.up[u.id] = true; });
    M.forEach(function (m) { if (d.ach && d.ach[m.id]) s.ach[m.id] = true; });
    H.forEach(function (h) { if (d.heaven && d.heaven[h.id]) s.heaven[h.id] = true; });
    return s;
  }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY) || localStorage.getItem(OLDKEY); } catch (e) { return; }
    if (!raw) return;
    try { S = sanitize(JSON.parse(raw)); } catch (e) { /* ignore a bad save */ }
  }
  function save() { try { S.t = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  function gain(n) { S.v += n; S.total += n; }

  // ---------- elements ----------
  var stage = $('stage');
  var elCount = $('count'), elCps = $('cps'), elCpc = $('cpc'), elToast = $('toast'), elTicker = $('ticker');
  var elB = $('buildings'), elUp = $('upgrades'), elUpEmpty = $('upEmpty'), elUpSummary = $('upSummary');
  var elSpells = $('spells'), elSpellLock = $('spellLock'), elManaBox = $('manaBox'), elManaFill = $('manaFill'), elManaTxt = $('manaTxt');
  var elTiles = $('tiles'), elMileInfo = $('mileInfo'), elMileCount = $('mileCount');
  var elHeavenLock = $('heavenLock'), elHeavenBody = $('heavenBody'), elHeavenInfo = $('heavenInfo'), elAscend = $('ascend'), elHeavenList = $('heavenList'), elHeavenOwned = $('heavenOwned');
  var elBuffs = $('buffs'), hubStat = $('hubStat');
  var toastTimer = 0;
  function toast(msg, ms) {
    elToast.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.textContent = ''; }, ms || 4000);
  }
  function row(extra) {
    var btn = el('button', 'vc-item off');
    btn.type = 'button';
    btn.innerHTML = '<span class="nm"></span><span class="ds"></span>' + (extra || '') + '<span class="cost"></span><span class="own"></span>';
    return btn;
  }
  function setOff(btn, can) { btn.classList.toggle('off', !can); btn.setAttribute('aria-disabled', can ? 'false' : 'true'); }

  // ---------- tabs ----------
  var tabBtns = Array.prototype.slice.call(document.querySelectorAll('.vc-tabs [data-tab]'));
  function openTab(name) {
    tabBtns.forEach(function (b) {
      var on = b.getAttribute('data-tab') === name;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      $('pane-' + b.getAttribute('data-tab')).hidden = !on;
    });
  }
  tabBtns.forEach(function (b, i) {
    b.addEventListener('click', function () { openTab(b.getAttribute('data-tab')); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = tabBtns[(i + d + tabBtns.length) % tabBtns.length];
      n.focus(); openTab(n.getAttribute('data-tab'));
    });
  });

  // ---------- helpers list ----------
  var bRows = {};
  B.forEach(function (b) {
    var btn = row('<span class="mk"></span>');
    btn.setAttribute('data-id', b.id);
    btn.querySelector('.nm').textContent = b.name;
    btn.querySelector('.ds').textContent = b.desc;
    elB.appendChild(btn);
    bRows[b.id] = { btn: btn, mk: btn.querySelector('.mk'), cost: btn.querySelector('.cost'), own: btn.querySelector('.own') };
  });
  elB.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-id]'); if (!btn) return;
    var b = BMAP[btn.getAttribute('data-id')];
    var n = qty(b), c = cost(b, n);
    if (S.v < c) return;
    S.v -= c; S.b[b.id] = (S.b[b.id] || 0) + n;
    recalc(); render();
  });
  var BUY = [[1, 'buy1'], [10, 'buy10'], [100, 'buy100'], ['max', 'buyMax']];
  function setMode(n) {
    mode = n;
    BUY.forEach(function (k) { $(k[1]).setAttribute('aria-pressed', String(k[0] === n)); });
    render();
  }
  BUY.forEach(function (k) { $(k[1]).addEventListener('click', function () { setMode(k[0]); }); });

  // ---------- upgrades ----------
  var upKey = '', UP_SHOWN = 14;
  function renderUpgrades() {
    var avail = U.filter(function (u) { return !S.up[u.id] && u.ok(S); }).sort(function (a, b) { return a.cost - b.cost; });
    var shown = avail.slice(0, UP_SHOWN);
    var key = shown.map(function (u) { return u.id; }).join(',') + '|' + avail.length;
    if (key !== upKey) {
      upKey = key;
      elUp.textContent = '';
      shown.forEach(function (u) {
        var btn = row();
        btn.setAttribute('data-up', u.id);
        var nm = btn.querySelector('.nm');
        nm.textContent = u.name;
        nm.appendChild(el('span', 'vc-cat ' + u.cat.toLowerCase(), u.cat));
        btn.querySelector('.ds').textContent = u.desc;
        btn.querySelector('.cost').textContent = 'Cost ' + fmt(u.cost);
        btn.querySelector('.own').remove();
        elUp.appendChild(btn);
      });
      if (avail.length > shown.length) elUp.appendChild(el('p', 'vc-empty', (avail.length - shown.length) + ' more upgrades waiting. Buy these to see them.'));
      elUpEmpty.hidden = avail.length > 0;
    }
    var bought = 0; U.forEach(function (u) { if (S.up[u.id]) bought++; });
    elUpSummary.textContent = bought + ' of ' + U.length + ' bought';
    var canCount = 0;
    Array.prototype.forEach.call(elUp.querySelectorAll('[data-up]'), function (btn) {
      var can = S.v >= UMAP[btn.getAttribute('data-up')].cost;
      if (can) canCount++;
      setOff(btn, can);
    });
    var bd = $('bdgUp'); bd.hidden = canCount === 0; bd.textContent = canCount;
  }
  elUp.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-up]'); if (!btn) return;
    var u = UMAP[btn.getAttribute('data-up')];
    if (S.up[u.id] || S.v < u.cost) return;
    S.v -= u.cost; S.up[u.id] = true;
    toast(u.name + ' bought.');
    recalc(); render();
  });

  // ---------- spellbook ----------
  var SP = [
    { id: 'conj', name: 'Conjure Verity', cost: 10, desc: 'Makes Verity from nothing: 15% of your bank or 30 minutes of production, whichever is less.',
      run: function () { var g = (Math.min(S.v * 0.15, C.base * 1800) + 13) * (S.up.mag3 ? 1.5 : 1); gain(g); toast('Conjured ' + fmt(g) + ' Verity.', 5000); return true; } },
    { id: 'hype', name: 'Hype Train', cost: 20, desc: 'Starts a frenzy: everything makes 7 times as much.',
      run: function () { frenzyUntil = Date.now() + frenzyDur(); toast('Hype Train! Production is x7.', 5000); return true; } },
    { id: 'fate', name: 'Force the Hand', cost: 14, desc: 'Summons a golden Verity right now.',
      run: function () { if (goldEl) { toast('A golden Verity is already out there.'); return false; } spawnGold(); return true; } },
    { id: 'eye',  name: 'Evil Eye', cost: 18, desc: 'Verity stares back: every click is worth 25 times as much for 20 seconds.',
      run: function () { eyeUntil = Date.now() + 20000; toast('The Evil Eye opens. Clicks are x25.', 5000); return true; } },
    { id: 'haggle', name: 'Haggle', cost: 24, desc: 'Helpers cost 30% less for 60 seconds.',
      run: function () { haggleUntil = Date.now() + 60000; toast('Haggled! Helpers are 30% cheaper.', 5000); return true; } }
  ];
  var spRows = {};
  SP.forEach(function (sp) {
    var btn = row();
    btn.setAttribute('data-spell', sp.id);
    btn.querySelector('.nm').textContent = sp.name;
    btn.querySelector('.ds').textContent = sp.desc;
    btn.querySelector('.cost').textContent = 'Costs ' + sp.cost + ' mana';
    btn.querySelector('.own').textContent = sp.cost;
    elSpells.appendChild(btn);
    spRows[sp.id] = btn;
  });
  function spellsOpen() { return (S.b.server || 0) >= 1 || S.casts > 0; }
  elSpells.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-spell]'); if (!btn) return;
    var sp = SP.filter(function (x) { return x.id === btn.getAttribute('data-spell'); })[0];
    if (!spellsOpen() || S.mana < sp.cost) return;
    if (sp.run() === false) return;
    S.mana -= sp.cost; S.casts += 1;
    recalc(); render();
  });

  // ---------- milestones ----------
  var tileEls = M.map(function (m) {
    var t = el('button', 'vc-tile'); t.type = 'button'; t.setAttribute('data-m', m.id);
    elTiles.appendChild(t);
    return t;
  });
  elTiles.addEventListener('click', function (e) {
    var t = e.target.closest('[data-m]'); if (!t) return;
    var m = MMAP[t.getAttribute('data-m')];
    tileEls.forEach(function (x) { x.classList.toggle('sel', x === t); });
    elMileInfo.textContent = S.ach[m.id] ? m.name + ': ' + m.desc : 'Locked. ' + m.desc;
  });
  function checkMilestones() {
    M.forEach(function (m) {
      if (!S.ach[m.id] && m.test(S)) { S.ach[m.id] = true; toast('Milestone: ' + m.name, 5000); }
    });
  }

  // ---------- heaven ----------
  var hKey = '', armedAscend = false, ascendTimer = 0;
  function renderHeaven() {
    var pot = potential();
    var show = S.chips > 0 || pot > 0 || S.asc > 0;
    elHeavenLock.hidden = show; elHeavenBody.hidden = !show;
    var bd = $('bdgHeaven'); bd.hidden = pot < 1; bd.textContent = '+' + pot;
    if (!show) {
      var need = CHIP_BASE;
      elHeavenLock.querySelector('b').textContent = fmt(Math.min(life(S), need)) + ' / ' + fmt(need);
      $('heavenBar').style.width = Math.min(100, life(S) / need * 100) + '%';
      return;
    }
    var avail = S.chips - S.spent;
    var nextAt = Math.pow(S.chips + pot + 1, 3) * CHIP_BASE;
    elHeavenInfo.textContent = 'You hold ' + S.chips + ' Heavenly Chips (' + avail + ' to spend). Each chip makes everything 1% stronger forever. Lifetime Verity: ' + fmt(life(S)) + '. Next chip at ' + fmt(nextAt) + '.';
    if (!armedAscend) elAscend.textContent = pot > 0 ? 'Ascend for ' + pot + ' chip' + (pot > 1 ? 's' : '') : 'Ascend (no chips to earn yet)';
    elAscend.disabled = pot < 1;
    var list = H.filter(function (h) { return !S.heaven[h.id]; });
    var key = list.map(function (h) { return h.id; }).join(',');
    if (key !== hKey) {
      hKey = key;
      elHeavenList.textContent = '';
      list.forEach(function (h) {
        var btn = row();
        btn.setAttribute('data-heaven', h.id);
        btn.querySelector('.nm').textContent = h.name;
        btn.querySelector('.ds').textContent = h.desc;
        btn.querySelector('.cost').textContent = 'Costs ' + h.cost + ' chip' + (h.cost > 1 ? 's' : '');
        btn.querySelector('.own').textContent = h.cost;
        elHeavenList.appendChild(btn);
      });
    }
    Array.prototype.forEach.call(elHeavenList.querySelectorAll('[data-heaven]'), function (btn) {
      setOff(btn, avail >= HMAP[btn.getAttribute('data-heaven')].cost);
    });
    var have = H.filter(function (h) { return S.heaven[h.id]; }).map(function (h) { return h.name; });
    elHeavenOwned.textContent = have.length ? 'Owned: ' + have.join(', ') + '.' : '';
  }
  elHeavenList.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-heaven]'); if (!btn) return;
    var h = HMAP[btn.getAttribute('data-heaven')];
    if (S.heaven[h.id] || S.chips - S.spent < h.cost) return;
    S.spent += h.cost; S.heaven[h.id] = true;
    toast(h.name + ' unlocked.');
    recalc(); render();
  });
  elAscend.addEventListener('click', function () {
    var pot = potential();
    if (pot < 1) return;
    if (!armedAscend) {
      armedAscend = true;
      elAscend.textContent = 'Click again: this run resets for ' + pot + ' chip' + (pot > 1 ? 's' : '');
      ascendTimer = setTimeout(function () { armedAscend = false; render(); }, 5000);
      return;
    }
    clearTimeout(ascendTimer); armedAscend = false;
    S.chips += pot; S.lifeBase += S.total; S.asc += 1;
    S.v = 0; S.total = 0; S.b = {}; S.up = {};
    var start = S.heaven.h_rich ? 1e6 : S.heaven.h_start ? 777 : 0;
    S.v = start; S.total = start;
    if (S.heaven.h_crew) { S.b.roller = 5; S.b.physgun = 2; }
    S.mana = Math.min(S.mana, maxMana());
    frenzyUntil = 0; clickFrenzyUntil = 0; eyeUntil = 0; haggleUntil = 0; removeGold(); scheduleGold(); upKey = '~';
    toast('You ascended and earned ' + pot + ' Heavenly Chip' + (pot > 1 ? 's' : '') + '.', 7000);
    save(); recalc(); render();
  });

  // ---------- stats + save tools ----------
  var STAT_DEFS = [
    ['Made this run', function () { return fmt(S.total); }],
    ['Lifetime Verity', function () { return fmt(life(S)); }],
    ['Per second', function () { return fmtRate(C.cps); }],
    ['Per click', function () { return fmt(C.click); }],
    ['Clicks', function () { return fmt(S.clicks); }],
    ['Lucky clicks', function () { return fmt(S.crits); }],
    ['Helpers owned', function () { return fmt(owned(S)); }],
    ['Golden clicked', function () { return fmt(S.gold); }],
    ['Spells cast', function () { return fmt(S.casts); }],
    ['Ascensions', function () { return fmt(S.asc); }],
    ['Heavenly chips', function () { return fmt(S.chips); }],
    ['Time played', function () { return fmtTime(S.play); }]
  ];
  var elStats = $('stats'), statEls = STAT_DEFS.map(function (d) {
    var box = el('div', 'vc-stat'); box.appendChild(el('span', '', d[0])); var b = el('b', '', '0'); box.appendChild(b);
    elStats.appendChild(box); return b;
  });
  var saveBox = $('saveBox'), saveMsg = $('saveMsg');
  function encodeSave() { save(); return btoa(JSON.stringify(S)); }
  $('saveExport').addEventListener('click', function () {
    var code = encodeSave(); saveBox.value = code; saveBox.select();
    var done = function () { saveMsg.textContent = 'Save code copied. Keep it somewhere safe.'; };
    try { navigator.clipboard.writeText(code).then(done, function () { saveMsg.textContent = 'Copy the code from the box above.'; }); }
    catch (e) { saveMsg.textContent = 'Copy the code from the box above.'; }
  });
  $('saveImport').addEventListener('click', function () {
    var code = saveBox.value.trim();
    if (!code) { saveMsg.textContent = 'Paste a save code into the box first.'; return; }
    try {
      var next = sanitize(JSON.parse(atob(code)));
      S = next; frenzyUntil = clickFrenzyUntil = eyeUntil = haggleUntil = 0; upKey = '~'; hKey = '~';
      save(); recalc(); render(); saveMsg.textContent = 'Save loaded.'; saveBox.value = '';
    } catch (e) { saveMsg.textContent = 'That save code did not work.'; }
  });
  var resetBtn = $('reset'), resetTimer = 0, armed = false;
  resetBtn.addEventListener('click', function () {
    if (!armed) {
      armed = true; resetBtn.textContent = 'Click again to wipe everything';
      resetTimer = setTimeout(function () { armed = false; resetBtn.textContent = 'Reset game'; }, 4000);
      return;
    }
    clearTimeout(resetTimer); armed = false; resetBtn.textContent = 'Reset game';
    S = fresh(); frenzyUntil = clickFrenzyUntil = eyeUntil = haggleUntil = 0; removeGold(); scheduleGold(); upKey = '~'; hKey = '~';
    save(); recalc(); toast('Game reset.'); render();
  });

  // ---------- render ----------
  var buffEls = [0, 1, 2, 3].map(function (i) { var b = el('span', 'vc-buff b' + (i + 1)); b.hidden = true; elBuffs.appendChild(b); return b; });
  function setBuff(i, until, label, now) {
    var on = now < until; buffEls[i].hidden = !on;
    if (on) buffEls[i].textContent = label + ' ' + Math.ceil((until - now) / 1000) + 's';
  }
  function render() {
    var now = Date.now();
    elCount.textContent = fmt(Math.floor(S.v));
    elCps.textContent = fmtRate(C.cps);
    elCpc.textContent = fmt(C.click);
    setBuff(0, frenzyUntil, 'Frenzy x7', now);
    setBuff(1, clickFrenzyUntil, 'Click x777', now);
    setBuff(2, eyeUntil, 'Evil Eye x25', now);
    setBuff(3, haggleUntil, 'Haggle -30%', now);

    B.forEach(function (b) {
      var r = bRows[b.id], n = qty(b), c = cost(b, n), have = S.b[b.id] || 0;
      r.cost.textContent = 'Cost ' + fmt(c) + (n > 1 ? ' for ' + n : '');
      r.own.textContent = have;
      var share = C.base > 0 ? Math.round(C.each[b.id] * have / C.base * 100) : 0;
      r.mk.textContent = 'Each makes ' + fmtRate(C.each[b.id]) + '/s' + (have ? ' · ' + fmtRate(C.each[b.id] * have) + '/s total (' + share + '%)' : '');
      setOff(r.btn, S.v >= c);
    });
    renderUpgrades();

    var open = spellsOpen(), mx = maxMana();
    elSpellLock.hidden = open; elSpells.hidden = !open; elManaBox.hidden = !open;
    elManaFill.style.width = Math.min(100, (S.mana / mx) * 100) + '%';
    elManaTxt.textContent = 'Mana ' + Math.floor(S.mana) + ' / ' + Math.floor(mx);
    SP.forEach(function (sp) { setOff(spRows[sp.id], open && S.mana >= sp.cost); });

    var done = 0;
    M.forEach(function (m, i) {
      var on = !!S.ach[m.id];
      if (on) done++;
      tileEls[i].classList.toggle('on', on);
      tileEls[i].setAttribute('aria-label', (on ? m.name + ', unlocked. ' : 'Locked. ') + m.desc);
    });
    elMileCount.textContent = done + ' of ' + M.length + ' unlocked';
    renderHeaven();
    renderOrbit();
    STAT_DEFS.forEach(function (d, i) { statEls[i].textContent = d[1](); });
    hubStat.textContent = (S.total > 0 || S.asc > 0) ? fmt(Math.floor(S.v)) + ' Verity · ' + fmtRate(C.cps) + ' per second' : 'Not started yet';
  }

  // ---------- clicking ----------
  $('ball').addEventListener('click', function (e) {
    var v = C.click, crit = false;
    if (S.heaven.h_crit && Math.random() < 0.05) { v *= 10; crit = true; S.crits += 1; }
    gain(v); S.clicks += 1;
    var box = stage.getBoundingClientRect();
    var x = e.clientX ? e.clientX - box.left : box.width / 2;
    var y = e.clientY ? e.clientY - box.top : box.height / 2;
    var p = el('span', 'vc-pop' + (crit ? ' crit' : ''), (crit ? 'LUCKY! +' : '+') + fmt(v));
    p.style.left = x + 'px'; p.style.top = (y - 20) + 'px';
    stage.appendChild(p);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
    render();
  });

  // ---------- golden Verity ----------
  function scheduleGold() {
    var wait = (40 + Math.random() * 50) * 1000;
    if (S.up.gold1) wait *= 0.7;
    if (S.heaven.h_luck) wait *= 0.75;
    nextGold = Date.now() + wait;
  }
  function removeGold() {
    if (goldEl && goldEl.parentNode) goldEl.parentNode.removeChild(goldEl);
    goldEl = null; clearTimeout(goldTimer);
  }
  function goldClicked() {
    removeGold();
    S.gold += 1;
    var r = Math.random();
    if (r < 0.45) {
      frenzyUntil = Date.now() + frenzyDur();
      toast('Frenzy! Everything makes 7 times as much.', 6000);
    } else if (r < 0.85) {
      var bonus = (Math.min(S.v * 0.15, C.base * 900) + 13) * (S.up.gold4 ? 1.5 : 1) * (S.heaven.h_gold ? 1.5 : 1);
      gain(bonus);
      toast('Lucky! +' + fmt(bonus) + ' Verity.', 6000);
    } else if (r < 0.95) {
      clickFrenzyUntil = Date.now() + 13000 * (S.up.gold5 ? 2 : 1);
      toast('Click frenzy! Each click is worth 777 times as much.', 6000);
    } else {
      var have = B.filter(function (b) { return (S.b[b.id] || 0) > 0; });
      var pick = have.length ? have[Math.floor(Math.random() * have.length)] : B[0];
      S.b[pick.id] = (S.b[pick.id] || 0) + 1;
      toast('A free ' + pick.name + ' joined you.', 6000);
    }
    scheduleGold(); recalc(); render();
  }
  function spawnGold() {
    if (goldEl) return;
    goldEl = el('button', 'vc-golden');
    goldEl.type = 'button'; goldEl.setAttribute('aria-label', 'Golden Verity, click for a bonus');
    var img = el('img'); img.src = IMG; img.alt = ''; goldEl.appendChild(img);
    goldEl.style.left = (8 + Math.random() * 78) + 'vw';
    goldEl.style.top = (14 + Math.random() * 62) + 'vh';
    goldEl.addEventListener('click', goldClicked);
    document.body.appendChild(goldEl);
    goldTimer = setTimeout(function () { removeGold(); scheduleGold(); }, 13000 * (S.up.gold2 ? 1.5 : 1));
  }

  // ---------- falling smileys ----------
  var reduce = false;
  try { reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduce = false; }
  var falling = 0;
  function spawnFall() {
    var f = el('span', 'vc-fall');
    var size = 12 + Math.random() * 14;
    f.style.width = size + 'px'; f.style.height = size + 'px';
    f.style.left = (Math.random() * 96) + '%';
    f.style.animationDuration = (4 + Math.random() * 4) + 's';
    f.addEventListener('animationend', function () { if (f.parentNode) f.parentNode.removeChild(f); falling--; });
    stage.appendChild(f); falling++;
  }

  // ---------- little Verities: one per Roller, orbiting the big one ----------
  var elOrbit = $('orbit');
  var RINGS = [
    { r: 0.60, cap: 14, dur: 48, rd: 'normal',  bd: 'reverse' },
    { r: 0.67, cap: 20, dur: 66, rd: 'reverse', bd: 'normal' },
    { r: 0.74, cap: 26, dur: 56, rd: 'normal',  bd: 'reverse' },
    { r: 0.81, cap: 32, dur: 80, rd: 'reverse', bd: 'normal' }
  ];
  var RING_CAP = RINGS.reduce(function (a, R) { return a + R.cap; }, 0);
  var ringEls = [], ringBorn = Date.now(), orbitN = -1;
  RINGS.forEach(function (R) {
    var d = el('div', 'vc-ring');
    d.setAttribute('style', '--dur:' + R.dur + 's;--rd:' + R.rd + ';--bd:' + R.bd);
    elOrbit.appendChild(d); ringEls.push(d);
  });
  function renderOrbit() {
    var total = Math.min(S.b.roller || 0, RING_CAP);
    if (total === orbitN) return;
    orbitN = total;
    var left = total, age = (Date.now() - ringBorn) / 1000;
    RINGS.forEach(function (R, ri) {
      var n = Math.min(left, R.cap); left -= n;
      var ring = ringEls[ri];
      ring.textContent = '';
      for (var j = 0; j < n; j++) {
        var a = (j / n) * Math.PI * 2 + ri * 0.5;
        var cs = Math.cos(a), sn = Math.sin(a);
        var s = el('span', 'vc-vm');
        s.setAttribute('style',
          'left:' + (50 + R.r * 100 * cs).toFixed(2) + '%;top:' + (50 + R.r * 100 * sn).toFixed(2) + '%;' +
          '--tx:' + (-cs * 70).toFixed(0) + '%;--ty:' + (-sn * 70).toFixed(0) + '%;' +
          'animation-duration:' + (2 + ((j * 7 + ri * 3) % 10) / 5).toFixed(2) + 's;' +
          'animation-delay:-' + (((j * 13 + ri * 5) % 20) / 10).toFixed(1) + 's');
        var im = el('img'); im.src = IMG; im.alt = ''; im.draggable = false;
        im.style.animationDelay = '-' + (age % R.dur).toFixed(2) + 's';
        s.appendChild(im);
        ring.appendChild(s);
      }
    });
  }

  // ---------- news ticker ----------
  function headlines() {
    var nm = playerName || 'Someone';
    var h = [
      'Local ball declared "extremely round" by experts.',
      'Study finds 9 out of 10 smileys prefer being clicked. The 10th is smiling anyway.',
      'Breaking: the ball remains yellow. The grin remains concerning.',
      'Scientists confirm the smile reaches the eyes. The eyes are not reassured.',
      'Verity™ trademark dispute: nobody can agree what the ™ stands for.',
      'Man spawns 400 props on the ground. "They were friends," he says.',
      'Dentists report Verity has "a lot of teeth. Like, a lot."',
      'Pavement reports feeling "very walked on" this week.',
      nm + ' spotted clicking Verity. Verity spotted clicking back.',
      'Witnesses say ' + nm + ' has "a very good clicking arm."'
    ];
    if (S.clicks >= 50) h.push('Thumb specialists report record demand for hand cream.');
    if ((S.b.roller || 0) >= 5) h.push('Rollers form a union and demand flatter pavement.');
    if ((S.b.physgun || 0) >= 5) h.push('Physgun inspector finds squeezing "mostly fine."');
    if ((S.b.spawner || 0) >= 1) h.push('Spawn menu now has 40 pages. Page 39 is all Verity.');
    if ((S.b.server || 0) >= 3) h.push('Server admin: "Please stop renaming every player to Verity."');
    if ((S.b.addon || 0) >= 1) h.push('Workshop addon "More Verity" hits the front page. Top comment: "needs more Verity."');
    if ((S.b.factory || 0) >= 1) h.push('Smiley Factory ships first pallet. Inspectors report every item is grinning.');
    if ((S.b.portal || 0) >= 1) h.push('Portal opens. Other maps appear to have Verity too.');
    if ((S.b.lua || 0) >= 1) h.push('Lua error on line 1: expected more Verity.');
    if ((S.b.gravity || 0) >= 1) h.push('Gravity Core switched on. Verity now falls up, but only on Tuesdays.');
    if ((S.b.loop || 0) >= 1) h.push('Time Loop delivers yesterday\'s Verity. Again.');
    if ((S.b.singular || 0) >= 1) h.push('Singularity opens. Witnesses describe "a lot of smiling."');
    if ((S.b.cult || 0) >= 1) h.push('Grin Cult hosts open day. Nobody remembers leaving.');
    if ((S.b.engine || 0) >= 1) h.push('Nightmare Engine passes safety inspection. Inspector has not been seen since.');
    if ((S.b.overlord || 0) >= 1) h.push('The Overlord has noticed you, ' + nm + '. It is still smiling.');
    if (S.gold >= 1) h.push('Golden Verity sightings up 300 percent. Experts say "shiny."');
    if (S.casts >= 1) h.push('Wizard guild asks Verity to stop casting spells without a license.');
    if (S.chips > 0) h.push('Heavenly Verity spotted above the clouds. It was smiling. Of course it was.');
    if (C.cps >= 100) h.push('Economists warn of a Verity bubble. The bubble is grinning.');
    return h;
  }
  var lastNews = '';
  function nextNews() {
    var h = headlines(), pick = h[Math.floor(Math.random() * h.length)];
    if (h.length > 1) { var guard = 0; while (pick === lastNews && guard++ < 10) pick = h[Math.floor(Math.random() * h.length)]; }
    lastNews = pick;
    elTicker.classList.add('fade');
    setTimeout(function () { elTicker.textContent = pick; elTicker.classList.remove('fade'); }, 400);
  }

  // ---------- player name ----------
  function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME); }
  var playerName = '';
  try { playerName = cleanName(localStorage.getItem(NAMEKEY)); } catch (e) { playerName = ''; }
  var nameEditing = false;
  var nameEl = $('view-name'), nameForm = $('nameForm'), nameInput = $('nameInput'), nameMsg = $('nameMsg'), nameCancel = $('nameCancel'), chip = $('playerChip');
  function applyName() {
    chip.hidden = !playerName;
    $('chipName').textContent = playerName;
    $('heroEyebrow').textContent = playerName ? 'WELCOME BACK, ' + playerName.toUpperCase() : 'YOUR NEXT FAVORITE GAME IS HERE';
    $('vcWho').textContent = '';
    if (playerName) { $('vcWho').appendChild(document.createTextNode('Playing as ')); $('vcWho').appendChild(el('b', '', playerName)); }
  }
  function openNamePage(editing) {
    nameEditing = !!editing;
    nameInput.value = editing ? playerName : '';
    nameMsg.textContent = '';
    nameCancel.hidden = !(editing && playerName);
    $('nameTitle').textContent = editing ? 'Change your name' : 'What should we call you?';
    setView('name');
    try { nameInput.focus(); nameInput.select(); } catch (e) { /* ignore */ }
  }
  nameForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = cleanName(nameInput.value);
    if (!n) { nameMsg.textContent = 'Type a name to continue.'; nameInput.focus(); return; }
    playerName = n; nameEditing = false;
    try { localStorage.setItem(NAMEKEY, playerName); } catch (err) { /* keep it for this visit only */ }
    applyName();
    toast('Welcome, ' + playerName + '.', 4000);
    setView(viewFromHash());
  });
  nameCancel.addEventListener('click', function () { nameEditing = false; setView(viewFromHash()); });
  chip.addEventListener('click', function () { openNamePage(true); });

  // ---------- site: intro, game hub, routing ----------
  var introEl = $('intro'), hubEl = $('hub'), gameEl = $('view-game');
  var introDone = false, loaderDone = false, loadFailsafe = 0;
  function setView(v) {
    if (!playerName || nameEditing) v = 'name';
    nameEl.hidden = v !== 'name';
    hubEl.hidden = v !== 'hub';
    gameEl.hidden = v !== 'game';
    document.body.setAttribute('data-view', v);
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
  }
  function viewFromHash() {
    var h = '';
    try { h = (location.hash || '').replace(/^#/, ''); } catch (e) { h = ''; }
    return h === 'verity-clicker' ? 'game' : 'hub';
  }
  function go(name) {
    try { if (location.hash !== '#' + name) location.hash = name; } catch (e) { /* ignore */ }
    setView(name === 'verity-clicker' ? 'game' : 'hub');
  }
  function afterIntro() {
    setView(viewFromHash());
    if (!playerName) { try { nameInput.focus(); } catch (e) { /* ignore */ } }
  }
  var loaderEl = $('loader');
  function endLoader() {
    if (loaderDone) return;
    loaderDone = true;
    clearTimeout(loadFailsafe);
    loaderEl.classList.add('out');
    afterIntro();
    setTimeout(function () { loaderEl.hidden = true; }, 700);
  }
  function startLoader() {
    var vid = $('loadVid');
    if (reduce || !loaderEl || !vid) { endLoader(); return; }
    loaderEl.hidden = false;
    loadFailsafe = setTimeout(endLoader, 30000);
    vid.addEventListener('ended', function () { setTimeout(endLoader, 250); });
    vid.addEventListener('error', endLoader);
    var started = vid.play();
    if (started && started.catch) { started.catch(function () { setTimeout(endLoader, 1200); }); }
  }
  function endIntro() {
    if (introDone) return;
    introDone = true;
    introEl.classList.add('out');
    setTimeout(function () { introEl.hidden = true; }, 700);
    startLoader();
  }
  function initSite() {
    document.body.setAttribute('data-view', 'intro');
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      e.preventDefault();
      go(a.getAttribute('href').slice(1));
    });
    window.addEventListener('hashchange', function () { if (introDone && loaderDone) setView(viewFromHash()); });
    $('skip').addEventListener('click', function (e) { e.stopPropagation(); endIntro(); });
    introEl.addEventListener('click', endIntro);
    $('skipLoad').addEventListener('click', function (e) { e.stopPropagation(); endLoader(); });
    loaderEl.addEventListener('click', endLoader);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== ' ') return;
      if (!introDone) { e.preventDefault(); endIntro(); }
      else if (!loaderDone) { e.preventDefault(); endLoader(); }
    });
    if (reduce) { introDone = true; loaderDone = true; introEl.hidden = true; loaderEl.hidden = true; afterIntro(); }
    else {
      var vid = $('introVid');
      var failsafe = setTimeout(endIntro, 20000);
      if (vid) {
        vid.addEventListener('ended', function () { clearTimeout(failsafe); setTimeout(endIntro, 250); });
        vid.addEventListener('error', function () { clearTimeout(failsafe); endIntro(); });
        var started = vid.play();
        if (started && started.catch) { started.catch(function () { clearTimeout(failsafe); setTimeout(endIntro, 1200); }); }
      } else { clearTimeout(failsafe); setTimeout(endIntro, 1500); }
    }
  }

  // ---------- main loop ----------
  var last = Date.now(), lastSave = Date.now(), lastNewsAt = Date.now();
  function tick() {
    var now = Date.now();
    var dt = Math.min(600, Math.max(0, (now - last) / 1000));
    last = now;
    recalc();
    if (C.cps > 0) gain(C.cps * dt);
    S.play += dt;
    var mx = maxMana();
    S.mana = Math.min(mx, S.mana + (mx / 150) * dt * (S.up.mag2 ? 2 : 1));
    if (!goldEl && now >= nextGold && !gameEl.hidden) spawnGold();
    checkMilestones();
    if (!reduce && !document.hidden && !gameEl.hidden && falling < 24 && Math.random() < Math.min(0.4, Math.log10(C.cps + 1) * 0.06)) spawnFall();
    if (now - lastNewsAt > 9000) { lastNewsAt = now; nextNews(); }
    if (now - lastSave > 8000) { save(); lastSave = now; }
    render();
  }
  window.addEventListener('pagehide', save);

  // ---------- start ----------
  var welcomeLine = 'Welcome to Verity™. Please click responsibly.';
  load(); scheduleGold(); recalc();
  if (S.heaven.h_night && S.t > 0) {
    var away = Math.min(Math.max(0, (Date.now() - S.t) / 1000), 8 * 3600);
    if (away >= 60 && C.base > 0) {
      var earned = C.base * 0.1 * away;
      gain(earned);
      welcomeLine = 'Welcome back! Your Night Shift made ' + fmt(earned) + ' Verity in ' + fmtTime(away) + '.';
    }
  }
  openTab('helpers'); setMode(1);
  applyName();
  elTicker.textContent = welcomeLine;
  render();
  initSite();
  setInterval(tick, 100);
})();

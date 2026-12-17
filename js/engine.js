/* FOOTBALL CAREER SIMULATOR — THE LEGEND
   Core engine: world construction, squads, calendar, season, matches, saves.
   Classic script, no build step. Exposes window.FCL.ENGINE.
*/
(function () {
  'use strict';
  const D = FCL.DATA;
  const E = FCL.ENGINE = FCL.ENGINE || {};
  const $ = (id) => document.getElementById(id);

  /* ============================== utils ============================== */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const chance = (p) => Math.random() < p;
  const uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const avg = (a) => a.length ? sum(a) / a.length : 0;
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const round = (v, d) => { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parseISO = (s) => { const p = String(s).slice(0, 10).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12, 0, 0, 0); };
  const addDays = (s, n) => { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); };
  const diffDays = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);
  const monthOf = (s) => parseISO(s).getMonth() + 1;
  const dayOf = (s) => parseISO(s).getDate();
  const dow = (s) => parseISO(s).getDay();
  const seasonLabel = (y) => y + '/' + String(y + 1).slice(2);
  const money = (n) => {
    n = Number(n || 0);
    if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(2).replace('.', ',') + ' млрд €';
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1).replace('.', ',') + ' млн €';
    if (Math.abs(n) >= 1e4) return Math.round(n / 1e3) + ' тыс. €';
    return Math.round(n).toLocaleString('ru-RU') + ' €';
  };
  const num = (n) => Math.round(Number(n) || 0).toLocaleString('ru-RU');
  const pct = (n) => Math.round(Number(n) || 0) + '%';
  const dateLabel = (s) => { const d = parseISO(s); return d.getDate() + ' ' + D.MONTHS[d.getMonth()] + ' ' + d.getFullYear(); };
  const dateShort = (s) => { const d = parseISO(s); return d.getDate() + ' ' + D.MONTHS_SHORT[d.getMonth()]; };
  const weekday = (s) => ['вс','пн','вт','ср','чт','пт','сб'][dow(s)];
  const nowISO = () => new Date().toISOString();
  const firstWeekdayOnOrAfter = (y, m, day, targetDow) => {
    const d = new Date(y, m - 1, day, 12);
    while (d.getDay() !== targetDow) d.setDate(d.getDate() + 1);
    return iso(d);
  };

  E.u = { clamp, rand, ri, pick, chance, uid, sum, avg, shuffle, round, iso, parseISO, addDays, diffDays, monthOf, dayOf, dow, seasonLabel, money, num, pct, dateLabel, dateShort, weekday, nowISO };

  /* ============================== names ============================== */
  function langFor(country) { return D.NAME_POOLS.LANG_BY_COUNTRY[country] || 'en'; }
  function genName(country) {
    const lang = langFor(country);
    const f = D.NAME_POOLS.FIRST_NAMES[lang] || D.NAME_POOLS.FIRST_NAMES.en;
    const l = D.NAME_POOLS.LAST_NAMES[lang] || D.NAME_POOLS.LAST_NAMES.en;
    return { first: pick(f), last: pick(l), full: '' };
  }
  function makeFullName(first, last) { return (first + ' ' + last).trim(); }
  function splitName(full) {
    const a = String(full || '').trim().split(/\s+/);
    if (a.length === 1) return { first: a[0], last: '' };
    return { first: a[0], last: a.slice(1).join(' ') };
  }
  function shortName(p) {
    if (!p) return '—';
    if (p.nick) return p.nick;
    const last = p.last || p.name || '';
    return last.length > 15 ? last.slice(0, 14) + '…' : last;
  }

  /* ============================== ratings ============================== */
  const POS_BIAS = {
    GK:  { pace:-18, acceleration:-16, dribbling:-20, ballControl:-14, shortPass:-8, longPass:-4, vision:-8, finishing:-35, shotPower:-20, heading:-12, tackling:-18, interceptions:-8, defending:-12, stamina:-10, strength:-2, positioning:2, reaction:5, jumping:3, leadership:0, composure:3, agility:-2, crossing:-14, freeKick:-18, penalties:-25 },
    CB:  { pace:-3, acceleration:-3, dribbling:-7, ballControl:-5, shortPass:-2, longPass:1, vision:-5, finishing:-16, shotPower:-8, heading:8, tackling:7, interceptions:7, defending:9, stamina:1, strength:6, positioning:5, reaction:3, jumping:6, leadership:3, composure:3, agility:-3, crossing:-6, freeKick:-10, penalties:-8 },
    LB:  { pace:5, acceleration:5, dribbling:1, ballControl:0, shortPass:1, longPass:2, vision:0, finishing:-10, shotPower:-5, heading:-2, tackling:4, interceptions:4, defending:4, stamina:6, strength:-2, positioning:3, reaction:2, jumping:0, leadership:0, composure:1, agility:4, crossing:7, freeKick:-4, penalties:-6 },
    RB:  { pace:5, acceleration:5, dribbling:1, ballControl:0, shortPass:1, longPass:2, vision:0, finishing:-10, shotPower:-5, heading:-2, tackling:4, interceptions:4, defending:4, stamina:6, strength:-2, positioning:3, reaction:2, jumping:0, leadership:0, composure:1, agility:4, crossing:7, freeKick:-4, penalties:-6 },
    CDM: { pace:-3, acceleration:-3, dribbling:-2, ballControl:1, shortPass:4, longPass:5, vision:3, finishing:-12, shotPower:-4, heading:3, tackling:8, interceptions:9, defending:8, stamina:5, strength:5, positioning:6, reaction:3, jumping:2, leadership:3, composure:4, agility:-2, crossing:-2, freeKick:-2, penalties:-4 },
    CM:  { pace:0, acceleration:0, dribbling:2, ballControl:4, shortPass:7, longPass:6, vision:6, finishing:-5, shotPower:0, heading:-2, tackling:2, interceptions:2, defending:1, stamina:6, strength:0, positioning:3, reaction:2, jumping:-2, leadership:2, composure:3, agility:2, crossing:2, freeKick:2, penalties:0 },
    CAM: { pace:2, acceleration:3, dribbling:6, ballControl:7, shortPass:7, longPass:5, vision:9, finishing:5, shotPower:3, heading:-4, tackling:-4, interceptions:-3, defending:-6, stamina:0, strength:-3, positioning:4, reaction:3, jumping:-4, leadership:1, composure:4, agility:6, crossing:4, freeKick:6, penalties:5 },
    LW:  { pace:8, acceleration:9, dribbling:8, ballControl:6, shortPass:3, longPass:2, vision:4, finishing:4, shotPower:2, heading:-6, tackling:-6, interceptions:-5, defending:-8, stamina:2, strength:-4, positioning:2, reaction:3, jumping:-4, leadership:0, composure:2, agility:8, crossing:7, freeKick:5, penalties:4 },
    RW:  { pace:8, acceleration:9, dribbling:8, ballControl:6, shortPass:3, longPass:2, vision:4, finishing:4, shotPower:2, heading:-6, tackling:-6, interceptions:-5, defending:-8, stamina:2, strength:-4, positioning:2, reaction:3, jumping:-4, leadership:0, composure:2, agility:8, crossing:7, freeKick:5, penalties:4 },
    ST:  { pace:5, acceleration:6, dribbling:5, ballControl:4, shortPass:0, longPass:-2, vision:1, finishing:10, shotPower:8, heading:5, tackling:-10, interceptions:-9, defending:-12, stamina:2, strength:4, positioning:7, reaction:6, jumping:4, leadership:0, composure:4, agility:4, crossing:-3, freeKick:-2, penalties:8 }
  };
  const GK_BIAS = { gkReflexes: 6, gkHandling: 4, gkPositioning: 4, gkDistribution: 2, gkRushing: 3, gkCatching: 5 };

  function calcOvr(p) {
    if (!p || !p.attrs) return 50;
    const pos = p.pos || 'CM';
    if (pos === 'GK') {
      const w = D.POSITION_WEIGHTS.GK;
      let v = 0, s = 0;
      for (const k in w) { v += (p.gk[k] || p.attrs[k] || 50) * w[k]; s += w[k]; }
      return clamp(Math.round(v / s), 1, 99);
    }
    const w = D.POSITION_WEIGHTS[pos] || D.POSITION_WEIGHTS.CM;
    let v = 0, s = 0;
    for (const k in w) { v += (p.attrs[k] || 50) * w[k]; s += w[k]; }
    return clamp(Math.round(v / s), 1, 99);
  }
  E.calcOvr = calcOvr;

  function attrsFor(pos, ovr, variance) {
    const bias = POS_BIAS[pos] || POS_BIAS.CM;
    const attrs = {};
    D.ATTRS.forEach(([k]) => {
      attrs[k] = clamp(round(ovr + (bias[k] || 0) + rand(-7, 7) + rand(-(variance || 2), variance || 2), 0), 22, 99);
    });
    return attrs;
  }
  function gkFor(pos, ovr) {
    if (pos !== 'GK') return { gkReflexes: 20, gkHandling: 18, gkPositioning: 20, gkDistribution: 18, gkRushing: 18, gkCatching: 18 };
    const out = {};
    for (const k in GK_BIAS) out[k] = clamp(round(ovr + GK_BIAS[k] + rand(-6, 6), 0), 25, 99);
    return out;
  }

  function ageFactor(age) {
    if (age <= 17) return 1.35;
    if (age <= 20) return 1.2;
    if (age <= 23) return 1.1;
    if (age <= 27) return 1.0;
    if (age <= 29) return .9;
    if (age <= 31) return .75;
    if (age <= 33) return .55;
    if (age <= 35) return .35;
    return .2;
  }
  function ovrForAgeDelta(base, fromAge, toAge) {
    let v = base;
    for (let a = fromAge; a < toAge; a++) {
      if (a < 24) v += rand(.5, 2.2);
      else if (a < 28) v += rand(-.2, .8);
      else if (a < 31) v -= rand(.2, 1.1);
      else if (a < 34) v -= rand(.8, 2);
      else v -= rand(1.5, 3);
    }
    return clamp(Math.round(v), 35, 97);
  }
  function valueFor(p) {
    const ovr = p.ovr || calcOvr(p);
    const age = p.age || 24;
    const pot = p.potential || ovr;
    const base = Math.pow(Math.max(1, ovr - 42), 3) * 850;
    let m = 1;
    if (age <= 20) m = 1.45; else if (age <= 23) m = 1.35; else if (age <= 27) m = 1.2; else if (age <= 29) m = .95; else if (age <= 31) m = .65; else if (age <= 33) m = .38; else m = .18;
    m *= 1 + Math.max(0, pot - ovr) / 80;
    m *= .75 + (p.reputation || 50) / 100;
    return clamp(Math.round(base * m / 10000) * 10000, 50000, 250000000);
  }
  function wageFor(ovr, clubPower, leagueId) {
    const lg = D.LEAGUE_BY_ID[leagueId] || { base: 60 };
    const factor = .7 + ((lg.base || 60) / 100) * 1.3;
    const pw = .65 + (clubPower || 70) / 120;
    const v = Math.pow(Math.max(1, ovr - 45), 2.65) * 1.8 * factor * pw;
    return Math.max(1200, Math.round(v / 500) * 500);
  }

  function makePlayer(o) {
    o = o || {};
    const pos = o.pos || 'CM';
    const ovr = clamp(Math.round(o.ovr || 65), 35, 95);
    const age = clamp(Math.round(o.age || 23), 15, 42);
    const attrs = o.attrs || attrsFor(pos, ovr, o.variance || 2);
    const gk = o.gk || gkFor(pos, ovr);
    const nm = o.name ? splitName(o.name) : (o.first ? { first: o.first, last: o.last || '' } : genName(o.country || 'Англия'));
    const p = {
      id: o.id || uid('p'), first: nm.first, last: nm.last, nick: o.nick || '',
      name: makeFullName(nm.first, nm.last), country: o.country || 'Неизвестно',
      flag: D.FLAGS[o.country] || '🏳️', nationality: o.nationality || o.country || 'Неизвестно',
      dob: o.dob || (o.birthYear ? o.birthYear + '-01-01' : (yStart() - age) + '-' + pad(ri(1, 12)) + '-' + pad(ri(1, 28))),
      age, height: o.height || ri(170, 195), weight: o.weight || ri(65, 91),
      foot: o.foot || (chance(.73) ? 'Правая' : 'Левая'), pos, altPos: o.altPos || altFor(pos),
      number: o.number || 0, clubId: o.clubId || null, clubName: '',
      ovr, potential: clamp(o.potential || ovr + ri(0, 7), ovr, 96),
      attrs, gk, real: !!o.real, generated: !o.real, source: o.source || 'generated',
      morale: o.morale || ri(62, 84), fitness: o.fitness || ri(88, 100), form: o.form || round(rand(5.8, 7.4), 1),
      sharpness: o.sharpness || ri(55, 80), reputation: o.reputation || clamp(ovr - 12 + (o.real ? 6 : 0), 10, 98),
      popularity: o.popularity || clamp((ovr - 45) * 1.3 + (o.real ? 10 : 0), 1, 100),
      injured: o.injured || null, suspension: 0, status: o.status || 'rotation',
      contract: o.contract || { years: ri(1, 4), wage: wageFor(ovr, 72, 'eng'), signed: yStart(), release: 0, bonus: 0 },
      traits: o.traits || [], captain: false, viceCaptain: false,
      seasonStats: newStats(), careerStats: newStats(), byClub: {}, matchLog: [],
      awards: [], trophies: [], transfers: [], training: { focus: 'balanced', intensity: 2, sessions: 0 },
      relations: { coach: o.coachRel || 50, board: 50, teammates: 50, fans: 50, agent: 55 },
      isUser: false
    };
    p.clubName = o.clubName || '';
    p.value = valueFor(p);
    return p;
  }
  function altFor(pos) {
    const map = { GK: 'GK', CB: 'CDM', LB: 'LW', RB: 'RW', CDM: 'CB', CM: 'CAM', CAM: 'CM', LW: 'ST', RW: 'ST', ST: 'LW' };
    return map[pos] || 'CM';
  }
  function yStart() { return E.S ? E.S.season : new Date().getFullYear(); }
  function newStats() {
    return { apps: 0, starts: 0, minutes: 0, goals: 0, assists: 0, shots: 0, shotsOn: 0, passes: 0, passesOk: 0, dribbles: 0, dribblesOk: 0, tackles: 0, interceptions: 0, cardsY: 0, cardsR: 0, ratingSum: 0, ratingCount: 0, motm: 0, xg: 0, chances: 0, saves: 0, cleanSheets: 0, conceded: 0, penalties: 0 };
  }
  E.newStats = newStats;
  function avgRating(st) { return st && st.ratingCount ? round(st.ratingSum / st.ratingCount, 2) : 0; }
  E.avgRating = avgRating;

  /* ============================== real data conversions ============================== */
  const STAR_RATINGS = {
    'Криштиану Роналду': 94, 'Лионель Месси': 94, 'Неймар': 92, 'Килиан Мбаппе': 92, 'Эрлинг Холанд': 91,
    'Джуд Беллингем': 90, 'Винисиус Жуниор': 91, 'Мохамед Салах': 90, 'Кевин Де Брюйне': 91,
    'Роберт Левандовски': 91, 'Гарри Кейн': 90, 'Карим Бензема': 90, 'Лука Модрич': 89,
    'Тони Кроос': 89, 'Серхио Рамос': 88, 'Андрес Иньеста': 88, 'Хави': 87, 'Златан Ибрагимович': 89,
    'Луис Суарес': 89, 'Гарет Бейл': 88, 'Эден Азар': 89, 'Поль Погба': 87, 'Антуан Гризманн': 88,
    'Вирджил ван Дейк': 90, 'Тибо Куртуа': 89, 'Алиссон': 89, 'Мануэль Нойер': 90,
    'Серхио Агуэро': 89, 'Давид Сильва': 88, 'Яя Туре': 87, 'Фрэнк Лэмпард': 88,
    'Стивен Джеррард': 88, 'Уэйн Руни': 88, 'Робин ван Перси': 87, 'Алексис Санчес': 87,
    'Пьер-Эмерик Обамеянг': 86, 'Серхио Бусquets': 87, 'Серхио Бускетс': 87,
    'Джанлуиджи Буффон': 89, 'Джорджо Кьеллини': 87, 'Андреа Пирло': 88,
    'Хамес Родригес': 86, 'Тьяго Силва': 87, 'Маркиньос': 86, 'Каземиро': 86,
    'Анхель Ди Мария': 87, 'Эдинсон Кавани': 87, 'Джанлука Виалли': 82
  };
  const STAR_NATIONS = {
    'Гарет Бейл':'Уэльс','Луис Суарес':'Уругвай','Криштиану Роналду':'Португалия','Неймар':'Бразилия',
    'Эден Азар':'Бельгия','Эрлинг Холанд':'Норвегия','Джуд Беллингем':'Англия','Килиан Мбаппе':'Франция',
    'Гарри Кейн':'Англия','Винисиус Жуниор':'Бразилия','Поль Погба':'Франция','Филиппе Коутиньо':'Бразилия',
    'Антуан Гризманн':'Франция','Жуан Феликс':'Португалия','Энцо Фернандес':'Аргентина','Деклан Райс':'Англия',
    'Мойзес Кайседо':'Эквадор','Ромелу Лукаку':'Бельгия','Харри Магуайр':'Англия','Джек Грилиш':'Англия',
    'Мохамед Салах':'Египет','Кевин Де Брюйне':'Бельгия','Роберт Левандовски':'Польша','Карим Бензема':'Франция',
    'Лука Модрич':'Хорватия','Тони Кроос':'Германия','Серхио Рамос':'Испания','Андрес Иньеста':'Испания',
    'Хави':'Испания','Златан Ибрагимович':'Швеция','Вирджил ван Дейк':'Нидерланды','Тибо Куртуа':'Бельгия',
    'Алиссон':'Бразилия','Мануэль Нойер':'Германия','Серхио Агуэро':'Аргентина','Давид Сильва':'Испания',
    'Яя Туре':'Кот-д’Ивуар','Фрэнк Лэмпард':'Англия','Стивен Джеррард':'Англия','Уэйн Руни':'Англия',
    'Робин ван Перси':'Нидерланды','Алексис Санчес':'Чили','Пьер-Эмерик Обамеянг':'Габон',
    'Серхио Бускетс':'Испания','Джанлуиджи Буффон':'Италия','Джорджо Кьеллини':'Италия','Андреа Пирло':'Италия',
    'Тьяго Силва':'Бразилия','Маркиньос':'Бразилия','Каземиро':'Бразилия','Анхель Ди Мария':'Аргентина',
    'Эдинсон Кавани':'Уругвай'
  };
  const TRANSFER_AGES = { 'Гарет Бейл':24, 'Луис Суарес':27, 'Криштиану Роналду':33, 'Неймар':25, 'Эден Азар':28, 'Эрлинг Холанд':22, 'Джуд Беллингем':20, 'Килиан Мбаппе':25, 'Гарри Кейн':30, 'Винисиус Жуниор':18, 'Поль Погба':23, 'Филиппе Коутиньо':25, 'Антуан Гризманн':28, 'Жуан Феликс':19, 'Энцо Фернандес':22, 'Деклан Райс':24, 'Мойзес Кайседо':21, 'Ромелу Лукаку':24, 'Харри Магуайр':26, 'Джек Грилиш':25 };

  function playerFromCurrent(arr, club, year) {
    const name = arr[0], pos = arr[1] || 'CM', ovr = clamp(arr[2] || 70, 40, 94), listedAge = arr[3] || 25, nat = arr[4] || club.country;
    const age = clamp(listedAge + (year - 2025), 15, 42);
    const p = makePlayer({ name, pos, ovr: clamp(ovr + (age < listedAge ? Math.min(2, listedAge - age) : 0), 40, 95), age, country: nat, real: true, source: 'squad', clubId: club.id, clubName: club.name, potential: clamp(ovr + (age < 23 ? ri(3, 9) : 0), ovr, 95) });
    p.ovr = calcOvr(p);
    p.value = valueFor(p);
    return p;
  }
  function playerFromSeed(arr, club, year) {
    const name = arr[0], pos = arr[1] || 'CM', base = arr[2] || 70, baseAge = arr[3] || 25, nat = arr[4] || club.country;
    const age = baseAge + (year - 2007);
    if (age > 39) return null;
    const ovr = ovrForAgeDelta(base, baseAge, age);
    const p = makePlayer({ name, pos, ovr, age, country: nat, real: true, source: 'history', clubId: club.id, clubName: club.name, potential: clamp(ovr + (age < 24 ? ri(2, 8) : 0), ovr, 96) });
    p.ovr = calcOvr(p);
    p.value = valueFor(p);
    return p;
  }
  function playerFromTransfer(t, year, club) {
    const name = t.p || 'Неизвестный игрок';
    const pos = t.pos || 'CM';
    const nat = STAR_NATIONS[name] || 'Неизвестно';
    const baseAge = TRANSFER_AGES[name] || ri(21, 28);
    const age = clamp(baseAge + (E.S ? E.S.season : year) - year, 16, 38);
    let ovr = STAR_RATINGS[name] || Math.max(62, (club.power || 72) - 4 + ri(-3, 3));
    if (age >= 32) ovr -= (age - 31) * 2;
    ovr = clamp(ovr, 50, 95);
    const p = makePlayer({ name, pos, ovr, age, country: nat, real: true, source: 'transfer', clubId: club.id, clubName: club.name, potential: clamp(ovr + (age < 23 ? ri(2, 7) : 0), ovr, 95) });
    p.ovr = calcOvr(p);
    p.value = valueFor(p);
    return p;
  }

  /* ============================== squad construction ============================== */
  function fillRoster(roster, club, year, minSize) {
    const target = minSize || 22;
    const want = { GK: 2, CB: 3, LB: 1, RB: 1, CDM: 2, CM: 2, CAM: 1, LW: 1, RW: 1, ST: 2 };
    const count = {}; roster.forEach(p => count[p.pos] = (count[p.pos] || 0) + 1);
    const positions = ['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST'];
    for (const pos of positions) {
      const need = (want[pos] || 1) - (count[pos] || 0);
      for (let i = 0; i < need; i++) {
        if (roster.length >= target + 4) break;
        const country = chance(.55) ? club.country : pick(D.COUNTRIES);
        const nm = genName(country);
        const age = ri(18, 33);
        const base = clamp(Math.round(club.power - 8 + rand(-4, 5) + (age < 22 ? -2 : 0)), 48, 88);
        const p = makePlayer({ name: makeFullName(nm.first, nm.last), pos, age, ovr: base, country, clubId: club.id, clubName: club.name, potential: clamp(base + (age < 23 ? ri(4, 14) : ri(0, 5)), base, 93), source: 'generated' });
        roster.push(p); count[pos] = (count[pos] || 0) + 1;
      }
    }
    while (roster.length < target) {
      const pos = pick(['CB','CM','LW','ST','RB','CDM']);
      const country = chance(.5) ? club.country : pick(D.COUNTRIES);
      const nm = genName(country);
      const age = ri(18, 32);
      const base = clamp(Math.round(club.power - 9 + rand(-4, 6)), 48, 87);
      roster.push(makePlayer({ name: makeFullName(nm.first, nm.last), pos, age, ovr: base, country, clubId: club.id, clubName: club.name, potential: clamp(base + (age < 23 ? ri(3, 12) : 2), base, 92), source: 'generated' }));
    }
    return roster;
  }

  function assignNumbers(roster) {
    const used = new Set();
    const order = roster.slice().sort((a, b) => (b.ovr || 0) - (a.ovr || 0));
    order.forEach((p, idx) => {
      let n = p.number;
      if (!n || used.has(n)) {
        const pref = { GK: [1, 12, 13, 25, 30], CB: [4, 5, 15, 24, 27], LB: [3, 6, 18, 26], RB: [2, 22, 23, 28], CDM: [6, 8, 16, 21], CM: [8, 14, 17, 20], CAM: [10, 7, 11, 19], LW: [11, 7, 17, 19], RW: [7, 11, 17, 19], ST: [9, 10, 19, 29] }[p.pos] || [10, 7, 11, 9, 14, 17, 21, 23];
        n = pref.find(x => !used.has(x)) || 30 + idx;
        while (used.has(n)) n++;
      }
      p.number = n; used.add(n);
    });
  }

  function buildRosterForClub(club, year, S) {
    let roster = [];
    const real = (window.REAL_SQUADS_FULL || {})[club.name];
    if (year >= 2024 && real && real.length) {
      roster = real.slice(0, 26).map(a => playerFromCurrent(a, club, year)).filter(Boolean);
    } else {
      const seed = (window.HISTORICAL_STARS || {})[club.name];
      if (seed && seed.length) {
        roster = seed.map(a => playerFromSeed(a, club, year)).filter(Boolean);
      }
      if (!roster.length) {
        // A few contemporary/famous names can still be known from the transfer feed.
        roster = [];
      }
    }
    if (roster.length < 18) fillRoster(roster, club, year, 22);
    // avoid identical duplicate names
    const seen = new Set();
    roster = roster.filter(p => { const k = p.name; if (seen.has(k)) return false; seen.add(k); return true; });
    if (roster.length < 18) fillRoster(roster, club, year, 22);
    roster.forEach(p => { p.clubId = club.id; p.clubName = club.name; });
    S.rosters[club.id] = roster;
    return roster;
  }

  function applyHistoricalTransfers(S, year) {
    if (year >= 2024) return;
    const feed = window.TRANSFER_ERA || {};
    for (let y = 2008; y <= year; y++) {
      const moves = feed[y] || [];
      for (const t of moves) {
        const toClub = D.CLUB_BY_NAME[t.t];
        if (!toClub || !S.rosters[toClub.id]) continue;
        const fromClub = D.CLUB_BY_NAME[t.f];
        let player = null, oldRoster = null;
        for (const cid in S.rosters) {
          const found = S.rosters[cid].find(p => p.name === t.p || (p.last && t.p.endsWith(p.last) && t.p.split(' ').length === 2));
          if (found) { player = found; oldRoster = S.rosters[cid]; break; }
        }
        if (!player) {
          player = playerFromTransfer(t, y, toClub);
          if (!player || player.age < 16) continue;
        }
        if (oldRoster && oldRoster !== S.rosters[toClub.id]) {
          const idx = oldRoster.indexOf(player);
          if (idx >= 0) oldRoster.splice(idx, 1);
        }
        player.clubId = toClub.id; player.clubName = toClub.name;
        const dest = S.rosters[toClub.id];
        if (!dest.find(p => p.id === player.id)) {
          dest.push(player);
          if (dest.length > 27) {
            const weakest = dest.filter(p => p.id !== player.id).sort((a,b) => (a.ovr||0) - (b.ovr||0))[0];
            if (weakest) dest.splice(dest.indexOf(weakest), 1);
          }
        }
      }
    }
    // balance every roster
    for (const cid in S.rosters) {
      const club = D.CLUB_BY_ID[cid];
      const roster = S.rosters[cid];
      if (!club) continue;
      if (roster.length < 18) fillRoster(roster, club, year, 22);
      // remove retired
      for (let i = roster.length - 1; i >= 0; i--) if (roster[i].age > 39) roster.splice(i, 1);
      if (roster.length < 18) fillRoster(roster, club, year, 22);
      roster.forEach(p => { p.ovr = calcOvr(p); p.value = valueFor(p); });
      assignNumbers(roster);
    }
  }

  function buildRosters(S) {
    const need = new Set();
    (S.leagueClubs[S.userLeagueId] || []).forEach(id => need.add(id));
    // top European clubs for matches and the transfer market
    const top = D.CLUBS.slice().sort((a,b) => b.power - a.power).slice(0, 56);
    top.forEach(c => need.add(c.id));
    // always include the user's club and its league rivals
    need.add(S.userClubId);
    need.forEach(cid => {
      const club = D.CLUB_BY_ID[cid];
      if (!club) return;
      if (!S.rosters[cid]) buildRosterForClub(club, S.season, S);
    });
    applyHistoricalTransfers(S, S.season);
    // ensure user league rosters even if outside top 56
    (S.leagueClubs[S.userLeagueId] || []).forEach(cid => {
      const club = D.CLUB_BY_ID[cid];
      if (!club) return;
      if (!S.rosters[cid]) buildRosterForClub(club, S.season, S);
      if (S.rosters[cid].length < 18) fillRoster(S.rosters[cid], club, S.season, 22);
      assignNumbers(S.rosters[cid]);
    });
  }

  function clubStrength(clubId, S) {
    const club = D.CLUB_BY_ID[clubId];
    if (!club) return 65;
    const roster = S.rosters[clubId];
    let r = club.power;
    if (roster && roster.length) {
      const best = roster.slice().sort((a,b) => b.ovr - a.ovr).slice(0, 11);
      r = club.power * 0.58 + avg(best.map(p => p.ovr)) * 0.42;
    }
    const form = (S.clubForm && S.clubForm[clubId]) || [];
    if (form.length) {
      const pts = form.slice(-5).reduce((s, r) => s + (r === 'W' ? 3 : r === 'D' ? 1 : 0), 0);
      r += (pts - 7.5) * 0.55;
    }
    return clamp(r, 45, 97);
  }
  E.clubStrength = clubStrength;

  /* ============================== tables & fixtures ============================== */
  function tableRow() { return { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }; }
  function createTable(clubIds) {
    const t = {};
    clubIds.forEach(id => { if (id) t[id] = tableRow(); });
    return t;
  }
  function sortTable(table, clubIds) {
    return (clubIds || Object.keys(table)).map(id => ({ id, ...table[id] })).filter(r => r && r.id).sort((a,b) =>
      (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) ||
      ((D.CLUB_BY_ID[b.id]?.power || 0) - (D.CLUB_BY_ID[a.id]?.power || 0)) ||
      String(a.id).localeCompare(String(b.id))
    );
  }
  E.sortTable = sortTable;
  function updateTable(table, homeId, awayId, hs, as) {
    if (!table[homeId] || !table[awayId]) return;
    const h = table[homeId], a = table[awayId];
    h.p++; a.p++; h.gf += hs; h.ga += as; a.gf += as; a.ga += hs;
    if (hs > as) { h.w++; h.pts += 3; a.l++; h.form.push('W'); a.form.push('L'); }
    else if (hs < as) { a.w++; a.pts += 3; h.l++; h.form.push('L'); a.form.push('W'); }
    else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('D'); a.form.push('D'); }
    h.form = h.form.slice(-5); a.form = a.form.slice(-5);
  }
  E.updateTable = updateTable;

  function makeRoundRobin(ids) {
    const arr = shuffle(ids.slice());
    if (arr.length % 2) arr.push(null);
    const n = arr.length, rounds = [];
    for (let r = 0; r < n - 1; r++) {
      const pairs = [];
      for (let i = 0; i < n / 2; i++) {
        const a = arr[i], b = arr[n - 1 - i];
        if (a && b) pairs.push([a, b]);
      }
      rounds.push(pairs);
      arr.splice(1, 0, arr.pop());
    }
    const second = rounds.map(round => round.map(([a,b]) => [b,a]));
    return rounds.concat(second);
  }
  E.makeRoundRobin = makeRoundRobin;

  function isIntlWindow(date) {
    const m = monthOf(date), d = dayOf(date);
    return (m === 9 && d <= 10) || (m === 10 && d >= 5 && d <= 15) || (m === 11 && d >= 8 && d <= 18) ||
      (m === 3 && d >= 18 && d <= 30) || (m === 6 && d <= 12);
  }
  function roundDates(league, count, year) {
    const sm = league.startMonth || 8, em = league.endMonth || 5;
    const endYear = em < sm ? year + 1 : year;
    let d = new Date(year, sm - 1, 1, 12);
    while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    const end = new Date(endYear, em, 15, 12);
    const all = [];
    while (d <= end) {
      const s = iso(d);
      const m = monthOf(s), dd = dayOf(s);
      const winter = league.winterBreak && ((m === 12 && dd >= 20) || (m === 1 && dd <= 10));
      if (!winter && !isIntlWindow(s)) all.push(s);
      d.setDate(d.getDate() + 7);
    }
    if (all.length <= count) {
      // fill with midweek dates if the league is compact
      const extra = [];
      for (let i = 0; i < count; i++) extra.push(addDays(firstWeekdayOnOrAfter(year, sm, 8, 3), i * 7));
      return extra.slice(0, count);
    }
    const out = [];
    for (let i = 0; i < count; i++) out.push(all[Math.round(i * (all.length - 1) / Math.max(1, count - 1))]);
    return out;
  }

  function buildLeagueFixtures(S) {
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    const clubIds = S.leagueClubs[S.userLeagueId] || [];
    if (!league || clubIds.length < 4) return;
    const rounds = makeRoundRobin(clubIds);
    const dates = roundDates(league, rounds.length, S.season);
    const fixtures = [];
    rounds.forEach((pairs, ri2) => {
      const date = dates[ri2];
      pairs.forEach(([h, a], idx) => {
        fixtures.push({ id: 'lg_' + S.season + '_' + S.userLeagueId + '_' + ri2 + '_' + idx, date, round: ri2 + 1, compId: league.id, comp: league.name, type: 'league', homeId: h, awayId: a, played: false, hs: 0, as: 0 });
      });
    });
    S.leagueFixtures[S.userLeagueId] = fixtures;
    // user schedule from league fixtures
    fixtures.forEach(f => {
      if (f.homeId === S.userClubId || f.awayId === S.userClubId) {
        S.fixtures.push({ ...f, stage: 'Тур ' + f.round });
      }
    });
  }

  function addOtherLeagueTables(S) {
    D.LEAGUES.forEach(l => {
      if (l.id === S.userLeagueId) return;
      const ids = (S.leagueClubs[l.id] || []);
      S.tables[l.id] = createTable(ids);
      S.otherRound[l.id] = 0;
    });
    S.tables[S.userLeagueId] = createTable(S.leagueClubs[S.userLeagueId]);
  }

  function simulateOtherLeagueRound(S, leagueId) {
    const ids = shuffle(S.leagueClubs[leagueId] || []);
    const table = S.tables[leagueId];
    if (!table || ids.length < 2) return;
    for (let i = 0; i + 1 < ids.length; i += 2) {
      const a = ids[i], b = ids[i+1];
      const sa = clubStrength(a, S), sb = clubStrength(b, S);
      const r = quickScore(sa + 2.2, sb, S);
      updateTable(table, a, b, r.hs, r.as);
      addClubForm(S, a, r.hs > r.as ? 'W' : r.hs < r.as ? 'L' : 'D');
      addClubForm(S, b, r.as > r.hs ? 'W' : r.as < r.hs ? 'L' : 'D');
    }
    S.otherRound[leagueId] = (S.otherRound[leagueId] || 0) + 1;
  }

  function addClubForm(S, clubId, r) {
    S.clubForm = S.clubForm || {};
    if (!S.clubForm[clubId]) S.clubForm[clubId] = [];
    S.clubForm[clubId].push(r);
    S.clubForm[clubId] = S.clubForm[clubId].slice(-5);
  }
  E.addClubForm = addClubForm;

  function quickScore(attack, defence, S) {
    const diff = attack - defence;
    const expA = clamp(1.32 + diff * 0.055 + 0.16, 0.15, 4.4);
    const expB = clamp(1.32 - diff * 0.055, 0.15, 4.4);
    let a = poisson(expA), b = poisson(expB);
    // keep extraordinary results possible, but rare
    a = Math.min(a, 6); b = Math.min(b, 6);
    if (a - b >= 5) b++;
    if (b - a >= 5) a++;
    return { hs: a, as: b };
  }
  function poisson(lambda) {
    let L = Math.exp(-lambda), k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L && k < 12);
    return k - 1;
  }
  E.poisson = poisson;

  /* ============================== user player ============================== */
  function createUserPlayer(cfg) {
    const country = cfg.country || 'Англия';
    const pos = cfg.pos || 'CAM';
    const path = cfg.path || 'mid';
    const age = clamp(Number(cfg.age) || 18, 16, 25);
    const club = D.CLUB_BY_ID[cfg.clubId] || D.CLUBS[0];
    const league = D.LEAGUE_BY_ID[club.leagueId] || D.LEAGUES[0];
    let base = 64, pot = 86;
    if (path === 'academy') { base = ri(52, 60); pot = ri(85, 94); }
    else if (path === 'topAcademy') { base = ri(55, 63); pot = ri(89, 96); }
    else if (path === 'small') { base = ri(61, 69); pot = ri(78, 88); }
    else if (path === 'mid') { base = ri(67, 74); pot = ri(80, 90); }
    else { base = ri(69, 77); pot = ri(82, 92); }
    base = clamp(base + Math.max(0, age - 18) * 1.2, 52, 84);
    pot = clamp(pot + Math.max(0, age - 18) * 1.0, base + 3, 96);
    const attrs = attrsFor(pos, base, 2);
    const gk = gkFor(pos, base);
    const p = makePlayer({
      first: cfg.first, last: cfg.last, nick: cfg.nick, pos, altPos: cfg.altPos || altFor(pos),
      age, dob: cfg.dob || (E.S && E.S.season ? (E.S.season - age) + '-01-01' : '2005-01-01'),
      country, nationality: cfg.nationality || country, height: cfg.height || 182, weight: cfg.weight || 76,
      foot: cfg.foot || 'Правая', number: cfg.number || 10, clubId: club.id, clubName: club.name,
      ovr: base, potential: pot, attrs, gk, real: true, source: 'user', status: path === 'first' ? 'starter' : path === 'mid' ? 'rotation' : path === 'small' ? 'starter' : 'academy',
      reputation: path === 'first' ? 38 : path === 'mid' ? 25 : 12, popularity: 2,
      contract: { years: 3, wage: wageFor(base, club.power, club.leagueId), signed: E.S.season, release: 0, bonus: 0 }
    });
    p.isUser = true; p.id = 'user_player'; p.appearance = cfg.appearance || { skin: 2, hair: 'short', hairColor: 'dark', build: 'normal' };
    p.ovr = calcOvr(p); p.value = valueFor(p);
    p.contract.wage = Math.round(p.contract.wage * (path === 'topAcademy' ? 0.7 : path === 'academy' ? 0.45 : 1));
    p.contract.wage = Math.max(800, p.contract.wage);
    p.relations.coach = path === 'topAcademy' ? 42 : path === 'academy' ? 46 : 55;
    p.training = { focus: 'balanced', intensity: 2, sessions: 0 };
    return p;
  }

  function addUserToClub(S) {
    const club = D.CLUB_BY_ID[S.userClubId];
    if (!club) return;
    if (!S.rosters[club.id]) S.rosters[club.id] = [];
    const roster = S.rosters[club.id];
    const existing = roster.findIndex(p => p.id === S.player.id);
    if (existing >= 0) roster.splice(existing, 1);
    // pick a shirt number; if chosen is used, keep it and change the other player (club negotiation)
    const wanted = S.player.number || 10;
    const holder = roster.find(p => p.number === wanted);
    if (holder) {
      let n = 30;
      while (roster.some(p => p.number === n)) n++;
      holder.number = n;
      notifyUser(S, 'Номер занят', 'Номер ' + wanted + ' был занят. Клуб предложил вам другой вариант, а владелец номера получил новый номер.', 'club');
    }
    roster.push(S.player);
    assignNumbers(roster);
    // keep the requested number for the user when available
    if (!roster.some(p => p.number === wanted && p.id !== S.player.id)) S.player.number = wanted;
    S.player.clubId = club.id; S.player.clubName = club.name;
  }

  /* ============================== social / finance / life init ============================== */
  function initMeta(S) {
    const p = S.player;
    S.finance = {
      balance: Math.round(rand(2000, 12000) * (p.status === 'starter' ? 3 : 1)),
      weeklyWage: p.contract.wage, bonus: 0, sponsorIncome: 0, expenses: 0,
      sponsors: [], assets: [], investments: [], transactions: [],
      taxRate: .35, lastTax: 0
    };
    S.social = {
      followers: { instagram: ri(300, 3000), tiktok: ri(100, 2500), youtube: ri(30, 800), x: ri(50, 1200), telegram: ri(20, 500) },
      posts: [], comments: [], lastPostWeek: -1, platform: 'instagram'
    };
    S.life = {
      relationship: 'single', partner: null, partnerLove: 0, family: [], children: 0,
      friends: [], stress: 18, happiness: 70, energy: 100, events: [], home: 'Арендованная квартира', cars: [],
      charity: 0, vacations: 0
    };
    S.news = [];
    S.inbox = [];
    S.offers = [];
    S.sponsorOffers = [];
    S.market = [];
    S.awardsHistory = [];
    S.clubForm = {};
    S.otherRound = {};
    S.transferHistory = [];
    S.press = { pending: false, lastWeek: -1 };
    S.settings = { speed: 1, sound: true, notifications: true, difficulty: S.difficulty || 'realistic' };
  }

  function notifyUser(S, title, text, cat, important) {
    S.news.unshift({ id: uid('n'), date: S.date, cat: cat || 'club', title, text, important: !!important, read: false });
    if (S.news.length > 160) S.news.length = 160;
  }
  E.notify = notifyUser;

  /* ============================== new career ============================== */
  E.newCareer = function (cfg) {
    const season = clamp(Number(cfg.season) || 2013, 2013, 2025);
    const mode = cfg.mode === 'alt' ? 'alt' : 'historical';
    const club = D.CLUB_BY_ID[cfg.clubId] || D.CLUBS[0];
    const S = {
      version: 1, slot: cfg.slot || 'career-1', createdAt: nowISO(), updatedAt: nowISO(),
      mode, difficulty: cfg.difficulty || 'realistic', season, date: season + '-07-01',
      phase: 'preseason', userClubId: club.id, userLeagueId: club.leagueId,
      rosters: {}, leagueClubs: {}, tables: {}, leagueFixtures: {}, otherRound: {}, clubForm: {},
      fixtures: [], pendingFixture: null, cups: {}, euro: null, euroAll: null, national: null,
      player: null, news: [], inbox: [], offers: [], sponsorOffers: [], market: [], transferHistory: [],
      finance: null, social: null, life: null, press: null, settings: null, awardsHistory: [],
      history: [], seasonSummary: null, retired: false, coach: null, lastWeekly: '', lastMonthly: '',
      lastMatchResult: null, debug: false
    };
    E.S = S;
    // leagues for the selected season
    D.LEAGUES.forEach(l => {
      const ids = D.clubsForLeague(l.id, season).map(c => c.id);
      if (l.id === club.leagueId && !ids.includes(club.id)) ids.push(club.id);
      S.leagueClubs[l.id] = ids;
    });
    S.player = createUserPlayer({ ...cfg, clubId: club.id });
    initMeta(S);
    buildRosters(S);
    addUserToClub(S);
    addOtherLeagueTables(S);
    buildLeagueFixtures(S);
    initPreseason(S);
    initCup(S);
    initEurope(S);
    initNational(S);
    initMarket(S);
    buildInitialNews(S);
    S.fixtures.sort((a, b) => a.date.localeCompare(b.date));
    // starter contract / club context
    S.pendingFixture = null;
    E.save(S.slot);
    return S;
  };

  function initPreseason(S) {
    const dates = [S.season + '-07-12', S.season + '-07-19', S.season + '-07-26'];
    const pool = D.CLUBS.filter(c => c.id !== S.userClubId && c.power > 65).slice(0, 80);
    dates.forEach((date, i) => {
      const opp = pick(pool);
      if (!opp) return;
      S.fixtures.push({ id: 'fr_' + S.season + '_' + i, date, type: 'friendly', comp: 'Товарищеский матч', stage: 'Предсезон', homeId: S.userClubId, awayId: opp.id, played: false, hs: 0, as: 0 });
    });
  }

  function initMarket(S) {
    const free = [];
    const nations = ['Англия','Испания','Бразилия','Франция','Германия','Италия','Аргентина','Португалия','Нигерия','Сенегал'];
    for (let i = 0; i < 38; i++) {
      const country = pick(nations);
      const nm = genName(country);
      const pos = pick(['GK','CB','LB','RB','CDM','CM','CAM','LW','RW','ST']);
      const age = ri(19, 33);
      const ovr = clamp(ri(62, 80), 55, 84);
      const p = makePlayer({ name: makeFullName(nm.first, nm.last), pos, age, ovr, country, potential: clamp(ovr + ri(0, 7), ovr, 90), source: 'free' });
      p.clubId = null; p.clubName = 'Свободный агент';
      free.push(p);
    }
    S.market = free;
  }

  function buildInitialNews(S) {
    const club = D.CLUB_BY_ID[S.userClubId];
    const league = D.LEAGUE_BY_ID[club.leagueId];
    notifyUser(S, 'Добро пожаловать в ' + club.name, 'Сезон ' + seasonLabel(S.season) + ' начинается. ' + league.name + ' ждёт нового героя. Ваша история — в ваших руках.', 'club', true);
    if (S.mode === 'historical') notifyUser(S, 'Исторический режим', 'Составы, трансферы и турниры основаны на реальных событиях. Сгенерированные игроки помечены в профилях. Ваши решения могут изменить историю.', 'world');
    else notifyUser(S, 'Альтернативный режим', 'Мир свободен от исторических ограничений: трансферы, турниры и судьбы клубов будут развиваться по-новому.', 'world');
    notifyUser(S, 'Цель на сезон', 'Тренируйтесь, пробивайтесь в состав и помогите ' + club.name + ' добиться успеха. Тренер будет оценивать форму, а не только рейтинг.', 'club');
  }

  /* ============================== cup ============================== */
  function pickCupDates(S, league) {
    const y = S.season;
    const candidates = [
      y + '-09-24', y + '-11-05', y + '-12-17', y + '-02-04', y + '-04-15', y + '-05-20'
    ];
    return candidates;
  }
  function initCup(S) {
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    if (!league) return;
    const clubs = (S.leagueClubs[S.userLeagueId] || []).slice();
    if (clubs.length < 8) return;
    // 16 clubs: user plus strongest others
    const ranked = clubs.slice().sort((a,b) => D.CLUB_BY_ID[b].power - D.CLUB_BY_ID[a].power);
    let participants = ranked.slice(0, 16);
    if (!participants.includes(S.userClubId)) {
      participants = participants.slice(0, 15).concat([S.userClubId]);
    }
    participants = shuffle(participants);
    const dates = pickCupDates(S, league);
    const rounds = [];
    const names = participants.length > 12 ? ['1/8 финала','1/4 финала','1/2 финала','Финал'] : ['1/4 финала','1/2 финала','Финал'];
    let current = participants;
    for (let r = 0; r < names.length; r++) {
      const ties = [];
      for (let i = 0; i + 1 < current.length; i += 2) {
        ties.push({ homeId: current[i], awayId: current[i+1], winnerId: null, hs: null, as: null, pens: null, played: false });
      }
      rounds.push({ name: names[r], date: dates[r] || dates[dates.length - 1], ties, completed: false });
      current = new Array(ties.length).fill(null);
    }
    // if odd, bye
    S.cups[league.id] = { id: 'cup_' + league.id + '_' + S.season, name: league.cup, leagueId: league.id, rounds, winnerId: null, currentRound: 0 };
    scheduleCupUserFixtures(S, S.cups[league.id], 0);
  }
  function scheduleCupUserFixtures(S, cup, roundIdx) {
    const round = cup.rounds[roundIdx];
    if (!round) return;
    round.ties.forEach((tie, i) => {
      if (tie.homeId !== S.userClubId && tie.awayId !== S.userClubId) return;
      if (tie.played) return;
      const exists = S.fixtures.some(f => f.cupTieId === cup.id + '_' + roundIdx + '_' + i);
      if (exists) return;
      S.fixtures.push({
        id: 'cupf_' + cup.id + '_' + roundIdx + '_' + i, date: round.date, type: 'cup', comp: cup.name, stage: round.name,
        homeId: tie.homeId, awayId: tie.awayId, played: false, hs: 0, as: 0, cupId: cup.id, cupRound: roundIdx, cupTie: i, cupTieId: cup.id + '_' + roundIdx + '_' + i
      });
    });
  }
  function cupSimulateRound(S, cup, roundIdx) {
    const round = cup.rounds[roundIdx];
    if (!round) return;
    round.ties.forEach((tie, i) => {
      if (tie.played) return;
      if (tie.homeId === S.userClubId || tie.awayId === S.userClubId) return;
      const r = quickScore(clubStrength(tie.homeId, S) + 1.2, clubStrength(tie.awayId, S), S);
      tie.hs = r.hs; tie.as = r.as; tie.played = true;
      let winner = r.hs > r.as ? tie.homeId : r.hs < r.as ? tie.awayId : (chance(.5) ? tie.homeId : tie.awayId);
      tie.winnerId = winner;
      if (r.hs === r.as) tie.pens = chance(.5) ? '4:3' : '3:4';
    });
    if (round.ties.every(t => t.played)) {
      round.completed = true;
      if (cup.currentRound === roundIdx) {
        if (roundIdx === cup.rounds.length - 1) {
          cup.winnerId = round.ties[0] && round.ties[0].winnerId;
        } else {
          cup.currentRound = roundIdx + 1;
          const next = cup.rounds[roundIdx + 1];
          const winners = round.ties.map(t => t.winnerId).filter(Boolean);
          next.ties = [];
          for (let i = 0; i + 1 < winners.length; i += 2) next.ties.push({ homeId: winners[i], awayId: winners[i+1], winnerId: null, hs: null, as: null, pens: null, played: false });
          // a bye for an odd winner
          if (winners.length % 2) next.ties.push({ homeId: winners[winners.length-1], awayId: null, winnerId: winners[winners.length-1], hs: null, as: null, pens: null, played: true });
          scheduleCupUserFixtures(S, cup, cup.currentRound);
        }
      }
    }
  }

  /* ============================== europe ============================== */
  function euroTeams(S, count) {
    const pool = D.CLUBS.filter(c => ['eng','esp','ger','ita','fra','por','ned','bel','tur','sco','ukr','rus','aut','sui','gre','cze','cro','srb','pol','den','nor','swe'].includes(c.leagueId));
    return pool.sort((a,b) => b.power - a.power).slice(0, count);
  }
  function userEuroSlot(S) {
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    if (!league) return null;
    const ranked = (S.leagueClubs[S.userLeagueId] || []).slice().sort((a,b) => D.CLUB_BY_ID[b].power - D.CLUB_BY_ID[a].power);
    const pos = ranked.indexOf(S.userClubId);
    if (pos < 0) return null;
    const ucl = league.ucl || 0, uel = league.uel || 0, uecl = league.uecl || 0;
    if (pos < ucl) return 'ucl';
    if (pos < ucl + uel) return 'uel';
    if (S.season >= 2021 && pos < ucl + uel + uecl) return 'uecl';
    return null;
  }
  function initEurope(S) {
    const names = { ucl: 'Лига чемпионов', uel: 'Лига Европы', uecl: 'Лига конференций' };
    const slot = userEuroSlot(S);
    const newFormat = S.season >= 2024;
    const all = {};
    const used = new Set();
    const poolAll = euroTeams(S, 160).filter(c => c.id !== S.userClubId);
    const slots = ['ucl', 'uel'];
    if (S.season >= 2021) slots.push('uecl');
    slots.forEach(kind => {
      const count = kind === 'uecl' ? 36 : newFormat ? 36 : 32;
      const isUser = kind === slot;
      const candidates = poolAll.filter(c => !used.has(c.id)).slice(0, count - (isUser ? 1 : 0));
      const teams = candidates.map(c => c.id);
      candidates.forEach(c => used.add(c.id));
      if (isUser && !teams.includes(S.userClubId)) { teams.push(S.userClubId); used.add(S.userClubId); }
      const matchCount = kind === 'uecl' ? 6 : newFormat ? 8 : 6;
      const dates = [];
      const baseMonths = [9,10,11,12,1,2,3,4];
      for (let i = 0; i < matchCount; i++) {
        const m = baseMonths[i % baseMonths.length], y = m < 7 ? S.season + 1 : S.season;
        dates.push(firstWeekdayOnOrAfter(y, m, 17, 2));
      }
      const comp = {
        id: 'euro_' + kind + '_' + S.season, kind, name: names[kind], format: newFormat ? 'league' : 'groups',
        newFormat, teams: shuffle(teams), table: createTable(teams), matchCount, dates, matchday: 0,
        userIn: isUser, phase: 'league', rounds: [], winnerId: null, history: D.TOURNAMENT_HISTORY[kind] || []
      };
      if (isUser) {
        const others = comp.teams.filter(id => id !== S.userClubId);
        const opp = shuffle(others).slice(0, matchCount);
        opp.forEach((oid, i) => {
          const home = i % 2 === 0;
          S.fixtures.push({ id: 'eurof_' + comp.id + '_' + i, date: dates[i], type: 'euro', comp: comp.name, stage: 'Общий этап · тур ' + (i+1), homeId: home ? S.userClubId : oid, awayId: home ? oid : S.userClubId, played: false, hs: 0, as: 0, euroId: comp.id, euroMatchday: i });
        });
        S.euro = comp;
      }
      all[kind] = comp;
    });
    if (!slot) S.euro = null;
    S.euroAll = all;
  }
  function simulateEuroMatchday(S, comp, matchday) {
    comp.simmed = comp.simmed || {};
    if (comp.simmed[matchday]) return;
    comp.simmed[matchday] = true;
    // simulate matches for all teams except the user, then update table
    const ids = shuffle(comp.teams.filter(id => id !== S.userClubId));
    for (let i = 0; i + 1 < ids.length; i += 2) {
      const a = ids[i], b = ids[i+1];
      const r = quickScore(clubStrength(a, S) + 1.4, clubStrength(b, S), S);
      updateTable(comp.table, a, b, r.hs, r.as);
    }
    comp.matchday = Math.max(comp.matchday || 0, matchday + 1);
  }
  const EURO_ROUND_NAMES = ['Стыковой раунд','1/8 финала','1/4 финала','1/2 финала','Финал'];
  function euroKoDates(S, idx) {
    const y = S.season + 1;
    return [
      [y + '-02-11', y + '-02-18'],
      [y + '-03-04', y + '-03-11'],
      [y + '-04-08', y + '-04-15'],
      [y + '-04-29', y + '-05-06'],
      [y + '-05-30']
    ][idx] || [y + '-05-30'];
  }
  function newEuroTie(a, b) {
    return { homeId: a, awayId: b, winnerId: null, legs: [], played: false };
  }
  function closeEuroLeaguePhase(S, comp) {
    const order = sortTable(comp.table, comp.teams);
    comp.order = order;
    const direct = order.slice(0, 8).map(r => r.id);
    const playoff = order.slice(8, 24).map(r => r.id);
    comp.knockout = { direct, playoff, order, rounds: [], winnerId: null, current: 0 };
    const ties = [];
    for (let i = 0; i + 1 < playoff.length; i += 2) ties.push(newEuroTie(playoff[i], playoff[i+1]));
    comp.knockout.rounds.push({ name: EURO_ROUND_NAMES[0], ties, dates: euroKoDates(S, 0), legs: 2, completed: false });
    comp.phase = 'ko';
    scheduleEuroUserFixtures(S, comp, 0);
  }
  function scheduleEuroUserFixtures(S, comp, roundIdx) {
    if (!comp.knockout) return;
    const round = comp.knockout.rounds[roundIdx];
    if (!round) return;
    round.ties.forEach((tie, i) => {
      if (tie.homeId !== S.userClubId && tie.awayId !== S.userClubId) return;
      if (tie.played) return;
      const legs = round.legs || (round.name === 'Финал' ? 1 : 2);
      for (let l = 0; l < legs; l++) {
        const id = 'euroko_' + comp.id + '_' + roundIdx + '_' + i + '_' + l;
        if (S.fixtures.some(f => f.id === id)) continue;
        const home = l === 0 ? tie.homeId : tie.awayId;
        const away = l === 0 ? tie.awayId : tie.homeId;
        S.fixtures.push({ id, date: (round.dates && round.dates[l]) || (S.season + '-03-01'), type: 'euro', comp: comp.name, stage: round.name + (legs > 1 ? ' · матч ' + (l+1) : ''), homeId: home, awayId: away, played: false, hs: 0, as: 0, euroId: comp.id, euroRound: roundIdx, euroTie: i, euroLeg: l });
      }
    });
  }
  function simulateEuroTie(S, tie, legs) {
    if (tie.played) return;
    tie.legs = [];
    let hg = 0, ag = 0;
    for (let l = 0; l < legs; l++) {
      const home = l === 0 ? tie.homeId : tie.awayId;
      const away = l === 0 ? tie.awayId : tie.homeId;
      const r = quickScore(clubStrength(home, S) + 1.3, clubStrength(away, S), S);
      tie.legs.push({ hs: r.hs, as: r.as });
      if (l === 0) { hg += r.hs; ag += r.as; } else { hg += r.as; ag += r.hs; }
    }
    if (hg === ag) tie.pens = chance(.5) ? '4:3' : '3:4';
    tie.winnerId = hg > ag ? tie.homeId : hg < ag ? tie.awayId : (tie.pens === '4:3' ? tie.homeId : tie.awayId);
    tie.played = true;
    tie.score = hg + ':' + ag;
  }
  function advanceEuroKnockout(S, comp) {
    if (!comp || !comp.knockout) return;
    let guard = 0;
    while (guard++ < 8) {
      const idx = comp.knockout.current;
      const round = comp.knockout.rounds[idx];
      if (!round || !round.ties.length || !round.ties.every(t => t.played)) return;
      round.completed = true;
      if (round.name === 'Финал') {
        comp.knockout.winnerId = round.ties[0].winnerId;
        comp.winnerId = round.ties[0].winnerId;
        return;
      }
      const winners = round.ties.map(t => t.winnerId).filter(Boolean);
      let nextTies = [];
      if (round.name === 'Стыковой раунд') {
        const direct = comp.knockout.direct || [];
        for (let i = 0; i < direct.length; i++) {
          if (winners[i]) nextTies.push(newEuroTie(direct[i], winners[i]));
        }
      } else {
        for (let i = 0; i + 1 < winners.length; i += 2) nextTies.push(newEuroTie(winners[i], winners[i+1]));
      }
      if (!nextTies.length) return;
      const nextIdx = idx + 1;
      comp.knockout.rounds.push({ name: EURO_ROUND_NAMES[nextIdx] || 'Финал', ties: nextTies, dates: euroKoDates(S, nextIdx), legs: nextIdx === 4 ? 1 : 2, completed: false });
      comp.knockout.current = nextIdx;
      scheduleEuroUserFixtures(S, comp, nextIdx);
      // AI ties in the new round are simulated when their date arrives
      return;
    }
  }

  /* ============================== national ============================== */
  function initNational(S) {
    const country = S.player.country;
    if (!country || country === 'Неизвестно') { S.national = null; return; }
    const rating = D.NATION_STRENGTH[country] || 72;
    S.national = {
      country, rating, coach: 'Тренер сборной', caps: 0, goals: 0, assists: 0,
      called: (S.player.ovr >= 66 || S.player.reputation >= 45), fixtures: [], tournament: null, history: []
    };
    const windows = [
      [S.season + '-09-06'], [S.season + '-10-10'], [S.season + '-11-14'],
      [(S.season+1) + '-03-22'], [(S.season+1) + '-06-06']
    ];
    const opponents = shuffle(D.COUNTRIES.filter(c => c !== country)).slice(0, windows.length);
    windows.forEach((w, i) => {
      const opp = opponents[i] || 'Сборная мира';
      const fx = { id: 'nat_' + S.season + '_' + i, date: w[0], type: 'national', comp: 'Сборная · ' + (i % 2 ? 'товарищеский' : 'отборочный'), stage: country + ' — ' + opp, homeId: '__nat_home__', awayId: '__nat_away__', played: false, hs: 0, as: 0, national: true, opponent: opp };
      S.national.fixtures.push(fx);
      if (S.national.called) S.fixtures.push({ ...fx, homeId: '__nat_home__', awayId: '__nat_away__', national: true });
    });
  }
  function refreshNationalCall(S) {
    if (!S.national) return;
    const called = S.player.ovr >= 67 && !S.player.injured && S.player.fitness > 45 && S.player.reputation >= 40;
    if (called && !S.national.called) {
      S.national.called = true;
      notifyUser(S, 'Вызов в сборную', 'Тренер сборной ' + S.national.country + ' вызвал вас на ближайший сбор.', 'national', true);
      S.national.fixtures.forEach(f => { if (!f.played && !S.fixtures.some(x => x.id === f.id)) S.fixtures.push({ ...f }); });
    } else if (!called && S.national.called && S.player.reputation < 30) {
      S.national.called = false;
    }
  }

  /* ============================== season boot ============================== */
  function initSeason(S, isNew) {
    S.phase = 'preseason';
    S.date = S.season + '-07-01';
    S.fixtures = [];
    S.pendingFixture = null;
    S.lastMatchResult = null;
    S.tables = {};
    S.leagueFixtures = {};
    S.otherRound = {};
    S.clubForm = {};
    S.cups = {};
    S.euro = null;
    S.euroAll = null;
    const prevNational = S.national;
    const prevUserLeagueClubs = (S.leagueClubs && S.leagueClubs[S.userLeagueId]) ? S.leagueClubs[S.userLeagueId].slice() : null;
    S.national = null;
    D.LEAGUES.forEach(l => {
      let ids;
      if (l.id === S.userLeagueId && prevUserLeagueClubs && prevUserLeagueClubs.length >= 8) ids = prevUserLeagueClubs.slice();
      else ids = D.clubsForLeague(l.id, S.season).map(c => c.id);
      if (l.id === S.userLeagueId && !ids.includes(S.userClubId)) ids.push(S.userClubId);
      S.leagueClubs[l.id] = ids;
    });
    if (!S.rosters[S.userClubId]) buildRosterForClub(D.CLUB_BY_ID[S.userClubId], S.season, S);
    addOtherLeagueTables(S);
    buildLeagueFixtures(S);
    initPreseason(S);
    initCup(S);
    initEurope(S);
    initNational(S);
    if (prevNational && S.national) {
      S.national.caps = prevNational.caps || 0;
      S.national.goals = prevNational.goals || 0;
      S.national.assists = prevNational.assists || 0;
      S.national.history = prevNational.history || [];
      S.national.tournament = prevNational.tournament || null;
    }
    S.fixtures.sort((a, b) => a.date.localeCompare(b.date));
  }
  E.initSeason = initSeason;

  /* ============================== league fixture simulation ============================== */
  function creditGoals(S, clubId, goals) {
    if (!goals) return;
    const roster = (S.rosters[clubId] || []).filter(p => !p.isUser && p.pos !== 'GK');
    if (!roster.length) return;
    for (let g = 0; g < goals; g++) {
      const weighted = roster.map(p => ({ p, w: (p.pos === 'ST' ? 6 : p.pos === 'LW' || p.pos === 'RW' || p.pos === 'CAM' ? 3 : p.pos === 'CM' ? 1.4 : 0.7) + (p.ovr || 60) / 50 }));
      const total = sum(weighted.map(x => x.w));
      let roll = Math.random() * total, chosen = weighted[0].p;
      for (const x of weighted) { roll -= x.w; if (roll <= 0) { chosen = x.p; break; } }
      chosen.seasonStats.goals = (chosen.seasonStats.goals || 0) + 1;
      chosen.careerStats.goals = (chosen.careerStats.goals || 0) + 1;
      if (chance(.62)) {
        const assister = pick(roster.filter(p => p.id !== chosen.id));
        if (assister) { assister.seasonStats.assists = (assister.seasonStats.assists || 0) + 1; assister.careerStats.assists = (assister.careerStats.assists || 0) + 1; }
      }
    }
  }
  function simulateLeagueFixture(S, f) {
    if (f.played) return;
    const r = quickScore(clubStrength(f.homeId, S) + 2.1, clubStrength(f.awayId, S), S);
    f.hs = r.hs; f.as = r.as; f.played = true;
    updateTable(S.tables[S.userLeagueId], f.homeId, f.awayId, f.hs, f.as);
    addClubForm(S, f.homeId, f.hs > f.as ? 'W' : f.hs < f.as ? 'L' : 'D');
    addClubForm(S, f.awayId, f.as > f.hs ? 'W' : f.as < f.hs ? 'L' : 'D');
    creditGoals(S, f.homeId, r.hs);
    creditGoals(S, f.awayId, r.as);
  }

  function processDueFixtures(S) {
    const today = S.date;
    // friendlies are in the personal schedule but not in the league fixture table
    for (const f of (S.fixtures || [])) {
      if (f.played || f.type !== 'friendly' || f.date > today) continue;
      if (f.date === today && !S.pendingFixture) { S.pendingFixture = f; return true; }
      if (f.date < today) {
        const r = quickScore(clubStrength(f.homeId, S) + 2, clubStrength(f.awayId, S), S);
        f.played = true; f.hs = r.hs; f.as = r.as;
      }
    }
    const lf = S.leagueFixtures[S.userLeagueId] || [];
    for (const f of lf) {
      if (f.played) continue;
      if (f.date > today) continue;
      if (f.homeId === S.userClubId || f.awayId === S.userClubId) {
        if (f.date === today && !S.pendingFixture) {
          S.pendingFixture = S.fixtures.find(x => x.id === f.id) || f;
          return true;
        }
        if (f.date < today) simulateLeagueFixture(S, f);
        continue;
      }
      simulateLeagueFixture(S, f);
    }
    // national team windows
    if (S.national) {
      for (const nf of (S.national.fixtures || [])) {
        if (nf.played || nf.date > today) continue;
        const uf = S.fixtures.find(x => x.id === nf.id && !x.played);
        if (nf.date === today && S.national.called && uf) {
          S.pendingFixture = uf;
          return true;
        }
        const r = quickScore((S.national.rating || 75) + 1.2, (D.NATION_STRENGTH[nf.opponent] || 74), S);
        nf.played = true; nf.hs = r.hs; nf.as = r.as;
        const copy = S.fixtures.find(x => x.id === nf.id);
        if (copy) { copy.played = true; copy.hs = r.hs; copy.as = r.as; }
      }
    }
    // cups
    for (const cid in S.cups) {
      const cup = S.cups[cid];
      cup.rounds.forEach((round, ri2) => {
        if (round.date > today) return;
        const hasUser = round.ties.some(t => (t.homeId === S.userClubId || t.awayId === S.userClubId) && !t.played);
        if (hasUser) {
          if (round.date === today && !S.pendingFixture) {
            const tie = round.ties.find(t => (t.homeId === S.userClubId || t.awayId === S.userClubId) && !t.played);
            const idx = round.ties.indexOf(tie);
            S.pendingFixture = S.fixtures.find(x => x.cupId === cup.id && x.cupRound === ri2 && x.cupTie === idx) || S.pendingFixture;
            if (S.pendingFixture) return true;
          }
          if (round.date < today) {
            const tie = round.ties.find(t => (t.homeId === S.userClubId || t.awayId === S.userClubId) && !t.played);
            if (tie) { tie.played = true; tie.winnerId = chance(.5) ? tie.homeId : tie.awayId; }
          }
          return;
        }
        if (round.date <= today) cupSimulateRound(S, cup, ri2);
      });
    }
    // euro
    if (S.euro) {
      const comp = S.euro;
      if (comp.phase !== 'ko' && comp.matchday < comp.matchCount) {
        for (let i = 0; i < comp.matchCount; i++) {
          if (comp.dates[i] !== today) continue;
          const uf = S.fixtures.find(f => f.euroId === comp.id && f.euroMatchday === i && !f.played);
          if (uf && !S.pendingFixture) { S.pendingFixture = uf; return true; }
          simulateEuroMatchday(S, comp, i);
          if (comp.matchday >= comp.matchCount) { comp.phase = 'ko'; closeEuroLeaguePhase(S, comp); }
        }
      }
      if (comp.phase === 'ko' && comp.knockout) {
        for (let guard = 0; guard < 8; guard++) {
          const round = comp.knockout.rounds[comp.knockout.current];
          if (!round) break;
          let userPending = null;
          round.ties.forEach((tie, ti) => {
            if (tie.played) return;
            if (tie.homeId === S.userClubId || tie.awayId === S.userClubId) {
              const legs = round.legs || 1;
              for (let l = 0; l < legs; l++) {
                const uf = S.fixtures.find(f => f.euroId === comp.id && f.euroRound === comp.knockout.current && f.euroTie === ti && f.euroLeg === l && !f.played);
                if (uf && uf.date === today) userPending = uf;
              }
            } else if (round.dates[0] <= today) {
              simulateEuroTie(S, tie, round.legs || 1);
            }
          });
          if (userPending && !S.pendingFixture) { S.pendingFixture = userPending; return true; }
          if (!round.ties.every(t => t.played)) break;
          advanceEuroKnockout(S, comp);
        }
      }
    }
    // Other European competitions have their own live tables and brackets.
    if (S.euroAll) {
      for (const kind in S.euroAll) {
        const comp = S.euroAll[kind];
        if (!comp || comp === S.euro || comp.userIn) continue;
        let guard = 0;
        while (guard++ < 10) {
          if (comp.phase === 'league') {
            for (let i = 0; i < comp.matchCount; i++) {
              if (comp.dates[i] <= today && !(comp.simmed && comp.simmed[i])) simulateEuroMatchday(S, comp, i);
            }
            if (comp.matchday >= comp.matchCount) { closeEuroLeaguePhase(S, comp); continue; }
            break;
          }
          if (comp.phase === 'ko' && comp.knockout) {
            const round = comp.knockout.rounds[comp.knockout.current];
            if (!round) break;
            if (round.dates[0] <= today) {
              round.ties.forEach(tie => { if (!tie.played) simulateEuroTie(S, tie, round.legs || 1); });
            }
            if (round.ties.every(t => t.played)) { advanceEuroKnockout(S, comp); continue; }
            break;
          }
          break;
        }
      }
    }
    return false;
  }

  /* ============================== advance ============================== */
  E.advanceDay = function (opts) {
    const S = E.S;
    if (!S || S.retired || S.coach) return { date: S ? S.date : null };
    S.date = addDays(S.date, 1);
    const events = [];
    // injury recovery
    if (S.player.injured) {
      S.player.injured.days--;
      S.player.fitness = clamp(S.player.fitness + 2, 30, 96);
      if (S.player.injured.days <= 0) {
        notifyUser(S, 'Возвращение после травмы', 'Медицинский штаб разрешил вам вернуться к тренировкам.', 'health', true);
        S.player.injured = null;
      }
    } else {
      S.player.fitness = clamp(S.player.fitness + 0.45, 35, 100);
    }
    // weekly
    if (dow(S.date) === 1 && S.lastWeekly !== S.date) {
      S.lastWeekly = S.date;
      if (E.weeklyTick) E.weeklyTick(S);
    }
    // monthly
    if (dayOf(S.date) === 1 && S.lastMonthly !== S.date.slice(0, 7)) {
      S.lastMonthly = S.date.slice(0, 7);
      if (E.monthlyTick) E.monthlyTick(S);
    }
    // other league rounds: one round per week
    if (dow(S.date) === 6) {
      for (const lid in S.otherRound) {
        const league = D.LEAGUE_BY_ID[lid];
        if (!league) continue;
        const m = monthOf(S.date);
        const active = (league.startMonth <= league.endMonth) ? (m >= league.startMonth && m <= league.endMonth + 1) : true;
        if (active && (S.otherRound[lid] || 0) < (S.leagueClubs[lid].length - 1) * 2) simulateOtherLeagueRound(S, lid);
      }
    }
    processDueFixtures(S);
    // season end
    if (S.date >= (S.season + 1) + '-06-30') {
      E.finishSeason();
    }
    S.updatedAt = nowISO();
    return { date: S.date, pending: S.pendingFixture };
  };

  E.advanceToNextEvent = function () {
    const S = E.S;
    if (!S) return null;
    if (S.pendingFixture) return S.pendingFixture;
    const startSeason = S.season;
    for (let i = 0; i < 380; i++) {
      E.advanceDay();
      if (S.pendingFixture || S.season !== startSeason) return S.pendingFixture;
      if (S.retired || S.coach) break;
      if (S.date >= (S.season + 1) + '-06-30') break;
    }
    return S.pendingFixture;
  };
  E.advanceWeek = function () { const start = E.S ? E.S.season : null; for (let i = 0; i < 7; i++) { E.advanceDay(); if (E.S.pendingFixture || E.S.season !== start) break; } return E.S.pendingFixture; };
  E.advanceMonth = function () { const start = E.S ? E.S.season : null; for (let i = 0; i < 30; i++) { E.advanceDay(); if (E.S.pendingFixture || E.S.season !== start) break; } return E.S.pendingFixture; };

  /* ============================== match preparation ============================== */
  function ensureRoster(S, clubId) {
    if (S.rosters[clubId] && S.rosters[clubId].length >= 14) return S.rosters[clubId];
    const club = D.CLUB_BY_ID[clubId];
    if (!club) return [];
    const roster = [];
    fillRoster(roster, club, S.season, 22);
    roster.forEach(p => { p.clubId = club.id; p.clubName = club.name; });
    assignNumbers(roster);
    S.rosters[clubId] = roster;
    return roster;
  }
  function lineupFor(S, clubId, userSide) {
    const roster = ensureRoster(S, clubId).slice();
    const isUserClub = !S.retired && !S.coach && clubId === S.userClubId;
    let userStarts = false;
    if (isUserClub) {
      const p = S.player;
      const status = p.status || 'rotation';
      const base = status === 'star' ? .96 : status === 'starter' ? .88 : status === 'rotation' ? .62 : status === 'reserve' ? .32 : .12;
      const form = (p.form - 6) * .03;
      const fitness = (p.fitness - 60) * .004;
      const coach = (p.relations.coach - 50) * .004;
      const ovrRel = (p.ovr - avg(roster.map(x => x.ovr))) * .008;
      const prob = clamp(base + form + fitness + coach + ovrRel, .03, .97);
      userStarts = !p.injured && !p.suspension && chance(prob);
    }
    const used = new Set();
    const pickBest = (positions, count) => {
      const pool = roster.filter(p => positions.includes(p.pos) && !used.has(p.id));
      pool.sort((a,b) => (b.ovr + b.form * 1.4) - (a.ovr + a.form * 1.4));
      const out = [];
      for (let i = 0; i < count; i++) {
        if (pool[i]) { out.push(pool[i]); used.add(pool[i].id); }
      }
      return out;
    };
    let slots = [];
    const formation = isUserClub ? (S.tactics && S.tactics.formation || '4-3-3') : '4-3-3';
    if (formation === '4-2-3-1') {
      slots = [pickBest(['GK'],1)[0], ...pickBest(['LB','CB'],4), ...pickBest(['CDM','CM'],2), ...pickBest(['CAM','LW','RW'],3), ...pickBest(['ST'],1)];
    } else if (formation === '4-4-2') {
      slots = [pickBest(['GK'],1)[0], ...pickBest(['LB','CB','RB'],4), ...pickBest(['CDM','CM','CAM'],4), ...pickBest(['ST'],2)];
    } else if (formation === '3-5-2') {
      slots = [pickBest(['GK'],1)[0], ...pickBest(['CB'],3), ...pickBest(['LB','RB','CDM','CM'],5), ...pickBest(['ST'],2)];
    } else {
      slots = [pickBest(['GK'],1)[0], ...pickBest(['LB','CB','RB'],4), ...pickBest(['CDM','CM','CAM'],3), ...pickBest(['LW','RW','ST'],3)];
    }
    slots = slots.filter(Boolean);
    const user = isUserClub ? S.player : null;
    if (user && userStarts && !slots.find(p => p.id === user.id)) {
      // replace the weakest player in the same line
      const line = user.pos === 'GK' ? ['GK'] : ['CB','LB','RB'].includes(user.pos) ? ['CB','LB','RB'] : ['ST','LW','RW'].includes(user.pos) ? ['ST','LW','RW'] : ['CDM','CM','CAM'];
      const candidates = slots.map((p, i) => ({ p, i })).filter(x => line.includes(x.p.pos));
      if (candidates.length) {
        const weakest = candidates.sort((a,b) => (a.p.ovr + a.p.form*1.2) - (b.p.ovr + b.p.form*1.2))[0];
        slots[weakest.i] = user;
      } else if (slots.length) {
        slots[slots.length - 1] = user;
      }
    }
    // fill if short
    while (slots.length < 11) {
      const pool = roster.filter(p => !slots.find(x => x.id === p.id));
      if (!pool.length) break;
      slots.push(pool.sort((a,b) => b.ovr - a.ovr)[0]);
    }
    const bench = roster.filter(p => !slots.find(x => x.id === p.id)).sort((a,b) => b.ovr - a.ovr).slice(0, 9);
    return { players: slots.slice(0,11), bench, userStarts, formation };
  }

  E.prepareMatch = function (fixture) {
    const S = E.S;
    if (!fixture) return null;
    const isNational = fixture.type === 'national';
    let homeClub, awayClub;
    if (isNational) {
      homeClub = { id: '__nat_home__', name: S.national ? S.national.country : S.player.country, short: S.player.country, flag: S.player.flag, colors: ['#2dd4bf','#0b1220'], badge: null, power: (S.national && S.national.rating) || 75 };
      awayClub = { id: '__nat_away__', name: fixture.opponent || 'Соперник', short: fixture.opponent || 'Соперник', flag: D.FLAGS[fixture.opponent] || '🏳️', colors: ['#4c8dff','#0b1220'], badge: null, power: (D.NATION_STRENGTH[fixture.opponent] || 74) };
    } else {
      homeClub = D.CLUB_BY_ID[fixture.homeId] || { id: fixture.homeId, name: 'Хозяева', power: 70, colors:['#2dd4bf','#0b1220'], flag:'🏳️' };
      awayClub = D.CLUB_BY_ID[fixture.awayId] || { id: fixture.awayId, name: 'Гости', power: 70, colors:['#4c8dff','#0b1220'], flag:'🏳️' };
    }
    let homeRoster, awayRoster;
    if (isNational) {
      homeRoster = buildNationalRoster(S, homeClub.name, homeClub.power, true);
      awayRoster = buildNationalRoster(S, awayClub.name, awayClub.power, false);
    } else {
      homeRoster = ensureRoster(S, homeClub.id);
      awayRoster = ensureRoster(S, awayClub.id);
    }
    const userSide = isNational ? 'home' : (fixture.homeId === S.userClubId ? 'home' : fixture.awayId === S.userClubId ? 'away' : null);
    const homeLine = isNational ? nationalLineup(homeRoster, userSide === 'home' ? S.player : null) : lineupFor(S, homeClub.id, userSide === 'home');
    const awayLine = isNational ? nationalLineup(awayRoster, userSide === 'away' ? S.player : null) : lineupFor(S, awayClub.id, userSide === 'away');
    // for national, make sure user player object is in the right roster
    if (isNational) {
      const roster = userSide === 'home' ? homeRoster : awayRoster;
      if (!roster.find(p => p.id === S.player.id)) roster.push(S.player);
    }
    return {
      fixture, isNational, competition: fixture.comp, stage: fixture.stage,
      home: { club: homeClub, roster: homeRoster, lineup: homeLine.players, bench: homeLine.bench, formation: homeLine.formation },
      away: { club: awayClub, roster: awayRoster, lineup: awayLine.players, bench: awayLine.bench, formation: awayLine.formation },
      userSide, userPlayer: S.player, userStarts: userSide === 'home' ? homeLine.userStarts : userSide === 'away' ? awayLine.userStarts : false,
      date: fixture.date, venue: homeClub.stadium || homeClub.name
    };
  };

  function buildNationalRoster(S, country, strength, isUserTeam) {
    const pool = (window.NATIONAL_SQUADS_2026 || {})[country];
    const roster = [];
    if (pool && pool.length) {
      pool.forEach(a => {
        const pos = typeof a[1] === 'string' && a[1].length === 2 ? a[1] : 'CM';
        const clubName = a[2] || '';
        const ovr = clamp(a[3] || strength, 50, 94);
        const p = makePlayer({ name: a[0], pos, age: ri(21, 32), ovr, country, real: true, source: 'national', clubName, clubId: D.CLUB_BY_NAME[clubName] ? D.CLUB_BY_NAME[clubName].id : null });
        roster.push(p);
      });
    }
    if (roster.length < 18) {
      const club = { id: 'nat_' + country, name: country, power: strength, colors:['#2dd4bf','#0b1220'] };
      fillRoster(roster, club, S.season, 22);
      roster.forEach(p => { p.country = country; p.flag = D.FLAGS[country] || '🏳️'; p.source = 'generated'; p.real = false; });
    }
    const seen = new Set();
    const clean = roster.filter(p => { if (seen.has(p.name)) return false; seen.add(p.name); return true; });
    assignNumbers(clean);
    return clean;
  }
  function nationalLineup(roster, user) {
    // simply best XI; user is included by caller if applicable
    const sorted = roster.slice().sort((a,b) => b.ovr - a.ovr);
    const slots = [];
    const used = new Set();
    const take = (pos, n) => {
      const arr = sorted.filter(p => pos.includes(p.pos) && !used.has(p.id));
      for (let i = 0; i < n && arr[i]; i++) { slots.push(arr[i]); used.add(arr[i].id); }
    };
    take(['GK'],1); take(['CB'],2); take(['LB','RB'],2); take(['CDM','CM'],3); take(['CAM','LW','RW'],2); take(['ST'],1);
    while (slots.length < 11) { const p = sorted.find(x => !used.has(x.id)); if (!p) break; slots.push(p); used.add(p.id); }
    if (user && !slots.find(p => p.id === user.id)) {
      if (slots.length) slots[slots.length-1] = user;
    }
    return { players: slots.slice(0,11), bench: sorted.filter(p => !slots.find(x => x.id === p.id)).slice(0,9), formation: '4-3-3', userStarts: !!(user && slots.find(p => p.id === user.id)) };
  }

  /* ============================== complete match ============================== */
  E.completeMatch = function (fixtureId, result) {
    const S = E.S;
    const fixture = S.fixtures.find(f => f.id === fixtureId) || S.leagueFixtures[S.userLeagueId] && S.leagueFixtures[S.userLeagueId].find(f => f.id === fixtureId);
    if (!fixture || fixture.played) return;
    fixture.played = true; fixture.hs = result.homeScore; fixture.as = result.awayScore;
    // keep the authoritative league fixture in sync with the user's copy
    const original = (S.leagueFixtures[S.userLeagueId] || []).find(x => x.id === fixture.id);
    if (original && original !== fixture) { original.played = true; original.hs = result.homeScore; original.as = result.awayScore; }
    S.pendingFixture = null;
    S.lastMatchResult = result;
    // update league table
    if (fixture.type === 'league' && S.tables[S.userLeagueId]) {
      updateTable(S.tables[S.userLeagueId], fixture.homeId, fixture.awayId, result.homeScore, result.awayScore);
      addClubForm(S, fixture.homeId, result.homeScore > result.awayScore ? 'W' : result.homeScore < result.awayScore ? 'L' : 'D');
      addClubForm(S, fixture.awayId, result.awayScore > result.homeScore ? 'W' : result.awayScore < result.homeScore ? 'L' : 'D');
    }
    // cup tie
    if (fixture.type === 'cup' && fixture.cupId && S.cups[fixture.cupId]) {
      const cup = S.cups[fixture.cupId];
      const round = cup.rounds[fixture.cupRound];
      const tie = round && round.ties[fixture.cupTie];
      if (tie) {
        tie.played = true; tie.hs = result.homeScore; tie.as = result.awayScore;
        tie.winnerId = result.penalties ? result.penaltyWinner : result.homeScore > result.awayScore ? fixture.homeId : result.awayScore > result.homeScore ? fixture.awayId : (chance(.5) ? fixture.homeId : fixture.awayId);
        tie.pens = result.penalties || null;
        cupSimulateRound(S, cup, fixture.cupRound);
      }
    }
    // euro
    if (fixture.type === 'euro' && fixture.euroId && S.euro && S.euro.id === fixture.euroId) {
      const comp = S.euro;
      if (fixture.euroRound === undefined) {
        // league phase: update user's table row
        updateTable(comp.table, fixture.homeId, fixture.awayId, result.homeScore, result.awayScore);
        // simulate the rest of this matchday if not already
        simulateEuroMatchday(S, comp, fixture.euroMatchday);
        if (comp.matchday >= comp.matchCount) { comp.phase = 'ko'; closeEuroLeaguePhase(S, comp); }
      } else {
        // knockout tie: aggregate goals
        const round = comp.knockout && comp.knockout.rounds[fixture.euroRound];
        const tie = round && round.ties[fixture.euroTie];
        if (tie) {
          tie.legs = tie.legs || [];
          tie.legs[fixture.euroLeg] = { hs: result.homeScore, as: result.awayScore };
          const legs = tie.legs.filter(Boolean);
          if (legs.length >= (round.name === 'Финал' ? 1 : 2)) {
            let hg = 0, ag = 0;
            legs.forEach((l, idx) => { if (idx === 0) { hg += l.hs; ag += l.as; } else { hg += l.as; ag += l.hs; } });
            if (hg === ag && result.penalties) tie.pens = result.penalties;
            tie.winnerId = hg > ag ? tie.homeId : hg < ag ? tie.awayId : (result.penaltyWinner || (chance(.5) ? tie.homeId : tie.awayId));
            tie.played = true;
            comp.knockout.rounds[fixture.euroRound].completed = round.ties.every(t => t.played);
            if (round.ties.every(t => t.played)) advanceEuroKnockout(S, comp);
          }
        }
      }
    }
    // national stats
    if (fixture.type === 'national' && S.national) {
      const us = result.user || {};
      S.national.caps += us.minutes ? 1 : 0;
      S.national.goals += us.goals || 0;
      S.national.assists += us.assists || 0;
      const nf = (S.national.fixtures || []).find(x => x.id === fixture.id);
      if (nf) { nf.played = true; nf.hs = result.homeScore; nf.as = result.awayScore; }
      const copy = S.fixtures.find(x => x.id === fixture.id);
      if (copy) { copy.played = true; copy.hs = result.homeScore; copy.as = result.awayScore; }
    }
    // player stats
    const us = result.user || {};
    if (us.minutes || us.apps) {
      addPlayerStats(S.player.seasonStats, us);
      addPlayerStats(S.player.careerStats, us);
      if (!S.player.byClub[S.player.clubId]) S.player.byClub[S.player.clubId] = newStats();
      addPlayerStats(S.player.byClub[S.player.clubId], us);
      S.player.matchLog.unshift({ date: S.date, comp: fixture.comp, stage: fixture.stage, opponent: fixture.homeId === S.userClubId ? D.CLUB_BY_ID[fixture.awayId]?.name : D.CLUB_BY_ID[fixture.homeId]?.name, hs: fixture.homeId === S.userClubId ? result.homeScore : result.awayScore, as: fixture.homeId === S.userClubId ? result.awayScore : result.homeScore, rating: us.rating || 6.5, goals: us.goals || 0, assists: us.assists || 0 });
      if (S.player.matchLog.length > 80) S.player.matchLog.length = 80;
      S.player.form = clamp(round((S.player.form * .62 + (us.rating || 6.5) * .38), 2), 3, 10);
      S.player.morale = clamp(S.player.morale + ((us.rating || 6.5) - 6.4) * 4 + (fixture.type === 'league' && ((fixture.homeId === S.userClubId && result.homeScore > result.awayScore) || (fixture.awayId === S.userClubId && result.awayScore > result.homeScore)) ? 5 : 0), 5, 100);
      S.player.fitness = clamp(S.player.fitness - (us.minutes || 0) * .27, 5, 100);
      S.player.reputation = clamp(S.player.reputation + (us.goals || 0) * .7 + (us.assists || 0) * .35 + ((us.rating || 6.5) - 6.6) * .3, 5, 99);
      S.player.popularity = clamp(S.player.popularity + (us.goals || 0) * 1.2 + ((us.rating || 6.5) - 6.5) * .7, 1, 100);
      S.player.ovr = calcOvr(S.player);
      S.player.value = valueFor(S.player);
      // bonus
      const win = (fixture.homeId === S.userClubId && result.homeScore > result.awayScore) || (fixture.awayId === S.userClubId && result.awayScore > result.homeScore);
      const bonus = (win ? 12000 : 5000) + (us.goals || 0) * 8000;
      S.finance.balance += bonus;
      S.finance.transactions.unshift({ date: S.date, text: 'Матчевый бонус', amount: bonus });
      if (S.finance.transactions.length > 80) S.finance.transactions.length = 80;
    }
    // news
    const homeName = fixture.homeId === '__nat_home__' ? (S.national ? S.national.country : 'Сборная') : (D.CLUB_BY_ID[fixture.homeId]?.name || 'Хозяева');
    const awayName = fixture.awayId === '__nat_away__' ? (fixture.opponent || 'Соперник') : (D.CLUB_BY_ID[fixture.awayId]?.name || 'Гости');
    const score = result.homeScore + ':' + result.awayScore + (result.penalties ? ' (пен. ' + result.penalties + ')' : '');
    notifyUser(S, homeName + ' — ' + awayName + ' ' + score, 'Матч завершён. ' + (result.user && result.user.rating ? 'Ваша оценка: ' + result.user.rating.toFixed(1) + '.' : 'Вы не выходили на поле.'), 'match');
    E.save(S.slot);
    return fixture;
  };

  function addPlayerStats(st, us) {
    st.apps += 1;
    st.starts += us.starts ? 1 : 0;
    st.minutes += us.minutes || 0;
    st.goals += us.goals || 0;
    st.assists += us.assists || 0;
    st.shots += us.shots || 0;
    st.shotsOn += us.shotsOn || 0;
    st.passes += us.passes || 0;
    st.passesOk += us.passesOk || 0;
    st.dribbles += us.dribbles || 0;
    st.dribblesOk += us.dribblesOk || 0;
    st.tackles += us.tackles || 0;
    st.interceptions += us.interceptions || 0;
    st.cardsY += us.cardsY || 0;
    st.cardsR += us.cardsR || 0;
    st.ratingSum += us.rating || 0;
    st.ratingCount += us.rating ? 1 : 0;
    st.motm += us.motm ? 1 : 0;
    st.xg = round((st.xg || 0) + (us.xg || 0), 2);
    st.chances += us.chances || 0;
    st.saves += us.saves || 0;
    st.cleanSheets += us.cleanSheet ? 1 : 0;
    st.conceded += us.conceded || 0;
    st.penalties += us.penalties || 0;
  }
  E.addPlayerStats = addPlayerStats;

  /* quick result when user chooses to simulate */
  E.quickSimFixture = function (fixtureId) {
    const S = E.S;
    const fixture = S.fixtures.find(f => f.id === fixtureId);
    if (!fixture) return null;
    const prep = E.prepareMatch(fixture);
    const hs = quickScore(clubStrength(prep.home.club.id, S) + 2.1, clubStrength(prep.away.club.id, S), S);
    let as = hs.as, hsc = hs.hs;
    let penalties = null, penaltyWinner = null;
    if ((fixture.type === 'cup' || (fixture.type === 'euro' && fixture.euroRound !== undefined)) && hsc === as) {
      penalties = chance(.5) ? '4:3' : '3:4';
      penaltyWinner = penalties === '4:3' ? fixture.homeId : fixture.awayId;
    }
    const userOn = prep.userStarts || (prep.userSide && chance(.55));
    const user = { minutes: 0, starts: 0, goals: 0, assists: 0, shots: 0, shotsOn: 0, passes: 0, passesOk: 0, dribbles: 0, dribblesOk: 0, tackles: 0, interceptions: 0, cardsY: 0, cardsR: 0, rating: 0, motm: false, xg: 0, chances: 0, saves: 0, conceded: 0, cleanSheet: false, penalties: 0 };
    if (userOn) {
      user.starts = prep.userStarts ? 1 : 0;
      user.minutes = user.starts ? ri(65, 90) : ri(10, 35);
      user.rating = round(clamp(6.2 + rand(-.8, 1.3) + (S.player.ovr - 65) * .025, 4.5, 9.6), 1);
      const sideGoals = prep.userSide === 'home' ? hsc : as;
      if (chance(clamp(.12 + (S.player.pos === 'ST' ? .18 : S.player.pos === 'CAM' ? .12 : 0) + (S.player.ovr - 65) * .006, .05, .55))) user.goals = Math.min(sideGoals, ri(1, 2));
      if (chance(.2)) user.assists = 1;
      user.shots = ri(1, 5); user.shotsOn = ri(0, Math.max(0, user.shots - 1)); user.passes = ri(18, 48); user.passesOk = Math.round(user.passes * rand(.68, .94));
      user.dribbles = ri(0, 5); user.dribblesOk = ri(0, user.dribbles); user.tackles = ri(0, 4); user.interceptions = ri(0, 3);
      user.xg = round(rand(0, .8), 2); user.chances = ri(0, 3); user.motm = user.rating >= 8.2 && chance(.5);
      if (S.player.pos === 'GK') { user.saves = ri(1, 7); user.conceded = prep.userSide === 'home' ? as : hsc; user.cleanSheet = user.conceded === 0; }
    }
    const result = { homeScore: hsc, awayScore: as, stats: fakeStats(hsc, as), events: [], user, penalties, penaltyWinner, motm: user.motm ? S.player.id : null, simulated: true };
    E.completeMatch(fixtureId, result);
    return result;
  };

  function fakeStats(hs, as) {
    const pos = ri(42, 62);
    return {
      home: { possession: pos, shots: ri(5, 18), onTarget: ri(2, 9), passes: ri(320, 650), passAcc: ri(72, 92), dribbles: ri(2, 12), tackles: ri(8, 24), interceptions: ri(4, 15), fouls: ri(5, 16), corners: ri(2, 10), offsides: ri(0, 4), xg: round(rand(.4, 2.8), 2), saves: ri(1, 6), cards: ri(0, 4), yellow: ri(0, 4), red: chance(.05) ? 1 : 0 },
      away: { possession: 100 - pos, shots: ri(4, 16), onTarget: ri(1, 8), passes: ri(280, 610), passAcc: ri(68, 90), dribbles: ri(2, 10), tackles: ri(7, 22), interceptions: ri(3, 14), fouls: ri(5, 15), corners: ri(1, 9), offsides: ri(0, 4), xg: round(rand(.3, 2.5), 2), saves: ri(1, 6), cards: ri(0, 4), yellow: ri(0, 4), red: chance(.05) ? 1 : 0 }
    };
  }

  /* ============================== season end ============================== */
  E.finishSeason = function () {
    const S = E.S;
    if (!S || S.finishedSeason === S.season) return;
    S.finishedSeason = S.season;
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    const table = sortTable(S.tables[S.userLeagueId], S.leagueClubs[S.userLeagueId]);
    const champion = table[0] && table[0].id;
    if (champion && D.CLUB_BY_ID[champion]) D.CLUB_BY_ID[champion].titles = (D.CLUB_BY_ID[champion].titles || 0) + 1;
    let userPos = table.findIndex(r => r.id === S.userClubId) + 1;
    // finalize other leagues
    const otherChampions = {};
    D.LEAGUES.forEach(l => {
      if (l.id === S.userLeagueId) return;
      const t = sortTable(S.tables[l.id], S.leagueClubs[l.id]);
      if (t[0]) { otherChampions[l.id] = t[0].id; D.CLUB_BY_ID[t[0].id].titles = (D.CLUB_BY_ID[t[0].id].titles || 0) + 1; }
    });
    // cups / europe winners if not completed
    let cupWinner = null;
    for (const cid in S.cups) { const c = S.cups[cid]; if (!c.winnerId) { const t = c.rounds[c.rounds.length-1].ties[0]; if (t) c.winnerId = t.winnerId || t.homeId; } cupWinner = c.winnerId; }
    let euroWinner = S.euro && S.euro.knockout && S.euro.knockout.winnerId;
    if (S.euro && !euroWinner) {
      const top = S.euro.teams.slice().sort((a,b) => clubStrength(b,S) - clubStrength(a,S));
      euroWinner = top[0];
    }
    if (S.euroAll) {
      Object.keys(S.euroAll).forEach(kind => {
        const comp = S.euroAll[kind];
        if (!comp || comp === S.euro || comp.winnerId) return;
        const top = sortTable(comp.table, comp.teams)[0];
        comp.winnerId = top ? top.id : null;
        comp.phase = 'done';
      });
    }
    // trophies
    if (champion === S.userClubId) addTrophy(S, league.name, 'Победа в чемпионате', S.season);
    if (cupWinner === S.userClubId) addTrophy(S, S.cups[S.userLeagueId]?.name || 'Национальный кубок', 'Победа в кубке', S.season);
    if (euroWinner === S.userClubId && S.euro) addTrophy(S, S.euro.name, 'Победа в еврокубке', S.season);
    // awards
    const awards = computeAwards(S);
    awards.forEach(a => { S.player.awards.push(a); S.awardsHistory.push(a); });
    if (E.runNationalTournament) E.runNationalTournament(S);
    // season history
    const seasonRow = {
      season: S.season, clubId: S.userClubId, club: D.CLUB_BY_ID[S.userClubId]?.name || '', league: league.name,
      position: userPos, champion: D.CLUB_BY_ID[champion]?.name || '', stats: JSON.parse(JSON.stringify(S.player.seasonStats)),
      awards: awards.map(a => a.title), trophies: []
    };
    if (champion === S.userClubId) seasonRow.trophies.push(league.name);
    if (cupWinner === S.userClubId) seasonRow.trophies.push(S.cups[S.userLeagueId]?.name || 'Кубок');
    if (euroWinner === S.userClubId && S.euro) seasonRow.trophies.push(S.euro.name);
    S.history.push(seasonRow);
    // age and contracts
    S.season += 1;
    S.player.age += 1;
    S.player.contract.years = Math.max(0, S.player.contract.years - 1);
    if (S.player.age >= 29) {
      const decline = S.player.age >= 34 ? 2.4 : S.player.age >= 32 ? 1.6 : S.player.age >= 30 ? 1.0 : .35;
      ['pace','acceleration','stamina','agility','reaction'].forEach(k => {
        S.player.attrs[k] = clamp((S.player.attrs[k] || 50) - decline * rand(.6, 1.3), 25, 99);
      });
      if (S.player.pos === 'GK') {
        S.player.gk.gkReflexes = clamp((S.player.gk.gkReflexes || 50) - decline * .55, 25, 99);
      }
    }
    S.player.ovr = calcOvr(S.player);
    S.player.potential = Math.max(S.player.ovr, S.player.potential || S.player.ovr);
    S.player.value = valueFor(S.player);
    S.player.seasonStats = newStats();
    Object.keys(S.player.byClub).forEach(c => {});
    // AI ageing / retirements
    for (const cid in S.rosters) {
      S.rosters[cid].forEach(p => {
        if (p.isUser) return;
        p.age += 1;
        if (p.age > 38 || (p.age > 34 && chance(.3))) p.retired = true;
        if (p.age >= 30) {
          const decline = p.age >= 34 ? 2.2 : p.age >= 32 ? 1.5 : .8;
          ['pace','acceleration','stamina','agility','reaction'].forEach(k => { p.attrs[k] = clamp((p.attrs[k] || 50) - decline * rand(.5, 1.2), 25, 99); });
        }
        p.ovr = calcOvr(p);
      });
      S.rosters[cid] = S.rosters[cid].filter(p => !p.retired);
      const club = D.CLUB_BY_ID[cid];
      if (club && S.rosters[cid].length < 18) fillRoster(S.rosters[cid], club, S.season, 22);
    }
    // promotion / relegation in user league
    applyPromotionRelegation(S, userPos, table);
    // reset season
    S.seasonSummary = { season: S.season - 1, champion, userPos, awards, table, cupWinner, euroWinner };
    S.finishedSeason = null;
    initSeason(S, false);
    S.phase = 'preseason';
    notifyUser(S, 'Новый сезон ' + seasonLabel(S.season), 'Сезон завершён. Начинается новая глава вашей карьеры.', 'world', true);
    E.save(S.slot);
  };

  function applyPromotionRelegation(S, userPos, table) {
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    if (!league || !league.eraClubs || !league.promotionPool) return;
    const ordered = (table && table.length) ? table : sortTable(S.tables[S.userLeagueId], S.leagueClubs[S.userLeagueId]);
    const bottom = ordered.slice(-3).map(r => r.id);
    // only replace if user is not in bottom 3 (keep their club's story intact)
    if (bottom.includes(S.userClubId)) {
      // user club relegated: move to a lower division is not modeled, so keep them and add a note
      notifyUser(S, 'Борьба за выживание', 'Клуб сохранил место в лиге по регламенту игрового мира. В следующем сезоне нужно выступить сильнее.', 'club');
      return;
    }
    const pool = league.promotionPool.filter(n => !(S.leagueClubs[S.userLeagueId] || []).some(id => D.CLUB_BY_ID[id]?.name === n));
    const promoted = shuffle(pool).slice(0, 3).map(n => D.CLUB_BY_NAME[n]?.id).filter(Boolean);
    S.leagueClubs[S.userLeagueId] = S.leagueClubs[S.userLeagueId].filter(id => !bottom.includes(id)).concat(promoted);
    S.leagueClubs[S.userLeagueId] = S.leagueClubs[S.userLeagueId].slice(0, 20);
    // ensure rosters
    S.leagueClubs[S.userLeagueId].forEach(cid => { if (!S.rosters[cid]) { const c = D.CLUB_BY_ID[cid]; if (c) buildRosterForClub(c, S.season, S); } });
  }

  function addTrophy(S, title, text, year) {
    S.player.trophies.push({ title, text, year, club: D.CLUB_BY_ID[S.userClubId]?.name || '' });
    notifyUser(S, 'Трофей: ' + title, text + '. ' + (D.CLUB_BY_ID[S.userClubId]?.name || ''), 'trophy', true);
  }
  E.addTrophy = addTrophy;

  function computeAwards(S) {
    const st = S.player.seasonStats;
    const rating = st.ratingCount ? st.ratingSum / st.ratingCount : 0;
    const league = D.LEAGUE_BY_ID[S.userLeagueId];
    const goals = st.goals, assists = st.assists;
    const score = goals * 2.4 + assists * 1.6 + rating * 7 + (S.player.ovr - 70) * .3;
    const out = [];
    // Golden Boot
    const goldenRivals = [
      { name: 'Килиан Мбаппе', goals: ri(18, 34) }, { name: 'Эрлинг Холанд', goals: ri(20, 36) },
      { name: 'Гарри Кейн', goals: ri(17, 32) }, { name: 'Роберт Левандовски', goals: ri(16, 30) },
      { name: 'Лаутаро Мартинес', goals: ri(14, 26) }
    ];
    const topRival = goldenRivals.sort((a,b) => b.goals - a.goals)[0];
    if (goals > topRival.goals) out.push({ title: 'Золотая бутса', desc: 'Лучший бомбардир сезона', year: S.season, icon: 'boot' });
    if (goals >= 25) out.push({ title: 'Лучший бомбардир лиги', desc: league.name + ' · ' + goals + ' голов', year: S.season, icon: 'goal' });
    if (rating >= 7.6 && st.apps >= 22) out.push({ title: 'Игрок сезона', desc: 'Лучший игрок ' + league.name, year: S.season, icon: 'star' });
    if (S.player.age <= 21 && rating >= 7.2 && st.apps >= 15) out.push({ title: 'Лучший молодой игрок', desc: 'Открытие сезона', year: S.season, icon: 'young' });
    if (S.player.pos === 'GK' && st.cleanSheets >= 12) out.push({ title: 'Лучший вратарь', desc: 'Надёжность и сейвы', year: S.season, icon: 'glove' });
    // Ballon d'Or
    const bScore = score + (S.player.trophies.some(t => t.year === S.season && /чемпион|Лига чемпионов|Кубок/.test(t.title)) ? 25 : 0);
    const rivalScore = 150 + rand(-20, 40);
    if (bScore > rivalScore) out.push({ title: 'Золотой мяч', desc: 'Лучший футболист мира', year: S.season, icon: 'ballon' });
    return out;
  }

  /* ============================== save/load ============================== */
  const LS_PREFIX = 'fcl_legend_save_';
  const LS_SLOTS = 'fcl_legend_slots';
  const IDB_NAME = 'fcl_legend_db';
  const IDB_STORE = 'saves';
  let idbPromise = null;

  function openIDB() {
    if (idbPromise) return idbPromise;
    idbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
    return idbPromise;
  }
  function idbPut(slot, value) {
    return openIDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, slot);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    }));
  }
  function idbGet(slot) {
    return openIDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(slot);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    }));
  }
  function idbDelete(slot) {
    return openIDB().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(slot);
      tx.oncomplete = resolve; tx.onerror = () => reject(tx.error);
    })).catch(() => {});
  }

  E.save = function (slot) {
    const S = E.S;
    if (!S) return false;
    S.updatedAt = nowISO();
    const key = slot || S.slot;
    // metadata is tiny and always kept in localStorage for the start screen
    try {
      const slots = E.listSaves();
      const name = S.player ? (S.player.first + ' ' + S.player.last) : 'Карьера';
      const idx = slots.findIndex(x => x.slot === key);
      const meta = { slot: key, name, season: S.season, date: S.date, club: S.player ? S.player.clubName : '', ovr: S.player ? S.player.ovr : 0, updated: S.updatedAt };
      if (idx >= 0) slots[idx] = meta; else slots.push(meta);
      localStorage.setItem(LS_SLOTS, JSON.stringify(slots));
    } catch (e) { console.warn('slot metadata failed', e); }
    // full state goes to IndexedDB (large quota). localStorage is a best-effort fallback.
    idbPut(key, S).catch(() => {});
    try {
      const json = JSON.stringify(S);
      localStorage.setItem(LS_PREFIX + key, json);
    } catch (e) { /* quota exceeded is expected for large worlds */ }
    return true;
  };
  E.listSaves = function () {
    try { return JSON.parse(localStorage.getItem(LS_SLOTS) || '[]'); } catch (e) { return []; }
  };
  E.load = function (slot) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + slot);
      if (!raw) return null;
      const S = JSON.parse(raw);
      E.S = S;
      return S;
    } catch (e) { console.warn('sync load failed', e); return null; }
  };
  E.loadAsync = function (slot) {
    return idbGet(slot).then(S => {
      if (!S) return E.load(slot);
      E.S = S;
      return S;
    }).catch(() => E.load(slot));
  };
  E.deleteSave = function (slot) {
    try { localStorage.removeItem(LS_PREFIX + slot); localStorage.setItem(LS_SLOTS, JSON.stringify(E.listSaves().filter(x => x.slot !== slot))); } catch (e) {}
    idbDelete(slot);
  };
  E.exportSave = function () { return E.S ? JSON.stringify(E.S, null, 2) : ''; };
  E.importSave = function (json) {
    try {
      const S = JSON.parse(json);
      if (!S || !S.player || !S.version) return null;
      E.S = S;
      E.save(S.slot || 'career-1');
      return S;
    } catch (e) { return null; }
  };
  E.hasSave = function (slot) { try { return !!localStorage.getItem(LS_PREFIX + slot) || E.listSaves().some(x => x.slot === slot); } catch (e) { return false; } };

  /* export some helpers to the match/UI modules */
  E.helpers = {
    makePlayer, genName, makeFullName, assignNumbers, fillRoster, ensureRoster, lineupFor,
    buildNationalRoster, nationalLineup, playerFromSeed, playerFromCurrent, clubStrength,
    fakeStats, quickScore, addPlayerStats, notifyUser, buildRosterForClub, addUserToClub,
    initSeason, initCup, initEurope, initNational, userEuroSlot, cupSimulateRound,
    simulateLeagueFixture, simulateOtherLeagueRound, processDueFixtures, computeAwards,
    valueFor, wageFor, calcOvr, shortName, addClubForm, refreshNationalCall, createTable
  };
})();

/* FOOTBALL CAREER SIMULATOR — THE LEGEND
   Career systems: training, money, social, life, transfers, press, retirement and coach mode.
*/
(function () {
  'use strict';
  const D = FCL.DATA;
  const E = FCL.ENGINE;
  const H = () => E.helpers;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => E.u.shuffle(a);
  const chance = (p) => Math.random() < p;
  const round = (v, d) => { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
  const uid = (p) => (p || 'id') + '_' + Math.random().toString(36).slice(2, 9);
  const money = E.u.money;
  const addDays = E.u.addDays;
  const dateLabel = E.u.dateLabel;
  const seasonLabel = E.u.seasonLabel;

  function S() { return E.S; }
  function news(title, text, cat, important) { E.notify(E.S, title, text, cat, important); }
  function save() { if (E.S) E.save(E.S.slot); }

  const FOCUS = {
    balanced: { name: 'Сбалансированная работа', attrs: ['ballControl','shortPass','stamina','positioning','composure'], icon: '⚖️' },
    pace: { name: 'Скорость и ускорение', attrs: ['pace','acceleration','agility','stamina'], icon: '⚡' },
    shooting: { name: 'Удары и завершение', attrs: ['finishing','shotPower','composure','penalties','positioning'], icon: '🎯' },
    passing: { name: 'Передачи и видение', attrs: ['shortPass','longPass','vision','crossing','ballControl'], icon: '📡' },
    dribbling: { name: 'Дриблинг и контроль', attrs: ['dribbling','ballControl','agility','acceleration'], icon: '🕺' },
    defending: { name: 'Оборона и отбор', attrs: ['defending','tackling','interceptions','positioning','strength'], icon: '🛡️' },
    physical: { name: 'Физическая мощь', attrs: ['strength','stamina','jumping','heading'], icon: '💪' },
    gk: { name: 'Вратарская работа', attrs: ['gkReflexes','gkHandling','gkPositioning','gkDistribution','gkRushing','gkCatching'], icon: '🧤' },
    tactical: { name: 'Тактика и лидерство', attrs: ['vision','positioning','leadership','composure','interceptions'], icon: '🧠' }
  };
  E.TRAINING_FOCUS = FOCUS;

  E.setTrainingFocus = function (focus, intensity) {
    const s = S(); if (!s) return;
    if (FOCUS[focus]) s.player.training.focus = focus;
    if (intensity) s.player.training.intensity = clamp(Number(intensity), 1, 3);
    save();
  };

  E.individualTraining = function (attr) {
    const s = S(); if (!s) return { ok: false, msg: 'Нет карьеры' };
    const t = s.player.training;
    if (t.sessions >= 1) return { ok: false, msg: 'На этой неделе индивидуальная работа уже выполнена.' };
    if (s.player.injured) return { ok: false, msg: 'Сначала нужно восстановиться после травмы.' };
    if (s.player.fitness < 30) return { ok: false, msg: 'Слишком сильная усталость. Нужен отдых.' };
    const key = attr;
    const isGk = key.indexOf('gk') === 0;
    if (isGk && s.player.pos !== 'GK') return { ok: false, msg: 'Вратарские упражнения доступны только вратарям.' };
    if (!isGk && s.player.pos === 'GK' && !['pace','strength','leadership','composure'].includes(key)) return { ok: false, msg: 'Для вратаря доступны вратарские и общие физические упражнения.' };
    const gain = round(rand(.55, 1.25) * (s.player.age <= 22 ? 1.25 : s.player.age >= 31 ? .45 : .8), 2);
    if (isGk) s.player.gk[key] = clamp((s.player.gk[key] || 40) + gain, 1, 99);
    else s.player.attrs[key] = clamp((s.player.attrs[key] || 40) + gain, 1, 99);
    s.player.ovr = E.calcOvr(s.player);
    s.player.fitness = clamp(s.player.fitness - 9, 10, 100);
    s.player.training.sessions = 1;
    s.player.morale = clamp(s.player.morale + 2, 1, 100);
    if (chance(.04 + (s.player.fitness < 45 ? .06 : 0))) injure(s, ri(3, 10), 'перегрузка на индивидуальной тренировке');
    E.addXP(s, 8);
    news('Индивидуальная тренировка', 'Вы отработали ' + ((D.ATTRS.find(a => a[0] === key) || D.GK_ATTRS.find(a => a[0] === key) || [,'навык'])[1]) + '. Прогресс: +' + gain + '.', 'training');
    save();
    return { ok: true, msg: 'Навык улучшен на +' + gain + '.', gain };
  };

  E.restPlayer = function () {
    const s = S(); if (!s) return;
    s.player.fitness = clamp(s.player.fitness + ri(8, 16), 1, 100);
    s.player.morale = clamp(s.player.morale + 3, 1, 100);
    s.life.energy = clamp(s.life.energy + 18, 1, 100);
    s.player.training.sessions = 0;
    news('День отдыха', 'Вы посвятили день восстановлению. Свежесть возвращается.', 'health');
    save();
  };

  function injure(s, days, reason) {
    const p = s.player;
    if (p.injured) return;
    const type = pick(['мышечное повреждение','растяжение связок','ушиб','травма задней поверхности бедра','травма голеностопа','перегрузка колена']);
    p.injured = { days, type, reason: reason || '' };
    p.fitness = clamp(p.fitness - 18, 5, 90);
    p.morale = clamp(p.morale - 12, 1, 100);
    news('Травма: ' + type, 'Медицинский штаб оценивает восстановление примерно в ' + days + ' дней. Будьте терпеливы и не форсируйте возвращение.', 'health', true);
  }
  E.injure = injure;

  function aiTransferNews(s) {
    const clubs = D.CLUBS.filter(c => c.power > 72);
    if (!clubs.length) return;
    const from = pick(clubs), to = pick(clubs.filter(c => c.id !== from.id));
    if (!to) return;
    const roster = s.rosters[from.id] || [];
    const player = roster.length ? pick(roster) : null;
    if (!player) return;
    const headline = pick([
      ['Интерес к игроку', to.name + ' следит за ' + player.name + ' из ' + from.name + '.'],
      ['Слух о переходе', 'Агент ' + player.name + ' провёл встречу с представителями ' + to.name + '.'],
      ['Трансферное окно', from.name + ' рассматривает предложение по ' + player.name + ' от ' + to.name + '.'],
      ['Рынок', to.name + ' ищет усиление и рассматривает ' + player.name + '.']
    ]);
    news(headline[0], headline[1], 'transfer');
  }
  E.aiTransferNews = aiTransferNews;

  function aiClubTransfer(s) {
    const clubs = (s.leagueClubs[s.userLeagueId] || []).filter(id => id !== s.userClubId && s.rosters[id] && s.rosters[id].length > 18);
    if (clubs.length < 2) return;
    const from = pick(clubs);
    const to = pick(clubs.filter(id => id !== from));
    if (!to) return;
    const candidates = (s.rosters[from] || []).filter(p => !p.isUser);
    if (!candidates.length) return;
    const player = pick(candidates);
    if (!player) return;
    s.rosters[from] = s.rosters[from].filter(p => p.id !== player.id);
    player.clubId = to; player.clubName = D.CLUB_BY_ID[to]?.name || '';
    s.rosters[to] = s.rosters[to] || [];
    s.rosters[to].push(player);
    E.helpers.assignNumbers(s.rosters[to]);
    const fee = Math.round((player.value || 1000000) * rand(.8, 1.3));
    news('Трансфер в лиге', player.name + ' переходит из ' + (D.CLUB_BY_ID[from]?.name || 'клуба') + ' в ' + (D.CLUB_BY_ID[to]?.name || 'клуб') + ' за ' + money(fee) + '.', 'transfer');
  }
  E.aiClubTransfer = aiClubTransfer;

  E.addXP = function (s, amount) {
    s.player.xp = (s.player.xp || 0) + amount;
    s.player.level = 1 + Math.floor((s.player.xp || 0) / 120);
  };

  /* ============================== weekly ============================== */
  E.weeklyTick = function (s) {
    if (!s || !s.player || s.retired || s.coach) return;
    const p = s.player;
    p.training.sessions = 0;
    // training / development
    if (!p.injured) {
      const conf = FOCUS[p.training.focus] || FOCUS.balanced;
      const ageF = p.age <= 20 ? 1.45 : p.age <= 23 ? 1.15 : p.age <= 27 ? .8 : p.age <= 30 ? .45 : .2;
      const room = clamp((p.potential - p.ovr) / 18, 0, 2);
      const coachF = .7 + (p.relations.coach / 100) * .5;
      const fitnessF = p.fitness < 40 ? .5 : p.fitness < 60 ? .8 : 1;
      const intensityF = 1 + (p.training.intensity - 2) * .28;
      const base = .12 * ageF * coachF * fitnessF * intensityF * (1 + room * .55);
      conf.attrs.forEach(k => {
        const isGk = k.indexOf('gk') === 0;
        if (isGk && p.pos !== 'GK') return;
        const current = isGk ? (p.gk[k] || 30) : (p.attrs[k] || 30);
        const gain = round(base * rand(.65, 1.35) * (current < 75 ? 1.2 : current > 88 ? .35 : 1), 2);
        if (isGk) p.gk[k] = clamp(current + gain, 1, 99);
        else p.attrs[k] = clamp(current + gain, 1, 99);
      });
      p.ovr = E.calcOvr(p);
      p.value = H().valueFor(p);
      p.fitness = clamp(p.fitness - (p.training.intensity === 3 ? 11 : p.training.intensity === 2 ? 7 : 4), 8, 100);
      p.sharpness = clamp(p.sharpness + 3, 20, 100);
      // overload injuries
      if (p.fitness < 38 && chance(.08 + p.training.intensity * .035)) injure(s, ri(7, 24), 'высокая нагрузка');
      // happiness and morale drift
      p.morale = clamp(p.morale + (p.fitness > 65 ? 1 : -1) + (p.form > 7 ? 2 : p.form < 5.5 ? -2 : 0), 5, 100);
      if (p.morale < 25 && chance(.12)) news('Недовольство в раздевалке', 'Ваше настроение влияет на отношения с партнёрами. Стоит поговорить с тренером или взять паузу.', 'club');
    } else {
      p.fitness = clamp(p.fitness + 3, 5, 100);
    }
    updateSquadStatus(s);
    // salary and expenses
    const salary = p.contract.wage || 0;
    const sponsor = (s.finance.sponsors || []).reduce((a, x) => a + x.weekly, 0);
    const living = Math.round(1200 + p.value * 0.000004);
    s.finance.balance += salary + sponsor - living;
    s.finance.weeklyWage = salary;
    s.finance.sponsorIncome = sponsor;
    s.finance.expenses = living;
    if (salary || sponsor) s.finance.transactions.unshift({ date: s.date, text: 'Зарплата и спонсоры', amount: salary + sponsor - living });
    if (s.finance.transactions.length > 120) s.finance.transactions.length = 120;
    if (s.finance.balance < 0) {
      p.morale = clamp(p.morale - 2, 1, 100);
      if (chance(.2)) news('Финансовые трудности', 'Баланс ушёл в минус. Расходы превышают доходы — стоит пересмотреть бюджет.', 'finance');
    }
    // social growth
    weeklySocial(s);
    // life
    maybeLifeEvent(s);
    // contracts / interest
    if (p.contract.years <= 0 && !s.contractOffer) {
      offerContract(s);
    }
    if (isWindow(s.date)) generateTransferOffers(s);
    // sponsors
    if (p.popularity > 25 && chance(.12)) generateSponsorOffer(s);
    // press
    if (chance(.12)) preparePress(s);
    // national call-up check
    if (E.helpers && s.national) E.helpers.refreshNationalCall && E.helpers.refreshNationalCall(s);
    if (s.national && !s.national.called && p.ovr >= 70 && p.reputation >= 45) {
      s.national.called = true;
      news('Долгожданный вызов', 'Тренер сборной ' + s.national.country + ' включил вас в состав на следующий сбор.', 'national', true);
    }
    // AI transfer activity
    if (chance(.35)) aiTransferNews(s);
    if (isWindow(s.date) && chance(.32)) aiClubTransfer(s);
    s.updatedAt = new Date().toISOString();
  };

  function updateSquadStatus(s) {
    const p = s.player;
    if (!p || p.status === 'star') return;
    const order = ['academy','reserve','rotation','starter','star'];
    const idx = order.indexOf(p.status);
    if (idx < 0) return;
    const coach = p.relations.coach;
    let promote = false;
    if (p.status === 'academy' && p.ovr >= 66 && (coach >= 54 || p.ovr >= 70)) promote = true;
    if (p.status === 'reserve' && p.ovr >= 71 && coach >= 50) promote = true;
    if (p.status === 'rotation' && p.ovr >= 77 && p.form >= 6.8) promote = true;
    if (p.status === 'starter' && p.ovr >= 86 && p.reputation >= 68) promote = true;
    if (promote && chance(.28)) {
      p.status = order[idx + 1];
      p.relations.coach = clamp(p.relations.coach + 4, 1, 100);
      p.morale = clamp(p.morale + 8, 1, 100);
      news('Повышение в составе', 'Тренер перевёл вас в статус: ' + ({reserve:'резерв',rotation:'ротация',starter:'основной состав',star:'звезда команды'}[p.status] || p.status) + '.', 'club', true);
    }
  }
  E.updateSquadStatus = updateSquadStatus;

  E.monthlyTick = function (s) {
    if (!s || !s.finance) return;
    const tax = Math.max(0, Math.round(s.finance.balance * 0 + s.finance.weeklyWage * 4 * s.finance.taxRate));
    if (tax > 0) {
      s.finance.balance -= tax;
      s.finance.lastTax = tax;
      s.finance.transactions.unshift({ date: s.date, text: 'Налоги и сборы', amount: -tax });
    }
    // asset upkeep
    const upkeep = (s.finance.assets || []).reduce((a, x) => a + Math.round((x.upkeep || 0)), 0);
    if (upkeep) s.finance.balance -= upkeep;
  };

  function weeklySocial(s) {
    const p = s.player;
    const platforms = ['instagram','tiktok','youtube','x','telegram'];
    platforms.forEach(k => {
      const base = s.social.followers[k] || 0;
      const perf = p.form > 7 ? 1.5 : p.form < 5.5 ? .4 : 1;
      const growth = Math.round((base * (0.004 + p.popularity / 18000) + p.popularity * .55) * perf * rand(.5, 1.5));
      s.social.followers[k] = Math.max(0, base + growth);
    });
    p.popularity = clamp(p.popularity + (p.form > 7.6 ? .25 : 0), 1, 100);
  }

  /* ============================== offers ============================== */
  function isWindow(date) {
    const m = E.u.monthOf(date), d = E.u.dayOf(date);
    return (m === 7 || m === 8 || (m === 1 && d <= 31) || (m === 6 && d >= 15));
  }
  E.isWindow = isWindow;

  function generateTransferOffers(s) {
    const p = s.player;
    if (s.offers.filter(o => o.type === 'transfer' && o.status === 'pending').length >= 3) return;
    if (p.contract.years > 2 && !s.transferRequested && chance(.55)) return;
    const current = D.CLUB_BY_ID[s.userClubId];
    const clubs = D.CLUBS.filter(c => c.id !== s.userClubId && c.power >= Math.max(62, current.power - 4) && c.power <= p.ovr + 14);
    if (!clubs.length) return;
    const club = pick(shuffle(clubs).slice(0, 30));
    const fee = Math.round(Math.min(p.value * rand(.8, 1.35), club.transferBudget || p.value));
    const wage = Math.round(E.helpers.wageFor(p.ovr + 2, club.power, club.leagueId) * rand(.9, 1.25));
    const offer = {
      id: uid('off'), type: 'transfer', clubId: club.id, clubName: club.name, league: club.leagueName,
      fee, wage, years: ri(3, 5), role: p.ovr > club.power ? 'ключевой игрок' : 'основной состав',
      date: s.date, expires: addDays(s.date, 10), status: 'pending', interest: ri(62, 96), created: s.date
    };
    s.offers.push(offer);
    news('Интерес из ' + club.name, club.name + ' готов предложить ' + money(fee) + '. Клуб видит вас в роли: ' + offer.role + '.', 'transfer', true);
  }
  E.generateTransferOffers = generateTransferOffers;

  function offerContract(s) {
    const p = s.player;
    if (s.contractOffer) return;
    const club = D.CLUB_BY_ID[s.userClubId];
    const wage = Math.round(p.contract.wage * rand(1.05, 1.3));
    s.contractOffer = { id: uid('ct'), clubId: club.id, clubName: club.name, wage, years: ri(2, 4), bonus: Math.round(wage * 8), expires: addDays(s.date, 14), status: 'pending' };
    s.offers.push({ ...s.contractOffer, type: 'contract' });
    news('Продление контракта', club.name + ' предлагает новый контракт: ' + money(wage) + ' в неделю.', 'contract', true);
  }
  E.offerContract = offerContract;

  E.acceptOffer = function (offerId) {
    const s = S(); if (!s) return { ok: false };
    const offer = s.offers.find(o => o.id === offerId);
    if (!offer || offer.status !== 'pending') return { ok: false, msg: 'Предложение больше не активно.' };
    if (offer.type === 'contract') {
      s.player.contract.wage = offer.wage;
      s.player.contract.years = offer.years;
      s.player.contract.bonus = offer.bonus || 0;
      offer.status = 'accepted';
      s.contractOffer = null;
      s.finance.balance += offer.bonus || 0;
      news('Контракт продлён', 'Вы подписали новый контракт с ' + offer.clubName + ' до ' + (s.season + offer.years) + ' года.', 'contract', true);
      save(); return { ok: true, msg: 'Контракт продлён.' };
    }
    if (offer.type === 'transfer') return acceptTransfer(s, offer);
    if (offer.type === 'sponsor') return acceptSponsor(s, offer);
    return { ok: false };
  };

  function acceptTransfer(s, offer) {
    const p = s.player;
    const oldClub = D.CLUB_BY_ID[s.userClubId];
    const newClub = D.CLUB_BY_ID[offer.clubId];
    if (!newClub) return { ok: false, msg: 'Клуб недоступен.' };
    // remove from old roster
    if (s.rosters[oldClub.id]) s.rosters[oldClub.id] = s.rosters[oldClub.id].filter(x => !x.isUser);
    // add to new roster
    if (!s.rosters[newClub.id]) s.rosters[newClub.id] = [];
    const roster = s.rosters[newClub.id];
    const numberTaken = roster.some(x => x.number === p.number);
    if (numberTaken) {
      let n = 30; while (roster.some(x => x.number === n)) n++;
      p.number = n;
    }
    p.clubId = newClub.id; p.clubName = newClub.name;
    p.contract = { years: offer.years, wage: offer.wage, signed: s.season, bonus: Math.round(offer.wage * 5), release: 0 };
    p.relations.coach = 50; p.relations.teammates = 45;
    p.status = offer.role === 'ключевой игрок' ? 'star' : 'starter';
    p.transfers.unshift({ date: s.date, from: oldClub.name, to: newClub.name, fee: offer.fee, type: 'Трансфер', season: seasonLabel(s.season) });
    s.transferHistory.unshift({ date: s.date, player: p.name, from: oldClub.name, to: newClub.name, fee: offer.fee, type: 'Трансфер' });
    s.finance.balance += Math.round(offer.fee * .06);
    s.finance.transactions.unshift({ date: s.date, text: 'Подписной бонус', amount: Math.round(offer.fee * .06) });
    roster.push(p);
    E.helpers.assignNumbers(roster);
    const oldLeague = s.userLeagueId;
    s.userClubId = newClub.id;
    s.userLeagueId = newClub.leagueId;
    offer.status = 'accepted';
    s.offers.forEach(o => { if (o.type === 'transfer' && o.id !== offer.id) o.status = 'expired'; });
    s.transferRequested = false;
    news('Трансфер завершён', p.name + ' переходит из ' + oldClub.name + ' в ' + newClub.name + '. Сумма: ' + money(offer.fee) + '.', 'transfer', true);
    rebuildAfterTransfer(s, oldLeague);
    save();
    return { ok: true, msg: 'Вы перешли в ' + newClub.name + '.', club: newClub.name };
  }

  function rebuildAfterTransfer(s, oldLeague) {
    // remove future club fixtures, keep national ones
    s.fixtures = s.fixtures.filter(f => f.played || f.type === 'national' || f.type === 'friendly' && false);
    const newLeague = s.userLeagueId;
    if (newLeague !== oldLeague) {
      // build a compact remaining calendar against each opponent
      const ids = (s.leagueClubs[newLeague] || []).filter(id => id !== s.userClubId);
      let d = E.u.dow(s.date) === 6 ? E.u.addDays(s.date, 7) : E.u.addDays(s.date, (6 - E.u.dow(s.date) + 7) % 7 || 7);
      const fixtures = [];
      ids.forEach((oid, i) => {
        const home = i % 2 === 0;
        fixtures.push({ id: 'lgmid_' + newLeague + '_' + i, date: d, round: i + 1, compId: newLeague, comp: D.LEAGUE_BY_ID[newLeague].name, type: 'league', homeId: home ? s.userClubId : oid, awayId: home ? oid : s.userClubId, played: false, hs: 0, as: 0, stage: 'Тур ' + (i + 1) });
        d = E.u.addDays(d, 7);
      });
      s.leagueFixtures[newLeague] = (s.leagueFixtures[newLeague] || []).concat(fixtures);
      fixtures.forEach(f => s.fixtures.push(f));
      s.cups = {};
      s.euro = null;
    } else {
      const remaining = (s.leagueFixtures[newLeague] || []).filter(f => !f.played && (f.homeId === s.userClubId || f.awayId === s.userClubId));
      remaining.forEach(f => s.fixtures.push({ ...f, stage: 'Тур ' + f.round }));
    }
    s.fixtures.sort((a, b) => a.date.localeCompare(b.date));
    s.pendingFixture = null;
  }

  E.negotiateOffer = function (offerId) {
    const s = S(); if (!s) return { ok: false };
    const o = s.offers.find(x => x.id === offerId);
    if (!o || o.status !== 'pending') return { ok: false, msg: 'Предложение недоступно.' };
    if (!chance(.62)) { o.status = 'withdrawn'; news('Переговоры сорваны', o.clubName + ' отозвал предложение после ваших требований.', 'transfer'); save(); return { ok: false, msg: 'Клуб отозвал предложение.' }; }
    if (o.type === 'transfer' || o.type === 'contract') {
      o.wage = Math.round(o.wage * rand(1.08, 1.24));
      if (o.type === 'transfer') o.fee = Math.round(o.fee * 1.04);
      o.interest = clamp(o.interest - ri(1, 8), 1, 100);
      news('Переговоры продолжаются', o.clubName + ' улучшил условия: ' + money(o.wage) + ' в неделю.', 'transfer');
      save();
      return { ok: true, msg: 'Условия улучшены: ' + money(o.wage) + ' в неделю.' };
    }
    return { ok: false, msg: 'Нельзя улучшить это предложение.' };
  };

  E.rejectOffer = function (offerId) {
    const s = S(); if (!s) return;
    const o = s.offers.find(x => x.id === offerId);
    if (o) { o.status = 'rejected'; if (o.type === 'contract') s.contractOffer = null; }
    save();
  };

  E.requestTransfer = function () {
    const s = S(); if (!s) return { ok: false };
    s.transferRequested = true;
    s.player.relations.board = clamp(s.player.relations.board - 12, 1, 100);
    s.player.relations.coach = clamp(s.player.relations.coach - 8, 1, 100);
    s.player.morale = clamp(s.player.morale - 4, 1, 100);
    news('Запрос на трансфер', 'Вы попросили руководство рассмотреть варианты перехода. Это решение может изменить отношение к вам.', 'transfer', true);
    generateTransferOffers(s);
    save();
    return { ok: true, msg: 'Запрос на трансфер отправлен.' };
  };

  E.withdrawTransferRequest = function () {
    const s = S(); if (!s) return;
    s.transferRequested = false;
    s.player.relations.board = clamp(s.player.relations.board + 4, 1, 100);
    news('Вы остаётесь', 'Вы отозвали запрос на трансфер и подтвердили commitment клубу.', 'club');
    save();
  };

  E.signFreeAgent = function (playerId) {
    const s = S(); if (!s) return { ok: false };
    const p = s.market.find(x => x.id === playerId);
    if (!p) return { ok: false };
    const club = D.CLUB_BY_ID[s.userClubId];
    if (!s.rosters[club.id]) s.rosters[club.id] = [];
    const roster = s.rosters[club.id];
    if (roster.length >= 27) return { ok: false, msg: 'В заявке нет места. Сначала продайте или отпустите игрока.' };
    roster.push(p);
    s.market = s.market.filter(x => x.id !== playerId);
    p.clubId = club.id; p.clubName = club.name;
    E.helpers.assignNumbers(roster);
    news('Новый партнёр', 'Клуб подписал ' + p.name + ' (свободный агент). Ваша рекомендация была услышана.', 'transfer');
    save();
    return { ok: true, msg: p.name + ' подписал контракт с клубом.' };
  };

  /* ============================== sponsors ============================== */
  function generateSponsorOffer(s) {
    const p = s.player;
    if ((s.sponsorOffers || []).length >= 3) return;
    const brands = ['Nova Sports','Apex Energy','Velo','Krono','Aurora Bank','Striker','Northstar','Lumen','Atlas','Pulse'];
    const tier = p.popularity > 70 ? 3 : p.popularity > 45 ? 2 : 1;
    const brand = pick(brands) + (tier === 3 ? ' Global' : '');
    const weekly = Math.round((tier * 2500 + p.popularity * 90) * rand(.8, 1.3));
    const offer = { id: uid('sp'), type: 'sponsor', brand, weekly, years: ri(1, 3), tier, status: 'pending', expires: addDays(s.date, 14) };
    s.sponsorOffers.push(offer);
    s.offers.push(offer);
    news('Спонсорское предложение', brand + ' предлагает контракт на ' + money(weekly) + ' в неделю.', 'finance');
  }
  E.generateSponsorOffer = generateSponsorOffer;

  function acceptSponsor(s, offer) {
    s.finance.sponsors.push({ brand: offer.brand, weekly: offer.weekly, years: offer.years, signed: s.date });
    offer.status = 'accepted';
    s.sponsorOffers = (s.sponsorOffers || []).filter(x => x.id !== offer.id);
    s.finance.balance += offer.weekly * 4;
    s.player.popularity = clamp(s.player.popularity + 1.5, 1, 100);
    news('Спонсорский контракт', 'Вы стали лицом ' + offer.brand + '. Выплаты: ' + money(offer.weekly) + ' в неделю.', 'finance', true);
    save();
    return { ok: true, msg: 'Спонсорский контракт подписан.' };
  }
  E.acceptSponsor = function (offerId) { const s = S(); const o = s && s.offers.find(x => x.id === offerId); return o ? acceptSponsor(s, o) : { ok: false }; };

  /* ============================== social ============================== */
  const PLATFORM_META = {
    instagram: { name: 'Instagram', icon: 'IG', color: '#e1306c', reach: 1.0 },
    tiktok: { name: 'TikTok', icon: 'TT', color: '#25f4ee', reach: 1.8 },
    youtube: { name: 'YouTube', icon: 'YT', color: '#ff0033', reach: 1.4 },
    x: { name: 'X', icon: 'X', color: '#ffffff', reach: .8 },
    telegram: { name: 'Telegram', icon: 'TG', color: '#2aabee', reach: .65 }
  };
  E.PLATFORM_META = PLATFORM_META;

  const POST_TYPES = {
    photo: { name: 'Фото', reach: 1.0, energy: 4 },
    video: { name: 'Видео', reach: 1.3, energy: 6 },
    story: { name: 'Сторис', reach: .55, energy: 2 },
    highlight: { name: 'Хайлайт', reach: 1.5, energy: 7 },
    live: { name: 'Прямой эфир', reach: 2.0, energy: 10 },
    interview: { name: 'Интервью', reach: 1.2, energy: 5 }
  };
  E.POST_TYPES = POST_TYPES;

  E.createPost = function (platform, type, caption) {
    const s = S(); if (!s) return { ok: false };
    platform = PLATFORM_META[platform] ? platform : 'instagram';
    type = POST_TYPES[type] ? type : 'photo';
    if (s.life.energy < POST_TYPES[type].energy) return { ok: false, msg: 'Недостаточно энергии. Нужен отдых.' };
    const week = Math.floor(E.u.diffDays(s.season + '-07-01', s.date) / 7);
    if (s.social.lastPostWeek === week && (s.social.posts.filter(p => p.week === week).length >= 3)) return { ok: false, msg: 'На этой неделе вы уже опубликовали максимум постов.' };
    s.life.energy -= POST_TYPES[type].energy;
    const base = s.social.followers[platform] || 0;
    const p = s.player;
    const virality = chance(.08 + p.popularity / 600) ? rand(2, 8) : 1;
    const reach = Math.round((base * rand(.08, .22) + 80 + p.popularity * 6) * PLATFORM_META[platform].reach * POST_TYPES[type].reach * virality);
    const likes = Math.round(reach * rand(.05, .16));
    const comments = Math.round(likes * rand(.03, .1));
    const shares = Math.round(likes * rand(.01, .06));
    const gained = Math.round(reach * rand(.01, .05));
    s.social.followers[platform] = base + gained;
    const post = {
      id: uid('post'), date: s.date, week, platform, type, caption: caption || defaultCaption(type, p),
      likes, comments, shares, views: reach, newFollowers: gained,
      commentList: makeComments(p, type, comments), viral: virality > 1
    };
    s.social.posts.unshift(post);
    if (s.social.posts.length > 60) s.social.posts.length = 60;
    p.popularity = clamp(p.popularity + (virality > 1 ? .7 : .15), 1, 100);
    if (virality > 1) news('Пост стал вирусным', 'Ваша публикация в ' + PLATFORM_META[platform].name + ' набрала ' + reach.toLocaleString('ru-RU') + ' просмотров.', 'social', true);
    save();
    return { ok: true, post, msg: 'Опубликовано. +' + gained.toLocaleString('ru-RU') + ' подписчиков.' };
  };

  function defaultCaption(type, p) {
    const club = p.clubName || 'клуб';
    const arr = {
      photo: ['Рабочие будни. ' + club + ' 💫', 'Всегда рядом с командой.'],
      video: ['Немного магии с тренировки ✨', 'Работа, которую не видно на камеру.'],
      story: ['Сегодня — здесь.', 'День матча.'],
      highlight: ['Лучшие моменты. Смотрите до конца 🎬', 'Эта игра останется в памяти.'],
      live: ['Выхожу в эфир — отвечу на ваши вопросы!', 'Поговорим о футболе и не только.'],
      interview: ['Честно о сезоне, целях и команде.', 'Большое интервью: без фильтров.']
    };
    return pick(arr[type] || arr.photo);
  }
  function makeComments(p, type, count) {
    const names = ['@football_daily','@ultras_ultra','@transfer_insider','@legendfan','@coach_notes','@matchday','@scout_room','@tifosi','@the_away_end','@football_world'];
    const pos = ['Это уже уровень легенды 🔥','Красавчик, продолжай!','Лучший на поле.','Так держать, чемпион!','Ждём тебя в основе!','Сколько можно это пересматривать? 😍','Топ-контент.','Сборная уже ждёт.'];
    const neg = ['Мог бы играть лучше.','Слишком много соцсетей, меньше слов — больше голов.','В следующем матче докажи.','Клуб важнее личного бренда.'];
    const out = [];
    for (let i = 0; i < Math.min(count, 8); i++) out.push({ user: pick(names), text: chance(.18) ? pick(neg) : pick(pos), likes: ri(1, 900) });
    return out;
  }

  E.respondToComment = function (postId, index, text) {
    const s = S(); if (!s) return;
    const post = s.social.posts.find(x => x.id === postId);
    if (!post || !post.commentList[index]) return;
    post.commentList[index].reply = text || pick(['Спасибо за поддержку!','Работаем дальше.','Для вас — всегда.','Ваша энергия помогает.']);
    s.player.popularity = clamp(s.player.popularity + .2, 1, 100);
    save();
  };

  /* ============================== life ============================== */
  const LIFE_EVENTS = [
    {
      id: 'fan_meet', title: 'Встреча с болельщиками', text: 'После тренировки вас окружили дети с плакатами. Можно уделить им время.',
      options: [
        { text: 'Остаться на час и раздать автографы', effect: { morale: 4, fans: 6, energy: -8, popularity: 1 } },
        { text: 'Извиниться и уехать по делам', effect: { morale: -2, fans: -4, energy: 3 } }
      ]
    },
    {
      id: 'party', title: 'Приглашение на вечеринку', text: 'Партнёры зовут на закрытую вечеринку за день до матча.',
      options: [
        { text: 'Пойти и отдохнуть', effect: { morale: 6, stress: -10, fitness: -8, reputation: -2 } },
        { text: 'Остаться дома', effect: { morale: -2, fitness: 3, coach: 3 } }
      ]
    },
    {
      id: 'family', title: 'Семейный ужин', text: 'Родители приехали в город. Вы давно не виделись.',
      options: [
        { text: 'Провести вечер с семьёй', effect: { morale: 7, stress: -8, energy: -5 } },
        { text: 'Перенести встречу из-за тренировок', effect: { morale: -3, coach: 2 } }
      ]
    },
    {
      id: 'charity', title: 'Благотворительный проект', text: 'Фонд предлагает вам поддержать детскую футбольную школу.',
      options: [
        { text: 'Пожертвовать 15 000 €', effect: { morale: 5, reputation: 3, popularity: 2, money: -15000 } },
        { text: 'Помочь рекламой, без денег', effect: { reputation: 1, popularity: 1, energy: -3 } },
        { text: 'Отказаться', effect: {} }
      ]
    },
    {
      id: 'date', title: 'Свидание', text: 'В вашей жизни появился человек, с которым хочется провести вечер.',
      options: [
        { text: 'Пригласить на ужин', effect: { morale: 5, energy: -4, love: 12 } },
        { text: 'Сосредоточиться на футболе', effect: { coach: 2 } }
      ]
    },
    {
      id: 'agent', title: 'Агент предлагает план', text: 'Ваш агент хочет обсудить будущее и новые коммерческие предложения.',
      options: [
        { text: 'Слушать и действовать', effect: { agent: 6, popularity: 1 } },
        { text: 'Отложить до конца сезона', effect: { agent: -3 } }
      ]
    }
  ];
  E.LIFE_EVENTS = LIFE_EVENTS;

  function maybeLifeEvent(s) {
    if (s.life.pendingEvent) return;
    if (!chance(.15)) return;
    const ev = pick(LIFE_EVENTS);
    s.life.pendingEvent = { ...ev, date: s.date, id: ev.id + '_' + Date.now() };
  }
  E.maybeLifeEvent = maybeLifeEvent;

  E.resolveLifeEvent = function (optionIndex) {
    const s = S(); if (!s || !s.life.pendingEvent) return;
    const ev = s.life.pendingEvent;
    const opt = ev.options[optionIndex];
    if (!opt) return;
    const e = opt.effect || {};
    if (e.morale) s.player.morale = clamp(s.player.morale + e.morale, 1, 100);
    if (e.fitness) s.player.fitness = clamp(s.player.fitness + e.fitness, 1, 100);
    if (e.stress) s.life.stress = clamp(s.life.stress + e.stress, 0, 100);
    if (e.energy) s.life.energy = clamp(s.life.energy + e.energy, 1, 100);
    if (e.fans) s.player.relations.fans = clamp(s.player.relations.fans + e.fans, 1, 100);
    if (e.coach) s.player.relations.coach = clamp(s.player.relations.coach + e.coach, 1, 100);
    if (e.agent) s.player.relations.agent = clamp(s.player.relations.agent + e.agent, 1, 100);
    if (e.reputation) s.player.reputation = clamp(s.player.reputation + e.reputation, 1, 99);
    if (e.popularity) s.player.popularity = clamp(s.player.popularity + e.popularity, 1, 100);
    if (e.money) s.finance.balance += e.money;
    if (e.love) {
      if (!s.life.partner) { s.life.relationship = 'dating'; s.life.partner = { name: pick(['Алекс','Мия','София','Даниэль','Лина','Марк','Ева','Ноа']), love: 55, since: s.date }; }
      s.life.partnerLove = clamp((s.life.partnerLove || 0) + e.love, 0, 100);
    }
    s.life.events.unshift({ date: s.date, title: ev.title, choice: opt.text });
    if (s.life.events.length > 30) s.life.events.length = 30;
    s.life.pendingEvent = null;
    news(ev.title, opt.text, 'life');
    save();
  };

  E.lifeAction = function (action) {
    const s = S(); if (!s) return { ok: false };
    const f = s.finance, l = s.life, p = s.player;
    const spend = (n, text) => { if (f.balance < n) return false; f.balance -= n; f.transactions.unshift({ date: s.date, text, amount: -n }); return true; };
    if (action === 'date') {
      if (l.partner) return { ok: false, msg: 'У вас уже есть отношения. Уделите время партнёру.' };
      l.relationship = 'dating'; l.partner = { name: pick(['Алекс','Мия','София','Даниэль','Лина','Марк','Ева','Ноа','Лея','Адам']), love: 58, since: s.date };
      p.morale = clamp(p.morale + 6, 1, 100); l.energy = clamp(l.energy - 5, 1, 100);
      news('Новые отношения', 'Вы начали встречаться с ' + l.partner.name + '. Личная жизнь добавляет краски, но требует времени.', 'life');
      save(); return { ok: true, msg: 'Вы начали отношения.' };
    }
    if (action === 'partner_time') {
      if (!l.partner) return { ok: false, msg: 'Сначала нужно с кем-то познакомиться.' };
      l.partnerLove = clamp((l.partnerLove || 50) + 8, 0, 100); p.morale = clamp(p.morale + 4, 1, 100); l.energy = clamp(l.energy - 4, 1, 100);
      news('Вечер вдвоём', 'Вы провели время с ' + l.partner.name + '. Отношения стали крепче.', 'life');
      save(); return { ok: true, msg: 'Отношения укрепились.' };
    }
    if (action === 'propose') {
      if (!l.partner) return { ok: false, msg: 'Нет партнёра.' };
      if (!spend(25000, 'Помолвка')) return { ok: false, msg: 'Недостаточно средств.' };
      if ((l.partnerLove || 0) < 65) return { ok: false, msg: 'Пока рано. Сначала укрепите отношения.' };
      l.relationship = 'engaged'; p.morale = clamp(p.morale + 12, 1, 100);
      news('Помолвка', 'Вы сделали предложение ' + l.partner.name + '. Это большой шаг.', 'life', true);
      save(); return { ok: true, msg: 'Помолвка состоялась.' };
    }
    if (action === 'marry') {
      if (!l.partner || l.relationship !== 'engaged') return { ok: false, msg: 'Сначала нужна помолвка.' };
      if (!spend(120000, 'Свадьба')) return { ok: false, msg: 'Недостаточно средств.' };
      l.relationship = 'married'; p.morale = clamp(p.morale + 15, 1, 100); p.popularity = clamp(p.popularity + 2, 1, 100);
      news('Свадьба', 'Вы и ' + l.partner.name + ' поженились. Семья теперь часть вашей истории.', 'life', true);
      save(); return { ok: true, msg: 'Вы женаты.' };
    }
    if (action === 'child') {
      if (l.relationship !== 'married') return { ok: false, msg: 'Дети — следующий шаг после свадьбы.' };
      if (!spend(50000, 'Семейные расходы')) return { ok: false, msg: 'Недостаточно средств.' };
      l.children++; p.morale = clamp(p.morale + 12, 1, 100); l.stress = clamp(l.stress + 5, 0, 100);
      news('Пополнение в семье', 'У вас родился ребёнок. Поздравляем!', 'life', true);
      save(); return { ok: true, msg: 'В семье пополнение.' };
    }
    if (action === 'vacation') {
      if (!spend(18000, 'Отпуск')) return { ok: false, msg: 'Недостаточно средств.' };
      p.fitness = clamp(p.fitness + 12, 1, 100); p.morale = clamp(p.morale + 10, 1, 100); l.stress = clamp(l.stress - 18, 0, 100); l.energy = 100; l.vacations++;
      news('Отпуск', 'Вы восстановили силы и перезагрузились.', 'life');
      save(); return { ok: true, msg: 'Вы вернулись из отпуска отдохнувшим.' };
    }
    if (action === 'party') {
      p.morale = clamp(p.morale + 8, 1, 100); l.stress = clamp(l.stress - 10, 0, 100); p.fitness = clamp(p.fitness - 7, 1, 100); p.reputation = clamp(p.reputation - 1, 1, 99);
      if (chance(.16)) news('Светская хроника', 'Папарацци заметили вас на вечеринке. Тренер может быть недоволен.', 'life');
      save(); return { ok: true, msg: 'Вы отдохнули, но немного потеряли форму.' };
    }
    if (action === 'charity') {
      if (!spend(15000, 'Благотворительность')) return { ok: false, msg: 'Недостаточно средств.' };
      p.reputation = clamp(p.reputation + 3, 1, 99); p.popularity = clamp(p.popularity + 2, 1, 100); l.charity += 15000;
      news('Благотворительность', 'Вы поддержали детскую футбольную школу. Это оценили болельщики.', 'life');
      save(); return { ok: true, msg: 'Пожертвование отправлено.' };
    }
    if (action === 'buy_car') {
      const car = pick([['Audi RS6', 120000], ['Porsche 911', 180000], ['Range Rover', 150000], ['Mercedes AMG', 140000]]);
      if (!spend(car[1], 'Автомобиль ' + car[0])) return { ok: false, msg: 'Недостаточно средств.' };
      l.cars.push({ name: car[0], value: car[1], date: s.date }); f.assets.push({ type: 'car', name: car[0], value: car[1], upkeep: 250 });
      news('Новая покупка', 'Вы приобрели ' + car[0] + '.', 'life');
      save(); return { ok: true, msg: 'Куплено: ' + car[0] };
    }
    if (action === 'buy_house') {
      const house = pick([['Квартира в центре', 350000], ['Вилла у моря', 900000], ['Загородный дом', 600000]]);
      if (!spend(house[1], 'Недвижимость ' + house[0])) return { ok: false, msg: 'Недостаточно средств.' };
      l.home = house[0]; f.assets.push({ type: 'house', name: house[0], value: house[1], upkeep: 900 });
      news('Недвижимость', 'Вы приобрели ' + house[0] + '.', 'life');
      save(); return { ok: true, msg: 'Куплено: ' + house[0] };
    }
    return { ok: false, msg: 'Действие недоступно.' };
  };

  E.invest = function (amount) {
    const s = S(); if (!s) return { ok: false };
    amount = Math.max(1000, Math.round(Number(amount) || 0));
    if (s.finance.balance < amount) return { ok: false, msg: 'Недостаточно средств.' };
    s.finance.balance -= amount;
    const risk = rand(-.18, .38) * amount;
    const result = amount + risk;
    s.finance.investments.push({ date: s.date, amount, result: Math.round(result), name: pick(['Индексный фонд','Футбольный стартап','Недвижимость','Облигации']) });
    s.finance.balance += Math.round(result);
    s.finance.transactions.unshift({ date: s.date, text: 'Инвестиция', amount: Math.round(risk) });
    news('Инвестиция', 'Результат вложения: ' + (risk >= 0 ? '+' : '') + money(risk) + '.', 'finance');
    save();
    return { ok: true, msg: 'Сделка закрыта: ' + (risk >= 0 ? '+' : '') + money(risk) };
  };

  /* ============================== press ============================== */
  function preparePress(s) {
    if (s.press.pending) return;
    const qs = [
      { q: 'Как вы оцениваете свою форму в последних матчах?', opts: [
        { t: 'Я чувствую себя отлично и готов помочь команде.', r: { reputation: 1, fans: 3, coach: 2 } },
        { t: 'Есть над чем работать, но я не ищу оправданий.', r: { reputation: 2, coach: 3, fans: 1 } },
        { t: 'Вопросы лучше задавать тренеру.', r: { coach: -2, fans: -1 } }
      ]},
      { q: 'Говорят, вами интересуется большой клуб. Это правда?', opts: [
        { t: 'Я счастлив здесь и думаю только о следующем матче.', r: { fans: 4, board: 3, reputation: 1 } },
        { t: 'В футболе никогда не знаешь, что будет завтра.', r: { fans: -2, board: -3, popularity: 1 } },
        { t: 'Без комментариев.', r: {} }
      ]},
      { q: 'Что скажете болельщикам после сложного периода?', opts: [
        { t: 'Мы вместе. Я отдам всё, чтобы вернуть улыбки на ваши лица.', r: { fans: 6, morale: 3 } },
        { t: 'Критика справедлива. Мы работаем.', r: { fans: 2, coach: 2 } },
        { t: 'Это футбол. Всё изменится.', r: {} }
      ]}
    ];
    s.press.pending = { ...pick(qs), date: s.date };
    save();
  }
  E.preparePress = preparePress;

  E.pressAnswer = function (index) {
    const s = S(); if (!s || !s.press.pending) return;
    const opt = s.press.pending.opts[index];
    if (!opt) return;
    const r = opt.r || {};
    if (r.reputation) s.player.reputation = clamp(s.player.reputation + r.reputation, 1, 99);
    if (r.popularity) s.player.popularity = clamp(s.player.popularity + r.popularity, 1, 100);
    if (r.fans) s.player.relations.fans = clamp(s.player.relations.fans + r.fans, 1, 100);
    if (r.coach) s.player.relations.coach = clamp(s.player.relations.coach + r.coach, 1, 100);
    if (r.board) s.player.relations.board = clamp(s.player.relations.board + r.board, 1, 100);
    if (r.morale) s.player.morale = clamp(s.player.morale + r.morale, 1, 100);
    news('Пресс-конференция', opt.t, 'press');
    s.press.pending = null;
    save();
  };

  /* ============================== club relations ============================== */
  E.requestNumber = function (number) {
    const s = S(); if (!s) return { ok: false };
    const n = clamp(Math.round(Number(number) || 0), 1, 99);
    const roster = s.rosters[s.userClubId] || [];
    const holder = roster.find(p => p.number === n && p.id !== s.player.id);
    if (holder) {
      const old = s.player.number;
      if (chance(.35)) {
        holder.number = old;
        s.player.number = n;
        news('Номер изменён', 'Клуб удовлетворил просьбу: теперь вы играете под номером ' + n + '.', 'club');
        save(); return { ok: true, msg: 'Номер ' + n + ' теперь ваш.' };
      }
      return { ok: false, msg: 'Номер ' + n + ' занят. Клуб не готов менять его сейчас.' };
    }
    s.player.number = n;
    news('Номер изменён', 'Вы получили номер ' + n + '.', 'club');
    save(); return { ok: true, msg: 'Номер ' + n + ' теперь ваш.' };
  };

  E.requestCaptain = function () {
    const s = S(); if (!s) return { ok: false };
    if (s.player.captain) return { ok: false, msg: 'Вы уже капитан.' };
    const p = s.player;
    const roster = (s.rosters[s.userClubId] || []).filter(x => !x.isUser);
    const senior = roster.some(x => (x.age || 0) > p.age + 3 && (x.ovr || 0) > p.ovr - 3);
    const chanceOk = clamp(.15 + (p.leadership || p.attrs.leadership) / 300 + (p.relations.coach - 50) / 180 + (p.ovr - 70) / 160 + (senior ? -.2 : .1), .03, .9);
    if (chance(chanceOk)) {
      s.player.captain = true;
      s.player.relations.coach = clamp(p.relations.coach + 5, 1, 100);
      s.player.relations.teammates = clamp(p.relations.teammates + 8, 1, 100);
      news('Капитанская повязка', 'Тренер назначил вас капитаном команды. Это большая ответственность.', 'club', true);
      save(); return { ok: true, msg: 'Вы стали капитаном.' };
    }
    s.player.relations.coach = clamp(p.relations.coach - 1, 1, 100);
    news('Просьба рассмотрена', 'Тренер пока не готов передать вам капитанскую повязку. Продолжайте доказывать на поле.', 'club');
    save(); return { ok: false, msg: 'Тренер отказал, но дверь не закрыта.' };
  };

  E.talkCoach = function (topic) {
    const s = S(); if (!s) return { ok: false };
    const p = s.player;
    if (topic === 'minutes') {
      if (p.relations.coach > 55) {
        p.relations.coach = clamp(p.relations.coach + 3, 1, 100);
        p.status = p.status === 'academy' ? 'reserve' : p.status === 'reserve' ? 'rotation' : p.status;
        news('Разговор с тренером', 'Тренер выслушал вас и пообещал дать больше игрового времени, если вы продолжите работать.', 'club');
        save(); return { ok: true, msg: 'Тренер обещал шанс.' };
      }
      p.relations.coach = clamp(p.relations.coach - 2, 1, 100);
      news('Разговор с тренером', 'Тренер считает, что вы должны больше доказывать на тренировках.', 'club');
      save(); return { ok: false, msg: 'Тренер не изменил решение.' };
    }
    if (topic === 'support') {
      p.relations.coach = clamp(p.relations.coach + 2, 1, 100);
      p.morale = clamp(p.morale + 3, 1, 100);
      news('Поддержка тренера', 'Вы публично поддержали тренера. В раздевалке это оценили.', 'club');
      save(); return { ok: true, msg: 'Отношения с тренером улучшились.' };
    }
    if (topic === 'training') {
      p.training.intensity = 3;
      p.relations.coach = clamp(p.relations.coach + 1, 1, 100);
      news('Индивидуальный план', 'Вы попросили дополнительные занятия. Тренерский штаб составил план.', 'training');
      save(); return { ok: true, msg: 'Интенсивность тренировок повышена.' };
    }
    return { ok: false };
  };

  /* ============================== retirement & coach ============================== */
  E.retire = function (reason) {
    const s = S(); if (!s) return;
    s.retired = true;
    s.retirement = {
      date: s.date, age: s.player.age, reason: reason || 'Решение игрока',
      career: JSON.parse(JSON.stringify(s.player.careerStats)),
      trophies: JSON.parse(JSON.stringify(s.player.trophies)),
      awards: JSON.parse(JSON.stringify(s.player.awards)),
      clubs: (s.history || []).map(h => h.club).filter((v,i,a) => a.indexOf(v) === i),
      summary: careerSummary(s)
    };
    if (s.player.clubId && s.rosters[s.player.clubId]) s.rosters[s.player.clubId] = s.rosters[s.player.clubId].filter(p => !p.isUser);
    news('Завершение карьеры', 'Вы объявили о завершении игровой карьеры. Футбольный мир благодарит вас за игру.', 'career', true);
    save();
  };

  function careerSummary(s) {
    const st = s.player.careerStats;
    const rating = st.ratingCount ? round(st.ratingSum / st.ratingCount, 2) : 0;
    return { apps: st.apps, goals: st.goals, assists: st.assists, rating, trophies: s.player.trophies.length, awards: s.player.awards.length };
  }
  E.careerSummary = careerSummary;

  function coachBuildSeason(s) {
    const c = s.coach;
    const league = D.LEAGUE_BY_ID[c.leagueId];
    const ids = (s.leagueClubs[c.leagueId] || D.clubsForLeague(c.leagueId, c.season).map(x => x.id));
    c.table = {};
    ids.forEach(id => c.table[id] = { p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,form:[] });
    const rounds = E.makeRoundRobin(ids);
    let d = new Date(c.season, 7, 10);
    while (d.getDay() !== 6) d.setDate(d.getDate() + 1);
    c.fixtures = [];
    rounds.forEach((pairs, ri) => {
      const date = E.u.iso(d);
      pairs.forEach(([h,a], idx) => c.fixtures.push({ id: 'coach_' + c.season + '_' + ri + '_' + idx, date, round: ri + 1, compId: league.id, comp: league.name, type: 'league', homeId: h, awayId: a, played: false, hs: 0, as: 0 }));
      d.setDate(d.getDate() + 7);
    });
    c.fixtures.sort((a,b) => a.date.localeCompare(b.date));
    c.date = c.season + '-07-01'; s.date = c.date;
    c.pending = null;
  }

  E.startCoachCareer = function (clubId) {
    const s = S(); if (!s || !s.retired) return { ok: false };
    const club = D.CLUB_BY_ID[clubId] || D.CLUBS[0];
    const league = D.LEAGUE_BY_ID[club.leagueId];
    s.coach = {
      clubId: club.id, clubName: club.name, leagueId: league.id, season: s.season, date: s.date,
      reputation: clamp(45 + s.player.reputation * .35, 30, 90), tactics: { formation: '4-3-3', style: 'balanced', pressing: 2, tempo: 2 },
      fixtures: [], table: {}, history: [], trophies: [], offers: [], lineup: null, lastResult: null
    };
    E.helpers.ensureRoster(s, club.id);
    coachBuildSeason(s);
    notifyCoach(s, 'Тренерская карьера началась', 'Вы возглавили ' + club.name + '. Теперь всё зависит от ваших решений.', true);
    save();
    return { ok: true };
  };

  function notifyCoach(s, title, text, important) {
    s.news.unshift({ id: uid('nc'), date: s.date, cat: 'coach', title, text, important: !!important, read: false });
    if (s.news.length > 160) s.news.length = 160;
  }

  E.coachAdvance = function () {
    const s = S(); if (!s || !s.coach) return null;
    const c = s.coach;
    c.pending = null;
    for (let i = 0; i < 380; i++) {
      c.date = addDays(c.date, 1); s.date = c.date;
      if (E.u.dow(c.date) === 1 && c.lastWeekly !== c.date) { c.lastWeekly = c.date; coachWeekly(s); }
      const due = c.fixtures.filter(f => !f.played && f.date <= c.date);
      for (const f of due) {
        if (f.homeId === c.clubId || f.awayId === c.clubId) {
          if (f.date === c.date) { c.pending = f; return f; }
          // missed match: auto sim
          coachQuickComplete(s, f);
        } else {
          coachQuickComplete(s, f);
        }
      }
      if (c.date >= (c.season + 1) + '-06-30') { coachFinishSeason(s); return null; }
    }
    return null;
  };

  function coachWeekly(s) {
    const c = s.coach;
    c.reputation = clamp(c.reputation + rand(-.4, .5), 1, 100);
    if (chance(.2)) {
      const players = s.rosters[c.clubId] || [];
      if (players.length) {
        const p = pick(players);
        p.form = clamp(p.form + rand(-.3, .4), 3, 10);
      }
    }
  }

  function coachQuickComplete(s, f) {
    if (f.played) return;
    const hs = E.helpers.quickScore(E.clubStrength(f.homeId, s) + 2.1, E.clubStrength(f.awayId, s), s);
    f.hs = hs.hs; f.as = hs.as; f.played = true;
    updateCoachTable(s, f);
    const c = s.coach;
    const win = (f.homeId === c.clubId && f.hs > f.as) || (f.awayId === c.clubId && f.as > f.hs);
    c.reputation = clamp(c.reputation + (win ? .5 : -.2), 1, 100);
  }

  function updateCoachTable(s, f) {
    const t = s.coach.table;
    if (!t[f.homeId] || !t[f.awayId]) return;
    const h = t[f.homeId], a = t[f.awayId];
    h.p++; a.p++; h.gf += f.hs; h.ga += f.as; a.gf += f.as; a.ga += f.hs;
    if (f.hs > f.as) { h.w++; h.pts += 3; a.l++; h.form.push('W'); a.form.push('L'); }
    else if (f.hs < f.as) { a.w++; a.pts += 3; h.l++; h.form.push('L'); a.form.push('W'); }
    else { h.d++; a.d++; h.pts++; a.pts++; h.form.push('D'); a.form.push('D'); }
  }

  E.coachSignFreeAgent = function (playerId) {
    const s = S(); if (!s || !s.coach) return { ok: false };
    const p = (s.market || []).find(x => x.id === playerId);
    if (!p) return { ok: false, msg: 'Игрок недоступен.' };
    const roster = s.rosters[s.coach.clubId] || (s.rosters[s.coach.clubId] = []);
    if (roster.length >= 27) return { ok: false, msg: 'Заявка заполнена.' };
    roster.push(p); s.market = s.market.filter(x => x.id !== playerId);
    p.clubId = s.coach.clubId; p.clubName = s.coach.clubName;
    E.helpers.assignNumbers(roster);
    news('Тренерский трансфер', s.coach.clubName + ' подписал ' + p.name + ' (свободный агент).', 'transfer');
    save(); return { ok: true, msg: p.name + ' подписан.' };
  };
  E.coachSellPlayer = function (playerId) {
    const s = S(); if (!s || !s.coach) return { ok: false };
    const roster = s.rosters[s.coach.clubId] || [];
    if (roster.length <= 18) return { ok: false, msg: 'Нельзя продать: слишком короткая заявка.' };
    const p = roster.find(x => x.id === playerId);
    if (!p) return { ok: false, msg: 'Игрок не найден.' };
    s.rosters[s.coach.clubId] = roster.filter(x => x.id !== playerId);
    p.clubId = null; p.clubName = 'Свободный агент';
    s.market.unshift(p);
    news('Тренерский трансфер', s.coach.clubName + ' расстался с ' + p.name + '. Игрок покинул клуб.', 'transfer');
    save(); return { ok: true, msg: p.name + ' продан.' };
  };

  E.coachSetTactics = function (patch) {
    const s = S(); if (!s || !s.coach) return;
    s.coach.tactics = Object.assign({}, s.coach.tactics, patch || {});
    save();
  };

  E.coachSetLineup = function (ids) {
    const s = S(); if (!s || !s.coach) return { ok: false };
    if (!Array.isArray(ids) || ids.length !== 11) return { ok: false, msg: 'Нужно выбрать ровно 11 игроков.' };
    const roster = s.rosters[s.coach.clubId] || [];
    const chosen = ids.map(id => roster.find(p => p.id === id)).filter(Boolean);
    if (chosen.length !== 11) return { ok: false, msg: 'Некоторые игроки недоступны.' };
    if (!chosen.some(p => p.pos === 'GK')) return { ok: false, msg: 'В составе должен быть вратарь.' };
    s.coach.lineup = ids;
    save();
    return { ok: true, msg: 'Стартовый состав сохранён.' };
  };

  E.coachPrepareMatch = function (fixture) {
    const s = S(); if (!s || !s.coach) return null;
    const c = s.coach;
    const hc = D.CLUB_BY_ID[fixture.homeId], ac = D.CLUB_BY_ID[fixture.awayId];
    const homeRoster = E.helpers.ensureRoster(s, hc.id);
    const awayRoster = E.helpers.ensureRoster(s, ac.id);
    let homeLine = E.helpers.lineupFor(s, hc.id, false);
    let awayLine = E.helpers.lineupFor(s, ac.id, false);
    if (c.lineup && c.lineup.length === 11) {
      const coachIsHome = c.clubId === hc.id;
      const roster = coachIsHome ? homeRoster : awayRoster;
      const chosen = c.lineup.map(id => roster.find(p => p.id === id)).filter(Boolean);
      if (chosen.length === 11) {
        const line = { players: chosen, bench: roster.filter(p => !chosen.includes(p)).slice(0, 9), formation: c.tactics.formation, userStarts: false };
        if (coachIsHome) homeLine = line; else awayLine = line;
      }
    }
    return { fixture, coachMode: true, coachSide: fixture.homeId === c.clubId ? 'home' : 'away', competition: fixture.comp, stage: 'Тур ' + fixture.round, home: { club: hc, roster: homeRoster, lineup: homeLine.players, bench: homeLine.bench, formation: c.tactics.formation }, away: { club: ac, roster: awayRoster, lineup: awayLine.players, bench: awayLine.bench, formation: '4-3-3' }, userSide: null, userPlayer: null, userStarts: false, venue: hc.stadium || hc.name };
  };

  E.coachCompleteMatch = function (fixtureId, result) {
    const s = S(); if (!s || !s.coach) return;
    const f = s.coach.fixtures.find(x => x.id === fixtureId);
    if (!f) return;
    f.played = true; f.hs = result.homeScore; f.as = result.awayScore; s.coach.pending = null; s.coach.lastResult = result;
    updateCoachTable(s, f);
    const win = (f.homeId === s.coach.clubId && f.hs > f.as) || (f.awayId === s.coach.clubId && f.as > f.hs);
    s.coach.reputation = clamp(s.coach.reputation + (win ? 1 : -.4), 1, 100);
    save();
  };

  E.coachQuickSim = function (fixtureId) {
    const s = S(); if (!s || !s.coach) return;
    const f = s.coach.fixtures.find(x => x.id === fixtureId);
    if (f) { coachQuickComplete(s, f); s.coach.pending = null; }
    save();
  };

  function coachFinishSeason(s) {
    const c = s.coach;
    const order = Object.keys(c.table).map(id => ({ id, ...c.table[id] })).sort((a,b) => b.pts - a.pts || (b.gf-b.ga)-(a.gf-a.ga));
    const pos = order.findIndex(x => x.id === c.clubId) + 1;
    if (pos === 1) c.trophies.push({ title: D.LEAGUE_BY_ID[c.leagueId].name, year: c.season, club: c.clubName });
    c.history.push({ season: c.season, position: pos, champion: order[0] ? D.CLUB_BY_ID[order[0].id]?.name : '', rep: c.reputation });
    // offers from other clubs
    const pool = D.CLUBS.filter(x => x.id !== c.clubId && x.power > 65).sort((a,b) => b.power - a.power).slice(0, 18);
    c.offers = shuffle(pool).slice(0, 3).map(cl => ({ clubId: cl.id, clubName: cl.name, league: cl.leagueName, wage: Math.round((cl.power ** 2) * 40), rep: cl.power }));
    c.season++;
    coachBuildSeason(s);
    notifyCoach(s, 'Новый тренерский сезон', 'Сезон завершён. Ваша репутация: ' + Math.round(c.reputation) + '. Новые цели уже поставлены.', true);
    save();
  }
  E.coachFinishSeason = () => { const s = S(); if (s && s.coach) coachFinishSeason(s); };

  E.acceptCoachOffer = function (clubId) {
    const s = S(); if (!s || !s.coach) return;
    const c = s.coach;
    const offer = (c.offers || []).find(o => o.clubId === clubId);
    if (!offer) return;
    c.clubId = offer.clubId; c.clubName = offer.clubName; c.leagueId = D.CLUB_BY_ID[offer.clubId].leagueId;
    c.offers = [];
    coachBuildSeason(s);
    notifyCoach(s, 'Новый клуб', 'Вы возглавили ' + c.clubName + '.', true);
    save();
  };

  /* ============================== summer international tournaments ============================== */
  const CONFED = {
    'Испания':'euro','Англия':'euro','Франция':'euro','Германия':'euro','Италия':'euro','Португалия':'euro',
    'Нидерланды':'euro','Бельгия':'euro','Хорватия':'euro','Швейцария':'euro','Дания':'euro','Австрия':'euro',
    'Украина':'euro','Турция':'euro','Швеция':'euro','Польша':'euro','Сербия':'euro','Норвегия':'euro',
    'Чехия':'euro','Греция':'euro','Шотландия':'euro','Уэльс':'euro','Ирландия':'euro','Венгрия':'euro',
    'Румыния':'euro','Словакия':'euro','Словения':'euro','Албания':'euro','Грузия':'euro','Финляндия':'euro',
    'Исландия':'euro','Босния и Герцеговина':'euro','Болгария':'euro','Израиль':'euro','Косово':'euro',
    'Бразилия':'south','Аргентина':'south','Уругвай':'south','Чили':'south','Колумбия':'south','Перу':'south',
    'Эквадор':'south','Парагвай':'south','Венесуэла':'south',
    'Марокко':'africa','Сенегал':'africa','Нигерия':'africa','Египет':'africa','Алжир':'africa','Тунис':'africa',
    'Кот-д’Ивуар':'africa','Камерун':'africa','Гана':'africa','Мали':'africa','Буркина-Фасо':'africa','ЮАР':'africa',
    'Гвинея':'africa','ДР Конго':'africa','Замбия':'africa',
    'Япония':'asia','Южная Корея':'asia','Китай':'asia','Саудовская Аравия':'asia','Катар':'asia','ОАЭ':'asia',
    'Иран':'asia','Австралия':'asia',
    'США':'north','Мексика':'north','Канада':'north','Коста-Рика':'north','Ямайка':'north'
  };
  const TOURNAMENT_YEARS = {
    wc: [2014,2018,2022,2026,2030],
    euro: [2016,2020,2024,2028],
    copa: [2015,2016,2019,2021,2024,2028],
    afcon: [2015,2017,2019,2021,2023,2025,2027],
    asian: [2015,2019,2023,2027]
  };
  const TOURNAMENT_NAMES = { wc:'Чемпионат мира', euro:'Чемпионат Европы', copa:'Кубок Америки', afcon:'Кубок африканских наций', asian:'Кубок Азии' };

  E.runNationalTournament = function (s) {
    if (!s || !s.national) return;
    const year = s.season + 1;
    const found = Object.keys(TOURNAMENT_YEARS).filter(k => TOURNAMENT_YEARS[k].includes(year));
    if (!found.length) return;
    found.forEach(key => {
      const pool = Object.keys(D.NATION_STRENGTH)
        .filter(c => key === 'wc' || CONFED[c] === ({ euro:'euro', copa:'south', afcon:'africa', asian:'asia' }[key] || key))
        .sort((a,b) => (D.NATION_STRENGTH[b]||70) - (D.NATION_STRENGTH[a]||70));
      let teams = pool.slice(0, key === 'wc' ? 32 : key === 'euro' ? 16 : key === 'copa' ? 12 : 16);
      if (teams.length < 8) return;
      const userNation = s.national.country;
      const userIn = teams.includes(userNation);
      const groups = [];
      const groupCount = key === 'wc' ? 8 : key === 'copa' ? 3 : 4;
      const shuffled = E.u.shuffle(teams.slice());
      for (let i = 0; i < groupCount; i++) groups.push(shuffled.slice(i*4, i*4+4));
      const stats = { apps: 0, goals: 0, assists: 0, rating: 0, results: [] };
      const tableFor = (g) => {
        const t = {};
        g.forEach(c => t[c] = { p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0 });
        for (let i=0;i<g.length;i++) for (let j=i+1;j<g.length;j++) {
          const a=g[i], b=g[j];
          const sa = D.NATION_STRENGTH[a]||72, sb = D.NATION_STRENGTH[b]||72;
          const ra = Math.max(0, Math.round(1.25 + (sa-sb)/18 + rand(-.8,.8)));
          const rb = Math.max(0, Math.round(1.25 + (sb-sa)/18 + rand(-.8,.8)));
          t[a].p++; t[b].p++; t[a].gf+=ra; t[a].ga+=rb; t[b].gf+=rb; t[b].ga+=ra;
          if (ra>rb){t[a].w++;t[a].pts+=3;t[b].l++;} else if(rb>ra){t[b].w++;t[b].pts+=3;t[a].l++;} else {t[a].d++;t[b].d++;t[a].pts++;t[b].pts++;}
          if (a === userNation || b === userNation) {
            const opponent = a === userNation ? b : a;
            const us = a === userNation ? ra : rb, them = a === userNation ? rb : ra;
            stats.results.push({ opponent, score: us+':'+them, win: us>them, draw: us===them });
            if (s.national.called) {
              stats.apps++;
              if (chance(clamp(.14 + (s.player.ovr-65)*.006 + (s.player.pos==='ST'?.16:0), .05, .6))) stats.goals++;
              if (chance(.22)) stats.assists++;
            }
          }
        }
        return Object.keys(t).map(id=>({id,...t[id]})).sort((x,y)=>y.pts-x.pts||(y.gf-y.ga)-(x.gf-x.ga));
      };
      const qualified = [];
      groups.forEach(g => qualified.push(...tableFor(g).slice(0,2).map(x=>x.id)));
      // knockout
      let alive = E.u.shuffle(qualified);
      let roundName = alive.length === 16 ? '1/8 финала' : '1/4 финала';
      while (alive.length > 1) {
        const next = [];
        for (let i=0;i+1<alive.length;i+=2) {
          const a=alive[i], b=alive[i+1];
          const sa=D.NATION_STRENGTH[a]||72, sb=D.NATION_STRENGTH[b]||72;
          let ga=Math.max(0,Math.round(1.15+(sa-sb)/18+rand(-.7,.8)));
          let gb=Math.max(0,Math.round(1.15+(sb-sa)/18+rand(-.7,.8)));
          let winner = ga>gb?a:gb>ga?b:(chance(.5)?a:b);
          if (a===userNation||b===userNation) {
            const opponent = a===userNation?b:a;
            const us = a===userNation?ga:gb, them = a===userNation?gb:ga;
            stats.results.push({ opponent, score: us+':'+them+(ga===gb?' пен.':''), win: winner===userNation, draw: ga===gb, round: roundName });
            if (s.national.called) {
              stats.apps++;
              if (chance(clamp(.16 + (s.player.ovr-65)*.007 + (s.player.pos==='ST'?.18:0), .05, .65))) stats.goals++;
              if (chance(.22)) stats.assists++;
            }
          }
          next.push(winner);
        }
        alive = next;
        roundName = alive.length === 8 ? '1/4 финала' : alive.length === 4 ? '1/2 финала' : 'Финал';
      }
      let winner = alive[0];
      const real = (D.TOURNAMENT_HISTORY[key] || []).find(x => x[0] === year);
      if (real && s.mode === 'historical' && winner !== userNation) winner = real[1];
      const userResult = !userIn ? 'Не квалифицировалась' : winner === userNation ? 'Победитель' : stats.results.length ? 'Участник' : 'Не участвовала';
      const tournament = { key, name: TOURNAMENT_NAMES[key], year, winner, host: '', userNation, userIn, userResult, userStats: stats, realWinner: real ? real[1] : null, generated: !real };
      s.national.tournament = tournament;
      s.national.history.push(tournament);
      s.national.caps += stats.apps;
      s.national.goals += stats.goals;
      s.national.assists += stats.assists;
      if (winner === userNation && userIn) {
        s.player.trophies.push({ title: TOURNAMENT_NAMES[key], text: 'Победа со сборной', year, club: userNation });
        news('Триумф со сборной', userNation + ' побеждает в ' + TOURNAMENT_NAMES[key] + '.', 'national', true);
      } else {
        news(TOURNAMENT_NAMES[key] + ' ' + year, 'Победитель: ' + winner + '. ' + (userIn ? 'Ваша сборная: ' + userResult + '.' : 'Ваша сборная не квалифицировалась.'), 'national');
      }
    });
  };

  /* export helpers for UI */
  E.systems = { FOCUS, generateSponsorOffer, offerContract, isWindow, weeklySocial, preparePress, maybeLifeEvent, coachFinishSeason };
})();

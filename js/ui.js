/* FOOTBALL CAREER SIMULATOR — THE LEGEND
   Interface layer. All screens, cards, charts and interactions.
*/
(function () {
  'use strict';
  const D = FCL.DATA;
  const E = FCL.ENGINE;
  const UI = window.UI = {};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const money = (n) => E.u.money(n);
  const dateLabel = (s) => E.u.dateLabel(s);
  const dateShort = (s) => E.u.dateShort(s);
  const seasonLabel = (s) => E.u.seasonLabel(s);
  const round = (v,d) => E.u.round(v,d);

  UI.current = 'hub';
  UI.tab = { matches: 'fixtures', transfers: 'offers', social: 'instagram', news: 'all', stats: 'season', europe: 'ucl', cup: 'bracket', league: null, calMonth: null, transferYear: 'all', transferSearch: '', clubSearch: '' };
  UI.socialPlatform = 'instagram';

  UI.nav = [
    { section: 'Игра' },
    { id: 'hub', label: 'Главная', icon: '⌂' },
    { id: 'career', label: 'Моя карьера', icon: '★' },
    { id: 'matches', label: 'Матчи', icon: '◉' },
    { id: 'club', label: 'Клуб', icon: '⬟' },
    { id: 'training', label: 'Тренировки', icon: '⚡' },
    { id: 'calendar', label: 'Календарь', icon: '▦' },
    { section: 'Турниры' },
    { id: 'leagues', label: 'Чемпионаты', icon: '▤' },
    { id: 'cups', label: 'Кубки', icon: '♜' },
    { id: 'europe', label: 'Еврокубки', icon: '✦' },
    { id: 'national', label: 'Сборная', icon: '⚑' },
    { section: 'Карьера' },
    { id: 'transfers', label: 'Трансферы', icon: '⇄' },
    { id: 'stats', label: 'Статистика', icon: '▥' },
    { id: 'trophies', label: 'Трофеи', icon: '🏆' },
    { section: 'Жизнь' },
    { id: 'social', label: 'Соцсети', icon: '◈' },
    { id: 'life', label: 'Личная жизнь', icon: '♥' },
    { id: 'finance', label: 'Финансы', icon: '€' },
    { id: 'news', label: 'Новости', icon: '▤' }
  ];

  const LABELS = {};
  UI.nav.forEach(n => { if (n.id) LABELS[n.id] = n.label; });

  /* ============================== helpers ============================== */
  function S() { return E.S; }
  function club(id) { return D.CLUB_BY_ID[id] || null; }
  function userClub() { return S() ? club(S().userClubId) : null; }
  function posName(id) { const p = D.POSITIONS.find(x => x.id === id); return p ? p.name : id; }
  function posShort(id) { const p = D.POSITIONS.find(x => x.id === id); return p ? p.short : id; }
  UI.posName = posName; UI.posShort = posShort;
  function ratingColor(r) { return r >= 8 ? 'var(--green)' : r >= 7 ? 'var(--blue)' : r >= 6 ? 'var(--gold)' : 'var(--red)'; }
  function ovrClass(o) { return o >= 85 ? 'gold' : o >= 75 ? 'green' : o >= 65 ? 'blue' : 'muted'; }
  function careerStage(p) {
    if (!p) return '—';
    const a = p.age || 18;
    if (p.pos === 'GK') {
      if (a <= 21) return 'Молодой талант';
      if (a <= 26) return 'Развитие';
      if (a <= 30) return 'Прорыв';
      if (a <= 35) return 'Прайм';
      if (a <= 37) return 'Постпрайм';
      return 'Спад';
    }
    if (a <= 19) return 'Молодой талант';
    if (a <= 23) return 'Развитие';
    if (a <= 26) return 'Прорыв';
    if (a <= 30) return 'Прайм';
    if (a <= 33) return 'Постпрайм';
    return 'Спад';
  }
  UI.careerStage = careerStage;
  UI.ratingColor = ratingColor;

  function badge(clubOrId, cls) {
    const c = typeof clubOrId === 'string' ? club(clubOrId) : clubOrId;
    if (!c) return `<span class="crest ${cls||''}"><span class="crest-fallback">?</span></span>`;
    const src = c.badge ? 'assets/badges/' + c.badge : '';
    const colors = c.colors || ['#2dd4bf','#0b1220'];
    const initials = (c.name || '').replace(/[^А-Яа-яA-Za-z0-9 ]/g,'').split(' ').filter(Boolean).slice(0,2).map(x => x[0]).join('').toUpperCase();
    return `<span class="crest ${cls||''}">${src ? `<img src="${src}" alt="${esc(c.name)}" loading="lazy">` : ''}<span class="crest-fallback" style="--c1:${colors[0]};--c2:${colors[1]}">${esc(initials || (c.name||'?').slice(0,2))}</span></span>`;
  }
  UI.badge = badge;

  function flag(country) { return D.FLAGS[country] || '🏳️'; }
  UI.flag = flag;

  function hash(str) { let h = 0; for (let i=0;i<String(str).length;i++) h = (h*31 + String(str).charCodeAt(i)) >>> 0; return h; }
  function avatar(p, cls) {
    if (!p) p = {};
    const seed = hash(p.id || p.name || 'legend');
    const skinTones = ['#f1c7a5','#dfac87','#c88c65','#9d6546','#6f452f','#4b2e21'];
    const hairCols = ['#1b1410','#2f2118','#4a2d1d','#6b4423','#b07a45','#d9b26f','#8a8a8a'];
    const app = p.appearance || {};
    const skin = skinTones[app.skin != null ? app.skin : seed % skinTones.length];
    const hairCol = hairCols[app.hairColor != null ? app.hairColor : seed % hairCols.length];
    const hair = app.hair || ['short','buzz','curly','long'][seed % 4];
    const c = club(p.clubId);
    const kit = c ? (c.colors[0] || '#2dd4bf') : '#2dd4bf';
    const kit2 = c ? (c.colors[1] || '#0b1220') : '#0b1220';
    const num = p.number || 10;
    let hairShape = '';
    if (hair === 'buzz') hairShape = `<path d="M37 43c1-19 12-27 27-27s25 9 26 27c-4-11-12-16-26-16S42 31 37 43Z" fill="${hairCol}"/>`;
    else if (hair === 'curly') hairShape = `<g fill="${hairCol}"><circle cx="43" cy="31" r="8"/><circle cx="53" cy="24" r="9"/><circle cx="65" cy="23" r="9"/><circle cx="77" cy="29" r="8"/><circle cx="82" cy="39" r="7"/><circle cx="38" cy="41" r="7"/></g>`;
    else if (hair === 'long') hairShape = `<path d="M34 47c0-22 10-35 28-35s29 13 29 35v24c-4-3-7-12-8-24-5 8-11 12-21 12s-16-4-21-12c-1 12-4 21-8 24V47Z" fill="${hairCol}"/>`;
    else hairShape = `<path d="M37 44c0-18 10-29 27-29s27 11 27 29c-6-9-13-14-27-14S43 35 37 44Z" fill="${hairCol}"/><path d="M40 40c4-9 12-14 24-14s20 5 24 14c-8-5-15-7-24-7s-16 2-24 7Z" fill="rgba(255,255,255,.05)"/>`;
    const beard = seed % 5 === 0 ? `<path d="M47 76c2 8 6 13 13 13s11-5 13-13c-8 5-18 5-26 0Z" fill="${hairCol}" opacity=".35"/>` : '';
    return `<div class="avatar ${cls||''}"><svg viewBox="0 0 120 150" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(p.name||'Игрок')}">
      <defs><linearGradient id="bg${seed}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${kit}" stop-opacity=".55"/><stop offset="1" stop-color="#0a1119"/></linearGradient>
      <linearGradient id="kit${seed}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${kit}"/><stop offset="1" stop-color="${kit2}"/></linearGradient></defs>
      <rect width="120" height="150" fill="url(#bg${seed})"/>
      <circle cx="95" cy="23" r="43" fill="rgba(255,255,255,.035)"/>
      <path d="M15 150c2-33 18-48 45-48s43 15 45 48H15Z" fill="url(#kit${seed})"/>
      <path d="M44 103l16 17 16-17c7 3 12 7 16 12-13 8-21 13-32 24-11-11-19-16-32-24 4-5 9-9 16-12Z" fill="rgba(255,255,255,.15)"/>
      <text x="60" y="136" text-anchor="middle" font-family="Inter,sans-serif" font-size="17" font-weight="900" fill="${kit2}" opacity=".85">${num}</text>
      <path d="M50 87h20v17c0 6-4 9-10 9s-10-3-10-9V87Z" fill="${skin}"/>
      <ellipse cx="60" cy="59" rx="21" ry="25" fill="${skin}"/>
      <path d="M39 57c0-16 8-25 21-25s21 9 21 25c-5-10-12-14-21-14s-16 4-21 14Z" fill="${hairCol}" opacity=".18"/>
      ${hairShape}
      ${beard}
      <ellipse cx="52" cy="60" rx="2" ry="2.4" fill="#241a17"/><ellipse cx="68" cy="60" rx="2" ry="2.4" fill="#241a17"/>
      <path d="M55 71c2 2 8 2 10 0" stroke="rgba(70,35,25,.55)" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      <path d="M44 50c2-1 4-1 6 0M70 50c2-1 4-1 6 0" stroke="${hairCol}" stroke-width="1.6" fill="none" opacity=".65" stroke-linecap="round"/>
    </svg></div>`;
  }
  UI.avatar = avatar;

  function progress(label, value, max, cls) {
    return `<div class="stat-line"><label>${esc(label)}</label><div class="bar ${cls||''}"><i style="width:${clamp(value/max*100,0,100)}%"></i></div><b>${Math.round(value)}</b></div>`;
  }
  UI.progress = progress;

  function statBox(value, label) { return `<div class="big-stat"><b>${value}</b><span>${esc(label)}</span></div>`; }
  function pill(text, cls) { return `<span class="pill ${cls||''}">${text}</span>`; }
  UI.pill = pill;

  function clubTitle(id) { const c = club(id); return c ? c.name : '—'; }
  UI.clubTitle = clubTitle;

  function newsIcon(cat) {
    return { transfer:'⇄', match:'◉', club:'⬟', health:'✚', national:'⚑', trophy:'🏆', life:'♥', finance:'€', social:'◈', training:'⚡', contract:'✎', world:'✦', press:'🎙', career:'★', coach:'▣' }[cat] || '•';
  }

  function opponentName(f) {
    if (f.type === 'national') return f.opponent || 'Сборная';
    if (f.homeId === S().userClubId) return club(f.awayId)?.name || 'Соперник';
    return club(f.homeId)?.name || 'Соперник';
  }
  UI.opponentName = opponentName;

  function fixtureResult(f) {
    const isHome = f.homeId === S().userClubId;
    return isHome ? f.hs + ':' + f.as : f.as + ':' + f.hs;
  }
  function compClass(f) {
    if (f.type === 'cup') return 'cup';
    if (f.type === 'euro') return 'euro';
    if (f.type === 'national') return 'nat';
    return '';
  }

  /* ============================== toast/modal ============================== */
  UI.toast = function (msg, type) {
    if (E.S && E.S.settings && E.S.settings.notifications === false && type !== 'error') return;
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = `<span class="ticon">${type === 'error' ? '⚠' : type === 'success' ? '✓' : '●'}</span><div>${esc(msg)}</div>`;
    root.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  };
  UI.modal = function (title, body, actions, sub) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal"><div class="modal-backdrop" onclick="UI.closeModal()"></div><div class="modal-box"><div class="modal-head"><div><h3>${esc(title)}</h3>${sub ? `<p>${esc(sub)}</p>` : ''}</div><button class="icon-btn" onclick="UI.closeModal()">×</button></div><div class="modal-body">${body}</div>${actions ? `<div class="modal-actions">${actions}</div>` : ''}</div></div>`;
  };
  UI.closeModal = function () { const r = document.getElementById('modal-root'); if (r) r.innerHTML = ''; };
  UI.confirm = function (title, text, onYes, yesLabel) {
    UI.modal(title, `<p style="font-size:11px;color:var(--muted);line-height:1.6">${esc(text)}</p>`, `<button class="btn ghost" onclick="UI.closeModal()">Отмена</button><button class="btn danger" onclick="${onYes}">${yesLabel || 'Подтвердить'}</button>`);
  };

  /* ============================== navigation/render ============================== */
  UI.go = function (view) {
    UI.current = view;
    document.querySelectorAll('[data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === view));
    const app = document.getElementById('app');
    if (app) app.classList.remove('sidebar-open');
    UI.render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  UI.renderSidebar = function () {
    const s = S(); if (!s) return;
    const p = s.player;
    document.getElementById('side-profile').innerHTML = `<div class="sp-avatar">${avatar(p)}</div><div class="sp-meta"><b>${esc(p.first + ' ' + p.last)}</b><span>${esc(p.clubName || 'Свободный агент')}</span></div><div class="sp-ovr">${p.ovr}</div>`;
    const nav = document.getElementById('main-nav');
    nav.innerHTML = UI.nav.map(n => {
      if (n.section) return `<div class="nav-section">${esc(n.section)}</div>`;
      return `<button class="nav-item ${UI.current===n.id?'active':''}" data-nav="${n.id}" onclick="UI.go('${n.id}')"><span class="nav-ico">${n.icon}</span><span>${esc(n.label)}</span>${n.id==='news' && s.news.some(x=>!x.read && x.important) ? '<span class="pill red" style="margin-left:auto">!</span>' : ''}</button>`;
    }).join('');
    document.querySelectorAll('#mobile-nav [data-nav]').forEach(el => el.classList.toggle('active', el.dataset.nav === UI.current));
  };

  UI.renderTopbar = function () {
    const s = S(); if (!s) return;
    const next = UI.nextFixture();
    const tb = document.getElementById('topbar');
    const opp = next ? (next.type === 'national' ? next.opponent : opponentName(next)) : 'Сезон завершён';
    const crest = next && next.type !== 'national' ? badge(next.homeId === s.userClubId ? next.awayId : next.homeId, 'sm') : '';
    tb.innerHTML = `<button class="icon-btn mobile-menu" onclick="App.toggleSidebar(true)">☰</button><div><div class="tb-title">${esc(LABELS[UI.current] || 'THE LEGEND')}</div><div class="tb-sub">${esc(s.player.first + ' ' + s.player.last)} · ${esc(s.player.clubName || '')}</div></div><div class="tb-spacer"></div>
      <div class="tb-date"><span>📅</span><div><b>${dateLabel(s.date)}</b><div>Сезон ${seasonLabel(s.season)}</div></div></div>
      ${next ? `<button class="tb-next" onclick="App.openMatchPrompt()"><span class="tb-next-crest">${crest}</span><div><b>${esc(opp)}</b><span>${dateShort(next.date)} · ${esc(next.comp)}</span></div></button>` : ''}
      <button class="tb-continue" onclick="App.continueCareer()">Продолжить <span style="opacity:.7">→</span></button>`;
  };

  UI.render = function () {
    const s = S();
    const app = document.getElementById('app');
    if (!s) { app.classList.add('hidden'); document.getElementById('start-screen').classList.remove('hidden'); return; }
    document.getElementById('start-screen').classList.add('hidden');
    document.getElementById('create-screen').classList.add('hidden');
    app.classList.remove('hidden');
    const retiredMode = s.retired && !s.coach;
    app.classList.toggle('retired-mode', retiredMode);
    UI.renderSidebar();
    if (!retiredMode) UI.renderTopbar();
    const view = document.getElementById('view');
    if (retiredMode) { view.innerHTML = UI.retireView(); return; }
    if (s.coach) { view.innerHTML = UI.coachView(); UI.renderSidebar(); return; }
    const map = {
      hub: UI.hub, career: UI.career, matches: UI.matches, club: UI.club, training: UI.training,
      calendar: UI.calendar, leagues: UI.leagues, cups: UI.cups, europe: UI.europe,
      national: UI.national, transfers: UI.transfers, stats: UI.stats, trophies: UI.trophies,
      social: UI.social, life: UI.life, finance: UI.finance, news: UI.news, settings: UI.settings
    };
    const fn = map[UI.current] || UI.hub;
    view.innerHTML = fn();
    if (UI.current === 'news') s.news.forEach(n => n.read = true);
  };

  UI.nextFixture = function () {
    const s = S(); if (!s) return null;
    if (s.pendingFixture) return s.pendingFixture;
    return (s.fixtures || []).filter(f => !f.played).sort((a,b) => a.date.localeCompare(b.date))[0] || null;
  };

  /* ============================== HUB ============================== */
  UI.hub = function () {
    const s = S(), p = s.player, c = userClub();
    const next = UI.nextFixture();
    const st = p.seasonStats;
    const rating = E.avgRating(st);
    const leagueRow = s.tables[s.userLeagueId] ? E.sortTable(s.tables[s.userLeagueId], s.leagueClubs[s.userLeagueId]).findIndex(r => r.id === s.userClubId) + 1 : 0;
    const statusLabel = { academy:'Академия', reserve:'Резерв', rotation:'Ротация', starter:'Основной состав', star:'Звезда команды' }[p.status] || 'Игрок';
    const contractEnd = p.contract ? (s.season + (p.contract.years || 0)) : '—';
    const lifeEv = s.life.pendingEvent;
    const press = s.press && s.press.pending;
    const offers = (s.offers || []).filter(o => o.status === 'pending');
    return `
    <div class="screen-head"><div><h1>Главная</h1><p>${esc(c ? c.name : 'Свободный агент')} · ${esc(D.LEAGUE_BY_ID[s.userLeagueId]?.name || '')} · ${seasonLabel(s.season)}</p></div><div class="screen-actions"><button class="btn ghost small" onclick="UI.go('calendar')">Календарь</button><button class="btn primary small" onclick="App.continueCareer()">Продолжить →</button></div></div>
    <div class="hub-hero">
      <div class="player-hero">
        <div class="ph-ovr"><b>${p.ovr}</b><span>OVR</span></div>
        <div class="ph-main">
          <div class="ph-avatar">${avatar(p)}</div>
          <div class="ph-info">
            <div class="ph-top">${pill(statusLabel,'green')}${pill('#'+p.number)}${pill(careerStage(p),'blue')}${p.captain?pill('Капитан','gold'):''}${p.injured?pill('Травма','red'):''}</div>
            <div class="ph-name">${esc(p.nick || (p.first + ' ' + p.last))}</div>
            <div class="ph-meta">${esc(p.nationality || p.country)} ${flag(p.nationality || p.country)} · ${esc(posName(p.pos))} · ${p.age} лет · ${esc(p.foot)} нога</div>
            <div class="ph-club">${badge(c,'sm')} ${esc(c ? c.name : 'Свободный агент')} <span class="muted" style="font-weight:400">· ${esc(D.LEAGUE_BY_ID[s.userLeagueId]?.name || '')} ${leagueRow ? '· '+leagueRow+' место' : ''}</span></div>
            <div class="ph-bars">
              <div><small><span>Мораль</span><b>${Math.round(p.morale)}</b></small><div class="bar"><i style="width:${p.morale}%"></i></div></div>
              <div><small><span>Форма</span><b>${p.form.toFixed(1)}</b></small><div class="bar gold"><i style="width:${p.form*10}%"></i></div></div>
              <div><small><span>Готовность</span><b>${Math.round(p.fitness)}</b></small><div class="bar ${p.fitness<50?'red':''}"><i style="width:${p.fitness}%"></i></div></div>
            </div>
          </div>
        </div>
      </div>
      <div class="ph-side">
        <div class="side-stat"><div><span>Стоимость</span><b>${money(p.value)}</b></div><span class="pill blue">${p.potential} POT</span></div>
        <div class="side-stat"><div><span>Зарплата</span><b>${money(p.contract.wage)}</b></div><span class="pill">${p.contract.years} г.</span></div>
        <div class="side-stat"><div><span>Репутация</span><b>${Math.round(p.reputation)}</b></div><span class="pill gold">${Math.round(p.popularity)} поп.</span></div>
        <div class="side-stat"><div><span>Контракт до</span><b>${contractEnd}</b></div><span class="pill ${p.contract.years<=1?'red':''}">${p.contract.years<=1?'истекает':statusLabel}</span></div>
      </div>
    </div>
    <div class="hub-hero hub-hero-secondary">
      <div class="continue-card">
        <div class="between"><div><h3>${next ? 'Следующий шаг' : 'Сезон завершён'}</h3><p>${next ? dateLabel(next.date) + ' · ' + esc(next.comp) : 'Итоги сезона и переход в новый год.'}</p></div><span class="pill green">${s.pendingFixture?'Матч готов':'В пути'}</span></div>
        ${next ? `<div class="next-match-card"><div class="nm-crests">${next.type==='national'?`<div class="match-crest" style="width:30px;height:30px;flex-basis:30px;font-size:19px">${flag(s.player.country)}</div>`:badge(next.homeId,'sm')}<span class="nm-vs">vs</span>${next.type==='national'?`<div class="match-crest" style="width:30px;height:30px;flex-basis:30px;font-size:19px">${flag(next.opponent)}</div>`:badge(next.awayId,'sm')}</div><div class="nm-info"><b>${esc(next.type==='national'?s.player.country:clubTitle(next.homeId))} — ${esc(next.type==='national'?next.opponent:clubTitle(next.awayId))}</b><span>${esc(next.stage||'')} · ${esc(next.comp)}</span></div>${next.type==='national'?`<button class="btn primary small" onclick="App.openMatchPrompt()">Играть</button>`:`<button class="btn primary small" onclick="App.openMatchPrompt()">Играть</button>`}</div>` : ''}
        <div class="row wrap"><button class="btn primary" onclick="App.continueCareer()">Продолжить</button><button class="btn ghost small" onclick="App.advance('day')">День</button><button class="btn ghost small" onclick="App.advance('week')">Неделя</button><button class="btn ghost small" onclick="App.advance('month')">Месяц</button>${next?`<button class="btn gold small" onclick="App.playPending(true)">Быстрый матч</button>`:''}</div>
      </div>
      <div class="card">
        <div class="card-title"><h3>Сезон ${seasonLabel(s.season)}</h3><span class="pill">${st.apps} матчей</span></div>
        <div class="grid g2">
          ${statBox(st.goals,'Голы')}${statBox(st.assists,'Ассисты')}${statBox(st.apps,'Матчи')}${statBox(rating?rating.toFixed(2):'—','Средняя оценка')}
        </div>
        <div class="hr"></div>
        <div class="stat-line"><label>Минуты</label><div class="bar blue"><i style="width:${clamp(st.minutes/2500*100,0,100)}%"></i></div><b>${st.minutes}</b></div>
        <div class="stat-line"><label>Точность пасов</label><div class="bar"><i style="width:${st.passes?Math.round(st.passesOk/st.passes*100):0}%"></i></div><b>${st.passes?Math.round(st.passesOk/st.passes*100)+'%':'—'}</b></div>
      </div>
    </div>
    <div class="dash-grid">
      <div class="stack">
        ${lifeEv ? `<div class="life-event-card"><div class="between"><h4>${esc(lifeEv.title)}</h4><span class="pill purple">Жизнь</span></div><p>${esc(lifeEv.text)}</p><div class="life-event-options">${lifeEv.options.map((o,i)=>`<button onclick="E.resolveLifeEvent(${i});UI.render()">${esc(o.text)}</button>`).join('')}</div></div>` : ''}
        ${press ? `<div class="press-card"><span class="pill gold">Пресс-конференция</span><h4 style="margin-top:8px">${esc(press.q)}</h4><div class="press-opts">${press.opts.map((o,i)=>`<button onclick="E.pressAnswer(${i});UI.render();UI.toast('Ответ принят','success')">${esc(o.t)}</button>`).join('')}</div></div>` : ''}
        ${offers.length ? `<div class="card"><div class="card-title"><h3>Входящие предложения</h3><span class="link" onclick="UI.go('transfers')">Все →</span></div>${offers.slice(0,3).map(o=>`<div class="list-row"><span class="news-cat">${o.type==='sponsor'?'€':o.type==='contract'?'✎':'⇄'}</span><div class="lr-main"><b>${esc(o.clubName||o.brand||'Предложение')}</b><span>${o.type==='transfer'?money(o.fee)+' · '+money(o.wage)+'/нед.':o.type==='contract'?money(o.wage)+'/нед.':'спонсор'}</span></div><button class="btn primary small" onclick="${o.type==='sponsor'?`E.acceptSponsor('${o.id}')`:`E.acceptOffer('${o.id}')`};UI.render();UI.toast('Предложение принято','success')">Принять</button></div>`).join('')}</div>` : ''}
        <div class="card">
          <div class="card-title"><h3>Новости</h3><span class="link" onclick="UI.go('news')">Все →</span></div>
          ${s.news.slice(0,5).map(n=>`<div class="news-mini" onclick="UI.openNews('${n.id}')"><div class="news-cat">${newsIcon(n.cat)}</div><div><b>${esc(n.title)}</b><span>${dateShort(n.date)} · ${esc(n.cat)}</span></div></div>`).join('') || '<div class="empty">Пока тихо. Продолжайте карьеру.</div>'}
        </div>
      </div>
      <div class="stack">
        <div class="card">
          <div class="card-title"><h3>Задачи</h3><span class="pill green">${p.status==='academy'?'Академия':'Сезон'}</span></div>
          ${UI.objectives()}
        </div>
        <div class="card">
          <div class="card-title"><h3>${esc(D.LEAGUE_BY_ID[s.userLeagueId]?.name || 'Лига')}</h3><span class="link" onclick="UI.go('leagues')">Таблица →</span></div>
          ${UI.miniTable(s.userLeagueId)}
        </div>
        <div class="card">
          <div class="card-title"><h3>Быстрые действия</h3></div>
          <div class="row wrap"><button class="btn ghost small" onclick="UI.go('training')">⚡ Тренировка</button><button class="btn ghost small" onclick="UI.go('transfers')">⇄ Трансферы</button><button class="btn ghost small" onclick="UI.go('social')">◈ Соцсети</button><button class="btn ghost small" onclick="UI.go('life')">♥ Жизнь</button></div>
        </div>
      </div>
    </div>`;
  };

  UI.objectives = function () {
    const s = S(), p = s.player;
    const objs = [];
    if (p.status === 'academy') {
      objs.push({ t: 'Пробиться в основной состав', done: p.status !== 'academy', sub: 'OVR ' + p.ovr + ' / тренер ' + Math.round(p.relations.coach) });
      objs.push({ t: 'Провести первую тренировку', done: (p.xp||0) > 0 });
    }
    objs.push({ t: 'Сыграть ' + (p.status==='academy'?5:10) + ' матчей в сезоне', done: p.seasonStats.apps >= (p.status==='academy'?5:10) });
    objs.push({ t: 'Забить ' + (p.pos==='ST'?8:3) + ' голов', done: p.seasonStats.goals >= (p.pos==='ST'?8:3) });
    objs.push({ t: 'Средняя оценка 7.0+', done: E.avgRating(p.seasonStats) >= 7 });
    objs.push({ t: 'Получить вызов в сборную', done: !!(s.national && s.national.called) });
    return objs.map(o => `<div class="obj-row ${o.done?'done':''}"><i>${o.done?'✓':''}</i><div><b>${esc(o.t)}</b>${o.sub?`<div class="muted" style="font-size:8px">${esc(o.sub)}</div>`:''}</div></div>`).join('');
  };

  UI.miniTable = function (leagueId) {
    const s = S();
    const t = s.tables[leagueId];
    if (!t) return '<div class="empty">Таблица формируется</div>';
    const rows = E.sortTable(t, s.leagueClubs[leagueId]).slice(0, 6);
    return `<table class="mini-table">${rows.map((r,i)=>`<tr onclick="UI.go('leagues')"><td style="width:14px;color:var(--muted)">${i+1}</td><td><div class="row" style="gap:5px">${badge(r.id,'sm')}<span style="font-size:9px">${esc(clubTitle(r.id))}</span></div></td><td>${r.pts}</td></tr>`).join('')}</table>`;
  };

  /* ============================== CAREER ============================== */
  UI.career = function () {
    const s = S(), p = s.player;
    const st = p.seasonStats, career = p.careerStats;
    const rating = E.avgRating(st);
    const groups = [
      { title: 'Физические', keys: ['pace','acceleration','stamina','strength','jumping','agility'] },
      { title: 'Технические', keys: ['dribbling','ballControl','shortPass','longPass','crossing','finishing','shotPower','heading','freeKick','penalties'] },
      { title: 'Ментальные', keys: ['vision','positioning','reaction','leadership','composure','defending','tackling','interceptions'] }
    ];
    return `
    <div class="screen-head"><div><h1>Моя карьера</h1><p>Профиль, характеристики и путь футболиста</p></div><div class="screen-actions"><button class="btn ghost small" onclick="UI.modal('Номер футболки', UI.numberForm())">Изменить номер</button><button class="btn ghost small" onclick="E.requestCaptain();UI.render();UI.toast('Запрос отправлен','success')">Капитанство</button><button class="btn gold small" onclick="UI.go('trophies')">Трофеи</button></div></div>
    <div class="profile-grid">
      <div class="card profile-card">
        <div class="profile-avatar">${avatar(p)}</div>
        <div class="profile-name">${esc(p.first + ' ' + p.last)}</div>
        <div class="profile-meta">${esc(p.nick || 'Без прозвища')} · ${esc(p.country)} ${flag(p.country)} · ${esc(careerStage(p))}</div>
        <div class="profile-rating"><div><b>${p.ovr}</b><span>OVR</span></div><div style="text-align:center"><b style="color:var(--blue)">${p.potential}</b><span>Потенциал</span></div><div style="text-align:right"><b style="color:var(--gold)">${money(p.value)}</b><span>Стоимость</span></div></div>
        <div class="stack">
          ${progress('Мораль', p.morale, 100)}
          ${progress('Готовность', p.fitness, 100)}
          ${progress('Форма', p.form*10, 100, 'gold')}
          ${progress('Репутация', p.reputation, 100, 'blue')}
          ${progress('Популярность', p.popularity, 100, 'gold')}
        </div>
        <div class="hr"></div>
        <div class="list-row"><div class="lr-main"><b>Статус</b><span>${esc({academy:'Академия',reserve:'Резерв',rotation:'Ротация',starter:'Основной состав',star:'Звезда'}[p.status]||p.status)}</span></div><span class="pill green">${p.captain?'Капитан':{academy:'Академия',reserve:'Резерв',rotation:'Ротация',starter:'Основа',star:'Звезда'}[p.status]||'Игрок'}</span></div>
        <div class="list-row"><div class="lr-main"><b>Контракт</b><span>${money(p.contract.wage)} / неделя</span></div><span class="pill">${p.contract.years} лет</span></div>
        <div class="list-row"><div class="lr-main"><b>Возраст</b><span>${esc(p.foot)} нога · ${p.height} см · ${p.weight} кг</span></div><b>${p.age}</b></div>
        <div class="row wrap" style="margin-top:12px"><button class="btn ghost small" onclick="UI.talkCoach()">Поговорить с тренером</button><button class="btn ghost small" onclick="UI.go('training')">Тренировки</button></div>
      </div>
      <div class="stack">
        <div class="card">
          <div class="card-title"><h3>Характеристики</h3><span class="pill">${esc(posShort(p.pos))}</span></div>
          ${groups.map(g=>`<div class="attr-group"><h4><i></i>${g.title}</h4><div class="attr-grid">${g.keys.map(k=>{ const meta = D.ATTRS.find(a=>a[0]===k); return `<div class="attr-item"><label>${esc(meta?meta[1]:k)}</label><b>${Math.round(p.attrs[k]||0)}</b><div class="bar ${p.attrs[k]>=85?'gold':p.attrs[k]>=75?'':p.attrs[k]<55?'red':''}"><i style="width:${p.attrs[k]||0}%"></i></div></div>`;}).join('')}</div></div>`).join('')}
          ${p.pos==='GK'?`<div class="attr-group"><h4><i></i>Вратарские</h4><div class="attr-grid">${D.GK_ATTRS.map(([k,n])=>`<div class="attr-item"><label>${n}</label><b>${Math.round(p.gk[k]||0)}</b><div class="bar blue"><i style="width:${p.gk[k]||0}%"></i></div></div>`).join('')}</div></div>`:''}
        </div>
        <div class="split even">
          <div class="card"><div class="card-title"><h3>Сезон</h3><span class="pill green">${rating?rating.toFixed(2):'—'}</span></div><div class="season-stats-grid">${[['Матчи',st.apps],['Голы',st.goals],['Ассисты',st.assists],['Минуты',st.minutes],['Удары',st.shots],['Оценка',rating?rating.toFixed(2):'—']].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div>
          <div class="card"><div class="card-title"><h3>За карьеру</h3><span class="pill">${career.apps} матчей</span></div><div class="season-stats-grid">${[['Матчи',career.apps],['Голы',career.goals],['Ассисты',career.assists],['Трофеи',p.trophies.length],['Награды',p.awards.length],['Оценка',E.avgRating(career)||'—']].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div>
        </div>
        <div class="card">
          <div class="card-title"><h3>История сезонов</h3><span class="pill">${s.history.length} сезонов</span></div>
          ${s.history.length?`<div class="league-table-wrap"><table class="table"><thead><tr><th>Сезон</th><th>Клуб</th><th class="num">М</th><th class="num">Г</th><th class="num">А</th><th class="num">Оценка</th></tr></thead><tbody>${s.history.slice().reverse().map(h=>`<tr><td>${seasonLabel(h.season)}</td><td><div class="team-cell">${badge(h.clubId,'sm')}<b>${esc(h.club)}</b></div></td><td class="num">${h.stats.apps}</td><td class="num">${h.stats.goals}</td><td class="num">${h.stats.assists}</td><td class="num">${E.avgRating(h.stats)||'—'}</td></tr>`).join('')}</tbody></table></div>`:'<div class="empty"><b>История только начинается</b>Проведите первый сезон, чтобы увидеть здесь свой путь.</div>'}
        </div>
        <div class="split even">
          <div class="card"><div class="card-title"><h3>Трансферы</h3></div>${p.transfers.length?p.transfers.map(t=>`<div class="list-row"><div class="lr-main"><b>${esc(t.from)} → ${esc(t.to)}</b><span>${t.date} · ${t.type}</span></div><b class="muted">${money(t.fee)}</b></div>`).join(''):'<div class="empty">Пока без переходов</div>'}</div>
          <div class="card"><div class="card-title"><h3>Отношения</h3></div>${[['Тренер',p.relations.coach],['Руководство',p.relations.board],['Партнёры',p.relations.teammates],['Болельщики',p.relations.fans],['Агент',p.relations.agent]].map(([l,v])=>progress(l,v,100)).join('')}</div>
        </div>
      </div>
    </div>`;
  };

  UI.numberForm = function () {
    return `<div class="field"><label>Желаемый номер</label><input id="new-number" type="number" min="1" max="99" value="${S().player.number}"></div><div class="modal-actions"><button class="btn ghost" onclick="UI.closeModal()">Отмена</button><button class="btn primary" onclick="const n=document.getElementById('new-number').value;const r=E.requestNumber(n);UI.toast(r.msg,r.ok?'success':'error');UI.closeModal();UI.render()">Запросить</button></div>`;
  };

  UI.talkCoach = function () {
    UI.modal('Разговор с тренером', `<div class="stack"><button class="btn ghost" style="justify-content:flex-start" onclick="const r=E.talkCoach('minutes');UI.toast(r.msg,r.ok?'success':'error');UI.closeModal();UI.render()">Обсудить игровое время</button><button class="btn ghost" style="justify-content:flex-start" onclick="const r=E.talkCoach('support');UI.toast(r.msg,'success');UI.closeModal();UI.render()">Поддержать тренера публично</button><button class="btn ghost" style="justify-content:flex-start" onclick="const r=E.talkCoach('training');UI.toast(r.msg,'success');UI.closeModal();UI.render()">Попросить индивидуальный план</button></div>`);
  };

  /* ============================== MATCHES ============================== */
  UI.matches = function () {
    const s = S();
    const next = UI.nextFixture();
    const fixtures = s.fixtures.filter(f=>!f.played).sort((a,b)=>a.date.localeCompare(b.date));
    const results = s.fixtures.filter(f=>f.played).sort((a,b)=>b.date.localeCompare(a.date));
    const tab = UI.tab.matches || 'fixtures';
    return `
    <div class="screen-head"><div><h1>Матчи</h1><p>Календарь, результаты и матч-центр</p></div><div class="screen-actions"><button class="btn ghost small" onclick="App.advance('week')">Пропустить неделю</button><button class="btn primary small" onclick="App.continueCareer()">Продолжить →</button></div></div>
    ${next?`<div class="match-banner"><div class="mb-teams"><div class="mb-team">${next.type==='national'?`<span style="font-size:32px">${flag(s.player.country)}</span>`:badge(next.homeId,'lg')}<b>${esc(next.type==='national'?s.player.country:clubTitle(next.homeId))}</b><span>${next.homeId===s.userClubId?'Дома':'В гостях'}</span></div><div class="mb-vs">VS</div><div class="mb-team">${next.type==='national'?`<span style="font-size:32px">${flag(next.opponent)}</span>`:badge(next.awayId,'lg')}<b>${esc(next.type==='national'?next.opponent:clubTitle(next.awayId))}</b><span>${esc(next.stage||'')}</span></div></div><div class="mb-meta"><span class="pill green">${esc(next.comp)}</span><b style="margin-top:7px">${dateLabel(next.date)}</b><span>${next.homeId===s.userClubId?'Домашний матч':'Выездной матч'}</span><div class="row" style="justify-content:flex-end;margin-top:9px"><button class="btn primary small" onclick="App.openMatchPrompt()">Играть</button><button class="btn ghost small" onclick="App.playPending(true)">Быстро</button></div></div></div>`:''}
    <div class="tabs"><button class="tab ${tab==='fixtures'?'active':''}" onclick="UI.tab.matches='fixtures';UI.render()">Календарь</button><button class="tab ${tab==='results'?'active':''}" onclick="UI.tab.matches='results';UI.render()">Результаты</button><button class="tab ${tab==='stats'?'active':''}" onclick="UI.tab.matches='stats';UI.render()">Моя статистика</button></div>
    ${tab==='fixtures'?`<div class="card">${fixtures.length?fixtures.slice(0,30).map(f=>UI.fixtureRow(f,false)).join(''):'<div class="empty">Все матчи сезона сыграны</div>'}</div>`:tab==='results'?`<div class="card">${results.length?results.slice(0,40).map(f=>UI.fixtureRow(f,true)).join(''):'<div class="empty">Пока нет результатов</div>'}</div>`:UI.matchStatsPanel()}`;
  };

  UI.fixtureRow = function (f, played) {
    const s = S();
    const opp = f.type === 'national' ? f.opponent : (f.homeId === s.userClubId ? clubTitle(f.awayId) : clubTitle(f.homeId));
    const oppId = f.homeId === s.userClubId ? f.awayId : f.homeId;
    const isHome = f.homeId === s.userClubId;
    return `<div class="fixture-row"><div class="fx-date"><b>${dateShort(f.date)}</b>${f.type==='national'?'сборная':isHome?'дома':'выезд'}</div><div class="fx-main">${f.type==='national'?`<span style="font-size:17px">${flag(s.player.country)}</span>`:badge(oppId,'sm')}<div style="min-width:0"><b>${esc(opp)}</b><span class="fx-comp">${esc(f.comp)} · ${esc(f.stage||'')}</span></div></div><div class="fx-score">${played?fixtureResult(f):dateShort(f.date)}<span>${played?'результат':esc(f.comp)}</span></div></div>`;
  };

  UI.matchStatsPanel = function () {
    const p = S().player, st = p.seasonStats;
    return `<div class="split even"><div class="card"><div class="card-title"><h3>Статистика сезона</h3><span class="pill green">${E.avgRating(st)||'—'}</span></div><div class="season-stats-grid">${[['Матчи',st.apps],['В старте',st.starts],['Минуты',st.minutes],['Голы',st.goals],['Ассисты',st.assists],['Удары',st.shots]].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Последние матчи</h3></div>${p.matchLog.slice(0,6).map(m=>`<div class="match-log-row"><div class="mlr-date">${dateShort(m.date)}</div><div><b>${esc(m.opponent||m.comp)}</b><span>${esc(m.comp)}</span></div><div><span class="rating-badge ${m.rating<6.5?'low':m.rating<7.3?'mid':''}">${Number(m.rating).toFixed(1)}</span></div><div><b>${m.goals}${m.assists?'+'+m.assists:''}</b></div></div>`).join('')||'<div class="empty">Нет матчей</div>'}</div></div>`;
  };

  /* ============================== CLUB ============================== */
  UI.club = function () {
    const s = S(), c = userClub(), p = s.player;
    if (!c) return '<div class="empty">Вы свободны</div>';
    const roster = (s.rosters[c.id]||[]).slice().sort((a,b)=>(b.ovr||0)-(a.ovr||0));
    const league = D.LEAGUE_BY_ID[c.leagueId];
    const row = s.tables[c.leagueId] ? E.sortTable(s.tables[c.leagueId], s.leagueClubs[c.leagueId]).findIndex(r=>r.id===c.id)+1 : 0;
    return `
    <div class="screen-head"><div><h1>Клуб</h1><p>${esc(c.name)} · ${esc(league?league.name:'')}</p></div><div class="screen-actions"><button class="btn ghost small" onclick="UI.go('transfers')">Запрос трансфера</button><button class="btn primary small" onclick="UI.go('matches')">Матчи →</button></div></div>
    <div class="coach-hero"><div class="comp-icon" style="background:linear-gradient(145deg,${c.colors?.[0]||'#2dd4bf'}33,${c.colors?.[1]||'#0b1220'}55)">${badge(c,'lg')}</div><div style="flex:1"><h2>${esc(c.name)}</h2><p>${esc(league?league.name:'')} · ${esc(c.stadium||'Стадион неизвестен')} · Основан ${c.founded||'н/д'} · ${c.city||''}</p><div class="row wrap" style="margin-top:8px">${pill('Сила '+c.power,'blue')}${pill('Состав '+roster.length)}${pill(row?row+' место':'—')}${pill('Титулы '+c.titles,'gold')}</div></div><div class="center"><b style="font-size:30px;color:var(--green)">${p.ovr}</b><span class="muted" style="display:block;font-size:8px">ВАШ OVR</span></div></div>
    <div class="split">
      <div class="stack">
        <div class="card"><div class="card-title"><h3>Состав</h3><span class="pill">${roster.length} игроков</span></div><div class="league-table-wrap"><table class="league-table" style="min-width:600px"><thead><tr><th class="left">Игрок</th><th>Поз</th><th>Возраст</th><th>OVR</th><th>Форма</th><th>Статус</th></tr></thead><tbody>${roster.map(x=>`<tr style="${x.isUser?'background:rgba(53,224,138,.05)':''}"><td class="left"><div class="lt-team"><b>${x.isUser?'★ ':''}${esc(x.name)}</b>${x.real?'<span class="tag-real">real</span>':'<span class="tag-gen">gen</span>'}</div></td><td>${posShort(x.pos)}</td><td>${x.age}</td><td><b style="color:${x.ovr>=80?'var(--green)':x.ovr>=70?'#fff':'var(--muted)'}">${x.ovr}</b></td><td>${x.form?.toFixed(1)||'—'}</td><td><span class="pill ${x.isUser?'green':''}">${x.isUser?'вы':x.status||'игрок'}</span></td></tr>`).join('')}</tbody></table></div></div>
        <div class="card"><div class="card-title"><h3>Мои условия</h3></div><div class="split even"><div class="stack">${[['Зарплата',money(p.contract.wage)+' / нед.'],['Контракт',p.contract.years+' лет'],['Номер','#'+p.number],['Статус',{academy:'Академия',reserve:'Резерв',rotation:'Ротация',starter:'Основа',star:'Звезда'}[p.status]||p.status],['Капитан',p.captain?'Да':'Нет']].map(([l,v])=>`<div class="between"><span class="muted" style="font-size:9px">${l}</span><b style="font-size:10px">${v}</b></div>`).join('')}</div><div class="stack">${[['Тренер',p.relations.coach],['Руководство',p.relations.board],['Партнёры',p.relations.teammates],['Болельщики',p.relations.fans]].map(([l,v])=>progress(l,v,100)).join('')}</div></div></div>
      </div>
      <div class="stack">
        <div class="card"><div class="card-title"><h3>Клубный профиль</h3></div><div class="stack">${[['Лига',league?league.name:'—'],['Стадион',c.stadium||'н/д'],['Основан',c.founded||'н/д'],['Город',c.city||'н/д'],['Страна',c.country],['Сила клуба',c.power]].map(([l,v])=>`<div class="between"><span class="muted" style="font-size:9px">${l}</span><b style="font-size:10px">${esc(String(v))}</b></div>`).join('')}</div></div>
        <div class="card"><div class="card-title"><h3>Действия</h3></div><div class="stack"><button class="btn ghost" onclick="UI.modal('Номер футболки', UI.numberForm())">Запросить номер</button><button class="btn ghost" onclick="E.requestCaptain();UI.render();UI.toast('Запрос отправлен','success')">Попросить капитанскую повязку</button><button class="btn ghost" onclick="UI.talkCoach()">Поговорить с тренером</button><button class="btn danger" onclick="UI.confirmTransfer()">Запросить трансфер</button></div></div>
        <div class="card"><div class="card-title"><h3>Последние новости клуба</h3></div>${s.news.filter(n=>n.cat==='club'||n.cat==='match').slice(0,4).map(n=>`<div class="news-mini" onclick="UI.openNews('${n.id}')"><div class="news-cat">${newsIcon(n.cat)}</div><div><b>${esc(n.title)}</b><span>${dateShort(n.date)}</span></div></div>`).join('')||'<div class="empty">Новостей пока нет</div>'}</div>
      </div>
    </div>`;
  };

  UI.confirmTransfer = function () {
    UI.confirm('Запрос трансфера', 'Руководство может воспринять это как недовольство. Вы уверены?', "E.requestTransfer();UI.closeModal();UI.render();UI.toast('Запрос отправлен','success')", 'Запросить');
  };
/* ============================== TRAINING ============================== */
UI.training = function () {
  const s = S(), p = s.player;
  const focus = E.TRAINING_FOCUS || {};
  const f = focus[p.training.focus] || focus.balanced || { name: 'Баланс', attrs: [] };
  const individual = p.pos === 'GK'
    ? D.GK_ATTRS.slice(0,6).map(([k,n]) => [k,n,p.gk[k]||40])
    : D.ATTRS.filter(a => f.attrs.includes(a[0]) || ['finishing','shortPass','dribbling','tackling','pace','strength'].includes(a[0])).slice(0,8).map(([k,n]) => [k,n,p.attrs[k]||40]);
  return `
  <div class="screen-head"><div><h1>Тренировки</h1><p>Развитие, восстановление и риск травм</p></div><div class="screen-actions"><button class="btn ghost small" onclick="E.restPlayer();UI.render();UI.toast('Вы отдохнули','success')">День отдыха</button><button class="btn primary small" onclick="UI.go('matches')">К матчам →</button></div></div>
  ${p.injured?`<div class="injury-box"><b>Травма: ${esc(p.injured.type)}</b><br>Восстановление: ~${p.injured.days} дней. Доступны только восстановительные процедуры.</div>`:''}
  <div class="split">
    <div class="stack">
      <div class="card"><div class="card-title"><h3>Фокус недели</h3><span class="pill green">${esc(f.name)}</span></div><div class="training-focus">${Object.keys(focus).map(k=>`<button class="focus-card ${p.training.focus===k?'active':''}" onclick="E.setTrainingFocus('${k}');UI.render()"><span class="f-ico">${focus[k].icon||'•'}</span><b>${esc(focus[k].name)}</b><span>${focus[k].attrs.length} навыка</span></button>`).join('')}</div>
      <div class="hr"></div><div class="section-label">Интенсивность</div><div class="intensity">${[1,2,3].map(n=>`<button class="${p.training.intensity===n?'active':''}" onclick="E.setTrainingFocus(p.training.focus,${n});UI.render()">${n===1?'Лёгкая':n===2?'Средняя':'Максимальная'}</button>`).join('')}</div>
      <div class="muted" style="font-size:9px;line-height:1.5">Высокая интенсивность ускоряет развитие, но повышает риск травм и усталости. Следите за готовностью.</div></div>
      <div class="card"><div class="card-title"><h3>Индивидуальная работа</h3><span class="pill ${p.training.sessions?'red':'green'}">${p.training.sessions?'выполнено':'1 раз в неделю'}</span></div><div class="training-row" style="font-weight:700;color:var(--muted)"><b>Навык</b><span>Текущий</span><span>Действие</span></div>${individual.map(([k,n,v])=>`<div class="training-row"><b>${esc(n)}</b><span>${Math.round(v)}</span><button class="btn ghost small" ${p.training.sessions?'disabled':''} onclick="const r=E.individualTraining('${k}');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Тренировать</button></div>`).join('')}</div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-title"><h3>Состояние</h3><span class="pill ${p.fitness<50?'red':'green'}">${Math.round(p.fitness)}%</span></div>${progress('Готовность',p.fitness,100)}${progress('Форма',p.form*10,100,'gold')}${progress('Мораль',p.morale,100,'blue')}${progress('Свежесть',p.sharpness,100)}<div class="hr"></div><div class="between"><span class="muted" style="font-size:9px">Возраст</span><b>${p.age}</b></div><div class="between"><span class="muted" style="font-size:9px">Потенциал</span><b>${p.potential} POT</b></div><div class="between"><span class="muted" style="font-size:9px">Прогресс</span><b>${Math.round((p.ovr - 40) / Math.max(1,p.potential - 40) * 100)}%</b></div></div>
      <div class="card"><div class="card-title"><h3>Тренерский штаб</h3></div><div class="between"><span class="muted" style="font-size:9px">Доверие тренера</span><b>${Math.round(p.relations.coach)}</b></div><div class="bar" style="margin:6px 0 12px"><i style="width:${p.relations.coach}%"></i></div><div class="between"><span class="muted" style="font-size:9px">План клуба</span><b>${p.status==='academy'?'Молодёжка':'Основной состав'}</b></div><div class="muted" style="font-size:9px;line-height:1.5;margin-top:8px">Тренер оценивает форму, готовность и работу на тренировках. Хорошая серия повышает шанс выхода в старте.</div><button class="btn ghost wide" style="margin-top:10px" onclick="UI.talkCoach()">Поговорить с тренером</button></div>
      <div class="card"><div class="card-title"><h3>Календарь тренировок</h3></div>${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((d,i)=>`<div class="training-row"><b>${d}</b><span>${i===6?'Восстановление':i===2?'Индивидуальная работа':esc(f.name)}</span><span class="pill">${i===6?'отдых':'план'}</span></div>`).join('')}</div>
    </div>
  </div>`;
};

/* ============================== CALENDAR ============================== */
UI.calShift = function (n) {
  const s = S(); let m = UI.tab.calMonth || s.date.slice(0,7);
  let [y, mo] = m.split('-').map(Number); mo += n;
  while (mo > 12) { mo -= 12; y++; } while (mo < 1) { mo += 12; y--; }
  UI.tab.calMonth = y + '-' + String(mo).padStart(2,'0'); UI.render();
};
UI.calendar = function () {
  const s = S();
  const month = UI.tab.calMonth || s.date.slice(0,7);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m-1, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const days = new Date(y, m, 0).getDate();
  const events = {};
  (s.fixtures||[]).filter(f=>f.date.slice(0,7)===month).forEach(f=>{ (events[f.date]=events[f.date]||[]).push({ ...f, kind:'fixture' }); });
  (s.news||[]).filter(n=>n.date && n.date.slice(0,7)===month && n.important).forEach(n=>{ (events[n.date]=events[n.date]||[]).push({ ...n, kind:'news' }); });
  const cells = [];
  for (let i=0;i<startOffset;i++) cells.push(`<div class="cal-day out"></div>`);
  for (let d=1;d<=days;d++) {
    const ds = y + '-' + String(m).padStart(2,'0') + '-' + String(d).padStart(2,'0');
    const evs = events[ds] || [];
    cells.push(`<div class="cal-day ${ds===s.date?'today':''}"><div class="cd-num">${d}</div>${evs.slice(0,3).map(e=>`<div class="cal-event ${e.kind==='news'?'life':compClass(e)}" onclick="${e.kind==='news'?`UI.openNews('${e.id}')`:`UI.openFixture('${e.id}')`}">${e.kind==='news'?esc(e.title):esc(e.comp)}</div>`).join('')}</div>`);
  }
  const upcoming = (s.fixtures||[]).filter(f=>!f.played && f.date>=s.date).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,12);
  return `
  <div class="screen-head"><div><h1>Календарь</h1><p>Все соревнования, матчи и важные события</p></div><div class="screen-actions"><button class="btn ghost small" onclick="UI.tab.calMonth=S().date.slice(0,7);UI.render()">Сегодня</button><button class="btn primary small" onclick="App.advance('week')">Пропустить неделю</button></div></div>
  <div class="split">
    <div class="card">
      <div class="cal-toolbar"><button class="icon-btn" onclick="UI.calShift(-1)">←</button><b style="font-size:14px">${new Date(y,m-1,1).toLocaleDateString('ru-RU',{month:'long',year:'numeric'})}</b><button class="icon-btn" onclick="UI.calShift(1)">→</button><span class="tb-spacer"></span><span class="pill">${seasonLabel(s.season)}</span></div>
      <div class="cal-month">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(d=>`<div class="cal-dow">${d}</div>`).join('')}${cells.join('')}</div>
      <div class="legend"><span><i class="b"></i> Чемпионат</span><span><i class="g"></i> Кубок</span><span><i class="u"></i> Еврокубки</span><span><i class="c"></i> Сборная</span></div>
    </div>
    <div class="stack">
      <div class="card"><div class="card-title"><h3>Ближайшие события</h3></div>${upcoming.map(f=>`<div class="cal-list-item"><div class="date">${dateShort(f.date)}<br>${f.type==='national'?'сборная':f.homeId===s.userClubId?'дома':'выезд'}</div><div><b>${esc(f.type==='national'?s.player.country:clubTitle(f.homeId))} — ${esc(f.type==='national'?f.opponent:clubTitle(f.awayId))}</b><span>${esc(f.comp)}</span></div><button class="btn ghost small" onclick="UI.openFixture('${f.id}')">Открыть</button></div>`).join('')||'<div class="empty">Нет запланированных матчей</div>'}</div>
      <div class="card"><div class="card-title"><h3>Перерывы и окна</h3></div><div class="list-row"><div class="lr-main"><b>Трансферное окно</b><span>Лето: июль–август · Зима: январь</span></div><span class="pill ${E.isWindow(s.date)?'green':''}">${E.isWindow(s.date)?'открыто':'закрыто'}</span></div><div class="list-row"><div class="lr-main"><b>Международные окна</b><span>Сентябрь · Октябрь · Ноябрь · Март · Июнь</span></div><span class="pill blue">сборная</span></div><div class="list-row"><div class="lr-main"><b>Зимний перерыв</b><span>Зависит от лиги</span></div><span class="pill">—</span></div></div>
    </div>
  </div>`;
};

UI.openFixture = function (id) {
  const s = S();
  const f = (s.fixtures||[]).find(x=>x.id===id) || Object.values(s.leagueFixtures||{}).flat().find(x=>x.id===id);
  if (!f) return;
  const isNext = !f.played && f.id === (UI.nextFixture()||{}).id;
  UI.modal(f.comp, `<div class="center"><div class="row" style="justify-content:center;margin-bottom:10px">${f.type==='national'?`<span style="font-size:34px">${flag(s.player.country)}</span>`:badge(f.homeId,'lg')}<span class="mb-vs">VS</span>${f.type==='national'?`<span style="font-size:34px">${flag(f.opponent)}</span>`:badge(f.awayId,'lg')}</div><h3 style="font-size:18px">${esc(f.type==='national'?s.player.country:clubTitle(f.homeId))} — ${esc(f.type==='national'?f.opponent:clubTitle(f.awayId))}</h3><p class="muted" style="font-size:10px;margin-top:5px">${dateLabel(f.date)} · ${esc(f.stage||'')} · ${f.played?'Завершён':'Запланирован'}</p>${f.played?`<div class="summary-score" style="margin-top:16px"><span></span><b>${f.hs}:${f.as}</b><span></span></div>`:''}</div>`, `${isNext?`<button class="btn ghost" onclick="UI.closeModal()">Закрыть</button><button class="btn gold" onclick="UI.closeModal();App.playPending(true)">Быстрый матч</button><button class="btn primary" onclick="UI.closeModal();App.openMatchPrompt()">Играть 2D</button>`:`<button class="btn ghost" onclick="UI.closeModal()">Закрыть</button>`}`);
};

/* ============================== LEAGUES ============================== */
UI.leagues = function () {
  const s = S();
  const leagueId = UI.tab.league || s.userLeagueId;
  const league = D.LEAGUE_BY_ID[leagueId] || D.LEAGUE_BY_ID[s.userLeagueId];
  const table = s.tables[league.id] || {};
  const rows = E.sortTable(table, s.leagueClubs[league.id] || []);
  const userPos = rows.findIndex(r=>r.id===s.userClubId)+1;
  const champions = rows.length ? rows[0] : null;
  return `
  <div class="screen-head"><div><h1>Чемпионаты</h1><p>${esc(league.name)} · ${esc(league.country)} ${league.flag}</p></div><div class="screen-actions"><select class="btn ghost small" style="appearance:auto;padding:7px 9px" onchange="UI.tab.league=this.value;UI.render()">${D.LEAGUES.map(l=>`<option value="${l.id}" ${l.id===league.id?'selected':''}>${esc(l.name)} · ${esc(l.country)}</option>`).join('')}</select></div></div>
  <div class="comp-hero"><div class="comp-icon">${league.flag}</div><div style="flex:1"><h3>${esc(league.name)}</h3><p>${league.clubs.length} клубов · ${league.clubs.length>1?(league.clubs.length-1)*2:'—'} туров · ${league.ucl} путёвки в ЛЧ · ${league.uel} в ЛЕ · ${league.uecl} в ЛК</p></div><div class="center"><b style="font-size:22px;color:var(--gold)">${champions?esc(clubTitle(champions.id)):'—'}</b><span class="muted" style="display:block;font-size:8px">ЛИДЕР</span></div></div>
  <div class="split">
    <div class="card"><div class="card-title"><h3>Турнирная таблица</h3><span class="pill">${userPos?userPos+' место':'—'}</span></div><div class="league-table-wrap"><table class="league-table"><thead><tr><th>#</th><th class="left">Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>ГЗ</th><th>ГП</th><th>РМ</th><th>О</th><th>Форма</th></tr></thead><tbody>${rows.map((r,i)=>{const cls=i===0?'champ':i<league.ucl?'ucl':i<league.ucl+league.uel?'uel':i<league.ucl+league.uel+league.uecl?'conf':i>=rows.length-3?'rel':'';return `<tr style="${r.id===s.userClubId?'background:rgba(53,224,138,.055)':''}"><td class="lt-pos ${cls}">${i+1}</td><td class="left"><div class="lt-team">${badge(r.id,'sm')}<b>${esc(clubTitle(r.id))}</b></div></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf-r.ga>0?'+':''}${r.gf-r.ga}</td><td><b>${r.pts}</b></td><td><div class="form-dots">${(r.form||[]).map(x=>`<i class="${x}">${x}</i>`).join('')}</div></td></tr>`;}).join('')}</tbody></table></div><div class="legend"><span>И — игры</span><span>В — победы</span><span>Н — ничьи</span><span>П — поражения</span><span>ГЗ — забито</span><span>ГП — пропущено</span><span>РМ — разница</span><span>О — очки</span></div><div class="legend"><span><i class="g"></i> Чемпион</span><span><i class="b"></i> Лига чемпионов</span><span><i class="u"></i> Лига Европы</span><span><i class="c"></i> Лига конференций</span><span><i class="r"></i> Вылет</span></div></div>
    <div class="stack">
      <div class="card"><div class="card-title"><h3>Формат</h3></div><div class="stack">${[['Клубы',league.clubs.length],['Туры',(league.clubs.length-1)*2],['Очки за победу','3'],['Путёвки в ЛЧ',league.ucl],['Путёвки в ЛЕ',league.uel],['Путёвки в ЛК',league.uecl]].map(([l,v])=>`<div class="between"><span class="muted" style="font-size:9px">${l}</span><b style="font-size:10px">${v}</b></div>`).join('')}</div></div>
      <div class="card"><div class="card-title"><h3>Лучшие бомбардиры</h3><span class="pill">игровой мир</span></div>${UI.leaders(league.id)}</div>
      <div class="card"><div class="card-title"><h3>Мои позиции</h3></div><div class="big-stat"><b>${userPos||'—'}</b><span>место клуба</span></div></div>
    </div>
  </div>`;
};

UI.leaders = function (leagueId) {
  const s = S();
  const rows = [];
  (s.leagueClubs[leagueId]||[]).forEach(cid=>{
    (s.rosters[cid]||[]).forEach(p=>{
      if (p.seasonStats && p.seasonStats.goals>0) rows.push({ ...p, club: clubTitle(cid) });
    });
  });
  rows.sort((a,b)=>b.seasonStats.goals-a.seasonStats.goals);
  if (!rows.length) return '<div class="empty" style="font-size:9px">Статистика обновится после матчей</div>';
  return rows.slice(0,7).map((p,i)=>`<div class="list-row"><span class="pill ${p.isUser?'green':''}">${i+1}</span><div class="lr-main"><b>${esc(p.name)} ${p.isUser?'· вы':''}</b><span>${esc(p.club)}</span></div><b>${p.seasonStats.goals}</b></div>`).join('');
};

/* ============================== CUPS ============================== */
UI.cups = function () {
  const s = S();
  const cup = s.cups[s.userLeagueId];
  const league = D.LEAGUE_BY_ID[s.userLeagueId];
  if (!cup) return `<div class="screen-head"><div><h1>Кубки</h1><p>Национальные кубковые соревнования</p></div></div><div class="empty"><b>Кубок не найден</b>Новый розыгрыш появится в следующем сезоне.</div>`;
  return `
  <div class="screen-head"><div><h1>Кубки</h1><p>${esc(cup.name)} · ${seasonLabel(s.season)}</p></div><div class="screen-actions"><span class="pill gold">${cup.winnerId?'Победитель: '+esc(clubTitle(cup.winnerId)):'В процессе'}</span></div></div>
  <div class="comp-hero"><div class="comp-icon">🏆</div><div style="flex:1"><h3>${esc(cup.name)}</h3><p>Плей-офф · 16 клубов · однораундовые матчи · дополнительное время и пенальти</p></div><div class="center"><b style="font-size:22px;color:var(--gold)">${cup.winnerId?esc(clubTitle(cup.winnerId)):'—'}</b><span class="muted" style="display:block;font-size:8px">ОБЛАДАТЕЛЬ</span></div></div>
  <div class="card"><div class="card-title"><h3>Сетка</h3><span class="pill">${cup.rounds.length} раунда</span></div><div class="bracket">${cup.rounds.map((r,ri)=>`<div class="bracket-round"><h5>${esc(r.name)}</h5>${r.ties.map((t,i)=>{const done=t.played;const hw=t.winnerId===t.homeId, aw=t.winnerId===t.awayId;return `<div class="bracket-tie"><div class="${hw?'win':''}">${t.homeId?badge(t.homeId,'sm'):''}<span>${t.homeId?esc(clubTitle(t.homeId)):'—'}</span><b>${done?t.hs:'—'}</b></div><div class="${aw?'win':''}">${t.awayId?badge(t.awayId,'sm'):''}<span>${t.awayId?esc(clubTitle(t.awayId)):'—'}</span><b>${done?t.as:'—'}</b></div></div>`;}).join('')||'<div class="empty" style="padding:10px;font-size:8px">Ожидание</div>'}</div>`).join('')}</div></div>
  <div class="split even" style="margin-top:12px"><div class="card"><div class="card-title"><h3>Мои матчи в кубке</h3></div>${s.fixtures.filter(f=>f.type==='cup').map(f=>UI.fixtureRow(f,f.played)).join('')||'<div class="empty">Клуб не участвует</div>'}</div><div class="card"><div class="card-title"><h3>Кубковая история</h3></div><div class="history-chips">${[2025,2024,2023,2022,2021].map(y=>`<div><span>${y}</span><b>${y===s.season?'в процессе':'—'}</b></div>`).join('')}</div><div class="muted" style="font-size:8px;margin-top:8px">Исторические обладатели добавляются по мере развития мира.</div></div></div>`;
};

/* ============================== EUROPE ============================== */
UI.europe = function () {
  const s = S();
  const kind = UI.tab.europe || 'ucl';
  const names = { ucl:'Лига чемпионов', uel:'Лига Европы', uecl:'Лига конференций' };
  const icons = { ucl:'✦', uel:'◈', uecl:'◇' };
  const hist = D.TOURNAMENT_HISTORY[kind] || [];
  const comp = (s.euroAll && s.euroAll[kind]) || (s.euro && s.euro.kind === kind ? s.euro : null);
  const rows = comp ? E.sortTable(comp.table, comp.teams) : [];
  const userIn = !!(comp && comp.userIn);
  const userMatches = comp ? s.fixtures.filter(f => f.type === 'euro' && f.euroId === comp.id) : [];
  const cut = comp && !comp.newFormat ? 16 : 8;
  const cut2 = comp && !comp.newFormat ? 32 : 24;
  return `
  <div class="screen-head"><div><h1>Еврокубки</h1><p>Лига чемпионов · Лига Европы · Лига конференций</p></div><div class="screen-actions"><span class="pill ${userIn?'green':''}">${comp ? (userIn?'Вы участвуете':'Турнир мира') : 'Без участия'}</span></div></div>
  <div class="tabs">${['ucl','uel','uecl'].map(k=>`<button class="tab ${kind===k?'active':''}" onclick="UI.tab.europe='${k}';UI.render()">${esc(names[k])}</button>`).join('')}</div>
  <div class="comp-hero"><div class="comp-icon">${icons[kind]}</div><div style="flex:1"><h3>${esc(names[kind])}</h3><p>${comp ? (comp.newFormat ? 'Общий этап · '+comp.matchCount+' матчей · плей-офф' : 'Групповой этап · плей-офф') : kind==='uecl'&&s.season<2021 ? 'Турнир ещё не существует в этом сезоне' : 'Турнир не найден'}</p></div><div class="center"><b style="font-size:22px;color:var(--gold)">${comp ? (comp.winnerId ? esc(clubTitle(comp.winnerId)) : 'в процессе') : (hist.length ? esc(hist[hist.length-1][1]) : '—')}</b><span class="muted" style="display:block;font-size:8px">${comp && comp.winnerId ? 'ПОБЕДИТЕЛЬ' : 'ПОСЛЕДНИЙ ПОБЕДИТЕЛЬ'}</span></div></div>
  ${comp ? `<div class="split"><div class="card"><div class="card-title"><h3>Турнирная таблица</h3><span class="pill">${comp.matchday}/${comp.matchCount} туров</span></div><div class="league-table-wrap euro-table"><table class="league-table"><thead><tr><th>#</th><th class="left">Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>ГЗ</th><th>ГП</th><th>РМ</th><th>О</th></tr></thead><tbody>${rows.map((r,i)=>`<tr style="${r.id===s.userClubId?'background:rgba(53,224,138,.06)':''}"><td class="lt-pos ${i<cut?'ucl':i<cut2?'uel':'rel'}">${i+1}</td><td class="left"><div class="lt-team">${badge(r.id,'sm')}<b>${esc(clubTitle(r.id))}</b></div></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf-r.ga>0?'+':''}${r.gf-r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table></div><div class="legend"><span>И — игры</span><span>В — победы</span><span>Н — ничьи</span><span>П — поражения</span><span>ГЗ — забито</span><span>ГП — пропущено</span><span>РМ — разница</span><span>О — очки</span></div><div class="legend"><span><i class="b"></i> Выход в плей-офф</span><span><i class="u"></i> Стыковой раунд</span><span><i class="r"></i> Вылет</span></div></div><div class="stack">${userIn ? `<div class="card"><div class="card-title"><h3>Мои матчи</h3><span class="pill">${userMatches.length}</span></div>${userMatches.length ? userMatches.map(f=>UI.fixtureRow(f,f.played)).join('') : '<div class="empty">Матчи ещё не сыграны</div>'}</div>` : `<div class="card"><div class="card-title"><h3>Участие</h3></div><div class="muted" style="font-size:9px;line-height:1.6">Вы не участвуете в этом розыгрыше. Таблица и результаты турнира обновляются независимо от вашей карьеры.</div></div>`}<div class="card"><div class="card-title"><h3>Плей-офф</h3>${comp.winnerId?`<span class="pill gold">${esc(clubTitle(comp.winnerId))}</span>`:''}</div>${comp.knockout&&comp.knockout.rounds.length?comp.knockout.rounds.map(r=>`<div class="ko-round"><h5>${esc(r.name)}</h5>${r.ties.map(t=>`<div class="ko-tie"><span class="${t.winnerId===t.homeId?'win':''}">${esc(clubTitle(t.homeId))}</span><span class="${t.winnerId===t.awayId?'win':''}">${esc(clubTitle(t.awayId))}</span></div>`).join('')}</div>`).join(''):'<div class="empty">Плей-офф начнётся после общего этапа</div>'}</div><div class="card"><div class="card-title"><h3>История турнира</h3></div><div class="history-chips">${hist.slice().reverse().slice(0,6).map(([y,w,r,sc])=>`<div><span>${y}</span><b>${esc(w)}</b><span class="muted">${esc(r)} · ${esc(sc)}</span></div>`).join('')}</div></div></div></div>` : `<div class="split even"><div class="card"><div class="card-title"><h3>История турнира</h3></div><div class="history-chips">${hist.slice().reverse().map(([y,w,r,sc])=>`<div><span>${y}</span><b>${esc(w)}</b><span class="muted">${esc(r)} · ${esc(sc)}</span></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Как попасть в еврокубки</h3></div><div class="muted" style="font-size:10px;line-height:1.7">Финишируйте в зоне еврокубков в своём чемпионате или выиграйте национальный кубок. В новом формате Лиги чемпионов с сезона 2024/25 участвуют 36 клубов, каждый проводит 8 матчей общего этапа.</div><button class="btn ghost wide" style="margin-top:12px" onclick="UI.go('leagues')">Посмотреть таблицу</button></div></div>`}
  ` + UI.worldClubCard();
};
UI.worldClubCard = function () {
  const cwc = D.TOURNAMENT_HISTORY.cwc || [];
  const inter = D.TOURNAMENT_HISTORY.inter || [];
  return `<div class="split even" style="margin-top:12px"><div class="card"><div class="card-title"><h3>Клубный чемпионат мира</h3><span class="pill gold">FIFA</span></div><div class="history-chips">${cwc.slice().reverse().slice(0,6).map(([y,w,r,sc])=>`<div><span>${y}</span><b>${esc(w)}</b><span class="muted">${esc(r)} · ${esc(sc)}</span></div>`).join('')}</div><div class="muted" style="font-size:8px;margin-top:8px">С 2025 года — расширенный формат на 32 клуба. Победители Лиги чемпионов получают путёвку.</div></div><div class="card"><div class="card-title"><h3>Межконтинентальный кубок</h3><span class="pill blue">FIFA</span></div><div class="history-chips">${inter.map(([y,w,r,sc])=>`<div><span>${y}</span><b>${esc(w)}</b><span class="muted">${esc(r)} · ${esc(sc)}</span></div>`).join('')||'<div class="muted" style="font-size:9px">Турнир проводится с 2024 года.</div>'}</div><div class="muted" style="font-size:8px;margin-top:8px">Отдельный турнир ФИФА. Не путать с историческим Межконтинентальным кубком.</div></div></div>`;
};

/* ============================== NATIONAL ============================== */
UI.national = function () {
  const s = S();
  if (!s.national) return `<div class="screen-head"><div><h1>Сборная</h1><p>Международная карьера</p></div></div><div class="empty"><b>Пока без сборной</b>Выберите национальность при создании игрока.</div>`;
  const nat = s.national;
  const fixtures = nat.fixtures || [];
  const tournaments = [['Чемпионат мира','wc'],['Чемпионат Европы','euro'],['Кубок Америки','copa'],['Кубок Африки','afcon']];
  return `
  <div class="screen-head"><div><h1>Сборная</h1><p>${esc(nat.country)} · международные турниры</p></div><div class="screen-actions"><span class="pill ${nat.called?'green':'red'}">${nat.called?'Вызван в сборную':'Вне заявки'}</span></div></div>
  <div class="nation-hero"><div class="nation-flag">${flag(nat.country)}</div><div style="flex:1"><h2>${esc(nat.country)}</h2><p>Рейтинг сборной ${nat.rating} · тренер: ${esc(nat.coach)}</p><div class="row wrap" style="margin-top:9px">${pill('Матчи '+nat.caps,'blue')}${pill('Голы '+nat.goals,'green')}${pill('Ассисты '+nat.assists,'gold')}${pill(nat.called?'В заявке':'Не вызван',nat.called?'green':'')}</div></div><div class="center"><b style="font-size:33px;color:var(--green)">${nat.rating}</b><span class="muted" style="display:block;font-size:8px">РЕЙТИНГ</span></div></div>
  ${!nat.called?`<div class="callup-banner no">Тренер сборной пока не вызывает вас. Стабильная игра за клуб, высокий OVR и репутация откроют дверь в национальную команду.</div>`:`<div class="callup-banner">Вы в расширенной заявке сборной. Ближайшие матчи отмечены в календаре — сыграйте за свою страну.</div>`}
  ${nat.tournament?`<div class="comp-hero" style="border-color:rgba(245,196,81,.2)"><div class="comp-icon">🏆</div><div style="flex:1"><h3>${esc(nat.tournament.name)} ${nat.tournament.year}</h3><p>${nat.tournament.userIn?'Ваша сборная: '+esc(nat.tournament.userResult):'Сборная не квалифицировалась'} · Победитель: ${esc(nat.tournament.winner)}</p></div><div class="center"><b style="font-size:18px;color:var(--gold)">${nat.tournament.userStats.goals} Г</b><span class="muted" style="display:block;font-size:8px">${nat.tournament.userStats.apps} МАТЧЕЙ</span></div></div>`:''}
  <div class="split"><div class="stack"><div class="card"><div class="card-title"><h3>Матчи сборной</h3><span class="pill">${fixtures.length}</span></div>${fixtures.map(f=>`<div class="fixture-row"><div class="fx-date"><b>${dateShort(f.date)}</b>${f.played?'сыгран':'план'}</div><div class="fx-main"><span style="font-size:17px">${flag(nat.country)}</span><div><b>${esc(nat.country)} — ${esc(f.opponent)}</b><span class="fx-comp">${esc(f.comp)}</span></div></div><div class="fx-score">${f.played?f.hs+':'+f.as:'—'}<span>${f.played?'результат':'сборная'}</span></div></div>`).join('')||'<div class="empty">Матчи сборной появятся в международные окна</div>'}</div><div class="card"><div class="card-title"><h3>История выступлений</h3></div><div class="history-chips">${tournaments.map(([name,key])=>{const arr=D.TOURNAMENT_HISTORY[key]||[];const last=arr[arr.length-1];return `<div><span>${name}</span><b>${last?esc(last[1]):'—'}</b></div>`;}).join('')}</div></div></div>
  <div class="stack"><div class="card"><div class="card-title"><h3>Моя статистика</h3></div><div class="season-stats-grid">${[['Матчи',nat.caps],['Голы',nat.goals],['Ассисты',nat.assists],['Рейтинг',nat.rating],['Вызов',nat.called?'Да':'Нет'],['Капитан','—']].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Турниры</h3></div><div class="history-chips">${[2024,2022,2021,2018,2016,2014].map(y=>`<div><span>${y}</span><b>${y<=(s.season)?'история':'будущее'}</b></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Стать капитаном сборной</h3></div><div class="muted" style="font-size:9px;line-height:1.6">Капитанская повязка в сборной зависит от матчей, лидерства и репутации. Проведите больше игр за национальную команду.</div></div></div></div>`;
};

/* ============================== TRANSFERS ============================== */
UI.transfers = function () {
  const s = S();
  const tab = UI.tab.transfers || 'offers';
  const offers = (s.offers||[]).filter(o=>o.status==='pending');
  return `
  <div class="screen-head"><div><h1>Трансферы</h1><p>Интерес, предложения, рынок и история переходов</p></div><div class="screen-actions"><button class="btn ghost small" onclick="E.generateTransferOffers(S());UI.render();UI.toast('Агент изучает рынок','success')">Запросить интерес</button><button class="btn danger small" onclick="UI.confirmTransfer()">Запрос трансфера</button></div></div>
  <div class="tabs">${[['offers','Предложения'],['market','Рынок'],['free','Свободные агенты'],['history','История'],['database','База трансферов']].map(([k,l])=>`<button class="tab ${tab===k?'active':''}" onclick="UI.tab.transfers='${k}';UI.render()">${l}</button>`).join('')}</div>
  ${tab==='offers'?UI.transferOffers(offers):tab==='market'?UI.transferMarket():tab==='free'?UI.freeAgents():tab==='history'?UI.transferHistory():UI.transferDatabase()}
  `;
};

UI.transferOffers = function (offers) {
  const s = S();
  return `<div class="split"><div class="stack">${offers.length?offers.map(o=>{
    const isTransfer = o.type==='transfer', isContract = o.type==='contract', isSponsor = o.type==='sponsor';
    return `<div class="offer-card ${isTransfer?'hot':''}"><div class="offer-head">${isTransfer?badge(o.clubId,'sm'):`<div class="comp-icon" style="width:32px;height:32px;font-size:14px">${isSponsor?'€':'✎'}</div>`}<div style="flex:1"><b>${esc(o.clubName||o.brand||'Предложение')}</b><span>${isTransfer?esc(o.league||''):isContract?'Продление контракта':'Спонсорский контракт'}</span></div><span class="pill ${isTransfer?'green':'gold'}">${Math.round(o.interest||80)}% интерес</span></div><div class="offer-nums">${isTransfer?`<div><small>Сумма</small><b>${money(o.fee)}</b></div><div><small>Зарплата</small><b>${money(o.wage)}</b></div><div><small>Контракт</small><b>${o.years} лет</b></div>`:isContract?`<div><small>Зарплата</small><b>${money(o.wage)}</b></div><div><small>Срок</small><b>${o.years} лет</b></div><div><small>Бонус</small><b>${money(o.bonus||0)}</b></div>`:`<div><small>Выплаты</small><b>${money(o.weekly)}</b></div><div><small>Срок</small><b>${o.years} лет</b></div><div><small>Уровень</small><b>${o.tier}</b></div>`}</div><div class="offer-actions"><button class="btn primary small" onclick="${isSponsor?`E.acceptSponsor('${o.id}')`:`E.acceptOffer('${o.id}')`};UI.render();UI.toast('Предложение принято','success')">Принять</button><button class="btn ghost small" onclick="${isSponsor?`UI.toast('Спонсорские условия обсуждаются через агента','error')`:`const r=E.negotiateOffer('${o.id}');UI.toast(r.msg,r.ok?'success':'error');UI.render()`}">Обсудить</button><button class="btn ghost small" onclick="E.rejectOffer('${o.id}');UI.render();UI.toast('Предложение отклонено')">Отклонить</button></div></div>`;
  }).join(''):'<div class="empty"><b>Нет активных предложений</b>Показывайте стабильную игру, чтобы клубы обратили внимание. Трансферные окна — лето и январь.</div>'}</div><div class="stack"><div class="card"><div class="card-title"><h3>Мой статус</h3></div><div class="between"><span class="muted" style="font-size:9px">Клуб</span><b>${esc(s.player.clubName)}</b></div><div class="between"><span class="muted" style="font-size:9px">Контракт</span><b>${s.player.contract.years} лет</b></div><div class="between"><span class="muted" style="font-size:9px">Стоимость</span><b>${money(s.player.value)}</b></div><div class="between"><span class="muted" style="font-size:9px">Запрос трансфера</span><b>${s.transferRequested?'Активен':'Нет'}</b></div></div><div class="card"><div class="card-title"><h3>Трансферное окно</h3></div><div class="center" style="padding:8px"><b style="font-size:18px;color:${E.isWindow(s.date)?'var(--green)':'var(--muted)'}">${E.isWindow(s.date)?'Открыто':'Закрыто'}</b><span class="muted" style="font-size:8px;display:block;margin-top:3px">${dateLabel(s.date)}</span></div><div class="muted" style="font-size:8px;line-height:1.5">Летнее окно: июль–август. Зимнее: январь. Свободные агенты доступны вне окон.</div></div></div></div>`;
};

UI.transferMarket = function () {
  const s = S();
  return `<div class="card"><div class="card-title"><h3>Рынок игроков</h3><span class="pill">${s.market.length} свободных агентов</span></div><div class="muted" style="font-size:9px;margin-bottom:8px">Вы можете рекомендовать клубу подписать свободного агента. Решение принимает руководство.</div>${s.market.slice(0,20).map(p=>`<div class="market-row"><div class="style-avatar" style="width:28px;height:28px;border-radius:7px;overflow:hidden;flex:0 0 28px">${avatar(p)}</div><div class="mr-main"><b>${esc(p.name)}</b><span>${esc(posName(p.pos))} · ${p.age} лет · ${esc(p.country)}</span></div><div class="mr-val"><b>${p.ovr}</b><br>${money(p.value)}</div><button class="btn ghost small" onclick="const r=E.signFreeAgent('${p.id}');UI.toast(r.msg||'Решение принято',r.ok?'success':'error');UI.render()">Рекомендовать</button></div>`).join('')||'<div class="empty">Рынок пуст</div>'}</div>`;
};

UI.freeAgents = function () {
  const s = S();
  const free = s.market.slice(0,30);
  return `<div class="card"><div class="card-title"><h3>Свободные агенты</h3><span class="pill gold">${free.length}</span></div>${free.map(p=>`<div class="market-row"><div style="width:28px;height:28px;border-radius:7px;overflow:hidden;flex:0 0 28px">${avatar(p)}</div><div class="mr-main"><b>${esc(p.name)}</b><span>${esc(posName(p.pos))} · ${p.age} лет · ${esc(p.country)}</span></div><div class="mr-val"><b>${p.ovr}</b><br>${money(p.value)}</div><button class="btn ghost small" onclick="const r=E.signFreeAgent('${p.id}');UI.toast(r.msg||'Решение принято',r.ok?'success':'error');UI.render()">Подписать</button></div>`).join('')||'<div class="empty">Свободных агентов нет</div>'}</div>`;
};

UI.transferHistory = function () {
  const s = S();
  const all = (s.transferHistory||[]).concat((s.player.transfers||[]).map(t=>({ date:t.date, player:s.player.name, from:t.from, to:t.to, fee:t.fee, type:t.type })));
  return `<div class="split even"><div class="card"><div class="card-title"><h3>История переходов</h3><span class="pill">${all.length}</span></div>${all.length?all.map(t=>`<div class="transfer-item"><div class="ti-year">${String(t.date).slice(0,4)}</div><div class="ti-main"><b>${esc(t.player)} · ${esc(t.from)} → ${esc(t.to)}</b><span>${esc(t.type||'Трансфер')} · ${esc(t.date)}</span></div><div class="ti-fee">${money(t.fee)}</div></div>`).join(''):'<div class="empty">Вы ещё не меняли клуб</div>'}</div><div class="card"><div class="card-title"><h3>Контракты</h3></div><div class="stack">${[['Текущий клуб',s.player.clubName],['Зарплата',money(s.player.contract.wage)+' / нед.'],['Срок',s.player.contract.years+' лет'],['Бонус за подписание',money(s.player.contract.bonus||0)],['Релиз-клаусула',s.player.contract.release?money(s.player.contract.release):'нет']].map(([l,v])=>`<div class="between"><span class="muted" style="font-size:9px">${l}</span><b style="font-size:10px">${v}</b></div>`).join('')}</div>${s.contractOffer?`<button class="btn primary wide" style="margin-top:10px" onclick="E.acceptOffer('${s.contractOffer.id}');UI.render();UI.toast('Контракт подписан','success')">Принять продление</button>`:''}</div></div>`;
};

UI.transferDatabase = function () {
  const rows = [];
  const feed = window.TRANSFER_ERA || {};
  Object.keys(feed).forEach(y=>{ if (Number(y)>=2013) feed[y].forEach(t=>rows.push({year:Number(y),...t})); });
  (D.TRANSFER_HIGHLIGHTS||[]).forEach(t=>rows.push({ year:t.year, p:t.p, f:t.from, t:t.to, fee:t.fee, pos:t.pos, note:t.note }));
  const seen = new Set();
  const uniq = rows.filter(r=>{const k=r.year+'|'+r.p+'|'+r.t;if(seen.has(k))return false;seen.add(k);return true;}).sort((a,b)=>b.year-a.year);
  const years = ['all'].concat([...new Set(uniq.map(r=>r.year))].sort((a,b)=>b-a));
  const q = (UI.tab.transferSearch||'').toLowerCase();
  const yr = UI.tab.transferYear || 'all';
  const filtered = uniq.filter(r=>(yr==='all'||r.year===Number(yr)) && (!q || (r.p+' '+r.f+' '+r.t).toLowerCase().includes(q))).slice(0,80);
  const typeOf = (r) => /аренда/i.test(r.fee||'') ? 'Аренда' : /свобод/i.test(r.fee||'') ? 'Свободный агент' : /обмен/i.test(r.fee||'') ? 'Обмен' : 'Трансфер';
  return `<div class="card"><div class="card-title"><h3>База реальных трансферов</h3><span class="pill">2013–2026 · проверяемые переходы</span></div><div class="transfer-db-filter"><select onchange="UI.tab.transferYear=this.value;UI.render()">${years.map(y=>`<option value="${y}" ${String(y)===String(yr)?'selected':''}>${y==='all'?'Все сезоны':y+'/'+String(Number(y)+1).slice(2)}</option>`).join('')}</select><input placeholder="Игрок, клуб..." value="${esc(q)}" oninput="UI.tab.transferSearch=this.value;UI.renderDebounced()"></div><div class="muted" style="font-size:8px;margin-bottom:8px">Суммы и даты — по данным СМИ. Возраст и срок контракта не указаны, если неизвестны; база не выдумывает переходы.</div>${filtered.map(r=>`<div class="transfer-item"><div class="ti-year">${r.year}</div><div class="ti-main"><b>${esc(r.p)}</b><span>${esc(r.f)} → ${esc(r.t)} · ${esc(r.pos||'')} · ${typeOf(r)}</span></div><div class="ti-fee">${esc(r.fee||'н/д')}<span>${r.note?'по данным СМИ':'сезон '+seasonLabel(r.year)} · срок н/д</span></div></div>`).join('')||'<div class="empty">Ничего не найдено</div>'}</div>`;
};
UI.renderDebounced = (function(){let t;return function(){clearTimeout(t);t=setTimeout(()=>UI.render(),250);};})();

/* ============================== STATS ============================== */
UI.stats = function () {
  const s = S(), p = s.player;
  const st = p.seasonStats, cr = p.careerStats;
  const tab = UI.tab.stats || 'season';
  const hist = s.history || [];
  const maxGoals = Math.max(1,...hist.map(h=>h.stats.goals));
  return `
  <div class="screen-head"><div><h1>Статистика</h1><p>Сезон, карьера и история матчей</p></div><div class="screen-actions"><span class="pill green">${E.avgRating(st)?E.avgRating(st).toFixed(2):'—'} сезон</span></div></div>
  <div class="tabs">${[['season','Сезон'],['career','Карьера'],['clubs','По клубам'],['matches','Матчи']].map(([k,l])=>`<button class="tab ${tab===k?'active':''}" onclick="UI.tab.stats='${k}';UI.render()">${l}</button>`).join('')}</div>
  ${tab==='season'?`<div class="split"><div class="card"><div class="card-title"><h3>Сезон ${seasonLabel(s.season)}</h3><span class="pill">${st.apps} матчей</span></div><div class="season-stats-grid">${[['Матчи',st.apps],['В старте',st.starts],['Минуты',st.minutes],['Голы',st.goals],['Ассисты',st.assists],['Оценка',E.avgRating(st)||'—'],['Удары',st.shots],['В створ',st.shotsOn],['Точность пасов',st.passes?Math.round(st.passesOk/st.passes*100)+'%':'—'],['Обводки',st.dribblesOk],['Отборы',st.tackles],['Карточки',st.cardsY+'/'+st.cardsR]].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div><div class="stack"><div class="card"><div class="card-title"><h3>Голы по сезонам</h3></div><div class="chart">${hist.map(h=>`<div class="col"><b>${h.stats.goals}</b><i style="height:${Math.max(3,h.stats.goals/maxGoals*90)}%"></i><span>${String(h.season).slice(2)}</span></div>`).join('')||'<div class="empty" style="width:100%">История пуста</div>'}</div></div><div class="card"><div class="card-title"><h3>Последние матчи</h3></div>${p.matchLog.slice(0,8).map(m=>`<div class="match-log-row"><div class="mlr-date">${dateShort(m.date)}</div><div><b>${esc(m.opponent||m.comp)}</b><span>${esc(m.comp)}</span></div><div><span class="rating-badge ${m.rating<6.5?'low':m.rating<7.3?'mid':''}">${Number(m.rating).toFixed(1)}</span></div><div><b>${m.goals}${m.assists?'+'+m.assists:''}</b></div></div>`).join('')||'<div class="empty">Нет данных</div>'}</div></div></div>`:tab==='career'?`<div class="split"><div class="card"><div class="card-title"><h3>Карьера</h3><span class="pill">${cr.apps} матчей</span></div><div class="season-stats-grid">${[['Матчи',cr.apps],['Голы',cr.goals],['Ассисты',cr.assists],['Минуты',cr.minutes],['Оценка',E.avgRating(cr)||'—'],['Трофеи',p.trophies.length],['Награды',p.awards.length],['Клубы',Object.keys(p.byClub||{}).length],['Матчей за сборную',s.national?.caps||0],['Голов за сборную',s.national?.goals||0]].map(([l,v])=>`<div class="ssg-item"><b>${v}</b><span>${l}</span></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Сезоны</h3></div><div class="league-table-wrap"><table class="table"><thead><tr><th>Сезон</th><th>Клуб</th><th class="num">М</th><th class="num">Г</th><th class="num">А</th><th class="num">Оценка</th><th class="num">Место</th></tr></thead><tbody>${hist.slice().reverse().map(h=>`<tr><td>${seasonLabel(h.season)}</td><td><div class="team-cell">${badge(h.clubId,'sm')}<b>${esc(h.club)}</b></div></td><td class="num">${h.stats.apps}</td><td class="num">${h.stats.goals}</td><td class="num">${h.stats.assists}</td><td class="num">${E.avgRating(h.stats)||'—'}</td><td class="num">${h.position||'—'}</td></tr>`).join('')||'<tr><td colspan="7" class="muted">Нет сезонов</td></tr>'}</tbody></table></div></div></div>`:tab==='clubs'?`<div class="card"><div class="card-title"><h3>Статистика по клубам</h3></div><div class="league-table-wrap"><table class="table"><thead><tr><th>Клуб</th><th class="num">М</th><th class="num">Г</th><th class="num">А</th><th class="num">Оценка</th></tr></thead><tbody>${Object.keys(p.byClub||{}).map(cid=>{const st2=p.byClub[cid];return `<tr><td><div class="team-cell">${badge(cid,'sm')}<b>${esc(clubTitle(cid))}</b></div></td><td class="num">${st2.apps}</td><td class="num">${st2.goals}</td><td class="num">${st2.assists}</td><td class="num">${E.avgRating(st2)||'—'}</td></tr>`;}).join('')||'<tr><td colspan="5" class="muted">Нет данных</td></tr>'}</tbody></table></div></div>`:`<div class="card"><div class="card-title"><h3>Журнал матчей</h3><span class="pill">${p.matchLog.length}</span></div>${p.matchLog.map(m=>`<div class="match-log-row"><div class="mlr-date">${dateShort(m.date)}</div><div><b>${esc(m.opponent||m.comp)}</b><span>${esc(m.comp)} · ${esc(m.stage||'')}</span></div><div><span class="rating-badge ${m.rating<6.5?'low':m.rating<7.3?'mid':''}">${Number(m.rating).toFixed(1)}</span></div><div><b>${m.goals}${m.assists?'+'+m.assists:''}</b></div></div>`).join('')||'<div class="empty">Матчей пока нет</div>'}</div>`}
  `;
};

/* ============================== TROPHIES ============================== */
UI.trophies = function () {
  const s = S(), p = s.player;
  const legacy = Math.round((p.trophies.length*18 + p.awards.length*30 + p.careerStats.goals*1.4 + p.careerStats.assists*.9 + p.reputation*.9 + p.popularity*.5));
  return `
  <div class="screen-head"><div><h1>Трофеи</h1><p>Зал славы вашего футболиста</p></div><div class="screen-actions"><span class="pill gold">${p.trophies.length + p.awards.length} наград</span></div></div>
  <div class="legacy"><div class="legacy-score">${legacy}</div><div><b style="font-size:14px">LEGACY SCORE</b><p>Ваш вклад в историю футбола. Растёт за трофеи, награды, голы и репутацию.</p></div><div style="margin-left:auto;text-align:right"><span class="pill gold">${legacy>500?'Легенда':legacy>300?'Суперзвезда':legacy>150?'Звезда':'Талант'}</span></div></div>
  <div class="split"><div class="card"><div class="card-title"><h3>Клубные трофеи</h3><span class="pill">${p.trophies.length}</span></div><div class="trophy-grid">${p.trophies.length?p.trophies.map(t=>`<div class="trophy-card"><div class="trophy-icon">🏆</div><b>${esc(t.title)}</b><span>${t.year} · ${esc(t.club)}</span></div>`).join(''):'<div class="empty" style="grid-column:1/-1"><b>Кубок ещё впереди</b>Выиграйте первый трофей с клубом.</div>'}</div></div><div class="card"><div class="card-title"><h3>Личные награды</h3><span class="pill gold">${p.awards.length}</span></div><div class="trophy-grid">${p.awards.length?p.awards.map(a=>`<div class="trophy-card"><div class="trophy-icon">${a.icon==='ballon'?'🏅':a.icon==='boot'?'👟':'⭐'}</div><b>${esc(a.title)}</b><span>${a.year} · ${esc(a.desc)}</span></div>`).join(''):'<div class="empty" style="grid-column:1/-1"><b>Индивидуальные награды</b>Забивайте, ассистируйте и выигрывайте — Золотой мяч ждёт.</div>'}</div></div></div>
  <div class="split even" style="margin-top:12px"><div class="card"><div class="card-title"><h3>История наград</h3></div><div class="history-chips">${(s.awardsHistory||[]).slice().reverse().map(a=>`<div><span>${a.year}</span><b>${esc(a.title)}</b><span class="muted">${esc(a.desc||'')}</span></div>`).join('')||'<div class="muted" style="font-size:9px">Пока без наград</div>'}</div></div><div class="card"><div class="card-title"><h3>Золотой мяч</h3><span class="pill gold">история</span></div><div class="history-chips">${(D.TOURNAMENT_HISTORY.ballon||[]).slice().reverse().map(([y,w])=>`<div><span>${y}</span><b>${esc(w)}</b></div>`).join('')}</div></div></div>`;
};

/* ============================== SOCIAL ============================== */
UI.setPlatform = function (p) { UI.socialPlatform = p; UI.render(); };
UI.social = function () {
  const s = S();
  const platform = UI.socialPlatform || 'instagram';
  const meta = E.PLATFORM_META[platform] || E.PLATFORM_META.instagram;
  const followers = s.social.followers[platform] || 0;
  const posts = (s.social.posts||[]).filter(p=>p.platform===platform);
  const classes = { instagram:'social-ig', tiktok:'social-tt', youtube:'social-yt', x:'social-x', telegram:'social-tg' };
  const icons = { instagram:'IG', tiktok:'TT', youtube:'YT', x:'X', telegram:'TG' };
  return `
  <div class="screen-head"><div><h1>Соцсети</h1><p>Личный бренд, болельщики и медиа</p></div><div class="screen-actions"><span class="pill green">${Math.round(s.player.popularity)} популярность</span></div></div>
  <div class="social-shell ${classes[platform]||''}">
    <div class="social-top">${Object.keys(E.PLATFORM_META).map(k=>`<button class="platform-tab ${platform===k?'active':''}" onclick="UI.setPlatform('${k}')"><span class="pdot" style="background:${E.PLATFORM_META[k].color}"></span>${esc(E.PLATFORM_META[k].name)}</button>`).join('')}</div>
    <div class="social-head"><div class="social-logo">${icons[platform]||'IG'}</div><div style="flex:1"><h3>${esc(meta.name)}</h3><p>${esc(s.player.nick || s.player.first + ' ' + s.player.last)} · ${esc(s.player.clubName)}</p><div class="social-followers"><div><b>${followers.toLocaleString('ru-RU')}</b><span>подписчиков</span></div><div><b>${posts.reduce((a,p)=>a+p.likes,0).toLocaleString('ru-RU')}</b><span>лайков</span></div><div><b>${posts.length}</b><span>постов</span></div></div></div><div class="center"><b style="font-size:20px;color:var(--gold)">${meta.reach.toFixed(1)}x</b><span class="muted" style="display:block;font-size:7px">ОХВАТ</span></div></div>
    <div class="post-composer"><div class="composer-row"><div class="composer-avatar">${avatar(s.player)}</div><div class="composer-body"><textarea id="post-caption" placeholder="Что нового, легенда?"></textarea><div class="composer-tools"><select id="post-type">${Object.keys(E.POST_TYPES).map(k=>`<option value="${k}">${esc(E.POST_TYPES[k].name)}</option>`).join('')}</select><button class="btn primary small" onclick="UI.publishPost()">Опубликовать</button><span class="muted" style="font-size:8px">Энергия: ${s.life.energy}</span></div></div></div></div>
    <div>${posts.length?posts.map(p=>UI.socialPost(p)).join(''):`<div class="empty" style="border:0;border-radius:0"><b>Пока нет публикаций</b>Создайте первый пост, чтобы набрать подписчиков.</div>`}</div>
  </div>
  <div class="split even" style="margin-top:12px"><div class="card"><div class="card-title"><h3>Аудитория</h3></div>${Object.keys(E.PLATFORM_META).map(k=>`<div class="between" style="padding:6px 0"><span class="muted" style="font-size:9px">${esc(E.PLATFORM_META[k].name)}</span><b style="font-size:10px">${(s.social.followers[k]||0).toLocaleString('ru-RU')}</b></div>`).join('')}</div><div class="card"><div class="card-title"><h3>Монетизация</h3></div><div class="muted" style="font-size:9px;line-height:1.6">Рост популярности открывает спонсорские предложения. Проверьте раздел «Финансы», чтобы подписать контракт с брендом.</div><button class="btn ghost wide" style="margin-top:9px" onclick="UI.go('finance')">К финансам →</button></div></div>`;
};
UI.socialPost = function (p) {
  const s = S();
  const type = E.POST_TYPES[p.type]?.name || p.type;
  return `<div class="social-post"><div class="post-head"><div class="post-av">${esc((s.player.first||'L')[0])}</div><div><b>${esc(s.player.nick || s.player.first + ' ' + s.player.last)}</b> <span>· ${dateShort(p.date)} · ${esc(type)}</span></div><span class="pill" style="margin-left:auto">${p.viral?'viral':'post'}</span></div><div class="post-caption">${esc(p.caption)}</div><div class="post-media">${p.type==='highlight'?'▶':p.type==='live'?'●':'◈'}</div><div class="post-stats"><span>❤ ${p.likes.toLocaleString('ru-RU')}</span><span>💬 ${p.comments.toLocaleString('ru-RU')}</span><span>↗ ${p.shares.toLocaleString('ru-RU')}</span><span>👁 ${p.views.toLocaleString('ru-RU')}</span></div><div class="post-comments">${(p.commentList||[]).slice(0,3).map((c,i)=>`<div class="post-comment"><b>${esc(c.user)}</b> ${esc(c.text)} <button class="link" style="font-size:7px;color:var(--green);background:none;border:0" onclick="UI.replyComment('${p.id}',${i})">ответить</button>${c.reply?`<div class="muted">↳ ${esc(c.reply)}</div>`:''}</div>`).join('')}</div></div>`;
};
UI.publishPost = function () {
  const cap = document.getElementById('post-caption')?.value || '';
  const type = document.getElementById('post-type')?.value || 'photo';
  const r = E.createPost(UI.socialPlatform, type, cap);
  UI.toast(r.msg || (r.ok?'Опубликовано':'Не удалось'), r.ok?'success':'error');
  if (r.ok) UI.render();
};
UI.replyComment = function (postId, idx) {
  const txt = prompt('Ответ на комментарий:'); if (!txt) return;
  E.respondToComment(postId, idx, txt); UI.render(); UI.toast('Ответ опубликован','success');
};

/* ============================== LIFE ============================== */
UI.life = function () {
  const s = S(), l = s.life, p = s.player;
  const ev = l.pendingEvent;
  const partner = l.partner;
  return `
  <div class="screen-head"><div><h1>Личная жизнь</h1><p>Семья, отношения, отдых и благотворительность</p></div><div class="screen-actions"><span class="pill purple">${Math.round(l.happiness)} счастье</span></div></div>
  ${ev?`<div class="life-event-card"><div class="between"><h4>${esc(ev.title)}</h4><span class="pill purple">событие</span></div><p>${esc(ev.text)}</p><div class="life-event-options">${ev.options.map((o,i)=>`<button onclick="E.resolveLifeEvent(${i});UI.render();UI.toast('Выбор сделан','success')">${esc(o.text)}</button>`).join('')}</div></div>`:''}
  <div class="life-grid">
    <div class="life-card"><h4>Отношения</h4><div class="life-main"><div class="life-emoji">${partner?'❤️':'💫'}</div><div><b>${partner?esc(partner.name):'Свободен'}</b><span>${partner?`${l.relationship==='married'?'В браке':l.relationship==='engaged'?'Помолвлены':'Встречаетесь'} · ${Math.round(l.partnerLove||0)}% любви`:'Личная жизнь только начинается'}</span></div></div><div class="life-actions">${partner?`<button onclick="E.lifeAction('partner_time');UI.render();UI.toast('Время вдвоём','success')">Провести время</button>${l.relationship==='dating'?`<button onclick="const r=E.lifeAction('propose');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Сделать предложение</button>`:''}${l.relationship==='engaged'?`<button onclick="const r=E.lifeAction('marry');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Свадьба</button>`:''}${l.relationship==='married'?`<button onclick="const r=E.lifeAction('child');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Ребёнок</button>`:''}`:`<button onclick="const r=E.lifeAction('date');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Познакомиться</button>`}</div></div>
    <div class="life-card"><h4>Семья</h4><div class="life-main"><div class="life-emoji">👨‍👩‍👧</div><div><b>${l.children?l.children+' ребёнок':(partner?'Семья рядом':'Пока без семьи')}</b><span>${l.children?'Семейные расходы включены в бюджет':'Родители и близкие поддерживают вас'}</span></div></div><div class="life-actions"><button onclick="E.lifeAction('vacation');UI.render();UI.toast('Отпуск завершён','success')">Отпуск · 18 000 €</button><button onclick="E.lifeAction('charity');UI.render();UI.toast('Пожертвование отправлено','success')">Благотворительность · 15 000 €</button></div></div>
    <div class="life-card"><h4>Благополучие</h4><div class="row" style="gap:16px"><div class="progress-ring"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="4"/><circle cx="20" cy="20" r="16" fill="none" stroke="var(--green)" stroke-width="4" stroke-dasharray="${l.energy/100*100} 100" transform="rotate(-90 20 20)"/></svg><b>${Math.round(l.energy)}</b></div><div style="flex:1"><div class="between"><span class="muted" style="font-size:9px">Стресс</span><b>${Math.round(l.stress)}</b></div><div class="stress-bar"><i style="width:${l.stress}%"></i></div><div class="between" style="margin-top:7px"><span class="muted" style="font-size:9px">Счастье</span><b>${Math.round(l.happiness)}</b></div><div class="bar"><i style="width:${l.happiness}%"></i></div></div></div><div class="life-actions"><button onclick="E.restPlayer();UI.render();UI.toast('Вы отдохнули','success')">День отдыха</button><button onclick="E.lifeAction('party');UI.render();UI.toast('Вечеринка завершена')">Вечеринка</button></div></div>
    <div class="life-card"><h4>Недвижимость и автомобили</h4><div class="list-row"><span class="asset-ico">🏠</span><div class="lr-main"><b>${esc(l.home)}</b><span>Дом</span></div></div><div class="list-row"><span class="asset-ico">🚗</span><div class="lr-main"><b>${l.cars.length?esc(l.cars.map(c=>c.name).join(', ')):'Пока нет автомобиля'}</b><span>Гараж</span></div></div><div class="life-actions"><button onclick="const r=E.lifeAction('buy_house');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Купить дом</button><button onclick="const r=E.lifeAction('buy_car');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Купить авто</button></div></div>
  </div>
  <div class="card" style="margin-top:12px"><div class="card-title"><h3>События жизни</h3><span class="pill">${l.events.length}</span></div><div class="timeline">${l.events.slice(0,8).map(e=>`<div class="tl-item"><b>${esc(e.title)}</b><span>${dateShort(e.date)} · ${esc(e.choice)}</span></div>`).join('')||'<div class="empty">События появятся по ходу карьеры</div>'}</div></div>`;
};

/* ============================== FINANCE ============================== */
UI.finance = function () {
  const s = S(), f = s.finance, p = s.player;
  const assets = (f.assets||[]).reduce((a,x)=>a+(x.value||0),0);
  const inv = (f.investments||[]).reduce((a,x)=>a+(x.result||0),0);
  const sponsors = (f.sponsors||[]);
  const net = f.balance + assets + inv;
  const sponsorOffers = (s.offers||[]).filter(o=>o.type==='sponsor'&&o.status==='pending');
  return `
  <div class="screen-head"><div><h1>Финансы</h1><p>Баланс, доходы, активы и спонсоры</p></div><div class="screen-actions"><span class="pill green">${money(net)} состояние</span></div></div>
  <div class="fin-hero"><div class="fin-balance"><b>${money(f.balance)}</b><span>Доступный баланс</span></div><div class="fin-flow"><div><small>Зарплата</small><b>${money(f.weeklyWage)}</b></div><div><small>Спонсоры</small><b>${money(f.sponsorIncome||0)}</b></div><div><small>Расходы</small><b>${money(f.expenses||0)}</b></div></div></div>
  <div class="split"><div class="stack"><div class="card"><div class="card-title"><h3>Спонсоры</h3><span class="pill gold">${sponsors.length}</span></div>${sponsors.length?sponsors.map(sp=>`<div class="list-row"><div class="lr-main"><b>${esc(sp.brand)}</b><span>${money(sp.weekly)} / неделя · ${sp.years} лет</span></div><span class="pill green">активен</span></div>`).join(''):'<div class="empty">Спонсорских контрактов пока нет</div>'}${sponsorOffers.length?`<div class="section-label" style="margin-top:12px">Предложения</div>${sponsorOffers.map(o=>`<div class="offer-card"><div class="between"><b>${esc(o.brand)}</b><span class="pill gold">${money(o.weekly)}/нед.</span></div><div class="offer-actions" style="margin-top:8px"><button class="btn primary small" onclick="E.acceptSponsor('${o.id}');UI.render();UI.toast('Контракт подписан','success')">Подписать</button><button class="btn ghost small" onclick="E.rejectOffer('${o.id}');UI.render()">Отклонить</button></div></div>`).join('')}`:''}</div>
    <div class="card"><div class="card-title"><h3>Активы</h3><span class="pill">${money(assets)}</span></div>${(f.assets||[]).map(a=>`<div class="asset-row"><span class="asset-ico">${a.type==='house'?'🏠':'🚗'}</span><div><b>${esc(a.name)}</b><span>${a.type==='house'?'Недвижимость':'Автомобиль'}</span></div><span class="asset-val">${money(a.value)}</span></div>`).join('')||'<div class="empty">Пока нет активов</div>'}<div class="fin-actions"><button class="btn ghost small" onclick="const r=E.lifeAction('buy_house');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Купить дом</button><button class="btn ghost small" onclick="const r=E.lifeAction('buy_car');UI.toast(r.msg,r.ok?'success':'error');UI.render()">Купить авто</button><button class="btn gold small" onclick="UI.investPrompt()">Инвестировать</button></div></div></div>
    <div class="stack"><div class="card"><div class="card-title"><h3>Операции</h3><span class="pill">${f.transactions.length}</span></div>${f.transactions.slice(0,12).map(t=>`<div class="tx-row"><span class="tx-date">${dateShort(t.date)}</span><span>${esc(t.text)}</span><span class="tx-amt ${t.amount<0?'neg':'pos'}">${t.amount>0?'+':''}${money(t.amount)}</span></div>`).join('')||'<div class="empty">Нет операций</div>'}</div><div class="card"><div class="card-title"><h3>Инвестиции</h3></div>${(f.investments||[]).map(i=>`<div class="list-row"><div class="lr-main"><b>${esc(i.name||'Инвестиция')}</b><span>${dateShort(i.date)} · вложено ${money(i.amount)}</span></div><b class="${i.result>=i.amount?'green':'red'}">${money(i.result)}</b></div>`).join('')||'<div class="empty">Инвестиций пока нет</div>'}<div class="fin-actions"><button class="btn ghost small" onclick="UI.investPrompt()">Новая инвестиция</button></div></div></div></div>`;
};
UI.investPrompt = function () {
  UI.modal('Инвестиция', `<div class="field"><label>Сумма, €</label><input id="inv-sum" type="number" value="50000" min="1000" step="1000"></div><div class="muted" style="font-size:9px;margin-top:7px">Доходность не гарантирована. Возможны убытки.</div><div class="modal-actions"><button class="btn ghost" onclick="UI.closeModal()">Отмена</button><button class="btn primary" onclick="const r=E.invest(document.getElementById('inv-sum').value);UI.toast(r.msg,r.ok?'success':'error');UI.closeModal();UI.render()">Инвестировать</button></div>`);
};

/* ============================== NEWS ============================== */
UI.news = function () {
  const s = S();
  const filter = UI.tab.news || 'all';
  const cats = [['all','Все'],['transfer','Трансферы'],['match','Матчи'],['club','Клуб'],['national','Сборная'],['trophy','Трофеи'],['life','Жизнь'],['finance','Финансы']];
  const list = (s.news||[]).filter(n=>filter==='all'||n.cat===filter);
  const press = s.press && s.press.pending;
  return `
  <div class="screen-head"><div><h1>Новости</h1><p>Мир футбола, слухи и заявления</p></div><div class="screen-actions"><span class="pill">${s.news.length} материалов</span></div></div>
  ${press?`<div class="press-card"><span class="pill gold">Пресс-конференция</span><h4 style="margin-top:8px">${esc(press.q)}</h4><div class="press-opts">${press.opts.map((o,i)=>`<button onclick="E.pressAnswer(${i});UI.render();UI.toast('Ответ принят','success')">${esc(o.t)}</button>`).join('')}</div></div>`:''}
  <div class="news-filters">${cats.map(([k,l])=>`<button class="${filter===k?'active':''}" onclick="UI.tab.news='${k}';UI.render()">${l}</button>`).join('')}</div>
  <div class="split"><div class="card">${list.length?list.map(n=>`<div class="news-item" onclick="UI.openNews('${n.id}')"><div class="ni-icon">${newsIcon(n.cat)}</div><div style="flex:1"><b>${esc(n.title)}</b><p>${esc(String(n.text).slice(0,150))}${String(n.text).length>150?'…':''}</p><div class="ni-date">${dateLabel(n.date)} · ${esc(n.cat)} ${n.important?'· важно':''}</div></div></div>`).join(''):'<div class="empty">Новостей в этой категории нет</div>'}</div><div class="stack"><div class="card"><div class="card-title"><h3>Медиа-рейтинг</h3></div><div class="big-stat"><b>${Math.round(s.player.popularity)}</b><span>популярность</span></div><div class="hr"></div>${progress('Репутация',s.player.reputation,100,'blue')}${progress('Доверие болельщиков',s.player.relations.fans,100)}<button class="btn ghost wide" style="margin-top:10px" onclick="UI.go('social')">Управлять соцсетями</button></div><div class="card"><div class="card-title"><h3>Пресс-конференции</h3></div><div class="muted" style="font-size:9px;line-height:1.6">Ваши ответы влияют на репутацию, отношения с клубом и болельщиками. Следите за приглашениями.</div><button class="btn ghost wide" style="margin-top:9px" onclick="E.preparePress(S());UI.render();UI.toast('Пресс-конференция назначена','success')">Попросить пресс-конференцию</button></div></div></div>`;
};
UI.openNews = function (id) {
  const n = S().news.find(x=>x.id===id); if (!n) return;
  UI.modal(n.title, `<div class="row" style="margin-bottom:10px"><span class="pill">${esc(n.cat)}</span><span class="muted" style="font-size:9px">${dateLabel(n.date)}</span></div><p style="font-size:11px;line-height:1.7;color:#c8d2dd">${esc(n.text)}</p>`, `<button class="btn ghost" onclick="UI.closeModal()">Закрыть</button>`);
};

/* ============================== SETTINGS ============================== */
UI.settings = function () {
  const s = S();
  const saves = E.listSaves();
  return `
  <div class="screen-head"><div><h1>Настройки</h1><p>Сохранения, интерфейс и данные</p></div><div class="screen-actions"><button class="btn primary small" onclick="App.saveNow();UI.render();UI.toast('Сохранено','success')">Сохранить сейчас</button></div></div>
  <div class="split"><div class="stack"><div class="card"><div class="card-title"><h3>Текущая карьера</h3><span class="pill green">${esc(s.slot)}</span></div><div class="save-row"><div class="sr-main"><b>${esc(s.player.first + ' ' + s.player.last)}</b><span>${esc(s.player.clubName)} · ${seasonLabel(s.season)} · ${dateLabel(s.date)}</span></div><button class="btn ghost small" onclick="App.exportSave()">Экспорт</button></div><div class="muted" style="font-size:8px;margin-top:7px">Автосохранение включено. Состояние хранится в localStorage браузера.</div></div>
    <div class="card"><div class="card-title"><h3>Сохранения</h3><span class="pill">${saves.length}</span></div>${saves.map(x=>`<div class="save-row"><div class="sr-main"><b>${esc(x.name)}</b><span>${esc(x.club)} · ${seasonLabel(x.season)} · OVR ${x.ovr}</span></div><button class="btn ghost small" onclick="App.loadSlot('${x.slot}')">Загрузить</button><button class="btn ghost small" onclick="App.deleteSlot('${x.slot}')">Удалить</button></div>`).join('')||'<div class="empty">Нет сохранений</div>'}<div class="row wrap" style="margin-top:10px"><button class="btn ghost small" onclick="App.saveAsNew()">Сохранить как новую</button><button class="btn ghost small" onclick="UI.importPrompt()">Импорт JSON</button><label class="btn ghost small" style="cursor:pointer">Импорт из файла<input type="file" accept=".json,application/json" style="display:none" onchange="App.importFile(this)"></label></div></div>
    <div class="card"><div class="card-title"><h3>Игра</h3></div><div class="settings-row"><div><b>Звук</b><span>Эффекты интерфейса</span></div><div class="switch ${s.settings.sound?'on':''}" onclick="App.toggleSetting('sound')"></div></div><div class="settings-row"><div><b>Уведомления</b><span>Показывать важные события</span></div><div class="switch ${s.settings.notifications?'on':''}" onclick="App.toggleSetting('notifications')"></div></div><div class="settings-row"><div><b>Скорость матча по умолчанию</b><span>x1 / x2 / x4</span></div><select class="btn ghost small" onchange="S().settings.speed=Number(this.value);E.save(S().slot)"><option ${s.settings.speed===1?'selected':''}>1</option><option ${s.settings.speed===2?'selected':''}>2</option><option ${s.settings.speed===4?'selected':''}>4</option></select></div></div></div>
    <div class="stack"><div class="card"><div class="card-title"><h3>Новая карьера</h3></div><div class="muted" style="font-size:9px;line-height:1.6">Текущее сохранение останется в списке. Можно начать другую историю в любом сезоне.</div><button class="btn primary wide" style="margin-top:9px" onclick="App.beginCreate()">Создать нового игрока</button></div><div class="card danger-zone"><b style="color:#ff9ba6">Опасная зона</b><p style="margin-top:5px">Удаление текущего сохранения необратимо. Экспортируйте JSON, если хотите сохранить копию.</p><button class="btn danger small" style="margin-top:9px" onclick="App.deleteSlot('${s.slot}')">Удалить текущую карьеру</button></div><div class="card"><div class="card-title"><h3>О проекте</h3></div><p class="muted" style="font-size:9px;line-height:1.6">THE LEGEND — футбольный симулятор на чистом HTML/CSS/JS. Работает на GitHub Pages без сервера. Реальные клубы и переходы отмечены в интерфейсе; сгенерированные игроки помечены как gen.</p></div></div></div>`;
};
UI.importPrompt = function () {
  UI.modal('Импорт сохранения', `<div class="field"><label>Вставьте JSON</label><textarea id="import-json" placeholder="JSON сохранения..." style="min-height:150px"></textarea></div><div class="modal-actions"><button class="btn ghost" onclick="UI.closeModal()">Отмена</button><button class="btn primary" onclick="App.importSave()">Импортировать</button></div>`);
};

/* ============================== RETIREMENT ============================== */
UI.retireView = function () {
  const s = S();
  if (s.epilogue) return `<div class="retire-screen"><div class="retire-inner"><div class="retire-hero"><div class="kicker gold"><i></i> Эпилог</div><h1>${esc(s.epilogue.title)}</h1><p>${esc(s.epilogue.text)}</p></div><div class="retire-stats">${[['Матчи',s.retirement?.career?.apps||0],['Голы',s.retirement?.career?.goals||0],['Ассисты',s.retirement?.career?.assists||0],['Трофеи',s.retirement?.trophies?.length||0],['Награды',s.retirement?.awards?.length||0]].map(([l,v])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div><div class="center"><button class="btn primary big" onclick="App.newCareerFromRetire()">Начать новую карьеру</button></div></div></div>`;
  const r = s.retirement || { career:{}, trophies:[], awards:[], clubs:[] };
  return `<div class="retire-screen"><div class="retire-inner"><div class="retire-hero"><div class="kicker gold"><i></i> Легенда завершает путь</div><h1>${esc(s.player.first + ' ' + s.player.last)}<br><span style="color:var(--gold)">уходит из футбола</span></h1><p>${dateLabel(s.date)}. ${esc(s.player.first)} объявил о завершении игровой карьеры в возрасте ${s.player.age} лет. Стадионы аплодируют. Но история может продолжиться.</p></div><div class="retire-stats">${[['Матчи',r.career.apps||0],['Голы',r.career.goals||0],['Ассисты',r.career.assists||0],['Трофеи',r.trophies.length||0],['Награды',r.awards.length||0]].map(([l,v])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div><div class="retire-options"><button class="retire-option" onclick="UI.chooseCoachClub()"><b>Главный тренер</b><span>Возглавить клуб и выиграть новые трофеи</span></button><button class="retire-option" onclick="App.endCareer('assistant')"><b>Помощник тренера</b><span>Начать с тренерского штаба</span></button><button class="retire-option" onclick="App.endCareer('pundit')"><b>Футбольный эксперт</b><span>Телевидение, аналитика и медиа</span></button><button class="retire-option" onclick="App.endCareer('academy')"><b>Своя академия</b><span>Воспитывать новое поколение</span></button><button class="retire-option" onclick="App.endCareer('end')"><b>Завершить</b><span>Поставить точку в футбольной истории</span></button></div><div class="center" style="margin-top:18px"><button class="btn ghost" onclick="App.newCareerFromRetire()">Начать новую карьеру</button></div></div></div>`;
};
UI.chooseCoachClub = function () {
  const pool = D.CLUBS.filter(c=>c.power>65).sort((a,b)=>b.power-a.power).slice(0,18);
  const clubs = E.u.shuffle(pool).slice(0,3);
  UI.modal('Тренерская карьера', `<div class="muted" style="font-size:10px;margin-bottom:10px">Выберите клуб для первого тренерского вызова. Репутация пока не позволяет возглавить любой топ-клуб.</div><div class="stack">${clubs.map(c=>`<button class="offer-card" style="text-align:left;width:100%" onclick="UI.startCoach('${c.id}')"><div class="offer-head">${badge(c,'sm')}<div style="flex:1"><b>${esc(c.name)}</b><span>${esc(c.leagueName)} · сила ${c.power}</span></div><span class="pill green">Выбрать</span></div></button>`).join('')}</div>`, `<button class="btn ghost" onclick="UI.closeModal()">Позже</button>`);
};
UI.startCoach = function (clubId) {
  const r = E.startCoachCareer(clubId);
  if (r.ok) { UI.closeModal(); UI.current='hub'; UI.render(); UI.toast('Тренерская карьера началась','success'); }
  else UI.toast(r.msg || 'Не удалось начать карьеру','error');
};
UI.acceptCoachOffer = function (clubId) {
  E.acceptCoachOffer(clubId);
  UI.render();
  UI.toast('Вы возглавили новый клуб','success');
};

/* ============================== COACH ============================== */
UI.coachView = function () {
  const s = S(), c = s.coach;
  if (!c) return '';
  const club = D.CLUB_BY_ID[c.clubId];
  const order = Object.keys(c.table||{}).map(id=>({id,...c.table[id]})).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga));
  const pos = order.findIndex(x=>x.id===c.clubId)+1;
  const next = (c.fixtures||[]).filter(f=>!f.played && (f.homeId===c.clubId || f.awayId===c.clubId)).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const roster = (s.rosters[c.clubId]||[]).slice().sort((a,b)=>b.ovr-a.ovr);
  const sub = ['hub','club','matches','leagues','training','settings'].includes(UI.current) ? UI.current : 'hub';
  let content = '';
  if (sub === 'club') {
    content = `<div class="card"><div class="card-title"><h3>Состав</h3><span class="pill">${roster.length}</span></div><div class="league-table-wrap"><table class="league-table"><thead><tr><th class="left">Игрок</th><th>Поз</th><th>Возраст</th><th>OVR</th><th>Форма</th></tr></thead><tbody>${roster.map(p=>`<tr><td class="left"><div class="lt-team">${badge(c.clubId,'sm')}<b>${esc(p.name)}</b>${p.real?'<span class="tag-real">real</span>':''}</div></td><td>${posShort(p.pos)}</td><td>${p.age}</td><td>${p.ovr}</td><td>${p.form?.toFixed(1)}</td></tr>`).join('')}</tbody></table></div></div>`;
  } else if (sub === 'matches') {
    content = `<div class="card"><div class="card-title"><h3>Календарь тренера</h3><span class="pill">${c.season}/${String(c.season+1).slice(2)}</span></div>${(c.fixtures||[]).filter(f=>!f.played).slice(0,12).map(f=>`<div class="fixture-row"><div class="fx-date"><b>${dateShort(f.date)}</b>тур ${f.round}</div><div class="fx-main">${badge(f.homeId,'sm')}<div><b>${esc(clubTitle(f.homeId))} — ${esc(clubTitle(f.awayId))}</b><span class="fx-comp">${esc(f.comp)}</span></div></div><div class="fx-score">${f.played?f.hs+':'+f.as:'—'}<span>${f.played?'итог':'план'}</span></div></div>`).join('')||'<div class="empty">Сезон завершён</div>'}</div>`;
  } else if (sub === 'leagues') {
    content = `<div class="card"><div class="card-title"><h3>${esc(D.LEAGUE_BY_ID[c.leagueId]?.name || 'Лига')}</h3><span class="pill">${pos?pos+' место':'—'}</span></div><div class="league-table-wrap"><table class="league-table"><thead><tr><th>#</th><th class="left">Клуб</th><th>И</th><th>В</th><th>Н</th><th>П</th><th>ГЗ</th><th>ГП</th><th>РМ</th><th>О</th></tr></thead><tbody>${order.map((r,i)=>`<tr style="${r.id===c.clubId?'background:rgba(76,141,255,.07)':''}"><td>${i+1}</td><td class="left"><div class="lt-team">${badge(r.id,'sm')}<b>${esc(clubTitle(r.id))}</b></div></td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.gf}</td><td>${r.ga}</td><td>${r.gf-r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table></div><div class="legend"><span>И — игры</span><span>В — победы</span><span>Н — ничьи</span><span>П — поражения</span><span>ГЗ — забито</span><span>ГП — пропущено</span><span>РМ — разница</span><span>О — очки</span></div></div>`;
  } else if (sub === 'training') {
    content = `<div class="split even"><div class="card"><div class="card-title"><h3>Тренировочный план</h3></div><div class="stack">${['Восстановление','Атака','Оборона','Стандарты','Прессинг'].map((x,i)=>`<div class="list-row"><div class="lr-main"><b>${x}</b><span>${i===0?'Лёгкая нагрузка':'Акцент недели'}</span></div><button class="btn ghost small" onclick="UI.toast('План применён','success')">Выбрать</button></div>`).join('')}</div></div><div class="card"><div class="card-title"><h3>Физическая готовность</h3></div>${roster.slice(0,8).map(p=>progress(p.name,p.fitness||70,100)).join('')}</div></div>`;
  } else if (sub === 'settings') {
    content = `<div class="card"><div class="card-title"><h3>Тренерский профиль</h3></div><div class="stack">${[['Клуб',c.clubName],['Лига',D.LEAGUE_BY_ID[c.leagueId]?.name],['Репутация',Math.round(c.reputation)],['Трофеи',c.trophies.length],['Сезон',String(c.season)+'/'+String(c.season+1).slice(2)]].map(([l,v])=>`<div class="between"><span class="muted" style="font-size:9px">${l}</span><b>${v}</b></div>`).join('')}</div><div class="hr"></div><button class="btn ghost wide" onclick="UI.go('settings')">Настройки игры</button></div>`;
  } else {
    content = `<div class="split"><div class="stack"><div class="card"><div class="card-title"><h3>Тренерский штаб</h3><span class="pill blue">${esc(c.tactics.formation)}</span></div><div class="row wrap" style="margin-bottom:10px">${['4-3-3','4-2-3-1','4-4-2','3-5-2'].map(f=>`<button class="btn ${c.tactics.formation===f?'primary':'ghost'} small" onclick="E.coachSetTactics({formation:'${f}'});UI.render()">${f}</button>`).join('')}</div>${['balanced','attack','defend'].map(x=>`<button class="btn ${c.tactics.style===x?'primary':'ghost'} small" onclick="E.coachSetTactics({style:'${x}'});UI.render()">${x==='balanced'?'Баланс':x==='attack'?'Атака':'Оборона'}</button>`).join(' ')}<button class="btn ghost small" onclick="UI.coachLineup()">Стартовый состав</button><button class="btn ghost small" onclick="UI.coachTransfers()">Трансферы</button><div class="hr"></div><div class="between"><span class="muted" style="font-size:9px">Репутация</span><b>${Math.round(c.reputation)}</b></div><div class="bar" style="margin-top:5px"><i style="width:${c.reputation}%"></i></div></div><div class="card"><div class="card-title"><h3>Следующий матч</h3></div>${next?`<div class="next-match-card"><div class="nm-crests">${badge(next.homeId,'sm')}<span class="nm-vs">vs</span>${badge(next.awayId,'sm')}</div><div class="nm-info"><b>${esc(clubTitle(next.homeId))} — ${esc(clubTitle(next.awayId))}</b><span>${dateLabel(next.date)} · тур ${next.round}</span></div></div><div class="row"><button class="btn primary small" onclick="App.coachPlay()">Играть</button><button class="btn ghost small" onclick="E.coachQuickSim('${next.id}');UI.render();UI.toast('Матч сыгран','success')">Быстрый результат</button></div>`:'<div class="empty">Матчей нет</div>'}<button class="btn ghost wide" style="margin-top:8px" onclick="App.coachContinue()">Продолжить сезон →</button></div></div><div class="stack"><div class="card"><div class="card-title"><h3>Таблица</h3><span class="pill">${pos?pos+' место':'—'}</span></div>${UI.coachMiniTable(c)}<button class="btn ghost wide" style="margin-top:8px" onclick="UI.go('leagues')">Полная таблица</button></div><div class="card"><div class="card-title"><h3>Предложения клубов</h3></div>${(c.offers||[]).length?c.offers.map(o=>`<div class="list-row"><div class="lr-main"><b>${esc(o.clubName)}</b><span>${esc(o.league)} · репутация ${o.rep}</span></div><button class="btn primary small" onclick="UI.acceptCoachOffer('${o.clubId}')">Принять</button></div>`).join(''):'<div class="empty">Предложения появятся в межсезонье</div>'}</div></div></div>`;
  }
  return `<div class="screen-head"><div><h1>Тренер: ${esc(club.name)}</h1><p>${esc(D.LEAGUE_BY_ID[c.leagueId]?.name)} · сезон ${String(c.season)}/${String(c.season+1).slice(2)}</p></div><div class="screen-actions"><span class="pill blue">${Math.round(c.reputation)} репутация</span><button class="btn ghost small" onclick="App.coachContinue()">Продолжить →</button></div></div><div class="coach-hero"><div class="comp-icon">${badge(club,'lg')}</div><div style="flex:1"><h2>${esc(club.name)}</h2><p>${esc(club.stadium||'Стадион')} · ${esc(D.LEAGUE_BY_ID[c.leagueId]?.name)} · ${pos?pos+' место':'—'}</p></div><div class="center"><b style="font-size:25px;color:var(--blue)">${pos||'—'}</b><span class="muted" style="display:block;font-size:8px">ПОЗИЦИЯ</span></div></div>${content}`;
};
UI.coachLineup = function () {
  const s = S(), c = s.coach;
  if (!c) return;
  const roster = (s.rosters[c.clubId] || []).slice().sort((a,b) => (b.ovr||0) - (a.ovr||0));
  let selected = c.lineup && c.lineup.length === 11 ? c.lineup.slice() : E.helpers.lineupFor(s, c.clubId, false).players.map(p => p.id);
  UI.modal('Стартовый состав', `<div class="muted" style="font-size:9px;margin-bottom:9px">Выберите ровно 11 игроков. Обязателен хотя бы один вратарь.</div><div class="stack" style="max-height:56vh;overflow:auto">${roster.map(p=>`<label class="list-row" style="cursor:pointer"><input class="coach-lineup-check" type="checkbox" value="${p.id}" ${selected.includes(p.id)?'checked':''} style="accent-color:var(--green)"><div class="lr-main"><b>${esc(p.name)}</b><span>${esc(p.pos)} · ${p.age} лет · OVR ${p.ovr}</span></div><span class="pill ${p.pos==='GK'?'gold':''}">${esc(p.pos)}</span></label>`).join('')}</div>`, `<button class="btn ghost" onclick="UI.closeModal()">Отмена</button><button class="btn primary" onclick="UI.saveCoachLineup()">Сохранить состав</button>`);
};
UI.saveCoachLineup = function () {
  const ids = Array.from(document.querySelectorAll('.coach-lineup-check:checked')).map(x => x.value);
  const r = E.coachSetLineup(ids);
  UI.toast(r.msg, r.ok ? 'success' : 'error');
  if (r.ok) { UI.closeModal(); UI.render(); }
};

UI.coachTransfers = function () {
  const s = S(); if (!s || !s.coach) return;
  const roster = (s.rosters[s.coach.clubId] || []).slice().sort((a,b)=>(b.ovr||0)-(a.ovr||0));
  const free = (s.market || []).slice(0,10);
  UI.modal('Трансферы тренера', `<div class="section-label">Свободные агенты</div><div class="stack">${free.map(p=>`<div class="list-row"><div class="lr-main"><b>${esc(p.name)}</b><span>${esc(p.pos)} · ${p.age} лет · OVR ${p.ovr}</span></div><button class="btn primary small" onclick="const r=E.coachSignFreeAgent('${p.id}');UI.toast(r.msg,r.ok?'success':'error');if(r.ok)UI.coachTransfers()">Подписать</button></div>`).join('')||'<div class="muted">Нет доступных игроков</div>'}</div><div class="hr"></div><div class="section-label">Состав · продажа</div><div class="stack" style="max-height:32vh;overflow:auto">${roster.map(p=>`<div class="list-row"><div class="lr-main"><b>${esc(p.name)}</b><span>${esc(p.pos)} · OVR ${p.ovr} · ${p.age} лет</span></div><button class="btn ghost small" onclick="const r=E.coachSellPlayer('${p.id}');UI.toast(r.msg,r.ok?'success':'error');if(r.ok)UI.coachTransfers()">Продать</button></div>`).join('')}</div>`, `<button class="btn ghost" onclick="UI.closeModal();UI.render()">Закрыть</button>`);
};

UI.coachMiniTable = function (c) {
  const rows = Object.keys(c.table||{}).map(id=>({id,...c.table[id]})).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)).slice(0,6);
  return `<table class="mini-table">${rows.map((r,i)=>`<tr><td style="width:13px;color:var(--muted)">${i+1}</td><td><div class="row" style="gap:5px">${badge(r.id,'sm')}<span style="font-size:9px">${esc(clubTitle(r.id))}</span></div></td><td>${r.pts}</td></tr>`).join('')}</table>`;
};

})();


/* FOOTBALL CAREER SIMULATOR — THE LEGEND
   2D match engine with real-time pitch, interactive player decisions, stats and ratings.
*/
(function () {
  'use strict';
  const D = FCL.DATA;
  const E = FCL.ENGINE;
  const M = FCL.MATCH = {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const ri = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const chance = (p) => Math.random() < p;
  const round = (v, d) => { const p = Math.pow(10, d || 0); return Math.round(v * p) / p; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmt = (n) => Math.round(n).toLocaleString('ru-RU');

  let game = null;

  const SLOTS = {
    '4-3-3': [[6,50],[20,14],[20,38],[20,62],[20,86],[35,50],[44,32],[50,68],[62,14],[72,50],[62,86]],
    '4-2-3-1': [[6,50],[20,14],[20,38],[20,62],[20,86],[35,38],[35,62],[52,20],[52,50],[52,80],[72,50]],
    '4-4-2': [[6,50],[20,14],[20,38],[20,62],[20,86],[42,14],[42,38],[42,62],[42,86],[68,38],[68,62]],
    '3-5-2': [[6,50],[20,28],[20,50],[20,72],[32,12],[38,50],[48,32],[48,68],[32,88],[70,38],[70,62]],
    '3-4-3': [[6,50],[20,28],[20,50],[20,72],[40,14],[40,38],[40,62],[40,86],[68,18],[72,50],[68,82]]
  };

  const LINE_ORDER = { GK: 0, LB: 1, CB: 1, RB: 1, CDM: 2, CM: 2, CAM: 2, LW: 3, RW: 3, ST: 4 };

  function statsObj() {
    return { possessionSeconds: 0, shots: 0, onTarget: 0, passes: 0, passesOk: 0, dribbles: 0, dribblesOk: 0, tackles: 0, interceptions: 0, fouls: 0, corners: 0, offsides: 0, xg: 0, saves: 0, yellow: 0, red: 0 };
  }

  function sideStrength(team) {
    const players = team.lineup || [];
    return players.length ? players.reduce((s,p) => s + (p.ovr || 65), 0) / players.length : 65;
  }

  function makeTeam(cfgSide, side) {
    const club = cfgSide.club;
    const lineup = (cfgSide.lineup || []).slice(0, 11);
    const formation = SLOTS[cfgSide.formation] ? cfgSide.formation : '4-3-3';
    const slots = SLOTS[formation];
    const used = new Set();
    const team = { side, club, lineup, bench: cfgSide.bench || [], formation, score: 0, stats: statsObj(), players: [], coachMode: !!game.coachMode };
    // assign each player to the nearest free slot by position line
    const pool = lineup.slice();
    const posSlots = [];
    const slotOrder = [0,1,2,3,4,5,6,7,8,9,10];
    const lineToSlots = {
      0: [0], 1: [1,2,3,4], 2: [5,6,7], 3: [8,10,9], 4: [9]
    };
    // GK first
    const gk = pool.find(p => p.pos === 'GK');
    const gkPlayer = gk || pool[0];
    if (gkPlayer) { posSlots[0] = gkPlayer; used.add(gkPlayer.id); }
    // defenders
    const defs = pool.filter(p => !used.has(p.id) && ['LB','CB','RB'].includes(p.pos));
    const defSlots = [1,2,3,4];
    const orderDef = ['LB','CB','CB','RB'];
    defSlots.forEach((si, idx) => {
      const target = orderDef[idx];
      const p = defs.find(x => x.pos === target && !used.has(x.id)) || defs.find(x => !used.has(x.id));
      if (p) { posSlots[si] = p; used.add(p.id); }
    });
    // mids
    const mids = pool.filter(p => !used.has(p.id) && ['CDM','CM','CAM'].includes(p.pos));
    [5,6,7].forEach((si, idx) => {
      const p = mids[idx] || pool.find(x => !used.has(x.id) && ['CDM','CM','CAM'].includes(x.pos));
      if (p) { posSlots[si] = p; used.add(p.id); }
    });
    // attackers
    const atts = pool.filter(p => !used.has(p.id) && ['LW','RW','ST'].includes(p.pos));
    [8,9,10].forEach((si, idx) => {
      const p = atts[idx] || pool.find(x => !used.has(x.id));
      if (p) { posSlots[si] = p; used.add(p.id); }
    });
    // fill remaining
    for (let i = 0; i < 11; i++) {
      if (!posSlots[i]) {
        const p = pool.find(x => !used.has(x.id));
        if (p) { posSlots[i] = p; used.add(p.id); }
      }
    }
    posSlots.slice(0, 11).forEach((p, i) => {
      if (!p) return;
      const [x,y] = slots[i] || [50,50];
      const mirrorX = side === 'away' ? 100 - x : x;
      const mirrorY = side === 'away' ? 100 - y : y;
      team.players.push({
        ref: p, side, idx: i, x: mirrorX, y: mirrorY, tx: mirrorX, ty: mirrorY,
        baseX: mirrorX, baseY: mirrorY, number: p.number || i + 1, name: p.name || 'Игрок',
        pos: p.pos || 'CM', isUser: !!(game && game.userSide === side && game.userPlayer && p.id === game.userPlayer.id),
        ovr: p.ovr || 65, attrs: p.attrs || {}, gk: p.gk || {}, stats: { goals:0, assists:0, shots:0, passes:0, passesOk:0, tackles:0, saves:0, cards:0, rating:6.0 }, minutes: 0
      });
    });
    return team;
  }

  function start(cfg, onEnd) {
    if (game && game.overlay) cleanup();
    game = {
      cfg, onEnd, speed: (E && E.S && E.S.settings && E.S.settings.speed) || 1, paused: false, ended: false, minute: 0, halftime: false,
      home: null, away: null, possession: 'home', carrier: null, zone: 52, ball: { x: 50, y: 50, tx: 50, ty: 50 },
      playerStats: {}, events: [], commentary: [], lastAction: null, userDecision: null,
      nextUserDecision: 4, userOnPitch: false, userSubbed: false, userSide: cfg.userSide,
      userPlayer: cfg.userPlayer, userStarts: cfg.userStarts, userBench: false,
      coachMode: !!cfg.coachMode, coachSide: cfg.coachSide || 'home', auto: false, flags: { request:false, press:false, drop:false },
      stats: { home: statsObj(), away: statsObj() }, lastTick: performance.now(), acc: 0, extra: false,
      goalFlash: 0, needWinner: !!(cfg.fixture && (cfg.fixture.type === 'cup' || (cfg.fixture.type === 'euro' && String(cfg.fixture.stage || '').includes('Финал')))),
      penalties: null, penaltyWinner: null, pausedForHalf: false, tacticBoost: { home: 0, away: 0 }
    };
    game.home = makeTeam(cfg.home, 'home');
    game.away = makeTeam(cfg.away, 'away');
    // find user object
    if (game.userSide) {
      const team = game[game.userSide], other = game[game.userSide === 'home' ? 'away' : 'home'];
      const onPitch = team.players.find(p => p.isUser);
      if (onPitch) { game.userOnPitch = true; game.userObj = onPitch; }
      else {
        game.userBench = true;
        game.userObj = null;
      }
    }
    // default possession
    game.possession = chance(.5) ? 'home' : 'away';
    game.carrier = pick(game[game.possession].players);
    game.ball.x = game.carrier.x; game.ball.y = game.carrier.y;
    renderOverlay();
    bindCanvas();
    addCommentary('Матч начался! ' + esc(cfg.home.club.name) + ' принимает ' + esc(cfg.away.club.name) + '.');
    requestAnimationFrame(loop);
    return game;
  }
  M.open = start;

  function cleanup() {
    const el = document.getElementById('match-overlay');
    if (el) el.remove();
    document.body.classList.remove('match-open');
    if (game && game.raf) cancelAnimationFrame(game.raf);
    game = null;
  }
  M.close = cleanup;

  function renderOverlay() {
    const cfg = game.cfg;
    const h = cfg.home.club, a = cfg.away.club;
    const hb = badge(h), ab = badge(a);
    const ov = document.createElement('div');
    ov.id = 'match-overlay';
    ov.className = 'match-overlay';
    ov.innerHTML = `
      <div class="match-shell">
        <header class="match-head">
          <div class="match-team home">
            <div class="match-crest">${hb}</div>
            <div><div class="match-team-name">${esc(h.name)}</div><div class="match-team-sub">${esc(h.leagueName || h.country || '')}</div></div>
          </div>
          <div class="match-scorebox">
            <div class="match-score"><span id="m-hs">0</span><i>:</i><span id="m-as">0</span></div>
            <div class="match-clock"><span id="m-min">0'</span><span id="m-speedlabel">x1</span></div>
            <div class="match-comp">${esc(cfg.competition || 'Матч')}${cfg.stage ? ' · ' + esc(cfg.stage) : ''}</div>
          </div>
          <div class="match-team away">
            <div class="match-crest">${ab}</div>
            <div><div class="match-team-name">${esc(a.name)}</div><div class="match-team-sub">${esc(a.leagueName || a.country || '')}</div></div>
          </div>
          <button class="match-close" onclick="FCL.MATCH.quit()" aria-label="Закрыть">×</button>
        </header>
        <div class="match-body">
          <div class="match-pitch-wrap">
            <canvas id="m-canvas"></canvas>
            <div class="match-flash" id="m-flash"></div>
            <div class="match-actions" id="m-actions"></div>
          </div>
          <aside class="match-side">
            <div class="match-side-tabs"><button class="active" data-tab="feed" onclick="FCL.MATCH.tab('feed')">Лента</button><button data-tab="stats" onclick="FCL.MATCH.tab('stats')">Статистика</button><button data-tab="line" onclick="FCL.MATCH.tab('line')">Составы</button></div>
            <div id="m-feed" class="match-feed"></div>
            <div id="m-stats" class="match-stats hidden"></div>
            <div id="m-lineups" class="match-lineups hidden"></div>
          </aside>
        </div>
        <footer class="match-foot">
          <div class="match-controls">
            <button class="mctl" onclick="FCL.MATCH.pauseToggle()" id="m-pause">⏸ Пауза</button>
            <button class="mctl speed ${game.speed===1?'active':''}" data-speed="1" onclick="FCL.MATCH.setSpeed(1)">x1</button>
            <button class="mctl speed ${game.speed===2?'active':''}" data-speed="2" onclick="FCL.MATCH.setSpeed(2)">x2</button>
            <button class="mctl speed ${game.speed===4?'active':''}" data-speed="4" onclick="FCL.MATCH.setSpeed(4)">x4</button>
            <button class="mctl sim" onclick="FCL.MATCH.simulateRest()">Симулировать</button>
            ${game.coachMode ? `<button class="mctl" onclick="FCL.MATCH.subMenu()">Замена</button>` : ''}
            <span class="match-hint" id="m-hint">${game.userSide ? (game.userOnPitch ? 'Вы на поле — принимайте решения' : 'Вы в запасе') : (game.coachMode ? 'Режим тренера' : 'Матч')}</span>
          </div>
          <div class="match-penalties hidden" id="m-pens"></div>
        </footer>
      </div>`;
    document.body.appendChild(ov);
    document.body.classList.add('match-open');
    renderFeed();
    renderStats();
    renderLineups();
    updateHUD();
  }

  function badge(club) {
    const src = club.badge ? 'assets/badges/' + club.badge : null;
    if (src) return `<img src="${src}" alt="${esc(club.name)}" onerror="this.style.display='none';this.parentNode.classList.add('fallback')"><span class="crest-fallback" style="--c1:${(club.colors&&club.colors[0])||'#2dd4bf'};--c2:${(club.colors&&club.colors[1])||'#0b1220'}">${esc((club.name||'').slice(0,2).toUpperCase())}</span>`;
    const c1 = (club.colors && club.colors[0]) || '#2dd4bf';
    const c2 = (club.colors && club.colors[1]) || '#0b1220';
    return `<span class="crest-fallback" style="--c1:${c1};--c2:${c2}">${esc((club.name || '').slice(0, 2).toUpperCase())}</span>`;
  }

  function bindCanvas() {
    const c = document.getElementById('m-canvas');
    if (!c) return;
    game.canvas = c;
    game.ctx = c.getContext('2d');
    const resize = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.max(300, r.width * dpr);
      c.height = Math.max(180, r.height * dpr);
      game.cw = c.width; game.ch = c.height;
      game.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      game.w = c.width / dpr; game.h = c.height / dpr;
      draw();
    };
    resize();
    window.addEventListener('resize', resize);
    game.resize = resize;
  }

  function loop(t) {
    if (!game) return;
    const dt = Math.min(100, t - game.lastTick);
    game.lastTick = t;
    if (!game.paused && !game.ended) {
      game.acc += dt * game.speed;
      const step = 1050; // ms per match minute at x1
      while (game.acc >= step && !game.paused && !game.ended) {
        game.acc -= step;
        minuteTick();
      }
    }
    updatePositions(dt);
    draw();
    game.raf = requestAnimationFrame(loop);
  }

  function updatePositions(dt) {
    if (!game) return;
    const attacking = game.possession;
    game.home.players.concat(game.away.players).forEach(p => {
      let bx = p.baseX, by = p.baseY;
      const teamAttacking = p.side === attacking;
      if (teamAttacking) bx += 6;
      else bx -= 4;
      // compactness around ball
      const dx = game.ball.x - 50, dy = game.ball.y - 50;
      bx += dx * (teamAttacking ? 0.22 : 0.12);
      by += dy * 0.12;
      // player role drift
      if (p.pos === 'GK') { bx = p.side === 'home' ? 5 : 95; by = 50 + clamp(dy * .25, -8, 8); }
      p.tx = clamp(bx, 3, 97); p.ty = clamp(by, 5, 95);
      p.x += (p.tx - p.x) * .055 * (1 + game.speed * .15);
      p.y += (p.ty - p.y) * .055 * (1 + game.speed * .15);
    });
    // carrier / ball
    if (game.carrier) {
      const c = game.carrier;
      game.ball.tx = c.x + (c.side === 'home' ? 1.2 : -1.2);
      game.ball.ty = c.y;
    }
    game.ball.x += (game.ball.tx - game.ball.x) * .22;
    game.ball.y += (game.ball.ty - game.ball.y) * .22;
  }

  /* ============================== pitch ============================== */
  function draw() {
    if (!game || !game.ctx) return;
    const ctx = game.ctx, w = game.w, h = game.h;
    ctx.clearRect(0, 0, w, h);
    // grass
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#0d3a2a'); grad.addColorStop(.5, '#0f4932'); grad.addColorStop(1, '#0b3326');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
    const stripes = 10;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.035)';
      ctx.fillRect(i * w / stripes, 0, w / stripes, h);
    }
    // subtle vignette
    const vg = ctx.createRadialGradient(w/2, h/2, h*.2, w/2, h/2, w*.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.36)');
    ctx.fillStyle = vg; ctx.fillRect(0,0,w,h);
    // lines
    const m = Math.min(w * .035, h * .05);
    const x0 = m, y0 = m, x1 = w - m, y1 = h - m;
    ctx.strokeStyle = 'rgba(255,255,255,.62)'; ctx.lineWidth = Math.max(1, h * .0035);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.beginPath(); ctx.moveTo(w/2, y0); ctx.lineTo(w/2, y1); ctx.stroke();
    ctx.beginPath(); ctx.arc(w/2, h/2, h * .13, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w/2, h/2, h * .012, 0, Math.PI*2); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill();
    // boxes
    const boxW = (x1-x0) * .155, boxH = (y1-y0) * .56;
    ctx.strokeRect(x0, h/2 - boxH/2, boxW, boxH);
    ctx.strokeRect(x1 - boxW, h/2 - boxH/2, boxW, boxH);
    const sixW = boxW * .36, sixH = boxH * .42;
    ctx.strokeRect(x0, h/2 - sixH/2, sixW, sixH);
    ctx.strokeRect(x1 - sixW, h/2 - sixH/2, sixW, sixH);
    // goals
    const goalH = h * .11;
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(x0 - 4, h/2 - goalH/2, 4, goalH);
    ctx.fillRect(x1, h/2 - goalH/2, 4, goalH);
    ctx.strokeStyle = 'rgba(255,255,255,.65)';
    ctx.strokeRect(x0 - 4, h/2 - goalH/2, 4, goalH);
    ctx.strokeRect(x1, h/2 - goalH/2, 4, goalH);
    // corner arcs
    [[x0,y0,0,Math.PI/2],[x1,y0,Math.PI/2,Math.PI],[x0,y1,-Math.PI/2,0],[x1,y1,Math.PI,Math.PI*1.5]].forEach(([cx,cy,a,b]) => { ctx.beginPath(); ctx.arc(cx,cy,h*.03,a,b); ctx.stroke(); });
    // players
    const all = game.home.players.concat(game.away.players);
    all.forEach(p => drawPlayer(ctx, p, w, h));
    // ball
    const bx = game.ball.x / 100 * w, by = game.ball.y / 100 * h;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(bx, by, Math.max(2.6, h * .012), 0, Math.PI*2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(bx, by, Math.max(2.6, h*.012), 0, Math.PI*2); ctx.stroke();
    // goal flash
    if (game.goalFlash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (game.goalFlash / 20) + ')';
      ctx.fillRect(0,0,w,h);
      game.goalFlash -= .7;
    }
  }

  function drawPlayer(ctx, p, w, h) {
    const x = p.x / 100 * w, y = p.y / 100 * h;
    const r = Math.max(5, h * .021);
    const isHome = p.side === 'home';
    const col = isHome ? (game.cfg.home.club.colors && game.cfg.home.club.colors[0] || '#2dd4bf') : (game.cfg.away.club.colors && game.cfg.away.club.colors[0] || '#4c8dff');
    const col2 = isHome ? (game.cfg.home.club.colors && game.cfg.home.club.colors[1] || '#0b1220') : (game.cfg.away.club.colors && game.cfg.away.club.colors[1] || '#0b1220');
    ctx.save();
    if (p.isUser) {
      ctx.shadowColor = '#f5c451'; ctx.shadowBlur = 16;
      ctx.strokeStyle = '#f5c451'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, y, r + 3.5, 0, Math.PI*2); ctx.stroke();
    }
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 2;
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.stroke();
    // number
    ctx.fillStyle = col2 || '#fff';
    ctx.font = '700 ' + Math.max(7, r * .95) + 'px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), x, y + .5);
    // name — surnames only, home below / away above to reduce collisions
    if (p.isUser || game.speed <= 1) {
      ctx.font = '600 ' + Math.max(6.5, r * .68) + 'px Inter, system-ui, sans-serif';
      ctx.fillStyle = p.isUser ? '#f5c451' : 'rgba(255,255,255,.78)';
      ctx.textAlign = 'center';
      const short = (p.ref && p.ref.last) ? p.ref.last : p.name;
      const nm = short.length > 12 ? short.slice(0, 11) + '…' : short;
      const ny = p.side === 'home' ? y + r + 8 : y - r - 5;
      ctx.fillText(nm, x, ny);
    }
    ctx.restore();
  }

  /* ============================== clock/events ============================== */
  function minuteTick() {
    if (!game || game.ended || game.paused) return;
    game.minute++;
    // possession accounting
    const att = game[game.possession];
    att.stats.possessionSeconds += 60;
    if (game.minute === 45 && !game.halftime) {
      game.halftime = true; game.paused = true;
      showHalftime();
      return;
    }
    if (game.minute >= 90 && !game.extra) {
      if (game.needWinner && game.home.score === game.away.score) {
        game.extra = true;
        addCommentary('⏱ Основное время завершено. Назначается дополнительное время — 2 тайма по 15 минут.');
        flash('Дополнительное время');
        updateHUD();
        return;
      }
      endMatch();
      return;
    }
    if (game.extra && game.minute >= 120) {
      endMatch();
      return;
    }
    // user sub on at 60
    if (game.minute === 60 && game.userSide && game.userBench && !game.userSubbed && chance(.72)) {
      substituteUser();
    }
    // chance to give the user a decision. The match pauses until the player chooses.
    if (game.userOnPitch && game.minute >= game.nextUserDecision && !game.userDecision) {
      const sideHasBall = game.possession === game.userSide;
      if (chance(.62)) {
        askUser(sideHasBall ? 'onball' : 'offball');
        return;
      }
      game.nextUserDecision = game.minute + 1;
    }
    simulatePhase();
    updateHUD();
  }

  function simulatePhase() {
    // one minute: 1-2 possession actions, with a rare final-third chance
    let actions = ri(1, 2);
    for (let i = 0; i < actions; i++) {
      if (!game || game.paused || game.ended) break;
      if (!game.carrier) game.carrier = pick(game[game.possession].players);
      const team = game[game.possession], opp = game[game.possession === 'home' ? 'away' : 'home'];
      const diff = sideStrength(team) - sideStrength(opp) + (game.tacticBoost[game.possession] || 0) - (game.tacticBoost[game.possession === 'home' ? 'away' : 'home'] || 0);
      // random foul / card
      if (chance(.045)) {
        opp.stats.fouls++;
        team.stats.corners += chance(.18) ? 1 : 0;
        if (chance(.08)) { opp.stats.yellow++; addCommentary('🟨 Жёлтая карточка: ' + esc(pick(opp.players).name) + '.'); }
        if (chance(.012)) { opp.stats.red++; addCommentary('🟥 Красная карточка! ' + esc(pick(opp.players).name) + ' покидает поле.'); }
        game.possession = game.possession === 'home' ? 'away' : 'home';
        game.zone = 50;
        game.carrier = pick(game[game.possession].players);
        continue;
      }
      // shot zone — one real chance every few minutes, not every attack
      if (game.zone > 78 && chance(.17 + clamp((sideStrength(team) - sideStrength(opp)) / 220, -.05, .08))) {
        aiShot(team, opp);
        return;
      }
      if (chance(.72 - diff * .004)) {
        // successful pass/dribble
        team.stats.passes++;
        if (chance(.72 + (diff > 0 ? .05 : 0))) team.stats.passesOk++;
        game.zone = clamp(game.zone + ri(6, 20), 10, 92);
        game.carrier = pick(team.players.filter(p => p.pos !== 'GK')) || team.players[0];
      } else {
        // turnover
        game.possession = game.possession === 'home' ? 'away' : 'home';
        game.zone = clamp(100 - game.zone, 15, 85);
        game.carrier = pick(game[game.possession].players);
        opp.stats.tackles++;
      }
    }
    if (game.possession === 'home') game.home.stats.possessionSeconds += 0;
    updateBall();
  }

  function updateBall() {
    if (!game || !game.carrier) return;
    game.ball.tx = game.carrier.x; game.ball.ty = game.carrier.y;
  }

  function aiShot(team, opp) {
    const attacker = pick(team.players.filter(p => ['ST','LW','RW','CAM'].includes(p.pos)) || team.players);
    const def = opp.players.find(p => p.pos === 'GK');
    const strength = sideStrength(team) - sideStrength(opp);
    const xg = clamp(.055 + game.zone / 650 + strength / 500 + (attacker.ovr - 70) / 420, .02, .30);
    team.stats.shots++;
    team.stats.xg = round(team.stats.xg + xg, 2);
    attacker.stats.shots++;
    if (chance(.58)) team.stats.onTarget++;
    addCommentary('🎯 ' + esc(team.club.name) + ' угрожает воротам: ' + esc(attacker.name) + ' наносит удар.');
    if (chance(xg * 1.25)) {
      // goal
      let assist = chance(.55) ? pick(team.players.filter(p => p !== attacker && p.pos !== 'GK')) : null;
      if (game.assistCandidate && game.assistCandidate.side === team.side && game.minute - (game.assistMinute || 0) <= 2) assist = game.assistCandidate;
      game.assistCandidate = null;
      scoreGoal(team, attacker, assist);
    } else if (chance(.55)) {
      if (def) { def.stats.saves++; team.stats.saves += 0; opp.stats.saves++; }
      addCommentary('🧤 ' + esc(def ? def.name : 'Вратарь') + ' спасает команду после удара.');
      game.possession = game.possession === 'home' ? 'away' : 'home';
      game.zone = 50;
      game.carrier = pick(game[game.possession].players);
    } else {
      team.stats.corners += chance(.45) ? 1 : 0;
      game.possession = game.possession === 'home' ? 'away' : 'home';
      game.zone = 50;
      game.carrier = pick(game[game.possession].players);
    }
    updateHUD();
  }

  function scoreGoal(team, scorer, assist) {
    team.score++;
    scorer.stats.goals++;
    if (assist) assist.stats.assists++;
    game.goalFlash = 18;
    addCommentary('⚽ <b>ГОЛ!</b> ' + esc(scorer.name) + ' (' + esc(team.club.name) + ') — ' + game.home.score + ':' + game.away.score + (assist ? '. Ассист: ' + esc(assist.name) : '') + '.');
    game.events.push({ minute: game.minute, type: 'goal', team: team.side, player: scorer.name, assist: assist ? assist.name : null, score: game.home.score + ':' + game.away.score });
    flash('⚽ ' + esc(scorer.name) + ' забивает!');
    game.possession = team.side === 'home' ? 'away' : 'home';
    game.zone = 50;
    game.carrier = pick(game[game.possession].players);
    updateHUD();
    renderStats();
    renderFeed();
  }

  /* ============================== user decisions ============================== */
  const ACTIONS_ON = [
    { id: 'pass', label: 'Пас', icon: '↔️', hint: 'Надёжная передача партнёру' },
    { id: 'through', label: 'В свободную зону', icon: '📡', hint: 'Разрезающая передача' },
    { id: 'dribble', label: 'Обводка', icon: '🕺', hint: 'Идти в обыгрыш' },
    { id: 'cross', label: 'Навес', icon: '🎯', hint: 'Подача в штрафную' },
    { id: 'shoot', label: 'Удар', icon: '💥', hint: 'Пробить по воротам' },
    { id: 'hold', label: 'Придержать', icon: '🧊', hint: 'Сохранить мяч' }
  ];
  const ACTIONS_OFF = [
    { id: 'request', label: 'Запросить пас', icon: '🙋', hint: 'Показать партнёру, что вы открыты' },
    { id: 'press', label: 'Прессинговать', icon: '🔥', hint: 'Давление на соперника' },
    { id: 'drop', label: 'Вернуться в оборону', icon: '🛡️', hint: 'Помочь защите' }
  ];
  const ACTIONS_GK = [
    { id: 'gkShort', label: 'Короткий пас', icon: '↔️', hint: 'Начать атаку через защиту' },
    { id: 'gkLong', label: 'Длинный вынос', icon: '🚀', hint: 'Перевести игру на чужую половину' },
    { id: 'gkClaim', label: 'Забрать мяч', icon: '🧤', hint: 'Сыграть надёжно' }
  ];

  function askUser(kind) {
    game.paused = true;
    game.userDecision = kind;
    let actions = ACTIONS_OFF;
    let title = 'Ваше решение';
    if (kind === 'onball') {
      if (game.userObj && game.userObj.pos === 'GK') { actions = ACTIONS_GK; title = 'Мяч у вас в руках'; }
      else { actions = ACTIONS_ON; title = 'Мяч у вас'; }
      // give ball to user
      if (game.userObj) { game.possession = game.userSide; game.carrier = game.userObj; updateBall(); }
    } else {
      actions = ACTIONS_OFF; title = 'Без мяча';
      addCommentary('Игра остановлена для вашего решения. ' + (game.userSide === 'home' ? game.cfg.home.club.name : game.cfg.away.club.name) + ' владеет мячом.');
    }
    renderActions(title, actions);
    updateHUD();
  }

  function renderActions(title, actions) {
    const el = document.getElementById('m-actions');
    if (!el) return;
    el.innerHTML = `<div class="ma-title">${esc(title)} <small>${game.minute}'</small></div><div class="ma-grid">${actions.map(a => `<button class="ma-btn" onclick="FCL.MATCH.act('${a.id}')"><span>${a.icon}</span><b>${esc(a.label)}</b><i>${esc(a.hint)}</i></button>`).join('')}</div>`;
    el.classList.add('show');
  }
  function hideActions() { const el = document.getElementById('m-actions'); if (el) { el.classList.remove('show'); el.innerHTML = ''; } }
  M.act = function (id) { resolveUserAction(id); };

  function resolveUserAction(id) {
    if (!game || !game.userDecision) return;
    const kind = game.userDecision;
    const u = game.userObj;
    const userTeam = game[game.userSide], oppTeam = game[game.userSide === 'home' ? 'away' : 'home'];
    hideActions();
    game.paused = false; game.userDecision = null;
    game.nextUserDecision = game.minute + ri(3, 7);
    game.userSubbed = game.userSubbed;
    if (!u) return;
    const attrs = u.attrs || {};
    const gk = u.gk || {};
    const diff = (u.ovr - 70) / 100;
    // off-ball
    if (kind === 'offball') {
      if (id === 'request') {
        if (chance(.62 + diff)) {
          game.possession = game.userSide; game.carrier = u;
          addCommentary('🙋 ' + esc(u.name) + ' открывается и получает мяч.');
          flash('Пас вам!');
          setTimeout(() => { if (game && !game.ended) askUser('onball'); }, 420);
        } else {
          addCommentary('Партнёр не заметил вашего рывка. Позиция потеряна.');
          game.possession = game.userSide === 'home' ? 'away' : 'home';
          game.carrier = pick(oppTeam.players);
        }
      } else if (id === 'press') {
        game.flags.press = true;
        oppTeam.stats.fouls += chance(.2) ? 1 : 0;
        if (chance(.44 + diff)) {
          game.possession = game.userSide; game.carrier = u;
          addCommentary('🔥 Вы удачно прессингуете и отбираете мяч!');
          setTimeout(() => { if (game && !game.ended) askUser('onball'); }, 420);
        } else {
          addCommentary('Прессинг не дал результата, соперник сохранил мяч.');
        }
      } else if (id === 'drop') {
        game.flags.drop = true;
        addCommentary('🛡️ Вы возвращаетесь в оборону и помогаете команде.');
        if (chance(.35)) { oppTeam.stats.shots = Math.max(0, oppTeam.stats.shots - 1); }
      }
      updateHUD(); saveMatchState();
      return;
    }
    // GK
    if (kind === 'onball' && u.pos === 'GK') {
      if (id === 'gkShort') {
        const ok = chance(.8 + (gk.gkDistribution || 60) / 500);
        if (ok) { game.zone = 38; game.carrier = pick(userTeam.players.filter(p => p.pos !== 'GK')); addCommentary('🧤 Короткий пас вратаря точен. Команда начинает атаку.'); }
        else { game.possession = game.userSide === 'home' ? 'away' : 'home'; game.zone = 60; game.carrier = pick(oppTeam.players); addCommentary('Ошибка вратаря! Соперник перехватывает.'); }
      } else if (id === 'gkLong') {
        game.zone = 72; game.carrier = pick(userTeam.players.filter(p => p.pos !== 'GK')); addCommentary('🚀 Длинный вынос вратаря переводит игру вперёд.');
      } else {
        game.zone = 40; game.carrier = pick(userTeam.players.filter(p => p.pos !== 'GK')); addCommentary('🧤 Вратарь спокойно забирает мяч и начинает атаку.');
      }
      updateHUD(); saveMatchState(); return;
    }
    // on-ball
    if (id === 'pass' || id === 'through' || id === 'cross') {
      const passAttr = id === 'through' ? (attrs.longPass || 65) : id === 'cross' ? (attrs.crossing || 65) : (attrs.shortPass || 65);
      userTeam.stats.passes++; u.stats.passes++;
      const success = chance(clamp(.58 + (passAttr - 60) / 120 + diff, .3, .95));
      if (success) {
        userTeam.stats.passesOk++; u.stats.passesOk++;
        if (id === 'through') { game.zone = clamp(game.zone + ri(18, 34), 30, 94); addCommentary('📡 Отличная разрезающая передача от ' + esc(u.name) + '!'); }
        else if (id === 'cross') { game.zone = clamp(game.zone + ri(14, 26), 40, 94); addCommentary('🎯 Навес ' + esc(u.name) + ' в штрафную.'); }
        else { game.zone = clamp(game.zone + ri(8, 18), 20, 90); addCommentary('↔️ ' + esc(u.name) + ' отдаёт точный пас.'); }
        game.lastUserPass = { minute: game.minute, type: id };
        game.assistCandidate = u; game.assistMinute = game.minute;
        const target = pick(userTeam.players.filter(p => p !== u && p.pos !== 'GK')) || u;
        game.carrier = target;
        if (id === 'cross' && chance(.28)) {
          setTimeout(() => { if (game && !game.ended) aiShot(userTeam, oppTeam); }, 600);
        }
        if (id === 'through' && chance(.18)) {
          setTimeout(() => { if (game && !game.ended) aiShot(userTeam, oppTeam); }, 650);
        }
      } else {
        game.possession = game.userSide === 'home' ? 'away' : 'home'; game.carrier = pick(oppTeam.players); game.zone = 55;
        addCommentary('Передача ' + esc(u.name) + ' не прошла. Соперник перехватывает.');
        oppTeam.stats.interceptions++;
      }
    } else if (id === 'dribble') {
      userTeam.stats.dribbles++; u.stats.dribbles = (u.stats.dribbles || 0) + 1;
      const ok = chance(clamp(.42 + (attrs.dribbling - 60) / 130 + diff, .2, .88));
      if (ok) {
        userTeam.stats.dribblesOk++; game.zone = clamp(game.zone + ri(12, 26), 20, 94);
        addCommentary('🕺 ' + esc(u.name) + ' обыгрывает соперника и продвигается вперёд!');
        if (game.zone > 70) {
          game.carrier = u;
          setTimeout(() => { if (game && !game.ended && game.zone > 65) aiShot(userTeam, oppTeam); }, 600);
        }
      } else {
        game.possession = game.userSide === 'home' ? 'away' : 'home'; game.carrier = pick(oppTeam.players); game.zone = 48;
        oppTeam.stats.tackles++;
        addCommentary('Соперник читает обводку и забирает мяч.');
      }
    } else if (id === 'shoot') {
      userShot(u, userTeam, oppTeam);
    } else if (id === 'hold') {
      game.zone = clamp(game.zone + 3, 10, 90); game.carrier = u;
      addCommentary('🧊 ' + esc(u.name) + ' сохраняет мяч под давлением.');
    }
    updateHUD(); saveMatchState();
  }

  function userShot(u, team, opp) {
    const attrs = u.attrs || {};
    const gk = opp.players.find(p => p.pos === 'GK');
    const xg = clamp(.10 + game.zone / 380 + ((attrs.finishing || 65) - 60) / 260 + (u.ovr - 70) / 320, .04, .52);
    team.stats.shots++; team.stats.xg = round(team.stats.xg + xg, 2); u.stats.shots++;
    const onTarget = chance(.55 + ((attrs.finishing || 65) - 60) / 300);
    if (onTarget) team.stats.onTarget++;
    addCommentary('💥 ' + esc(u.name) + ' бьёт по воротам!');
    if (onTarget && chance(xg * 1.35)) {
      const assist = game.lastUserPass && game.minute - game.lastUserPass.minute <= 2 ? null : null;
      scoreGoal(team, u, assist);
    } else if (onTarget) {
      if (gk) { gk.stats.saves++; opp.stats.saves++; }
      addCommentary('🧤 ' + esc(gk ? gk.name : 'Вратарь') + ' отражает удар ' + esc(u.name) + '.');
      game.possession = team.side === 'home' ? 'away' : 'home'; game.zone = 50; game.carrier = pick(game[game.possession].players);
    } else {
      team.stats.offTarget = (team.stats.offTarget || 0) + 1;
      addCommentary('Удар ' + esc(u.name) + ' проходит мимо цели.');
      game.possession = team.side === 'home' ? 'away' : 'home'; game.zone = 50; game.carrier = pick(game[game.possession].players);
    }
  }

  function substituteUser() {
    const team = game[game.userSide];
    const benchUser = game.cfg[game.userSide].bench.find(p => game.userPlayer && p.id === game.userPlayer.id);
    if (!benchUser) return;
    const onPitch = team.players.filter(p => !p.isUser);
    const weakest = onPitch.sort((a,b) => (a.ovr + a.ref.form * 1.2) - (b.ovr + b.ref.form * 1.2))[0];
    if (!weakest) return;
    const slot = team.players.findIndex(p => p === weakest);
    const obj = {
      ref: benchUser, side: game.userSide, idx: slot, x: 50, y: 50, tx: 50, ty: 50, baseX: weakest.baseX, baseY: weakest.baseY,
      number: benchUser.number || 10, name: benchUser.name, pos: benchUser.pos, isUser: true, ovr: benchUser.ovr, attrs: benchUser.attrs, gk: benchUser.gk,
      stats: { goals:0, assists:0, shots:0, passes:0, passesOk:0, tackles:0, saves:0, cards:0, rating:6.0 }, minutes: 0
    };
    team.players[slot] = obj;
    game.userObj = obj; game.userOnPitch = true; game.userBench = false; game.userSubbed = true;
    addCommentary('🔄 Замена: ' + esc(benchUser.name) + ' выходит на поле вместо ' + esc(weakest.name) + '.');
    flash('Вы вышли на поле!');
    setTimeout(() => { if (game && !game.ended) askUser('onball'); }, 700);
  }

  /* ============================== tabs/HUD ============================== */
  M.tab = function (tab) {
    document.querySelectorAll('.match-side-tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['feed','stats','line'].forEach(t => {
      const el = document.getElementById('m-' + (t === 'stats' ? 'stats' : t === 'line' ? 'lineups' : 'feed'));
      if (el) el.classList.toggle('hidden', t !== tab);
    });
  };

  function renderFeed() {
    const el = document.getElementById('m-feed');
    if (!el) return;
    el.innerHTML = game.commentary.slice(-26).reverse().map(c => `<div class="mf-item"><span>${c.min}'</span><p>${c.text}</p></div>`).join('');
  }
  function renderStats() {
    const el = document.getElementById('m-stats');
    if (!el) return;
    const hs = game.home.stats, as = game.away.stats;
    const total = Math.max(1, hs.possessionSeconds + as.possessionSeconds);
    const hp = Math.round(hs.possessionSeconds / total * 100);
    const stat = (label, a, b, suffix) => `<div class="ms-row"><b>${a}${suffix||''}</b><span>${label}</span><b>${b}${suffix||''}</b></div>`;
    el.innerHTML = `
      <div class="ms-poss"><div class="ms-bar"><i style="width:${hp}%"></i></div><div class="ms-poss-label"><b>${hp}%</b><span>Владение</span><b>${100-hp}%</b></div></div>
      ${stat('Удары', hs.shots, as.shots)}
      ${stat('В створ', hs.onTarget, as.onTarget)}
      ${stat('xG', hs.xg.toFixed(2), as.xg.toFixed(2))}
      ${stat('Передачи', hs.passes, as.passes)}
      ${stat('Точные', hs.passesOk, as.passesOk)}
      ${stat('Обводки', hs.dribbles, as.dribbles)}
      ${stat('Отборы', hs.tackles, as.tackles)}
      ${stat('Фолы', hs.fouls, as.fouls)}
      ${stat('Угловые', hs.corners, as.corners)}
      ${stat('Офсайды', hs.offsides, as.offsides)}
      ${stat('Сейвы', hs.saves, as.saves)}
      <div class="ms-cards"><span>🟨 ${hs.yellow} — ${as.yellow}</span><span>🟥 ${hs.red} — ${as.red}</span></div>`;
  }
  function renderLineups() {
    const el = document.getElementById('m-lineups');
    if (!el) return;
    const side = (team) => `<div class="ml-side"><h5>${esc(team.club.name)}</h5>${team.players.map(p => `<div class="ml-row ${p.isUser ? 'me' : ''}"><span>${p.number}</span><b>${esc(p.name)}</b><i>${p.pos}</i><em>${p.ovr}</em></div>`).join('')}</div>`;
    el.innerHTML = `<div class="ml-grid">${side(game.home)}${side(game.away)}</div>`;
  }
  function updateHUD() {
    if (!game) return;
    const hs = document.getElementById('m-hs'), as = document.getElementById('m-as'), mi = document.getElementById('m-min');
    if (hs) hs.textContent = game.home.score;
    if (as) as.textContent = game.away.score;
    if (mi) mi.textContent = game.minute + "'";
    const sl = document.getElementById('m-speedlabel'); if (sl) sl.textContent = 'x' + game.speed;
    const hint = document.getElementById('m-hint');
    if (hint) hint.textContent = game.userSide ? (game.userOnPitch ? (game.userDecision ? 'Ваше решение' : 'Вы на поле') : 'Вы в запасе') : (game.coachMode ? 'Режим тренера' : 'Матч');
    const pause = document.getElementById('m-pause');
    if (pause) pause.textContent = game.paused ? '▶ Продолжить' : '⏸ Пауза';
    renderStats();
  }
  function addCommentary(text) {
    if (!game) return;
    game.commentary.push({ min: game.minute, text });
    if (game.commentary.length > 80) game.commentary.shift();
    renderFeed();
  }
  function flash(text) {
    const el = document.getElementById('m-flash');
    if (!el) return;
    el.innerHTML = text; el.classList.add('show');
    setTimeout(() => { if (el) el.classList.remove('show'); }, 1800);
  }

  M.subMenu = function () {
    if (!game || !game.coachMode) return;
    game.paused = true;
    const side = game.coachSide || 'home';
    const team = game[side];
    const el = document.getElementById('m-actions');
    if (!el) return;
    el.innerHTML = `<div class="ma-title">Замена <small>${game.minute}'</small></div><div class="ma-grid">${(team.bench || []).slice(0,6).map(p=>`<button class="ma-btn" onclick="FCL.MATCH.substitute('${p.id}')"><span>${p.number||'—'}</span><b>${esc(p.name)}</b><i>${p.pos} · OVR ${p.ovr}</i></button>`).join('') || '<div class="empty" style="padding:8px">Запасные закончились</div>'}</div>`;
    el.classList.add('show');
  };
  M.substitute = function (playerId) {
    if (!game || !game.coachMode) return;
    const side = game.coachSide || 'home';
    const team = game[side];
    const idx = (team.bench || []).findIndex(p => p.id === playerId);
    if (idx < 0) return;
    const incoming = team.bench[idx];
    const weakest = team.players.filter(p => p.pos !== 'GK').sort((a,b) => (a.ovr + a.ref.form*1.2) - (b.ovr + b.ref.form*1.2))[0];
    if (!weakest) return;
    const slot = team.players.findIndex(p => p === weakest);
    const obj = {
      ref: incoming, side, idx: slot, x: weakest.x, y: weakest.y, tx: weakest.x, ty: weakest.y, baseX: weakest.baseX, baseY: weakest.baseY,
      number: incoming.number || 15, name: incoming.name, pos: incoming.pos, isUser: false, ovr: incoming.ovr, attrs: incoming.attrs || {}, gk: incoming.gk || {},
      stats: { goals:0, assists:0, shots:0, passes:0, passesOk:0, tackles:0, saves:0, cards:0, rating:6.0 }, minutes: 0
    };
    team.players[slot] = obj;
    team.bench.splice(idx, 1);
    team.bench.push(weakest.ref);
    addCommentary('🔄 Замена: ' + esc(incoming.name) + ' выходит вместо ' + esc(weakest.name) + '.');
    hideActions(); game.paused = false; game.lastTick = performance.now();
    renderLineups(); updateHUD();
  };

  M.pauseToggle = function () {
    if (!game || game.ended) return;
    game.paused = !game.paused;
    if (!game.paused) { game.lastTick = performance.now(); if (game.userDecision) { game.userDecision = null; hideActions(); } }
    updateHUD();
  };
  M.setSpeed = function (s) {
    if (!game) return;
    game.speed = [1,2,4].includes(Number(s)) ? Number(s) : 1;
    document.querySelectorAll('.mctl.speed').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === game.speed));
    updateHUD();
  };
  M.quit = function () {
    if (!game) return;
    if (!game.ended && !confirm('Выйти из матча? Результат не будет засчитан.')) return;
    cleanup();
  };
  M.simulateRest = function () {
    if (!game || game.ended) return;
    while ((game.minute < 90 || (game.extra && game.minute < 120)) && !game.ended) {
      game.paused = false; game.userDecision = null; hideActions();
      minuteTick();
    }
    if (!game.ended) endMatch();
  };

  function saveMatchState() { /* reserved for future persistence */ }

  /* ============================== halftime/fulltime ============================== */
  function showHalftime() {
    const el = document.getElementById('m-actions');
    if (!el) return;
    const coach = game.coachMode;
    el.innerHTML = `<div class="ma-halftime"><div class="ma-title">Перерыв <small>45'</small></div><div class="ht-score">${esc(game.cfg.home.club.name)} <b>${game.home.score} : ${game.away.score}</b> ${esc(game.cfg.away.club.name)}</div><p>${game.userSide ? (game.userOnPitch ? 'Вы на поле. Второй тайм — ваша возможность изменить игру.' : 'Вы пока в запасе. Тренер может выпустить вас во втором тайме.') : 'Матч продолжается.'}</p><div class="ht-actions">${coach ? `<button class="btn primary" onclick="FCL.MATCH.tactic('attack')">Атаковать</button><button class="btn ghost" onclick="FCL.MATCH.tactic('defend')">Обороняться</button>` : ''}<button class="btn primary" onclick="FCL.MATCH.startSecond()">Начать второй тайм</button></div></div>`;
    el.classList.add('show');
  }
  M.startSecond = function () {
    if (!game) return;
    hideActions(); game.paused = false; game.minute = 45; game.lastTick = performance.now();
    addCommentary('Второй тайм начался.');
    updateHUD();
  };
  M.tactic = function (kind) {
    if (!game || !game.coachMode) return;
    const side = 'home';
    if (kind === 'attack') { game.tacticBoost.home = 2.5; game.tacticBoost.away = -1; addCommentary('Тренер: команда идёт вперёд.'); }
    else { game.tacticBoost.home = -1; game.tacticBoost.away = 1.5; addCommentary('Тренер: команда садится в оборону.'); }
    M.startSecond();
  };

  function endMatch() {
    if (!game || game.ended) return;
    game.ended = true; game.paused = true;
    // penalties for knockout draws
    if (game.needWinner && game.home.score === game.away.score && !game.penalties) {
      let h = 0, a = 0;
      for (let i = 0; i < 10; i++) {
        if (i % 2 === 0) { if (chance(.74)) h++; } else { if (chance(.74)) a++; }
        if (i >= 5 && h !== a) break;
      }
      while (h === a) { if (chance(.7)) h++; if (chance(.7)) a++; }
      game.penalties = h + ':' + a;
      game.penaltyWinner = h > a ? game.cfg.fixture.homeId : game.cfg.fixture.awayId;
      addCommentary('Серия пенальти: ' + game.penalties + '. Победитель — ' + (h > a ? game.cfg.home.club.name : game.cfg.away.club.name) + '.');
    }
    // ratings and user stats
    const ratings = {};
    const all = game.home.players.concat(game.away.players);
    all.forEach(p => {
      let r = 6.0;
      r += p.stats.goals * 1.15 + p.stats.assists * .65 + p.stats.saves * .06;
      if (p.ref && p.ref.ovr) r += (p.ref.ovr - 70) * .006;
      const teamScore = p.side === 'home' ? game.home.score : game.away.score;
      const oppScore = p.side === 'home' ? game.away.score : game.home.score;
      r += teamScore > oppScore ? .25 : teamScore < oppScore ? -.2 : 0;
      if (p.pos === 'GK' && oppScore === 0) r += .4;
      r = clamp(round(r, 1), 4.2, 9.9);
      ratings[p.ref ? p.ref.id : p.name] = r; p.stats.rating = r;
    });
    // user
    let user = { minutes: 0, starts: 0, goals: 0, assists: 0, shots: 0, shotsOn: 0, passes: 0, passesOk: 0, dribbles: 0, dribblesOk: 0, tackles: 0, interceptions: 0, cardsY: 0, cardsR: 0, rating: 0, motm: false, xg: 0, chances: 0, saves: 0, conceded: 0, cleanSheet: false, penalties: 0 };
    let motm = null;
    const sortedRatings = Object.keys(ratings).sort((a,b) => ratings[b] - ratings[a]);
    if (sortedRatings[0]) motm = sortedRatings[0];
    const userObj = game.userObj || game[game.userSide || 'home'].players.find(p => p.isUser);
    if (userObj) {
      const endMin = game.extra ? 120 : 90;
      user.minutes = game.userStarts ? endMin : Math.max(0, endMin - 60);
      user.starts = game.userStarts ? 1 : 0;
      user.goals = userObj.stats.goals; user.assists = userObj.stats.assists; user.shots = userObj.stats.shots;
      user.shotsOn = Math.min(userObj.stats.shots, userObj.stats.goals + ri(0, 2));
      user.passes = userObj.stats.passes; user.passesOk = userObj.stats.passesOk;
      user.dribbles = userObj.stats.dribbles || 0; user.dribblesOk = userObj.stats.dribbles || 0;
      user.tackles = userObj.stats.tackles || 0; user.interceptions = 0;
      user.rating = ratings[game.userPlayer.id] || userObj.stats.rating;
      user.motm = motm === game.userPlayer.id;
      user.xg = round((user.shots || 0) * .12, 2);
      user.chances = user.assists || 0;
      if (userObj.pos === 'GK') { user.saves = userObj.stats.saves; user.conceded = game[game.userSide === 'home' ? 'away' : 'home'].score; user.cleanSheet = user.conceded === 0; }
    }
    const userIsHome = game.userSide === 'home';
    const result = {
      homeScore: game.home.score, awayScore: game.away.score,
      stats: { home: game.home.stats, away: game.away.stats },
      events: game.events, ratings, motm,
      user, penalties: game.penalties, penaltyWinner: game.penaltyWinner,
      simulated: false, matchMinute: game.minute
    };
    renderSummary(result);
  }

  function renderSummary(result) {
    const el = document.getElementById('m-actions');
    if (!el) return;
    const h = game.cfg.home.club, a = game.cfg.away.club;
    const userRating = result.user && result.user.rating ? result.user.rating.toFixed(1) : '—';
    el.innerHTML = `<div class="ma-summary">
      <div class="ma-title">Матч завершён <small>${game.extra ? 120 : 90}'</small></div>
      <div class="summary-score"><span>${esc(h.name)}</span><b>${result.homeScore} : ${result.awayScore}</b><span>${esc(a.name)}</span></div>
      ${result.penalties ? `<div class="summary-pens">Пенальти: ${result.penalties}</div>` : ''}
      <div class="summary-grid">
        <div><small>Ваша оценка</small><b class="sum-rating">${userRating}</b></div>
        <div><small>Минуты</small><b>${result.user.minutes || 0}'</b></div>
        <div><small>Голы</small><b>${result.user.goals || 0}</b></div>
        <div><small>Ассисты</small><b>${result.user.assists || 0}</b></div>
        <div><small>Удары</small><b>${result.user.shots || 0}</b></div>
        <div><small>Точность пасов</small><b>${result.user.passes ? Math.round(result.user.passesOk / result.user.passes * 100) + '%' : '—'}</b></div>
      </div>
      <div class="summary-top">${(() => {
        const all = game.home.players.concat(game.away.players);
        const top = all.map(p => ({ p, r: (result.ratings && result.ratings[p.ref ? p.ref.id : p.name]) || p.stats.rating || 6 })).sort((a,b) => b.r - a.r).slice(0,3);
        return top.map(x => `<div><span>${esc(x.p.name)}</span><b>${Number(x.r).toFixed(1)}</b></div>`).join('');
      })()}</div>
      <div class="summary-actions"><button class="btn primary wide" onclick="FCL.MATCH.finish()">Продолжить карьеру</button></div>
    </div>`;
    el.classList.add('show');
    document.getElementById('m-flash').classList.remove('show');
    addCommentary('Матч завершён. ' + result.homeScore + ':' + result.awayScore + '.');
  }

  M.finish = function () {
    if (!game) return;
    const cfg = game.cfg;
    const result = {
      homeScore: game.home.score, awayScore: game.away.score,
      stats: { home: game.home.stats, away: game.away.stats },
      events: game.events, ratings: {}, motm: null, user: null,
      penalties: game.penalties, penaltyWinner: game.penaltyWinner, simulated: false
    };
    // recompute result from last end state (endMatch stores summary; rebuild user from userObj)
    const userObj = game.userObj;
    result.user = {
      minutes: userObj ? (game.userStarts ? (game.extra ? 120 : 90) : game.userSubbed ? (game.extra ? 60 : 30) : 0) : 0,
      starts: game.userStarts ? 1 : 0,
      goals: userObj ? userObj.stats.goals : 0,
      assists: userObj ? userObj.stats.assists : 0,
      shots: userObj ? userObj.stats.shots : 0,
      shotsOn: userObj ? Math.min(userObj.stats.shots, userObj.stats.goals + 1) : 0,
      passes: userObj ? userObj.stats.passes : 0,
      passesOk: userObj ? userObj.stats.passesOk : 0,
      dribbles: userObj ? (userObj.stats.dribbles || 0) : 0,
      dribblesOk: userObj ? (userObj.stats.dribbles || 0) : 0,
      tackles: userObj ? (userObj.stats.tackles || 0) : 0,
      interceptions: 0, cardsY: 0, cardsR: 0,
      rating: userObj ? userObj.stats.rating : 0, motm: false, xg: 0, chances: 0,
      saves: userObj ? userObj.stats.saves : 0, conceded: 0, cleanSheet: false, penalties: 0
    };
    const ratings = {};
    game.home.players.concat(game.away.players).forEach(p => ratings[p.ref ? p.ref.id : p.name] = p.stats.rating);
    result.ratings = ratings;
    const best = Object.keys(ratings).sort((a,b) => ratings[b] - ratings[a])[0];
    result.motm = best;
    if (userObj) result.user.motm = best === game.userPlayer.id;
    const cb = game.onEnd;
    cleanup();
    if (cb) cb(result);
  };

  M._state = () => game;
})();

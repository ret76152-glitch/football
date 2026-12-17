/* FOOTBALL CAREER SIMULATOR — THE LEGEND
   Bootstrap, career creation wizard, saves, continue loop, match launch, retirement and coach.
*/
(function () {
  'use strict';
  const D = FCL.DATA;
  const E = FCL.ENGINE;
  const UI = window.UI;
  const App = window.App = {};
  const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  window.S = function () { return E.S; };
  window.E = E;
  window.D = D;
  window.addEventListener('error', function (e) {
    try {
      let box = document.getElementById('js-error');
      if (!box) { box = document.createElement('pre'); box.id = 'js-error'; box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:9999;max-width:90vw;max-height:40vh;overflow:auto;background:#2a0b12;color:#ffb3bd;border:1px solid #ff6473;border-radius:10px;padding:12px;font:11px/1.5 monospace;white-space:pre-wrap'; document.body.appendChild(box); }
      box.textContent = 'JS ERROR: ' + (e.message || e.error) + '\n' + (e.filename || '') + ':' + (e.lineno || '');
    } catch (_) {}
  });

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const seasonLabel = (y) => E.u.seasonLabel(y);

  /* ============================== INIT ============================== */
  App._audio = null;
  App.beep = function () {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!App._audio) App._audio = new Ctx();
      const ctx = App._audio;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = 620;
      g.gain.value = .018;
      o.connect(g); g.connect(ctx.destination);
      const t = ctx.currentTime;
      g.gain.setValueAtTime(.018, t);
      g.gain.exponentialRampToValueAtTime(.0001, t + .045);
      o.start(t); o.stop(t + .05);
    } catch (_) {}
  };

  App.init = function () {
    try {
      const hero = $('hero-avatar');
      if (hero) hero.innerHTML = UI.avatar({ id:'hero', name:'Legend', number:10, pos:'CAM', appearance:{skin:2,hair:'short',hairColor:0} });
      document.addEventListener('pointerdown', function () {
        try {
          const s = E.S;
          if (s && s.settings && s.settings.sound) App.beep();
        } catch (_) {}
      });
      App.renderStartSaves();
      $('start-screen').classList.remove('hidden');
      $('create-screen').classList.add('hidden');
      $('app').classList.add('hidden');
      if (location.hash === '#create') setTimeout(() => App.beginCreate(), 80);
      if (location.hash === '#create2') setTimeout(() => { App.beginCreate(); Create.step = 2; Create.render(); }, 80);
      if (location.hash === '#create3') setTimeout(() => { App.beginCreate(); Create.step = 3; Create.render(); }, 80);
      if (location.hash === '#auto') setTimeout(() => { Create.reset(); App.startNewCareer(Create.data); }, 80);
      if (location.hash === '#automatch') setTimeout(() => { Create.reset(); App.startNewCareer(Create.data); setTimeout(() => App.debugAdvance(), 500); }, 80);
    } catch (err) {
      console.error(err);
      document.body.innerHTML = '<pre style="color:#fff;padding:30px;white-space:pre-wrap">Ошибка запуска: ' + esc(err.message) + '</pre>';
    }
  };

  App.renderStartSaves = function () {
    const root = $('start-saves'); if (!root) return;
    const saves = E.listSaves();
    if (!saves.length) {
      root.innerHTML = `<div class="save-mini" onclick="App.beginCreate()"><div class="sm-avatar">✦</div><div><b>Новая карьера</b><span>Создайте первого игрока</span></div><div class="sm-play">→</div></div>`;
      return;
    }
    root.innerHTML = saves.slice().reverse().map(x=>`<div class="save-mini" onclick="App.loadSlot('${x.slot}')"><div class="sm-avatar">★</div><div><b>${esc(x.name)}</b><span>${esc(x.club||'')} · ${E.u.seasonLabel(x.season)} · OVR ${x.ovr}</span></div><div class="sm-play">▶</div></div>`).join('') + `<div class="save-mini" onclick="App.beginCreate()"><div class="sm-avatar">+</div><div><b>Новая карьера</b><span>Начать новую историю</span></div><div class="sm-play">→</div></div>`;
  };

  App.openSaves = function () {
    const saves = E.listSaves();
    UI.modal('Сохранения', saves.length ? `<div class="stack">${saves.slice().reverse().map(x=>`<div class="save-row"><div class="sr-main"><b>${esc(x.name)}</b><span>${esc(x.club||'')} · ${E.u.seasonLabel(x.season)} · ${E.u.dateLabel(x.date)}</span></div><button class="btn primary small" onclick="UI.closeModal();App.loadSlot('${x.slot}')">Играть</button><button class="btn ghost small" onclick="App.deleteSlot('${x.slot}')">×</button></div>`).join('')}</div>` : `<div class="empty"><b>Сохранений пока нет</b>Создайте первую карьеру.</div>`, `<button class="btn ghost" onclick="UI.closeModal()">Закрыть</button><button class="btn primary" onclick="UI.closeModal();App.beginCreate()">Новая карьера</button>`);
  };

  /* ============================== CREATE ============================== */
  const Create = window.Create = {
    step: 1,
    data: null,
    reset() {
      const season = 2025;
      const leagueId = 'eng';
      const clubs = D.clubsForLeague(leagueId, season);
      const club = clubs.find(c=>c.name==='Арсенал') || clubs[0];
      this.step = 1;
      this.data = {
        first:'Александр', last:'Легенда', nick:'', age:18, dob:(season-18)+'-05-15',
        country:'Украина', nationality:'Украина', height:182, weight:76, foot:'Правая',
        pos:'CAM', altPos:'CM', appearance:{skin:2,hair:'short',hairColor:0,build:'normal'},
        number:10, season, mode:'historical', difficulty:'realistic', path:'academy',
        leagueId, clubId: club ? club.id : '', showAllClubs:false, clubSearch:''
      };
    },
    ensure() { if (!this.data) this.reset(); },
    set(k,v) {
      this.ensure();
      this.data[k] = v;
      if (k === 'first' || k === 'last' || k === 'nick' || k === 'number' || k === 'pos' || k === 'country' || k === 'height') this.preview();
    },
    setAppearance(k,v) { this.ensure(); this.data.appearance[k] = v; this.preview(); this.renderStep1(); },
    selectPos(p) { this.ensure(); this.data.pos = p; this.data.altPos = ({GK:'GK',CB:'CDM',LB:'LW',RB:'RW',CDM:'CB',CM:'CAM',CAM:'CM',LW:'ST',RW:'ST',ST:'LW'})[p] || 'CM'; this.render(); },
    setSeason(y) {
      this.ensure();
      this.data.season = Number(y) || 2025;
      const clubs = this.options();
      if (!clubs.find(c=>c.id===this.data.clubId)) this.data.clubId = clubs[0] ? clubs[0].id : this.data.clubId;
      // keep age/dob coherent with selected era
      this.data.dob = (this.data.season - this.data.age) + '-05-15';
      this.render();
    },
    selectLeague(id) {
      this.ensure();
      this.data.leagueId = id;
      const clubs = this.options();
      this.data.clubId = clubs[0] ? clubs[0].id : this.data.clubId;
      this.render();
    },
    options() {
      this.ensure();
      let clubs = D.clubsForLeague(this.data.leagueId, this.data.season);
      if (!this.data.showAllClubs) {
        if (this.data.path==='small') clubs = clubs.filter(c=>c.power<73);
        else if (this.data.path==='mid') clubs = clubs.filter(c=>c.power>=71 && c.power<84);
        else if (this.data.path==='topAcademy' || this.data.path==='academy') clubs = clubs.filter(c=>c.power>=79);
      }
      if (this.data.clubSearch) { const q=this.data.clubSearch.toLowerCase(); clubs = clubs.filter(c=>c.name.toLowerCase().includes(q)); }
      return clubs;
    },
    selectClub(id) {
      this.ensure();
      const c = D.CLUB_BY_ID[id];
      if (!c) return;
      this.data.clubId = id;
      this.data.leagueId = c.leagueId;
      this.render();
    },
    setPath(p) {
      this.ensure();
      this.data.path = p;
      const opts = this.options();
      if (!opts.find(c=>c.id===this.data.clubId)) this.data.clubId = opts[0] ? opts[0].id : this.data.clubId;
      this.render();
    },
    setMode(m) { this.ensure(); this.data.mode = m; this.render(); },
    setDifficulty(d) { this.ensure(); this.data.difficulty = d; },
    next() {
      if (!this.validate()) return;
      this.step = Math.min(3, this.step + 1);
      this.render();
    },
    back() { this.step = Math.max(1, this.step - 1); this.render(); },
    validate() {
      this.ensure();
      if (this.step === 1) {
        if (!this.data.first.trim() || !this.data.last.trim()) { UI.toast('Введите имя и фамилию','error'); return false; }
        if (this.data.age < 16 || this.data.age > 25) { UI.toast('Возраст должен быть от 16 до 25 лет','error'); return false; }
        if (this.data.number < 1 || this.data.number > 99) { UI.toast('Номер должен быть от 1 до 99','error'); return false; }
      }
      if (this.step === 2 && !this.data.clubId) { UI.toast('Выберите клуб','error'); return false; }
      return true;
    },
    preview() {
      const el = $('draft-preview'); if (!el) return;
      this.ensure();
      const c = D.CLUB_BY_ID[this.data.clubId];
      const p = { id:'draft', name:(this.data.first+' '+this.data.last).trim(), first:this.data.first, last:this.data.last, number:this.data.number, pos:this.data.pos, clubId:this.data.clubId, appearance:this.data.appearance };
      el.innerHTML = `<div class="dp-avatar">${UI.avatar(p)}</div><div class="dp-name">${esc(this.data.first + ' ' + this.data.last)}</div><div class="dp-meta">${esc(this.data.nick||'Без прозвища')} · ${esc(POSITION_NAME(this.data.pos))} · #${this.data.number}</div><div class="dp-rating"><span>${esc(c?c.name:'Клуб')}</span><b>${this.data.age} лет</b></div>`;
    },
    render() {
      this.ensure();
      const steps = $('create-steps');
      if (steps) steps.innerHTML = [1,2,3].map(n=>`<span class="${n===this.step?'active':n<this.step?'done':''}">${n<this.step?'✓':n}</span>`).join('<i></i>');
      const body = $('create-body');
      if (!body) return;
      try {
        body.innerHTML = this.step === 1 ? this.step1() : this.step === 2 ? this.step2() : this.step3();
        this.preview();
      } catch (err) {
        console.error(err);
        body.innerHTML = '<pre style="color:#ffb3bd;white-space:pre-wrap;font:11px/1.5 monospace;padding:20px">CREATE ERROR: ' + esc(err.stack || err.message) + '</pre>';
      }
    },
    step1() {
      const d = this.data;
      const countries = D.COUNTRIES;
      return `<div class="create-body-head"><div><div class="kicker"><i></i> Шаг 1 из 3</div><h3>Кто ты?</h3><p>Имя, внешность и игровой профиль.</p></div><span class="pill">${seasonLabel(d.season)}</span></div>
      <div class="form-grid">
        <label class="field">Имя<input value="${esc(d.first)}" maxlength="18" oninput="Create.set('first',this.value)"></label>
        <label class="field">Фамилия<input value="${esc(d.last)}" maxlength="22" oninput="Create.set('last',this.value)"></label>
        <label class="field">Футбольное прозвище<input value="${esc(d.nick)}" maxlength="20" placeholder="El Mago" oninput="Create.set('nick',this.value)"></label>
        <label class="field">Игровой номер<input type="number" min="1" max="99" value="${d.number}" oninput="Create.set('number',Number(this.value))"></label>
        <label class="field">Возраст<select onchange="Create.set('age',Number(this.value))">${Array.from({length:10},(_,i)=>i+16).map(a=>`<option ${a===d.age?'selected':''}>${a}</option>`).join('')}</select></label>
        <label class="field">Дата рождения<input type="date" value="${esc(d.dob)}" onchange="Create.set('dob',this.value)"></label>
        <label class="field">Страна<select onchange="Create.set('country',this.value);Create.set('nationality',this.value)">${countries.map(c=>`<option ${c===d.country?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="field">Национальность<select onchange="Create.set('nationality',this.value)">${countries.map(c=>`<option ${c===d.nationality?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="field">Рост · <span id="height-val">${d.height} см</span><input type="range" min="160" max="205" value="${d.height}" oninput="Create.set('height',Number(this.value));document.getElementById('height-val').textContent=this.value+' см'"></label>
        <label class="field">Вес<input type="number" min="55" max="105" value="${d.weight}" oninput="Create.set('weight',Number(this.value))"></label>
        <label class="field">Рабочая нога<select onchange="Create.set('foot',this.value)"><option ${d.foot==='Правая'?'selected':''}>Правая</option><option ${d.foot==='Левая'?'selected':''}>Левая</option><option ${d.foot==='Обе'?'selected':''}>Обе</option></select></label>
        <label class="field">Дополнительная позиция<select onchange="Create.set('altPos',this.value)">${D.POSITIONS.map(p=>`<option value="${p.id}" ${p.id===d.altPos?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label>
        <div class="field full">Основная позиция<div class="pos-grid">${D.POSITIONS.map(p=>`<button type="button" class="pos-btn ${d.pos===p.id?'active':''}" onclick="Create.selectPos('${p.id}')">${esc(p.short)} · ${esc(p.id)}</button>`).join('')}</div></div>
        <div class="field full">Внешность
          <div class="appearance-row"><span class="ap-label">Кожа</span><div class="swatches">${['#f1c7a5','#dfac87','#c88c65','#9d6546','#6f452f','#4b2e21'].map((c,i)=>`<span class="swatch ${d.appearance.skin===i?'active':''}" style="background:${c}" onclick="Create.setAppearance('skin',${i})"></span>`).join('')}</div></div>
          <div class="appearance-row"><span class="ap-label">Причёска</span><div class="chips">${[['short','Короткая'],['buzz','Ёжик'],['curly','Кудри'],['long','Длинная']].map(([k,n])=>`<span class="chip ${d.appearance.hair===k?'active':''}" onclick="Create.setAppearance('hair','${k}')">${n}</span>`).join('')}</div></div>
          <div class="appearance-row"><span class="ap-label">Цвет волос</span><div class="swatches">${['#1b1410','#2f2118','#4a2d1d','#6b4423','#b07a45','#d9b26f','#8a8a8a'].map((c,i)=>`<span class="swatch ${d.appearance.hairColor===i?'active':''}" style="background:${c}" onclick="Create.setAppearance('hairColor',${i})"></span>`).join('')}</div></div>
          <div class="appearance-row"><span class="ap-label">Телосложение</span><div class="chips">${[['slim','Худощавое'],['normal','Обычное'],['athletic','Атлетичное'],['strong','Крепкое']].map(([k,n])=>`<span class="chip ${d.appearance.build===k?'active':''}" onclick="Create.setAppearance('build','${k}')">${n}</span>`).join('')}</div></div>
        </div>
      </div>
      <div class="form-actions"><button class="btn ghost" onclick="App.closeCreate()">Отмена</button><button class="btn primary" onclick="Create.next()">Далее →</button></div>`;
    },
    step2() {
      const d = this.data;
      const league = D.LEAGUE_BY_ID[d.leagueId];
      const clubs = this.options();
      return `<div class="create-body-head"><div><div class="kicker"><i></i> Шаг 2 из 3</div><h3>Точка старта</h3><p>Сезон, режим, путь и клуб.</p></div><span class="pill">${seasonLabel(d.season)}</span></div>
      <div class="form-grid">
        <label class="field">Стартовый сезон<select onchange="Create.setSeason(this.value)">${Array.from({length:13},(_,i)=>2013+i).map(y=>`<option value="${y}" ${y===d.season?'selected':''}>${seasonLabel(y)}</option>`).join('')}</select></label>
        <label class="field">Сложность<select onchange="Create.setDifficulty(this.value)"><option value="realistic" ${d.difficulty==='realistic'?'selected':''}>Реалистичная</option><option value="normal" ${d.difficulty==='normal'?'selected':''}>Обычная</option><option value="legend" ${d.difficulty==='legend'?'selected':''}>Легенда</option></select></label>
      </div>
      <div class="section-label" style="margin-top:16px">Режим мира</div>
      <div class="mode-grid"><button class="mode-card ${d.mode==='historical'?'active':''}" onclick="Create.setMode('historical')"><b>Исторический режим</b><span>Реальные составы, трансферы и форматы. Ваши решения меняют дальнейшую историю.</span></button><button class="mode-card ${d.mode==='alt'?'active':''}" onclick="Create.setMode('alt')"><b>Альтернативный режим</b><span>Свободные трансферы, случайные события и новые футбольные истории.</span></button></div>
      <div class="section-label">Начало карьеры</div>
      <div class="path-grid">${[['academy','Академия','Молодёжка топ-клуба'],['topAcademy','Академия гранда','Элитная школа'],['small','Небольшой клуб','Сразу в основу'],['mid','Средний клуб','Ротация и шанс'],['first','Основной состав','Готовый игрок']].map(([k,n,s])=>`<button class="path-card ${d.path===k?'active':''}" onclick="Create.setPath('${k}')"><b>${n}</b><span>${s}</span></button>`).join('')}</div>
      <div class="section-label" style="margin-top:16px">Клуб</div>
      <div class="club-toolbar"><select onchange="Create.selectLeague(this.value)">${D.LEAGUES.map(l=>`<option value="${l.id}" ${l.id===d.leagueId?'selected':''}>${l.flag} ${esc(l.name)} · ${esc(l.country)}</option>`).join('')}</select><input placeholder="Поиск клуба..." value="${esc(d.clubSearch||'')}" oninput="Create.data.clubSearch=this.value;Create.render()"><label class="pill" style="cursor:pointer"><input type="checkbox" ${d.showAllClubs?'checked':''} onchange="Create.data.showAllClubs=this.checked;Create.render()" style="margin-right:5px">Все клубы</label></div>
      <div class="club-grid">${clubs.map(c=>`<div class="club-option ${c.id===d.clubId?'active':''}" onclick="Create.selectClub('${c.id}')"><div class="co-crest">${UI.badge(c,'sm')}</div><div><div class="co-name">${esc(c.name)}</div><div class="co-sub">${esc(c.leagueName)} · ${c.power}</div></div></div>`).join('')||'<div class="empty" style="grid-column:1/-1">Клубы не найдены</div>'}</div>
      <div class="form-actions"><button class="btn ghost" onclick="Create.back()">← Назад</button><button class="btn primary" onclick="Create.next()">Далее →</button></div>`;
    },
    step3() {
      const d = this.data;
      const c = D.CLUB_BY_ID[d.clubId];
      const league = D.LEAGUE_BY_ID[d.leagueId];
      const p = { id:'draft', first:d.first, last:d.last, number:d.number, clubId:d.clubId, appearance:d.appearance, pos:d.pos };
      return `<div class="create-body-head"><div><div class="kicker"><i></i> Шаг 3 из 3</div><h3>Твоя история</h3><p>Проверьте детали и начните карьеру.</p></div><span class="pill green">Готов</span></div>
      <div class="summary-card"><div class="summary-hero"><div class="summary-avatar">${UI.avatar(p)}</div><div><h3>${esc(d.first + ' ' + d.last)}</h3><p>${esc(d.nick||'Без прозвища')} · ${esc(POSITION_NAME(d.pos))} · #${d.number}</p><div class="row wrap" style="margin-top:7px">${UI.pill(d.nationality+' '+D.FLAGS[d.nationality],'blue')}${UI.pill(d.age+' лет')}${UI.pill(d.foot+' нога')}</div></div><div style="margin-left:auto">${c?UI.badge(c,'lg'):''}</div></div><div class="summary-grid"><div><small>Клуб</small><b style="font-size:12px">${esc(c?c.name:'—')}</b></div><div><small>Лига</small><b style="font-size:12px">${esc(league?league.name:'—')}</b></div><div><small>Сезон</small><b>${seasonLabel(d.season)}</b></div><div><small>Режим</small><b style="font-size:11px">${d.mode==='historical'?'Исторический':'Альтернативный'}</b></div></div></div>
      <div class="split even"><div class="card"><div class="card-title"><h3>Путь</h3></div><div class="timeline"><div class="tl-item gold"><b>${PATH_NAME(d.path)}</b><span>${c?c.name:''} · ${league?league.name:''}</span></div><div class="tl-item blue"><b>Дебют</b><span>Первая тренировка и борьба за место в составе</span></div><div class="tl-item"><b>Цель</b><span>Стать легендой мирового футбола</span></div></div></div><div class="card"><div class="card-title"><h3>Важно</h3></div><div class="muted" style="font-size:9px;line-height:1.7">В историческом режиме составы и переходы основаны на реальных событиях. Сгенерированные игроки помечены. В академии путь в основу занимает время: тренируйтесь, играйте и зарабатывайте доверие тренера.</div></div></div>
      <div class="form-actions"><button class="btn ghost" onclick="Create.back()">← Назад</button><button class="btn primary big" onclick="Create.start()">Начать карьеру →</button></div>`;
    },
    start() {
      if (!this.validate()) return;
      App.startNewCareer(this.data);
    }
  };

  function POSITION_NAME(id) { const p = D.POSITIONS.find(x=>x.id===id); return p?p.name:id; }
  function PATH_NAME(p) { return {academy:'Академия',topAcademy:'Академия гранда',small:'Небольшой клуб',mid:'Средний клуб',first:'Основной состав'}[p] || 'Карьера'; }

  App.beginCreate = function () {
    UI.closeModal();
    $('start-screen').classList.add('hidden');
    $('app').classList.add('hidden');
    $('create-screen').classList.remove('hidden');
    Create.reset();
    Create.render();
  };
  App.closeCreate = function () {
    $('create-screen').classList.add('hidden');
    $('start-screen').classList.remove('hidden');
    App.renderStartSaves();
  };

  App.startNewCareer = function (data) {
    try {
      const club = D.CLUB_BY_ID[data.clubId] || D.clubsForLeague(data.leagueId, data.season)[0];
      if (!club) { UI.toast('Не удалось выбрать клуб','error'); return; }
      let age = Number(data.age) || 18;
      if (data.dob) { const y = Number(String(data.dob).slice(0,4)); if (y) age = clamp(data.season - y, 16, 25); }
      const cfg = {
        first: (data.first||'Александр').trim(), last: (data.last||'Легенда').trim(), nick:(data.nick||'').trim(),
        age, dob:data.dob, country:data.country, nationality:data.nationality, height:Number(data.height)||182,
        weight:Number(data.weight)||76, foot:data.foot, pos:data.pos, altPos:data.altPos, appearance:data.appearance,
        number:Number(data.number)||10, season:Number(data.season)||2025, mode:data.mode, difficulty:data.difficulty,
        path:data.path, clubId:club.id, slot:'career-' + Date.now().toString(36)
      };
      const s = E.newCareer(cfg);
      if (!s) throw new Error('Не удалось создать мир');
      UI.current = 'hub';
      UI.tab.calMonth = null;
      $('create-screen').classList.add('hidden');
      $('start-screen').classList.add('hidden');
      $('app').classList.remove('hidden');
      UI.render();
      UI.toast('Карьера началась. Добро пожаловать в ' + club.name + '!','success');
    } catch (err) {
      console.error(err);
      UI.toast('Ошибка создания карьеры: ' + err.message,'error');
    }
  };

  /* ============================== CONTINUE/MATCH ============================== */
  App.continueCareer = function () {
    const s = E.S;
    if (!s) return;
    if (s.retired) { UI.render(); return; }
    if (s.coach) { App.coachContinue(); return; }
    if (s.pendingFixture) { App.openMatchPrompt(); return; }
    const beforeSeason = s.season;
    const beforeHistory = s.history.length;
    const beforeNews = s.news.length;
    let fix = null;
    try { fix = E.advanceToNextEvent(); } catch (err) { console.error(err); UI.toast('Ошибка симуляции: ' + err.message,'error'); return; }
    if (s) E.save(s.slot);
    if (s.season !== beforeSeason || s.history.length !== beforeHistory) {
      UI.render();
      App.showSeasonSummary();
      return;
    }
    UI.render();
    if (fix || s.pendingFixture) { App.openMatchPrompt(); return; }
    if (s.news.length > beforeNews) UI.toast('Новое событие: ' + s.news[0].title, 'success');
    else UI.toast('Время идёт. ' + E.u.dateLabel(s.date));
  };

  App.advance = function (unit) {
    const s = E.S;
    if (!s) return;
    if (s.pendingFixture) { App.openMatchPrompt(); return; }
    const beforeSeason = s.season;
    try {
      if (unit === 'day') E.advanceDay();
      else if (unit === 'week') E.advanceWeek();
      else E.advanceMonth();
    } catch (err) { console.error(err); UI.toast('Ошибка: ' + err.message,'error'); return; }
    E.save(s.slot);
    if (s.season !== beforeSeason) { UI.render(); App.showSeasonSummary(); return; }
    UI.render();
    if (s.pendingFixture) App.openMatchPrompt();
    else UI.toast('Дата: ' + E.u.dateLabel(s.date));
  };

  App.openMatchPrompt = function () {
    const s = E.S;
    const f = s.pendingFixture || UI.nextFixture();
    if (!f) { UI.toast('Ближайший матч ещё не назначен. Продолжите карьеру.','error'); return; }
    if (!s.pendingFixture && f.date > s.date) {
      UI.modal('Матч ещё не начался', `<p style="font-size:11px;color:var(--muted)">${esc(UI.opponentName(f))} · ${E.u.dateLabel(f.date)}. Продолжите карьеру, чтобы подойти к матчу.</p>`, `<button class="btn ghost" onclick="UI.closeModal()">Закрыть</button><button class="btn primary" onclick="UI.closeModal();App.continueCareer()">Продолжить</button>`);
      return;
    }
    let prep = null;
    try { prep = E.prepareMatch(f); App._prep = prep; } catch (err) { console.error(err); }
    const isNational = f.type === 'national';
    const home = prep ? prep.home.club : { name: f.homeId };
    const away = prep ? prep.away.club : { name: f.awayId };
    const userStarts = prep ? prep.userStarts : false;
    const userOn = prep && prep.userSide;
    UI.modal(isNational ? 'Матч сборной' : 'Матч-центр', `<div class="center"><div class="row" style="justify-content:center;margin-bottom:12px"><div class="match-crest" style="width:52px;height:52px">${isNational?`<span style="font-size:36px">${UI.flag(s.player.country)}</span>`:UI.badge(home,'lg')}</div><span class="mb-vs">VS</span><div class="match-crest" style="width:52px;height:52px">${isNational?`<span style="font-size:36px">${UI.flag(f.opponent)}</span>`:UI.badge(away,'lg')}</div></div><h3 style="font-size:18px">${esc(isNational?s.player.country:home.name)} — ${esc(isNational?f.opponent:away.name)}</h3><p class="muted" style="font-size:10px;margin-top:5px">${E.u.dateLabel(f.date)} · ${esc(f.comp)} · ${esc(f.stage||'')}</p><div class="row" style="justify-content:center;margin-top:12px">${userOn?`<span class="pill ${userStarts?'green':'gold'}">${userStarts?'Вы в стартовом составе':'Вы начнёте в запасе'}</span>`:`<span class="pill red">Вы не в заявке</span>`}</div><p class="muted" style="font-size:9px;margin-top:10px;line-height:1.5">${userStarts?'Играйте за своего футболиста: решения, передачи, удары и обводки влияют на результат.':'Смотрите матч и поддерживайте команду. Тренер может выпустить вас по ходу игры.'}</p></div>`, `<button class="btn ghost" onclick="UI.closeModal()">Позже</button><button class="btn gold" onclick="UI.closeModal();App.playPending(true)">Быстрый результат</button><button class="btn primary" onclick="UI.closeModal();App.playPending(false)">Играть 2D</button>`);
  };

  App.debugAdvance = function () {
    try {
      const f = E.advanceToNextEvent();
      UI.render();
      UI.toast('DEBUG date=' + E.S.date + ' pending=' + (f ? f.id : 'none'), 'success');
      if (f) setTimeout(() => App.playPending(false), 250);
    } catch (err) {
      console.error(err);
      UI.toast('DEBUG ERROR ' + err.message, 'error');
      let box = document.getElementById('js-error');
      if (!box) { box = document.createElement('pre'); box.id = 'js-error'; box.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:9999;max-width:90vw;max-height:40vh;overflow:auto;background:#2a0b12;color:#ffb3bd;border:1px solid #ff6473;border-radius:10px;padding:12px;font:11px/1.5 monospace;white-space:pre-wrap'; document.body.appendChild(box); }
      box.textContent = 'ADVANCE ERROR: ' + (err.stack || err.message);
    }
  };

  App.playPending = function (quick) {
    const s = E.S;
    const f = s.pendingFixture;
    if (!f) { UI.toast('Нет активного матча','error'); return; }
    if (quick) {
      let result;
      try { result = E.quickSimFixture(f.id); } catch (err) { console.error(err); UI.toast('Ошибка симуляции: ' + err.message,'error'); return; }
      UI.render();
      if (result) App.showResult(result, true);
      return;
    }
    let prep = App._prep;
    if (!prep || !prep.fixture || prep.fixture.id !== f.id) prep = E.prepareMatch(f);
    if (!prep) { UI.toast('Не удалось подготовить матч','error'); return; }
    App._prep = null;
    FCL.MATCH.open(prep, function (result) {
      try {
        E.completeMatch(f.id, result);
      } catch (err) { console.error(err); }
      UI.render();
      App.showResult(result, false);
    });
  };

  App.showResult = function (result, quick) {
    const s = E.S;
    const f = s.lastMatchResult ? null : null;
    const u = result.user || {};
    const score = result.homeScore + ' : ' + result.awayScore;
    const pen = result.penalties ? `<div class="summary-pens">Пенальти: ${result.penalties}</div>` : '';
    UI.modal('Матч завершён', `<div class="center"><div class="summary-score"><span></span><b>${score}</b><span></span></div>${pen}<div class="summary-grid" style="margin-top:12px"><div><small>Оценка</small><b class="sum-rate">${u.rating?Number(u.rating).toFixed(1):'—'}</b></div><div><small>Минуты</small><b>${u.minutes||0}'</b></div><div><small>Голы</small><b>${u.goals||0}</b></div><div><small>Ассисты</small><b>${u.assists||0}</b></div><div><small>Удары</small><b>${u.shots||0}</b></div><div><small>Пасы</small><b>${u.passes?Math.round(u.passesOk/u.passes*100)+'%':'—'}</b></div></div><p class="muted" style="font-size:9px;margin-top:10px">${quick?'Матч симулирован. ':'Матч сыгран в 2D. '}${u.rating>=8?'Вы стали лучшим на поле!':u.rating>=7?'Хорошая игра.':'Есть над чем работать.'}</p></div>`, `<button class="btn primary" onclick="UI.closeModal();UI.render()">Продолжить карьеру</button>`);
  };

  App.showSeasonSummary = function () {
    const s = E.S;
    const sum = s.seasonSummary;
    if (!sum || App._summaryShown === sum.season) return;
    App._summaryShown = sum.season;
    const awards = (sum.awards||[]).map(a=>`<span class="pill gold">${esc(a.title)}</span>`).join(' ');
    UI.modal('Сезон ' + E.u.seasonLabel(sum.season) + ' завершён', `<div class="center"><div class="kicker gold" style="justify-content:center"><i></i> Итоги сезона</div><h3 style="font-size:21px;margin:12px 0 6px">${esc(sum.champion?UI.clubTitle(sum.champion):'—')} — чемпион</h3><p class="muted" style="font-size:10px">Ваше место: ${sum.userPos||'—'} · Новый сезон уже начался.</p><div class="row wrap" style="justify-content:center;margin-top:12px">${awards||'<span class="pill">Без индивидуальных наград</span>'}</div><div class="row" style="justify-content:center;margin-top:15px"><button class="btn primary" onclick="UI.closeModal();UI.render()">В новый сезон →</button></div></div>`);
  };

  /* ============================== SAVES ============================== */
  App.saveNow = function () { const s=E.S; if (!s) return; E.save(s.slot); };
  App.saveAsNew = function () {
    const s=E.S; if (!s) return;
    const slot='career-' + Date.now().toString(36);
    s.slot=slot; E.save(slot); UI.render(); UI.toast('Сохранение создано: '+slot,'success');
  };
  App.loadSlot = function (slot) {
    const finish = (s) => {
      if (!s) { UI.toast('Не удалось загрузить сохранение','error'); return; }
      UI.closeModal();
      UI.current='hub'; UI.tab.calMonth=null;
      $('start-screen').classList.add('hidden');
      $('create-screen').classList.add('hidden');
      $('app').classList.remove('hidden');
      UI.render();
      UI.toast('Карьера загружена','success');
    };
    const sync = E.load(slot);
    if (sync) { finish(sync); return; }
    E.loadAsync(slot).then(finish).catch(() => { UI.toast('Ошибка загрузки сохранения','error'); });
  };
  App.deleteSlot = function (slot) {
    UI.confirm('Удалить сохранение?', 'Это действие нельзя отменить.', `App._deleteSlot('${slot}')`, 'Удалить');
  };
  App._deleteSlot = function (slot) {
    E.deleteSave(slot);
    if (E.S && E.S.slot===slot) { E.S=null; $('app').classList.add('hidden'); $('start-screen').classList.remove('hidden'); }
    UI.closeModal(); App.renderStartSaves(); if (E.S) UI.render(); UI.toast('Сохранение удалено');
  };
  App.exportSave = function () {
    const s=E.S; if (!s) return;
    const blob = new Blob([E.exportSave()], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'the-legend-' + (s.player.last||'career') + '.json'; a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href), 1500);
  };
  App.importSave = function () {
    const txt = $('import-json')?.value; if (!txt) { UI.toast('Вставьте JSON','error'); return; }
    const s=E.importSave(txt);
    if (!s) { UI.toast('Некорректное сохранение','error'); return; }
    UI.closeModal(); $('start-screen').classList.add('hidden'); $('create-screen').classList.add('hidden'); $('app').classList.remove('hidden');
    UI.current='hub'; UI.render(); UI.toast('Сохранение импортировано','success');
  };
  App.importFile = function (input) {
    const file = input && input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const s = E.importSave(String(reader.result || ''));
      if (!s) { UI.toast('Некорректный JSON-файл','error'); return; }
      UI.closeModal();
      $('start-screen').classList.add('hidden'); $('create-screen').classList.add('hidden'); $('app').classList.remove('hidden');
      UI.current='hub'; UI.render(); UI.toast('Сохранение импортировано','success');
    };
    reader.onerror = () => UI.toast('Не удалось прочитать файл','error');
    reader.readAsText(file);
  };
  App.toggleSetting = function (key) {
    const s=E.S; if (!s) return;
    s.settings[key]=!s.settings[key]; E.save(s.slot); UI.render();
  };
  App.toggleSidebar = function (open) {
    const sb=$('sidebar'), sc=$('sidebar-scrim');
    if (sb) sb.classList.toggle('open', !!open);
    if (sc) sc.classList.toggle('show', !!open);
  };

  /* ============================== RETIREMENT ============================== */
  App.confirmRetire = function () {
    const s=E.S; if (!s || s.retired) return;
    const txt = s.player.age < 30 ? 'Вам всего ' + s.player.age + ' лет, но вы можете завершить карьеру в любой момент. Продолжить?' : 'Завершить игровую карьеру и перейти к новому этапу жизни?';
    UI.confirm('Завершить карьеру?', txt, 'App.doRetire()', 'Завершить');
  };
  App.doRetire = function () {
    E.retire('Решение игрока');
    UI.closeModal(); UI.render();
  };
  App.endCareer = function (type) {
    const s=E.S; if (!s) return;
    const map = {
      assistant:{title:'Тренерский штаб',text:'Вы начинаете новый путь помощником тренера. Опыт игрока помогает читать игру, а трофеи открывают двери.'},
      pundit:{title:'Футбольный эксперт',text:'Вы становитесь голосом футбола: телевидение, аналитика и собственное шоу. Ваша история теперь звучит в эфире.'},
      academy:{title:'Своя академия',text:'Вы открываете академию для детей. Ваше наследие будет жить в новом поколении игроков.'},
      end:{title:'История завершена',text:'Вы уходите из футбола, оставив след в сердцах болельщиков. Легенды не заканчиваются — они становятся историей.'}
    };
    s.epilogue = map[type]||map.end; E.save(s.slot); UI.render();
  };
  App.newCareerFromRetire = function () {
    E.S = null;
    $('app').classList.add('hidden');
    App.beginCreate();
  };

  /* ============================== COACH ============================== */
  App.coachContinue = function () {
    const s=E.S; if (!s || !s.coach) return;
    const f=E.coachAdvance();
    UI.render();
    if (f) { App._coachPending=f; setTimeout(()=>App.coachPlay(), 200); }
    else UI.toast('Дата: ' + E.u.dateLabel(s.coach.date));
  };
  App.coachPlay = function () {
    const s=E.S; if (!s || !s.coach) return;
    const f = s.coach.pending || (s.coach.fixtures||[]).filter(x=>!x.played && (x.homeId===s.coach.clubId || x.awayId===s.coach.clubId)).sort((a,b)=>a.date.localeCompare(b.date))[0];
    if (!f) { UI.toast('Матчей нет. Продолжите сезон.','error'); return; }
    const prep = E.coachPrepareMatch(f);
    if (!prep) { UI.toast('Не удалось подготовить матч','error'); return; }
    FCL.MATCH.open(prep, function(result){
      E.coachCompleteMatch(f.id,result);
      UI.render();
      App.showResult(result,false);
    });
  };

  /* start when DOM is ready */
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', App.init);
  else App.init();
})();

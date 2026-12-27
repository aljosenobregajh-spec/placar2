/* Placar — Modo Técnico: carreira de treinador. Usa as competições do Modo Brasil (temporada própria, com s.tc = carreira)
   e coloca por cima calendário por semanas, partida com intervenções, relações, dinheiro e eventos. Só lógica; telas em tc-ui.js. */
const TC = (() => {
  const D = globalThis.TCD, rnd = Math.random;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const ovr = id => { const t = Engine.T(id); return (t.atk + t.def) / 2; };
  const list = d => d.careers || [];
  const get = (d, id) => list(d).find(c => c.id === id);
  const season = (d, car) => BR.season(d, car.season);
  const isTC = c => !!(c && c.tc);

  /* ---------- calendário: cada semana tem meio (0) e fim de semana (1) ---------- */
  const W = 50, LAST = W * 2 + 1;
  const mid = w => w * 2, wk = w => w * 2 + 1;
  const FIFA = [12, 23, 38, 39, 45];
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const SL = {
    LIB: [7, 8, 9, 10, 11, 12, 14, 15, 17, 18, 20, 21, 32, 33, 36, 37, 41, 42, 47].map(mid),
    SULA: [9, 14, 15, 17, 18, 20, 21, 28, 29, 32, 33, 36, 37, 41, 42, 46].map(mid),
    CDB: [8, 10, 13, 16, 19, 22, 27, 30, 34, 35, 43, 44, 48].map(mid),
    NE: [...[14, 15, 17, 18, 20, 21, 28, 29, 32, 33].map(mid)],
    VERDE: [14, 15, 17, 18, 20, 21, 28, 29, 32, 33, 36, 37, 41].map(mid),
    A: [...range(13, 50).filter(w => !FIFA.includes(w)).map(wk), ...[24, 25, 26, 31].map(mid)].sort((a, b) => a - b),
    B: [...range(12, 50).map(wk), mid(24)].sort((a, b) => a - b),
    C: range(14, 44).map(wk), D: range(14, 37).map(wk)
  };
  const estSlots = n => [...range(2, 11).map(wk), ...[3, 5, 6, 9, 4, 7, 11, 2, 8, 10, 12].map(mid)].slice(0, n).sort((a, b) => a - b);
  // número de datas de cada estadual (o resto da regra é do próprio regulamento)
  function daysOf(c) { const x = JSON.parse(JSON.stringify(c)); let n = 0; while (!Reg.finished(x) && n < 60) { if (Reg.step(x) === null) break; n++; } return n; }
  const monday = y => { const x = new Date(y, 0, 4); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const dateOf = (y, slot) => { const x = monday(y); x.setDate(x.getDate() + (Math.floor(slot / 2) - 1) * 7 + (slot % 2 ? 6 : 2)); return x; };
  const weekOf = slot => Math.floor(slot / 2);
  const isFifa = slot => FIFA.includes(weekOf(slot));

  function schedule(d, s) {
    BR.compsOf(d, s).forEach(c => {
      c.tcPtr = 0;
      if (SL[c.part]) c.tcSlots = SL[c.part].slice();
      else if (c.part.startsWith('EST:')) c.tcSlots = estSlots(daysOf(c));
      else c.tcSlots = range(4, 4 + 45).map(wk);
    });
  }
  const slotFor = (c, k) => { const i = c.tcPtr + k, S = c.tcSlots; return i < S.length ? S[i] : S[S.length - 1] + 2 * (i - S.length + 1); };

  // jogos da próxima data de uma competição (mesma regra do "próxima rodada")
  function dayMatches(c, ahead = 0) {
    for (const st of c.stages) {
      if (!st || st.auto || !st.rounds) continue;
      if (st.type === 'rr') {
        const r = st.rounds.findIndex(rd => rd.some(m => !m.played));
        if (r < 0) continue;
        const rd = st.rounds[r + ahead];
        return rd ? rd.filter(m => !m.played).map(m => ({ m })) : [];
      }
      if (st.type !== 'knockout' || !st.rounds.length) continue;
      const open = st.rounds[st.rounds.length - 1].ties.filter(t => !t.w && t.m.some(m => !m.played));
      if (!open.length) continue;
      const leg = Math.min(...open.map(t => t.m.findIndex(m => !m.played))) + ahead;
      return open.filter(t => t.m[leg] && !t.m[leg].played).map(t => ({ m: t.m[leg], tie: t, leg }));
    }
    return [];
  }
  const inComp = (c, id) => Object.values(c.entries).some(l => l.includes(id));
  const compsWith = (d, car, club = car.club) => BR.compsOf(d, season(d, car)).filter(c => inComp(c, club) && !c.part.startsWith('INT:'));

  // próximos jogos do clube já definidos (os do mata-mata aparecem quando o confronto sai)
  function upcoming(d, car, n = 6) {
    const out = [];
    if (!car.club) return out;
    compsWith(d, car).forEach(c => {
      if (Reg.finished(c)) return;
      for (let k = 0; k < 40; k++) {
        const ds = dayMatches(c, k); if (!ds.length) break;
        const x = ds.find(o => o.m.h === car.club || o.m.a === car.club);
        if (x) out.push({ c, ...x, slot: Math.max(car.slot, slotFor(c, k)) });
      }
    });
    return out.sort((a, b) => a.slot - b.slot).slice(0, n);
  }
  // o clube ainda pode jogar nesta temporada?
  function alive(d, car) {
    return compsWith(d, car).some(c => {
      if (Reg.finished(c)) return false;
      if (upcoming(d, car, 1).length) return true;
      // ainda não entrou (fases futuras) ou espera o próximo confronto
      const seen = c.stages.filter(Boolean).some(st => (st.groups ? st.groups.some(g => g.teams.includes(car.club)) : (st.rounds || []).some(rd => rd.ties && rd.ties.some(t => t.a === car.club || t.b === car.club))));
      if (!seen) return true;
      return stillIn(c, car.club);
    });
  }
  // competição em que o clube continua, mas o adversário da próxima data ainda não saiu
  function pending(d, car) {
    const u = upcoming(d, car, 1)[0];
    return compsWith(d, car).filter(c => !Reg.finished(c) && (!u || (c !== u.c && slotFor(c, 0) < u.slot)) && !dayMatches(c).some(x => x.m.h === car.club || x.m.a === car.club))
      .filter(c => alive(d, { ...car }) && (stillIn(c, car.club) || !c.stages.filter(Boolean).some(st => (st.groups ? st.groups.some(g => g.teams.includes(car.club)) : (st.rounds || []).some(rd => rd.ties && rd.ties.some(t => t.a === car.club || t.b === car.club)))))).filter(c => c.part.startsWith('EST:') || !u)[0] || null;
  }
  // quem já caiu num mata-mata, ou não avançou de uma fase encerrada, está fora
  function stillIn(c, id) {
    const last = c.stages.map((st, i) => [st, i]).filter(x => x[0]).pop();
    const [st, i] = last;
    if (st.type === 'knockout') { const rd = st.rounds[st.rounds.length - 1]; const t = rd && rd.ties.find(q => q.a === id || q.b === id); return !!t && (!t.w || t.w === id) && !c.champion; }
    if (st.type === 'rr') return !Reg.stageDone(c, i) && st.groups.some(g => g.teams.includes(id));
    return false;
  }

  /* ---------- força, dinheiro e metas ---------- */
  const revOf = f => Math.round(600000 * Math.exp((f - 47) * 0.2));
  const strength = (d, car, id = car.club) => { const b = BR.boostFor(season(d, car), null)[id] || 0; const t = Teams.get(id); return t ? (t.atk + t.def) / 2 + b : 50; };
  const tier = f => (f >= 76 ? 4 : f >= 68 ? 3 : f >= 58 ? 2 : 1);

  const main = (d, car, club = car.club) => { const cs = compsWith(d, car, club); return ['A', 'B', 'C', 'D'].map(k => cs.find(c => c.part === k)).find(Boolean) || cs.find(c => c.part.startsWith('EST:')) || cs[0]; };
  function goalFor(d, car) {
    const c = main(d, car), ids = [...new Set(Object.values(c.entries).flat())], f = id => strength(d, car, id);
    const r = ids.slice().sort((a, b) => f(b) - f(a)).indexOf(car.club) + 1, N = ids.length;
    const G = (n, label) => ({ comp: c.id, n, label, rank: r, N });
    if (c.part === 'A') return r <= 2 ? G(2, 'terminar entre os 2 primeiros') : r <= 5 ? G(5, 'terminar entre os 5 primeiros') : r <= 11 ? G(12, 'terminar entre os 12 primeiros') : G(16, 'não cair');
    if (c.part === 'B') return r <= 5 ? G(4, 'subir para a Série A') : r <= 12 ? G(10, 'terminar entre os 10 primeiros') : G(16, 'não cair');
    if (c.part === 'C') return r <= 6 ? G(4, 'subir para a Série B') : r <= 14 ? G(10, 'terminar entre os 10 primeiros') : G(N - 4, 'não cair');
    if (c.part === 'D') return r <= 10 ? G(16, 'chegar às oitavas da Série D') : r <= 40 ? G(32, 'chegar aos 16 avos da Série D') : G(64, 'passar da fase de grupos');
    const n = clamp(r <= 2 ? r : r + 1, 1, Math.ceil(N * .7));
    return G(n, n === 1 ? 'ser campeão estadual' : n === 2 ? 'chegar à final do estadual' : `terminar entre os ${n} primeiros`);
  }
  function position(d, car, compId = car.goal && car.goal.comp) {
    const c = d.comps.find(x => x.id === compId); if (!c || !c.stages[0]) return null;
    if (!Engine.allMatches(c).some(m => m.played && (m.h === car.club || m.a === car.club))) return Reg.finished(c) ? BR.finalOrder(c).indexOf(car.club) + 1 || null : null;
    const i = (['A', 'B'].includes(c.part) ? Reg.rank(c, 0, 0).map(r => r.id) : BR.finalOrder(c)).indexOf(car.club);
    return i < 0 ? null : i + 1;
  }

  /* ---------- começo ---------- */
  function create(d, { name, club, past, style, rep }) {
    const id = Engine.uid();
    const s = BR.createSeason(d, {});
    tag(d, s, id); schedule(d, s);
    const car = { id, name, past, style, rep: rep != null ? rep : 10, season: s.id, year: s.year, slot: 4, club: null, created: Date.now(), hist: [], titles: [], seen: {}, results: [], inbox: [], feed: [], papers: [], promises: [], log: [], follow: [], games: 0 };
    d.careers = list(d); d.careers.push(car);
    if (club) { car.rep = rep != null ? rep : repFor(baseF(club)); takeOver(d, car, club); }
    else car.offers = offers(d, car, 4);
    return car;
  }
  function tag(d, s, id) { s.tc = id; BR.compsOf(d, s).forEach(c => { c.tc = id; }); }
  const baseF = id => { const t = Teams.get(id); return t ? (t.atk + t.def) / 2 : 50; };
  const repFor = f => clamp(Math.round((f - 45) * 2.3), 5, 90);
  const maxF = rep => 47 + rep * 0.43;

  function clubsAll(d, car) { const s = season(d, car); return [...new Set(BR.compsOf(d, s).filter(c => !c.part.startsWith('INT:') && !['LIB', 'SULA'].includes(c.part)).flatMap(c => Object.values(c.entries).flat()))].filter(id => Teams.get(id)); }
  function offers(d, car, n, opt = {}) {
    const top = maxF(car.rep), f = id => strength(d, car, id);
    const live = opt.live ? id => stillPlaying(d, car, id) : () => true;
    let pool = clubsAll(d, car).filter(id => id !== car.club && id !== opt.not && f(id) <= top && f(id) >= top - 9 && live(id));
    if (pool.length < n) pool = clubsAll(d, car).filter(id => id !== car.club && id !== opt.not && f(id) <= top + 3 && live(id)).sort((a, b) => f(b) - f(a)).slice(0, 25);
    return Engine.shuffle(pool).slice(0, n);
  }
  // clubes que têm calendário em 2027 (para a tela de criação, antes de existir uma temporada)
  function pool() { const ids = ['brasileirao-2027', 'serieb-2027', 'seriec-2027', 'seried-2027', 'copa-do-brasil-2027', ...Object.keys(BR.EST)]; return [...new Set(ids.flatMap(i => Object.values((TEMPLATES.find(t => t.id === i) || { entries: {} }).entries).flat()))].filter(id => Teams.get(id)); }
  const stillPlaying = (d, car, id) => alive(d, { ...car, club: id });

  function takeOver(d, car, club) {
    const f = strength(d, { ...car, club }), t = tier(f);
    car.club = club; car.offers = null; car.fired = false; car.since = { year: car.year, slot: car.slot };
    car.m = { dir: 60, ele: 55, tor: 52, red: clamp(25 + car.rep / 2, 20, 70) };
    if (car.past === 'jogador') car.m.ele += 10;
    car.last = { dir: 'Você acabou de chegar', ele: 'O grupo ainda está conhecendo você', tor: 'A torcida espera para ver', red: 'Sua chegada foi notícia' };
    car.mv = { dir: 0, ele: 0, tor: 0, red: 0 };
    car.at = { mor: 55, ent: car.past === 'analista' ? 52 : 42, fis: 88, ban: clamp(Math.round((f - 40) * 1.6), 20, 80) };
    car.st = { ct: t, med: t, base: clamp(t, 1, 3), ana: car.past === 'analista' ? Math.min(5, t + 1) : t, est: t };
    car.works = []; car.temp = []; car.train = 'equilibrio'; car.rev = revOf(f); car.cash = Math.round(car.rev * 0.08); car.fin = []; car.deals = []; car.bought = {};
    car.promises = []; car.ult = null; car.saved = false; car.results = []; car.inbox = []; car.live = null; car.press = null; car.prep = { pos: styleTo(car.style), lin: 'max', fala: 'motivar' };
    car.goal = goalFor(d, car);
    ['mat', 'mas'].forEach(k => { if (rnd() < (k === 'mat' ? .85 : .5)) { const o = sponsor(d, car, k); if (o) car.deals.push({ ...o, until: car.year + 1, own: true }); } });
    log(car, `Assumiu o ${nm(club)}`);
    feed(car, [['Repórter de Campo', 'jornalista', `${car.name} é o novo técnico do ${nm(club)}. Meta da diretoria: ${car.goal.label}.`]]);
  }
  const styleTo = s => ({ ofensivo: 'of', defensivo: 'df', contra: 'ca' }[s] || 'eq');
  const nm = id => (Teams.get(id) || { name: '?' }).name;
  const log = (car, t) => car.log.unshift({ y: car.year, slot: car.slot, t });
  function feed(car, posts) { car.feed = [...posts.map(p => ({ a: p[0], k: p[1], t: p[2], l: Math.round(Math.exp(3 + rnd() * 3 + car.m.red / 22)) })), ...car.feed].slice(0, 9); }

  /* ---------- efeitos ---------- */
  const NAMES = { dir: 'diretoria', ele: 'elenco', tor: 'torcida', red: 'redes', mor: 'moral', ent: 'entrosamento', fis: 'físico', ban: 'banco', cash: 'caixa', frc: 'força', rep: 'reputação' };
  function hint(e) {
    const v = k => (k === 'frc' ? e[k][0] : e[k]);
    return Object.keys(e).filter(k => v(k)).map(k => ({ up: v(k) > 0, t: `${NAMES[k]} ${v(k) > 0 ? 'sobe' : 'cai'}` }));
  }
  function apply(car, e, why) {
    Object.entries(e || {}).forEach(([k, v]) => {
      // perto do topo é difícil subir, e a queda dói mais
      if (k in car.m) { const o = car.m[k]; car.m[k] = clamp(o + v * (v > 0 ? clamp((100 - o) / 48, .12, 1.1) : clamp(o / 48, .35, 1.25)), 0, 100); car.mv[k] = Math.round((car.m[k] - o) * 10) / 10 || car.mv[k]; if (why && Math.abs(v) >= 1) car.last[k] = why; }
      else if (k in car.at) car.at[k] = clamp(car.at[k] + v, 0, 100);
      else if (k === 'cash') money(car, Math.round(car.rev * v), why || 'Acerto');
      else if (k === 'frc') car.temp.push({ v: v[0], until: car.slot + v[1] * 2, why });
      else if (k === 'rep') car.rep = clamp(car.rep + v, 0, 100);
    });
  }
  function money(car, v, why) { car.cash += v; const i = car.fin.findIndex(x => x.why === why && x.y === car.year); if (i >= 0) { const l = car.fin.splice(i, 1)[0]; l.v += v; l.slot = car.slot; car.fin.unshift(l); } else car.fin.unshift({ y: car.year, slot: car.slot, v, why }); car.fin = car.fin.slice(0, 30); }

  /* ---------- semana ---------- */
  const TRAIN = { equilibrio: ['Equilibrado', 'um pouco de tudo', { ent: .8, fis: 1 }], fisico: ['Físico', 'recupera mais rápido', { fis: 5, ent: -.3 }], tatico: ['Tático', 'entrosa mais, cansa mais', { ent: 2.2, fis: -2 }], recreativo: ['Recreativo', 'moral e elenco sobem', { mor: 1.6, ele: .7, ent: -.6 }] };
  function weekly(d, car) {
    const st = car.st, T = TRAIN[car.train][2], a = car.at, idle = !upcoming(d, car, 1).length;
    a.fis = clamp(a.fis + 8.5 + st.med * 1.1 + (T.fis || 0) + (isFifa(car.slot) ? 6 : 0), 0, 100);
    a.ent = clamp(a.ent + (45 - a.ent) * .035 + (T.ent || 0) * (.7 + st.ct * .12) * (car.past === 'professor' ? 1.2 : 1), 0, 100);
    a.mor = clamp(a.mor + (T.mor || 0) + (50 - a.mor) * .05, 0, 100);
    car.m.ele = clamp(car.m.ele + (T.ele || 0), 0, 100);
    Object.keys(car.m).forEach(k => { car.m[k] += (50 - car.m[k]) * .03; });
    // caixa: receitas menos folha e estrutura, mais os patrocínios em vigor
    const sp = car.deals.reduce((n, x) => n + (x.own || x.slot === 'pes' ? 0 : x.v), 0);
    money(car, Math.round((car.rev * .06 + sp) / 52), 'Receitas menos folha');
    if (car.cash < 0) apply(car, { dir: -2.5 }, 'O caixa está no vermelho');
    car.works = car.works.filter(w => { if (w.end > car.slot) return true; car.st[w.k] = Math.min(5, car.st[w.k] + 1); feed(car, [['Repórter de Campo', 'jornalista', `Obra pronta no ${nm(car.club)}: ${ST[w.k][0].toLowerCase()} no nível ${car.st[w.k]}.`]]); return false; });
    car.temp = car.temp.filter(t => t.until > car.slot);
    if (idle) return;
    // no máximo um assunto por semana, com folga para a rotina não cansar
    if (car.inbox.length < 1 && rnd() < .42) event(d, car);
    if (car.inbox.length < 1 && rnd() < (car.deals.length < 2 ? .2 : .07)) offerSponsor(d, car);
  }
  const last5 = car => car.results.slice(0, 5);
  const formPts = car => last5(car).reduce((n, r) => n + (r.gf > r.ga ? 3 : r.gf === r.ga ? 1 : 0), 0);
  function ctx(d, car) { const f = strength(d, car); return { car, f, wk: weekOf(car.slot), form: formPts(car), big: f >= 72, small: f < 58, fifa: isFifa(car.slot), busy: upcoming(d, car, 3).filter(u => u.slot <= car.slot + 3).length > 1 }; }
  function event(d, car) {
    const X = ctx(d, car), abs = car.year * 60 + X.wk;
    const pool = D.EV.filter(e => (!car.seen[e[0]] || abs - car.seen[e[0]] > 30) && e[1](X));
    if (!pool.length) return;
    // moldes ainda não vistos têm preferência
    const fresh = pool.filter(e => !car.seen[e[0]]), e = pick(fresh.length ? fresh : pool);
    car.seen[e[0]] = abs;
    const ri = rivals(d, car), v = e[5] && e[5].valor ? brl(car.rev * e[5].valor) : '';
    const fill = t => t.replace('{rival}', ri.length ? nm(pick(ri)) : 'Um rival').replace('{valor}', v).replace('{clube}', nm(car.club));
    car.inbox.push({ type: 'ev', id: e[0], t: fill(e[2]), x: fill(e[3]), o: e[4].map(o => ({ l: o[0], e: o[1] })) });
  }
  function rivals(d, car) { const uf = BR.stateOf(car.club), f = strength(d, car); return clubsAll(d, car).filter(id => id !== car.club && Math.abs(strength(d, car, id) - f) < 9 && (BR.stateOf(id) === uf || rnd() < .15)); }
  const isDerby = (d, car, id) => !!id && BR.stateOf(id) === BR.stateOf(car.club) && Math.abs(strength(d, car, id) - strength(d, car)) <= 8 && strength(d, car, id) >= derbyFloor(d, car);
  function derbyFloor(d, car) { const uf = BR.stateOf(car.club); const l = clubsAll(d, car).filter(id => BR.stateOf(id) === uf && id !== car.club).map(id => strength(d, car, id)).filter(x => Math.abs(x - strength(d, car)) <= 8).sort((a, b) => b - a); return l[Math.min(3, l.length - 1)] || 0; }

  function answer(d, car, i, k) {
    const it = car.inbox[i]; if (!it) return null;
    car.inbox.splice(i, 1);
    if (it.type === 'sp') return sponsorAnswer(d, car, it, k);
    if (it.type === 'job') { if (k === 0) { leave(d, car, 'Pediu demissão'); takeOver(d, car, it.club); return `Você é o novo técnico do ${nm(it.club)}.`; } apply(car, { dir: 6, tor: 7, ele: 4 }, 'Recusou outra proposta'); return 'A torcida gostou de saber que você ficou.'; }
    const o = it.o[k]; apply(car, o.e, it.t); return null;
  }

  /* ---------- patrocínio ---------- */
  const brl = v => { if (!v) return 'R$ 0'; const a = Math.abs(v), s = v < 0 ? '−' : ''; const n = (x, f) => x.toLocaleString('pt-BR', { maximumFractionDigits: f }); return a >= 1e9 ? `${s}R$ ${n(a / 1e9, 2)} bi` : a >= 1e6 ? `${s}R$ ${n(a / 1e6, a >= 1e7 ? 0 : 1)} mi` : `${s}R$ ${n(Math.round(a / 1e3), 0)} mil`; };
  function sponsor(d, car, slot) {
    const f = strength(d, car), used = new Set(car.deals.map(x => x.f));
    const l = D.SP[slot].filter(x => f >= x[2] && f <= x[3] && !used.has(x[0])); if (!l.length) return null;
    const x = pick(l), base = car.rev * D.SLOT[slot].k * (.75 + rnd() * .5) * (.8 + car.m.red / 250);
    const ask = slot === 'pes' ? pick([['gravar um comercial', { fis: -3, red: 5 }], ['duas aparições por mês', { ent: -2, red: 4 }]]) : pick([['uma visita do elenco por mês', { fis: -4 }], ['mudar a cor do segundo uniforme', { tor: -6 }], ['um amistoso no meio do ano', { fis: -6 }], ['nenhuma exigência extra', {}], ['sua presença nos eventos', { ent: -2 }]]);
    return { slot, f: x[0], n: x[1], bet: !!x[4], v: Math.round(base * (x[4] ? 1.35 : 1) / 1000) * 1000, y: pick([1, 1, 2, 2, 3]), ask: ask[0], e: { ...ask[1], ...(x[4] ? { tor: (ask[1].tor || 0) - 3 } : {}) } };
  }
  function offerSponsor(d, car) {
    const free = Object.keys(D.SLOT).filter(k => !car.deals.some(x => x.slot === k) && (k !== 'pes' || car.m.red > 58 || car.rep > 55));
    if (!free.length) return;
    const o = sponsor(d, car, pick(free)); if (!o) return;
    car.inbox.push({ type: 'sp', sp: o, t: o.slot === 'pes' ? `${o.n} quer você como garoto-propaganda` : `${o.n} quer patrocinar o ${nm(car.club)}`,
      x: `${D.SLOT[o.slot].n}: ${brl(o.v)} por ano, por ${o.y} ${o.y > 1 ? 'anos' : 'ano'}. Exigência: ${o.ask}.`,
      o: [{ l: 'Aceitar', e: { ...o.e, ...(o.slot === 'pes' ? { dir: -2 } : { cash: .001, dir: 4 }) } }, { l: 'Pedir mais dinheiro', n: 'pode melhorar ou acabar a conversa' }, { l: 'Recusar', e: o.slot === 'pes' ? { dir: 2 } : { dir: -4, ...(o.bet ? { tor: 4 } : {}) } }] });
  }
  function sponsorAnswer(d, car, it, k) {
    const o = it.sp;
    if (k === 1) {
      const ok = rnd() < .35 + car.m.red / 250 + car.rep / 400;
      if (!ok) { apply(car, { dir: -3 }, `Negócio com a ${o.n} acabou`); return `A ${o.n} desistiu da conversa.`; }
      o.v = Math.round(o.v * 1.3 / 1000) * 1000; sign(car, o); return `A ${o.n} topou: ${brl(o.v)} por ano.`;
    }
    if (k === 2) { apply(car, it.o[2].e, `Você recusou a ${o.n}`); return `Proposta da ${o.n} recusada.`; }
    sign(car, o); return `Contrato fechado com a ${o.n}.`;
  }
  function sign(car, o) { car.deals.push({ ...o, until: car.year + o.y - 1 }); apply(car, { ...o.e, ...(o.slot === 'pes' ? { dir: -2 } : { dir: 4 }) }, `Contrato com a ${o.n}`); if (o.slot !== 'pes') money(car, Math.round(o.v * .25), `Luvas da ${o.n}`); }

  /* ---------- estrutura e mercado ---------- */
  const ST = { ct: ['Centro de treinamento', 'o entrosamento sobe mais rápido'], med: ['Departamento médico', 'o físico volta mais rápido'], base: ['Categorias de base', 'força extra todo começo de ano'], ana: ['Análise de desempenho', 'relatório melhor do adversário'], est: ['Estádio', 'mais bilheteria e mais peso em casa'] };
  const stCost = (car, k) => Math.round(car.rev * [.035, .06, .095, .14][car.st[k] - 1]);
  const stWeeks = (car, k) => [6, 9, 13, 18][car.st[k] - 1];
  function build(car, k) { if (car.st[k] >= 5 || car.works.some(w => w.k === k) || car.cash < stCost(car, k)) return false; const c = stCost(car, k); money(car, -c, `Obra: ${ST[k][0].toLowerCase()}`); car.works.push({ k, end: car.slot + stWeeks(car, k) * 2 }); apply(car, { tor: 2, dir: 1 }, 'O clube está em obras'); return true; }
  const windowOpen = slot => { const w = weekOf(slot); return w <= 11 || (w >= 27 && w <= 34); };
  const MK = {
    peso: ['Reforço de peso', 'muda o patamar do time', .16, { tor: 6, ent: -6, red: 5 }, 1.7],
    pontual: ['Reforço pontual', 'resolve uma carência', .075, { ent: -3, tor: 2 }, .7],
    jovens: ['Apostar em jovens', 'pouco agora, mais nos próximos anos', .05, { ban: 6, ent: -2 }, .3],
    banco: ['Encorpar o banco', 'poupar titulares custa menos', .035, { ban: 12, ele: -2 }, .2],
    venda: ['Vender um destaque', 'dinheiro na hora', -.13, { tor: -8, ele: -5, dir: 5 }, -2]
  };
  const mkCost = (car, k) => Math.round(car.rev * MK[k][2] * (1 + .6 * (car.bought[k] || 0)) * (car.past === 'empresario' ? .9 : 1));
  function market(d, car, k) {
    if (!windowOpen(car.slot)) return false;
    const c = mkCost(car, k); if (k !== 'venda' && car.cash < c) return false;
    if (k === 'venda' && (car.bought.venda || 0) >= 2) return false;
    const s = season(d, car); s.boost = s.boost || {};
    s.boost[car.club] = Math.round(clamp((s.boost[car.club] || 0) + MK[k][4], -8, 5) * 10) / 10;
    if (k === 'jovens') car.youth = (car.youth || 0) + 1;
    money(car, k === 'venda' ? Math.abs(c) : -c, MK[k][0]); apply(car, MK[k][3], MK[k][0]); car.bought[k] = (car.bought[k] || 0) + 1;
    return true;
  }

  /* ---------- partida ---------- */
  const POS = { of: ['Ofensiva', 'mais gols dos dois lados'], eq: ['Equilibrada', 'sem riscos extras'], ca: ['Contra-ataque', 'boa contra quem se abre'], df: ['Defensiva', 'segura o resultado'] };
  const LIN = { max: ['Força máxima', 0, 15], mista: ['Mista', 2, 8], res: ['Reservas', 6, 2] };
  const TALK = { motivar: ['Motivar', 'moral sobe', { mor: 2 }, .3], cobrar: ['Cobrar', 'rende mais, elenco cai', { ele: -3 }, 1.3], acalmar: ['Acalmar', 'erra menos', { mor: 1 }, .1] };
  const linCost = (car, k) => Math.round(LIN[k][1] * (1.5 - car.at.ban / 100) * 10) / 10;
  function foeStyle(id) { const t = Engine.T(id), x = t.atk - t.def; return x >= 1.5 ? 'of' : x <= -1 ? 'df' : 'eq'; }
  const MATCHUP = { of: { of: [4, -4], eq: [4, -4], df: [4, -3] }, eq: { of: [0, 0], eq: [0, 0], df: [0, 0] }, ca: { of: [2.5, 1.5], eq: [1, 1], df: [-3, 1] }, df: { of: [-3, 5], eq: [-4, 4], df: [-5, 3] } };
  function mods(d, car, u, prep) {
    const foe = u.m.h === car.club ? u.m.a : u.m.h, home = u.m.h === car.club && !u.m.neutral, a = car.at;
    const base = (a.mor - 55) / 28 + (a.ent - 58) / 24 + clamp((a.fis - 74) / 9, -6, 1) + (home ? (car.m.tor - 50) / 55 + (car.st.est - 2) * .15 : 0) + car.temp.reduce((n, t) => n + t.v, 0) + (car.m.ele < 25 ? -2 : 0);
    const lin = -linCost(car, prep.lin), talk = TALK[prep.fala][3], [pa, pd] = MATCHUP[prep.pos][foeStyle(foe)], fit = styleTo(car.style) === prep.pos ? .6 : 0;
    const clip = x => clamp(x, -12, 12);
    return { atk: clip(base + lin + talk + pa + fit), def: clip(base + lin + talk * .6 + pd + fit + (prep.fala === 'acalmar' ? .8 : 0)) };
  }
  function withCar(d, car, comp, ex, fn) { BR.apply(season(d, car), comp); Engine.setExtra(ex ? { [car.club]: ex } : null); try { return fn(); } finally { Engine.setExtra(null); BR.release(); } }
  function chances(d, car, u, prep) { return withCar(d, car, u.c, mods(d, car, u, prep), () => { const p = Engine.probabilities(u.m.h, u.m.a, u.m.neutral); return u.m.h === car.club ? p : [p[2], p[1], p[0]]; }); }
  function isBig(d, car, u) {
    const foe = u.m.h === car.club ? u.m.a : u.m.h;
    if (isDerby(d, car, foe)) return 'Clássico';
    if (u.tie) { const st = Engine.locate(u.c, u.m.id); const n = st ? st.st.rounds[st.ri].ties.length : 9; if (n === 1) return 'Final'; if (u.leg === u.tie.m.length - 1) return 'Decisão'; }
    if (car.ult) return 'Ultimato';
    return null;
  }
  // começa o jogo: os outros jogos da data são simulados, e o primeiro trecho é sorteado e salvo (recarregar não muda nada)
  function kickoff(d, car, prep) {
    const u = upcoming(d, car, 1)[0]; if (!u || car.live) return null;
    const big = isBig(d, car, u); car.prep = { ...prep };
    const p = chances(d, car, u, prep), foe = u.m.h === car.club ? u.m.a : u.m.h, before = position(d, car);
    withCar(d, car, u.c, null, () => dayMatches(u.c).forEach(x => { if (x.m.id !== u.m.id) Reg.playOne(u.c, x.m.id); }));
    apply(car, TALK[prep.fala][2], 'Conversa no vestiário');
    car.live = { comp: u.c.id, id: u.m.id, home: u.m.h === car.club, foe, big, prep: { ...prep }, p, before, ev: [], gh: 0, ga: 0, seg: 0, stops: big ? [45, 70] : [60], from: 0, luck: null, adj: { atk: 0, def: 0 }, up: strength(d, car, foe) - strength(d, car) > 4 };
    const L = car.live, s = withCar(d, car, u.c, null, () => Engine.sigma()); L.luck = [Math.exp(s * Engine.gauss()), Math.exp(s * Engine.gauss())];
    segment(d, car); return car.live;
  }
  const uOf = (d, car) => { const c = d.comps.find(x => x.id === car.live.comp), l = Engine.locate(c, car.live.id); return { c, m: l.m, tie: l.tie, leg: l.leg }; };
  const CH = ['{t} acerta a trave', 'Goleiro salva o {o} em cima da linha', '{t} perde chance clara', 'Cobrança de falta do {t} passa raspando', 'Gol anulado do {t} por impedimento', 'Zagueiro do {o} tira de cabeça na pequena área', '{t} reclama de pênalti, o juiz manda seguir'];
  const GO = ['no contra-ataque', 'de cabeça', 'de fora da área', 'em bola parada', 'depois de bela troca de passes', 'no rebote', 'de pênalti', 'em chute cruzado'];
  function segment(d, car) {
    const L = car.live, u = uOf(d, car), to = L.stops[L.seg] || 90, len = (to - L.from) / 90;
    const ex = mods(d, car, u, L.prep); ex.atk += L.adj.atk; ex.def += L.adj.def;
    let [lh, la] = withCar(d, car, u.c, ex, () => Engine.lambdas(u.m.h, u.m.a, u.m.neutral));
    lh *= L.luck[0] * len; la *= L.luck[1] * len;
    const nh = Engine.poisson(lh), na = Engine.poisson(la), mins = n => Array.from({ length: n }, () => L.from + 1 + Math.floor(rnd() * (to - L.from)));
    const T = side => nm(side === 'h' ? u.m.h : u.m.a), ev = [];
    mins(nh).forEach(m => ev.push({ m, s: 'h', g: 1, t: `Gol do ${T('h')} ${pick(GO)}` })); mins(na).forEach(m => ev.push({ m, s: 'a', g: 1, t: `Gol do ${T('a')} ${pick(GO)}` }));
    mins(1 + Math.floor(rnd() * 2.4 * len * 2)).forEach(m => { const s = rnd() < lh / (lh + la) ? 'h' : 'a'; ev.push({ m, s, t: pick(CH).replace('{t}', T(s)).replace('{o}', T(s === 'h' ? 'a' : 'h')) }); });
    L.ev.push(...ev.sort((a, b) => a.m - b.m)); L.gh += nh; L.ga += na; L.to = to;
  }
  // intervenções: mudam ataque e defesa do trecho seguinte
  const MOVES = {
    manter: ['Manter como está', 'o time segue o plano', 0, 0, {}], ataque: ['Colocar mais um atacante', 'ataque sobe, defesa cai', 5, -5, {}], meio: ['Reforçar o meio', 'controla o jogo, menos chances', -1.5, 2.5, {}],
    fechar: ['Fechar a casinha', 'defesa sobe, ataque cai', -5, 5, {}], folego: ['Trocar quem está cansado', 'mais fôlego no fim', 1.5, 1.5, { fis: 3 }], bronca: ['Dar uma bronca', 'time acorda, elenco cai', 2.6, 1, { ele: -3 }]
  };
  function movesFor(car) { const L = car.live, me = L.home ? L.gh - L.ga : L.ga - L.gh; return me > 0 ? ['manter', 'fechar', 'meio', 'folego'] : me < 0 ? ['ataque', 'bronca', 'folego', 'manter'] : ['ataque', 'meio', 'folego', 'manter']; }
  function intervene(d, car, k) {
    const L = car.live; if (!L || L.seg >= L.stops.length) return;
    const M = MOVES[k]; const bench = .6 + car.at.ban / 150;
    L.adj = { atk: L.adj.atk + (M[2] > 0 ? M[2] * bench : M[2]), def: L.adj.def + (M[3] > 0 ? M[3] * bench : M[3]) };
    apply(car, M[4], 'Mudança durante o jogo'); L.ev.push({ m: L.to, s: 'x', t: M[0] }); L.from = L.to; L.seg++;
    segment(d, car);
  }
  function finish(d, car) {
    const L = car.live, u = uOf(d, car), loc = Engine.locate(u.c, u.m.id);
    let pen = null;
    if (Engine.needsPens(loc, L.gh, L.ga)) { const p = withCar(d, car, u.c, null, () => Engine.shootout(Engine.T(u.m.h), Engine.T(u.m.a))); pen = [p.h, p.a]; }
    Engine.setResult(u.c, u.m.id, L.gh, L.ga, pen); u.c.tcPtr++;
    const gf = L.home ? L.gh : L.ga, ga = L.home ? L.ga : L.gh, my = pen ? (L.home ? pen[0] > pen[1] : pen[1] > pen[0]) : null;
    const pts = gf > ga ? 3 : gf === ga ? 1 : 0, exp = 3 * L.p[0] + L.p[1], diff = pts - exp, w = (L.big ? 1.5 : 1) * (u.c.part.startsWith('EST:') && main(d, car) !== u.c ? .7 : 1);
    const res = pen ? (my ? 'classificação nos pênaltis' : 'queda nos pênaltis') : pts === 3 ? 'Vitória' : pts === 1 ? 'Empate' : 'Derrota';
    const why = `${pen ? res[0].toUpperCase() + res.slice(1) : res} contra o ${nm(L.foe)}`;
    const k = pen ? (my ? 4 : -4) : 0;
    apply(car, { dir: diff * 1.9 * w + k * .5, tor: diff * 2.7 * w + (L.big && pts === 3 ? 3 : 0) + k, ele: diff * 1.1 + k * .5, red: Math.abs(diff) * 1.1 * (pts ? 1 : -.8) * w, mor: diff * 3.4 + k }, why);
    car.at.fis = clamp(car.at.fis - LIN[L.prep.lin][2] * (car.train === 'tatico' ? 1.05 : 1), 0, 100);
    car.at.ent = clamp(car.at.ent + (L.prep.lin === 'max' ? 1 : L.prep.lin === 'mista' ? .3 : -1) + (L.prep.pos === car.lastPos ? .5 : -.6), 0, 100); car.lastPos = L.prep.pos;
    if (L.home) money(car, Math.round(car.rev * .0035 * (.5 + car.m.tor / 100) * (.8 + car.st.est * .12) * (L.big ? 1.6 : 1)), 'Bilheteria');
    const r = { y: car.year, slot: car.slot, comp: u.c.id, cn: u.c.name, foe: L.foe, home: L.home, gf, ga, pen: pen ? (L.home ? pen : [pen[1], pen[0]]) : null, big: L.big };
    car.results.unshift(r); car.results = car.results.slice(0, 80); car.games++;
    // redes
    const key = pts === 3 || my ? 'w' : pts === 0 || my === false ? 'l' : 'e';
    feed(car, Engine.shuffle(D.TW[key]).slice(0, 3).map(t => [t[0], t[1], t[2].replace('{tec}', car.name).replace('{clube}', nm(car.club)).replace('{riv}', nm(L.foe)).replace('{gf}', gf).replace('{ga}', ga)]));
    promisesCheck(car, pts === 3 || my === true); ultimatum(d, car, pts);
    // título?
    if (u.c.champion === car.club) { car.titles.push({ y: car.year, n: u.c.name, club: car.club }); const v = { A: 14, LIB: 18, CDB: 11, SULA: 9, B: 7, C: 5, D: 5 }[u.c.part] || 4; apply(car, { dir: 18, tor: 22, ele: 14, red: 14, mor: 15, rep: v * .6, cash: .025 }, `Campeão: ${u.c.name}`); log(car, `Campeão: ${u.c.name}`); }
    // coletiva: 1 pergunta em jogo comum, 2 nos grandes
    if (!car.fired) {
      let run = 0, lose = 0; for (const q of car.results) { if (q.gf > q.ga) run++; else break; } for (const q of car.results) { if (q.gf < q.ga) lose++; else break; }
      const R = { w: pts === 3, l: pts === 0, e: pts === 1, diff: gf - ga, home: L.home, away: !L.home, up: L.up, run, lose, fis: car.at.fis, m: car.m, big: L.big };
      const abs = car.games, ok = D.PR.filter(q => q[1](R) && (!car.seen['p' + q[0]] || abs - car.seen['p' + q[0]] > 7)), spec = ok.filter(q => q[0][0] !== 'g'), gen = ok.filter(q => q[0][0] === 'g');
      const qs = [spec.length ? pick(spec) : pick(gen.length ? gen : D.PR.filter(q => q[0][0] === 'g')), ...(L.big && gen.length ? [pick(gen)] : [])].filter((q, i, a) => q && a.indexOf(q) === i);
      qs.forEach(q => { car.seen['p' + q[0]] = abs; });
      car.press = { r, qs: qs.map(q => ({ q: q[2], o: q[3].map(o => ({ l: o[0], e: o[1], p: o[2] })) })), i: 0 };
    }
    car.live = null; return r;
  }
  function pressAnswer(car, k) {
    const P = car.press; if (!P) return; const o = P.qs[P.i].o[k];
    apply(car, o.e, 'Sua resposta na coletiva'); if (o.p === 'win') car.promises.push({ t: 'Vencer o próximo jogo', left: 1 });
    P.i++; if (P.i >= P.qs.length) car.press = null;
  }
  function promisesCheck(car, won) {
    car.promises = car.promises.filter(p => { p.left--; if (won) { apply(car, { tor: 5, red: 6, ele: 2 }, 'Promessa cumprida'); return false; } if (p.left <= 0) { apply(car, { tor: -7, red: -5, dir: -3 }, 'Promessa quebrada'); return false; } return true; });
  }
  function ultimatum(d, car, pts) {
    if (car.ult) {
      car.ult.left--; car.ult.pts += pts;
      if (car.ult.pts >= 4) { car.ult = null; car.m.dir = Math.max(car.m.dir, 34); car.last.dir = 'Você sobreviveu ao ultimato'; return; }
      if (car.ult.left <= 0) {
        if (car.m.ele >= 68 && !car.saved) { car.saved = true; car.ult = { left: 3, pts: 0 }; car.last.dir = 'O elenco pediu a sua permanência'; feed(car, [['Repórter de Campo', 'jornalista', `Jogadores do ${nm(car.club)} foram ao presidente pedir que ${car.name} fique.`]]); return; }
        fire(d, car);
      }
    } else if (car.m.dir < 24 && car.results.length >= 4) { car.ult = { left: 3, pts: 0 }; car.last.dir = 'Ultimato: 4 pontos em 3 jogos'; feed(car, [['Repórter de Campo', 'jornalista', `Diretoria do ${nm(car.club)} dá ultimato: 4 pontos nos próximos 3 jogos.`]]); }
  }
  function leave(d, car, how) {
    const R = car.results.filter(r => r.y === car.year);
    car.hist.unshift({ y: car.year, club: car.club, how, pos: position(d, car), comp: (d.comps.find(c => c.id === car.goal.comp) || {}).name, w: R.filter(r => r.gf > r.ga).length, e: R.filter(r => r.gf === r.ga).length, l: R.filter(r => r.gf < r.ga).length });
    log(car, `${how}: ${nm(car.club)}`);
  }
  function fire(d, car) { leave(d, car, 'Demitido'); car.rep = clamp(car.rep - 7, 3, 100); car.fired = true; car.was = car.club; car.press = null; car.inbox = []; car.ult = null; car.offers = offers(d, car, 3, { not: car.was, live: true }); if (!car.offers.length) car.offers = offers(d, car, 3, { not: car.was }); }

  /* ---------- avançar ---------- */
  const blocked = car => !!(car.live || car.press || car.inbox.length || car.offers || car.end);
  // joga o que vence nesta data; para se o clube tiver jogo
  function advance(d, car) {
    if (blocked(car)) return;
    const s = season(d, car);
    for (let g = 0; g < 120; g++) {
      const due = BR.compsOf(d, s).filter(c => !Reg.finished(c) && slotFor(c, 0) <= car.slot).sort((a, b) => (a.part === 'LIB' ? -1 : 0) - (b.part === 'LIB' ? -1 : 0));
      const mine = due.find(c => dayMatches(c).some(x => x.m.h === car.club || x.m.a === car.club));
      due.filter(c => c !== mine).forEach(c => { if (dayMatches(c).some(x => x.m.h === car.club || x.m.a === car.club)) return; BR.prepare(d, c); if (Reg.awaiting(c) >= 0 && !dayMatches(c).length) return; withCar(d, car, c, null, () => Reg.step(c)); c.tcPtr++; });
      if (mine) return 'jogo';
      if (car.slot >= LAST || !alive(d, car)) { close(d, car); return 'fim'; }
      if (car.slot % 2) weekly(d, car);
      const m0 = dateOf(car.year, car.slot).getMonth(); car.slot++;
      if (dateOf(car.year, car.slot).getMonth() !== m0) monthly(d, car, m0);
      if (car.inbox.length) return 'evento';
    }
  }
  function monthly(d, car, mo) {
    const R = car.results.filter(r => r.y === car.year && dateOf(r.y, r.slot).getMonth() === mo); if (R.length < 2) return;
    const v = R.filter(r => r.gf > r.ga).length, e = R.filter(r => r.gf === r.ga).length, l = R.length - v - e, pc = (v * 3 + e) / (R.length * 3);
    const k = pc >= .72 ? 'otima' : pc >= .52 ? 'boa' : pc >= .34 ? 'media' : 'ruim', uf = BR.stateOf(car.club);
    const pool = D.JN.filter(j => j.nat || j.uf === uf), j = pick([...pool, ...pool.filter(x => x.uf === uf), ...pool.filter(x => x.uf === uf)]);
    const pos = position(d, car), c = d.comps.find(x => x.id === car.goal.comp), started = c && Engine.allMatches(c).some(x => x.played && (x.h === car.club || x.a === car.club));
    const fill = t => t.replace('{clube}', nm(car.club)).replace('{tec}', car.name).replace('{v}', v === 1 && /vitórias/.test(t) ? v : v).replace('{e}', e).replace('{d}', l).replace('{j}', R.length).replace('{pos}', started && pos ? `${pos}º lugar no ${c.name.replace(/ \d{4}.*$/, '')}.` : '');
    const paper = { n: j.n, f: j.f, t: j.t, h: fill(pick(D.HD[k][j.t])), s: fill(D.SUB[k]).replace(/\b1 vitórias/, '1 vitória').replace(/\b1 empates/, '1 empate').replace(/\b1 derrotas/, '1 derrota'), k, y: car.year, mo };
    car.papers.unshift(paper); car.papers = car.papers.slice(0, 24);
    const z = { otima: 4, boa: 2, media: -1, ruim: -4 }[k] * (.6 + j.t * .4); apply(car, { red: z, dir: z * .6 }, `Manchete: ${j.n}`);
  }

  /* ---------- fim de ano ---------- */
  function close(d, car) {
    const s = season(d, car); BR.withBoost(s, () => BR.finishAll(d, s));
    const pos = position(d, car), G = car.goal, ok = pos != null && pos <= G.n, c = d.comps.find(x => x.id === G.comp);
    const champ = compsWith(d, car).filter(x => x.champion === car.club).map(x => x.name);
    // campeão numa data simulada no fechamento (não deve acontecer) também conta
    champ.forEach(n => { if (!car.titles.some(t => t.y === car.year && t.n === n)) car.titles.push({ y: car.year, n, club: car.club }); });
    const over = pos ? (G.rank - pos) / Math.max(4, G.N) : 0;
    apply(car, ok ? { dir: 14, tor: 8 } : (pos && pos <= G.n + 2 ? { dir: -9, tor: -5 } : { dir: -17, tor: -8 }), ok ? 'Meta cumprida' : 'Meta não cumprida');
    const gain = (ok ? 3.5 : -3.5) + over * 15, ceil = repFor(strength(d, car)) + 14;   // clube pequeno só leva até certo ponto
    car.rep = clamp(Math.round((car.rep + (gain > 0 && car.rep > ceil ? gain * .15 : gain)) * 10) / 10, 3, 100);
    const sacked = !ok && car.m.dir < 34;
    leave(d, car, sacked ? 'Demitido' : 'Temporada completa');
    const f = strength(d, car);
    const of = offers(d, car, 3).filter(id => sacked || strength(d, car, id) > f - 2);
    car.end = { pos, ok, label: G.label, comp: c.name, champ, sacked, offers: sacked && !of.length ? offers(d, car, 3) : of };
  }
  function nextYear(d, car, club) {
    const stay = club === car.club, old = season(d, car), s = BR.createNext(d, old);
    tag(d, s, car.id); schedule(d, s);
    BR.removeSeason(d, old); s.prev = null;
    if (stay) { s.boost = s.boost || {}; s.boost[club] = Math.round(clamp((s.boost[club] || 0) + car.st.base * .25 + (car.youth || 0) * .8, -8, 5) * 10) / 10; }
    car.youth = 0; car.season = s.id; car.year = s.year; car.slot = 4; car.end = null; car.bought = {}; car.temp = [];
    if (!stay) { car.club = null; takeOver(d, car, club); }
    else {
      const f = strength(d, car); car.rev = Math.round(car.rev * .75 + revOf((baseF(club) + f) / 2) * .25); car.goal = goalFor(d, car); car.at.fis = 92; car.at.mor = Math.round((car.at.mor + 55) / 2); car.ult = null; car.saved = false; car.promises = [];
      const gone = car.deals.filter(x => x.until < car.year); car.deals = car.deals.filter(x => x.until >= car.year); car.works.forEach(w => { w.end -= LAST - 3; });
      gone.forEach(x => feed(car, [['Repórter de Campo', 'jornalista', `Fim do contrato: a ${x.n} deixa o ${nm(club)}.`]])); log(car, `Segue no ${nm(club)}`);
    }
  }
  function remove(d, car) { const s = season(d, car); if (s) BR.removeSeason(d, s); d.comps = d.comps.filter(c => c.tc !== car.id); d.brSeasons = (d.brSeasons || []).filter(x => x.tc !== car.id); d.careers = list(d).filter(c => c !== car); }
  return { pending, pool, list, get, create, takeOver, clubsAll, offers, upcoming, alive, advance, blocked, kickoff, intervene, finish, pressAnswer, answer, movesFor, MOVES, POS, LIN, TALK, TRAIN, linCost, chances, foeStyle, isBig, position, strength, goalFor, hint, brl, build, ST, stCost, stWeeks, market, MK, mkCost, windowOpen, nextYear, remove, season, compsWith, dateOf, weekOf, isFifa, formPts, isTC, main, repFor, baseF, maxF, slotFor, LAST };
})();
globalThis.TC = TC;

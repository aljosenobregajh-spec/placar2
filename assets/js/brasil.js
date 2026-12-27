/* Placar — Modo Brasil: temporadas seguidas com Séries A, B, C e D, Copa do Brasil, Libertadores,
   Sul-Americana e os estaduais (que definem a Série D e a Copa do Brasil do ano seguinte).
   Só lógica; a tela fica em br-ui.js. */

const BR = (() => {
  const B27 = globalThis.BR27, BB = globalThis.BRB;
  const PARTS = [['A', 'Série A'], ['B', 'Série B'], ['C', 'Série C'], ['D', 'Série D'], ['CDB', 'Copa do Brasil'], ['NE', 'Nordeste'], ['VERDE', 'Copa Verde'], ['LIB', 'Libertadores'], ['SULA', 'Sul-Americana']];
  const TPL = { A: 'brasileirao-2027', B: 'serieb-2027', C: 'seriec-2027', D: 'seried-2027', CDB: 'copa-do-brasil-2027', NE: 'nordeste-2027', VERDE: 'copa-verde-2027', LIB: 'libertadores-2027', SULA: 'sudamericana-2027' };
  const EST = { 'acreano-2027': 'AC', 'alagoano-2027': 'AL', 'amapaense-2027': 'AP', 'amazonense-2027': 'AM', 'baiano-2027': 'BA', 'brasiliense-2027': 'DF', 'capixaba-2027': 'ES',
    'carioca-2027': 'RJ', 'catarinense-2027': 'SC', 'cearense-2027': 'CE', 'gaucho-2027': 'RS', 'goiano-2027': 'GO', 'maranhense-2027': 'MA', 'matogrossense-2027': 'MT',
    'mineiro-2027': 'MG', 'paraense-2027': 'PA', 'paraibano-2027': 'PB', 'paranaense-2027': 'PR', 'paulista-2027': 'SP', 'pernambucano-2627': 'PE', 'piauiense-2027': 'PI',
    'potiguar-2027': 'RN', 'rondoniense-2027': 'RO', 'roraimense-2027': 'RR', 'sergipano-2027': 'SE', 'sulmatogrossense-2027': 'MS', 'tocantinense-2027': 'TO' };
  const REGION = { N: ['AC', 'AP', 'AM', 'PA', 'RO', 'RR', 'TO'], NE: ['AL', 'BA', 'CE', 'MA', 'PB', 'PE', 'PI', 'RN', 'SE'], CO: ['DF', 'GO', 'MT', 'MS'], SSE: ['ES', 'MG', 'RJ', 'SP', 'PR', 'RS', 'SC'] };
  const REGION_CUP = { NE: 'Copa do Nordeste', N: 'Copa Norte', CO: 'Copa Centro-Oeste', SSE: 'Copa Sul-Sudeste' };
  const tpl = id => TEMPLATES.find(t => t.id === id);
  const uniq = a => [...new Set(a.filter(Boolean))];
  const rating = id => { const t = Engine.T(id); return t.atk + t.def; };

  // estado de cada clube (estaduais, listas de 2027 e a liga do cadastro)
  const STATE = {};
  Object.entries(EST).forEach(([tid, uf]) => { const t = tpl(tid); if (t) Object.values(t.entries).flat().forEach(id => { STATE[id] = STATE[id] || uf; }); });
  [B27.Dstate, B27.CDBstate].forEach(m => Object.entries(m).forEach(([uf, l]) => l.forEach(id => { STATE[id] = STATE[id] || uf; })));
  BASE_TEAMS.forEach(t => { const m = /^BRA-([A-Z]{2})$/.exec(t.league); if (m && !STATE[t.id]) STATE[t.id] = m[1]; });
  const stateOf = id => STATE[id] || null;
  const regionOf = id => Object.keys(REGION).find(r => REGION[r].includes(stateOf(id))) || null;

  // vagas por estado (base 2027): Série D sem os rebaixados da C 2026; Copa do Brasil sem Série A e sem os que entram na 3ª fase
  const REL_C26 = ['confianca', 'itabaiana'];
  const quota = (map, skip) => Object.fromEntries(Object.entries(map).map(([uf, l]) => [uf, l.filter(id => !skip.includes(id)).length]));
  const QD = quota(B27.Dstate, REL_C26), QCDB = quota(B27.CDBstate, [...B27.CDB.a, ...B27.CDB.f3]);

  /* ---------- ligas estrangeiras (simuladas em segundo plano) ---------- */
  const INT = [['ARG', 'Argentina', 'liga-profesional-argentina'], ['URU', 'Uruguai', 'liga-auf-uruguaya'], ['PAR', 'Paraguai', 'copa-de-primera-paraguai'], ['CHI', 'Chile', 'liga-de-primera-chile'],
    ['BOL', 'Bolívia', 'liga-bolivia'], ['PER', 'Peru', 'liga-1-peru'], ['ECU', 'Equador', 'ligapro-equador'], ['COL', 'Colômbia', 'liga-betplay'], ['VEN', 'Venezuela', 'liga-futve']];
  const lgOf = id => Engine.T(id).league;
  // vagas de cada país (estrutura de 2027): grupos, 2ª fase, 1ª fase e Sul-Americana
  const HOLD27 = ['palmeiras', 'boca'];
  const QI = {};
  INT.forEach(([k]) => {
    const n = l => l.filter(id => !HOLD27.includes(id) && (BASE_TEAMS.find(t => t.id === id) || {}).league === k).length;
    QI[k] = { g: n(B27.LIB.g), f2: n(B27.LIB.f2), f1: n(B27.LIB.f1), su: k === 'ARG' ? 6 : 4 };
  });
  // pela lista de 2027 (clubes 'SAM' etc. contam no país pela posição da lista)
  QI.BOL = { g: 2, f2: 1, f1: 1, su: 4 };
  const intTpl = k => {
    const id = 'br-int-' + k;
    let t = TEMPLATES.find(x => x.id === id);
    if (t) return t;
    const [, nm, logo] = INT.find(x => x[0] === k), q = QI[k], Z = ZONE_COLORS;
    const a = q.g, b = a + q.f2 + q.f1, c = b + q.su;
    const zones = [{ from: 1, to: a, color: Z.lib, label: 'Libertadores (fase de grupos)' }, { from: a + 1, to: b, color: Z.prelib, label: 'Libertadores (fases prévias)' }, { from: b + 1, to: c, color: Z.sula, label: 'Sul-Americana' }];
    t = { id, name: `Liga ${nm}`, group: '_oculto', icon: 'league', crest: logo ? `assets/logos/${logo}.png` : null, entries: { main: [] }, roles: { main: 'Clubes' }, champion: { phase: 0 },
      phases: [{ type: 'rr', name: 'Tabela anual', teams: { entry: 'main' }, legs: 1, tiebreak: ['pts', 'gd', 'gf', 'w'], zones }],
      rules: [`Liga simulada em segundo plano no Modo Brasil: todos contra todos em turno único, numa tabela anual.`,
        `Vagas do ano seguinte: ${a} na fase de grupos da Libertadores, ${q.f2 + q.f1} nas fases prévias e ${q.su} na Sul-Americana, pela ordem da tabela. Quem já tiver vaga como campeão continental abre espaço para o próximo.`],
      notes: ['Formato simplificado: os campeonatos reais têm Apertura, Clausura, copas e playoffs. Aqui tudo vira uma tabela única para definir os classificados.'], sources: [] };
    TEMPLATES.push(t);
    return t;
  };

  // temporadas de uma carreira do Modo Técnico (s.tc) usam a mesma lógica, mas não aparecem nas listas do Modo Brasil
  const allSeasons = d => d.brSeasons || [];
  const seasons = d => allSeasons(d).filter(s => !s.tc);
  const season = (d, id) => allSeasons(d).find(s => s.id === id);
  const compsOf = (d, s) => d.comps.filter(c => c.brs === s.id);
  const part = (d, s, k) => d.comps.find(c => c.brs === s.id && c.part === k);
  const estaduais = (d, s) => compsOf(d, s).filter(c => c.part.startsWith('EST:'));
  const foreign = (d, s) => compsOf(d, s).filter(c => c.part.startsWith('INT:'));

  function mk(d, s, key, t, built, entries, name) {
    const T = built ? { ...t, build: () => built } : t;
    const c = Reg.create(T, entries, name);
    c.brs = s.id; c.part = key; c.crest = t.crest || null;
    d.comps.push(c);
    return c;
  }
  const estName = (t, y) => (t.id === 'pernambucano-2627' ? `Campeonato Pernambucano ${y}` : t.name.replace('2027', y));

  /* ---------- copas regionais (Nordeste e Verde = Copa Norte + Copa Centro-Oeste) ---------- */
  function mkRegional(d, s) {
    const R = s.rosters, y = s.year;
    if (R.NE && !part(d, s, 'NE')) mk(d, s, 'NE', tpl(TPL.NE), BB.nordeste(), { teams: R.NE }, `Copa do Nordeste ${y}`);
    if (R.VERDE && !part(d, s, 'VERDE')) mk(d, s, 'VERDE', tpl(TPL.VERDE), BB.verde(), R.VERDE, `Copa Verde ${y}`);
  }
  // temporadas criadas antes das copas regionais: monta as duas com o que der
  function ensure(d, s) {
    if (s) compsOf(d, s).forEach(Conmebol.fix);
    if (!s || (s.rosters.NE && s.rosters.VERDE)) return mkRegional(d, s);
    const prev = s.prev && season(d, s.prev);
    const R = prev && Reg.finished(part(d, prev, 'A') || {}) ? regionalRosters(d, prev, s.rosters) : { NE: B27.NE.slice(), VERDE: JSON.parse(JSON.stringify(B27.VERDE)) };
    s.rosters.NE = s.rosters.NE || R.NE; s.rosters.VERDE = s.rosters.VERDE || R.VERDE;
    mkRegional(d, s);
  }
  // participantes do ano seguinte: os melhores de cada estado nos estaduais, sem quem joga Libertadores/Sul-Americana
  function regionalRosters(d, s, next) {
    const conm = [...next.LIB.g, ...next.LIB.f2, ...next.LIB.f1, ...next.SULA.direct, ...next.SULA.f1];
    const pick = (q, prevList) => {
      const n = Object.values(q).reduce((a, b) => a + b, 0);
      const got = statePicks(d, s, q, conm, n);
      const pool = Object.keys(q).flatMap(uf => BASE_TEAMS.filter(t => stateOf(t.id) === uf).map(t => t.id));
      return fill(got, n, [...(prevList || []), ...pool], conm);
    };
    const R = s.rosters;
    const ne = pick(B27.QNE, R.NE);
    const N = BB.split2(pick(B27.QN, R.VERDE && [...R.VERDE.n1, ...R.VERDE.n2])), C = BB.split2(pick(B27.QCO, R.VERDE && [...R.VERDE.c1, ...R.VERDE.c2]));
    return { NE: ne, VERDE: { n1: N[0], n2: N[1], c1: C[0], c2: C[1] } };
  }
  // quem fica com a vaga de uma copa: o campeão; se ele já estiver na Série A, o vice e depois os semifinalistas
  function cupPick(c, phase, ban) {
    if (!c || !c.stages[phase]) return null;
    const st = c.stages[phase], rds = st.rounds || [];
    const order = [];
    for (let r = rds.length - 1; r >= 0; r--) rds[r].ties.forEach(t => { [t.w, t.a, t.b].forEach(id => { if (id && !order.includes(id)) order.push(id); }); });
    return order.find(id => !ban.has(id)) || null;
  }

  /* ---------- criação ---------- */
  function rosters2027() {
    return {
      A: B27.A.slice(), B: B27.B.slice(), C: B27.C.slice(), D: B27.D.slice(),
      CDB: JSON.parse(JSON.stringify(B27.CDB)), LIB: JSON.parse(JSON.stringify(B27.LIB)),
      SULA: { direct: B27.SULA.direct.slice(), f1: B27.SULA.f1.slice() },
      NE: B27.NE.slice(), VERDE: JSON.parse(JSON.stringify(B27.VERDE))
    };
  }
  function createSeason(d, { year, rosters, prev }) {
    const R = rosters || rosters2027(), y = year || 2027;
    const s = { id: Engine.uid(), year: y, name: `Temporada ${y}`, created: Date.now(), prev: prev || null, rosters: R };
    d.brSeasons = d.brSeasons || [];
    d.brSeasons.push(s);
    mk(d, s, 'A', tpl(TPL.A), BB.serieA(y), { main: R.A }, `Brasileirão Série A ${y}`);
    mk(d, s, 'B', tpl(TPL.B), BB.serieB(), { main: R.B }, `Brasileirão Série B ${y}`);
    const cC = mk(d, s, 'C', tpl(TPL.C), R.C.length === 24 ? BB.serieC24() : BB.serieC28(), { main: R.C }, `Brasileirão Série C ${y}`);
    if (R.C.length !== 24) cC.short = `${R.C.length} clubes · 2 grupos + quadrangulares + final`;
    mk(d, s, 'D', tpl(TPL.D), BB.serieD(), { main: R.D }, `Brasileirão Série D ${y}`);
    mk(d, s, 'CDB', tpl(TPL.CDB), BB.copa(R.CDB), { a: R.CDB.a, f3: R.CDB.f3, base: R.CDB.base }, `Copa do Brasil ${y}`);
    mkRegional(d, s);
    mk(d, s, 'LIB', tpl(TPL.LIB), BB.lib(), { g: R.LIB.g, f2: R.LIB.f2, f1: R.LIB.f1 }, `Copa Libertadores ${y}`);
    mk(d, s, 'SULA', tpl(TPL.SULA), BB.sula(), { direct: R.SULA.direct, f1: R.SULA.f1, libF3: [], lib3: [] }, `Copa Sul-Americana ${y}`);
    INT.forEach(([k, nm]) => {
      const ids = BASE_TEAMS.filter(t => t.league === k).map(t => t.id);
      if (ids.length < 4) return;
      const c = mk(d, s, 'INT:' + k, intTpl(k), null, { main: ids }, `Liga ${nm} ${y}`);
      c.short = `${ids.length} clubes · turno único · simulada em segundo plano`;
    });
    Object.keys(EST).forEach(tid => { const t = tpl(tid); if (t) mk(d, s, 'EST:' + tid, t, null, JSON.parse(JSON.stringify(t.entries)), estName(t, y)); });
    return s;
  }

  // a Sul-Americana recebe automaticamente os clubes que caem da Libertadores
  function prepare(d, comp) {
    if (comp && comp.brs && comp.part.startsWith('INT:') && !comp.crest) comp.crest = intTpl(comp.part.slice(4)).crest;
    if (!comp || !comp.brs || comp.part !== 'SULA') return;
    const s = season(d, comp.brs), L = s && part(d, s, 'LIB');
    if (!L) return;
    const a = Reg.awaiting(comp);
    if (a < 0) return;
    const role = comp.spec[a].confirm.role;
    const ready = role === 'libF3' ? Reg.stageDone(L, 2) : Reg.stageDone(L, 3);
    if (!ready) return;
    comp.entries[role] = role === 'libF3' ? Reg.resolve(L, { phase: 2, roundLosers: 0 }) : Reg.resolve(L, { phase: 3, perGroup: [3, 3] });
    Reg.confirm(comp, a);
  }
  // o que a Sul-Americana está esperando da Libertadores (texto para a tela)
  function waitingFor(d, comp) {
    if (!comp || comp.part !== 'SULA') return null;
    const a = Reg.awaiting(comp);
    if (a < 0) return null;
    return comp.spec[a].confirm.role === 'libF3' ? 'a 3ª fase da Libertadores terminar' : 'a fase de grupos da Libertadores terminar';
  }

  /* ---------- classificação final de um campeonato (para vagas) ---------- */
  function finalOrder(c) {
    if (!c || !c.stages[0]) return [];
    const key = {};
    const st0 = c.stages[0];
    if (st0.type === 'rr') {
      st0.groups.forEach((g, gi) => Reg.rank(c, 0, gi).forEach((r, p) => { key[r.id] = { ko: -1, p, pts: r.p, sg: r.sg }; }));
    } else (st0.entrants || []).forEach((id, p) => { key[id] = { ko: -1, p: 99 + p, pts: 0, sg: 0 }; });
    c.stages.forEach((st, si) => {
      if (!st || st.type !== 'knockout') return;
      st.rounds.forEach((rd, ri) => rd.ties.forEach(t => [t.a, t.b].filter(Boolean).forEach(id => {
        key[id] = key[id] || { ko: -1, p: 999, pts: 0, sg: 0 };
        key[id].ko = Math.max(key[id].ko, si * 10 + ri + (t.w === id && ri === st.rounds.length - 1 ? 1 : 0));
      })));
    });
    if (c.champion && key[c.champion]) key[c.champion].ko = 1e6;
    return Object.keys(key).sort((x, y) => key[y].ko - key[x].ko || key[x].p - key[y].p || key[y].pts - key[x].pts || key[y].sg - key[x].sg);
  }
  const tableOrder = c => (c && c.stages[0] ? Reg.rank(c, 0, 0).map(r => r.id) : []);
  const out = (c, label) => { const o = Reg.outcomes(c, tplOfComp(c)).find(x => x.label === label); return o ? o.ids : []; };
  const tplOfComp = c => TEMPLATES.find(t => t.id === c.template) || {};

  /* ---------- vagas brasileiras na Libertadores e Sul-Americana do ano seguinte ---------- */
  // devolve { holders, group, f2, sula, byPos } com o que já dá para saber
  function berths(d, s) {
    const A = part(d, s, 'A'), L = part(d, s, 'LIB'), SU = part(d, s, 'SULA'), CB = part(d, s, 'CDB');
    const order = tableOrder(A);
    const holders = uniq([L && L.champion, SU && SU.champion]);
    const cdb = CB && CB.champion;
    const taken = new Set(holders), group = [], f2 = [], sula = [];
    const next = () => order.find(id => !taken.has(id));
    for (let k = 0; k < 4; k++) { const id = next(); if (id) { group.push(id); taken.add(id); } }
    // vaga do campeão da Copa do Brasil: só entra quando a copa acabar; se ele já tiver vaga, passa ao próximo da tabela
    let cdbVice = null;
    if (cdb && !taken.has(cdb)) { group.push(cdb); taken.add(cdb); }
    else if (cdb) {
      // campeão já classificado: a vaga vai para o vice da Copa do Brasil (como o Grêmio em 2026); se ele também já tiver vaga, passa ao próximo da tabela
      const st = CB.stages[CB.stages.length - 1], fin = st && st.rounds && st.rounds[st.rounds.length - 1] && st.rounds[st.rounds.length - 1].ties[0];
      const vice = fin ? (fin.w === fin.a ? fin.b : fin.a) : null;
      const id = vice && !taken.has(vice) ? vice : next();
      if (id) { group.push(id); taken.add(id); if (id === vice) cdbVice = vice; }
    }
    for (let k = 0; k < 2; k++) { const id = next(); if (id) { f2.push(id); taken.add(id); } }
    const rel = new Set(order.slice(16));
    for (const id of order) { if (sula.length >= 6) break; if (!taken.has(id) && !rel.has(id)) { sula.push(id); taken.add(id); } }
    return { holders, lib: L && L.champion, sul: SU && SU.champion, cdb, cdbVice, group, f2, sula, order };
  }
  // faixas coloridas da Série A, ajustadas aos campeões já conhecidos
  const HOLDER = '#1F5F17', CDBC = '#2F8F6A';
  function zonesA(d, s) {
    const b = berths(d, s), Z = ZONE_COLORS, lab = {};
    const put = (id, color, label) => { const p = b.order.indexOf(id); if (p >= 0 && !lab[p]) lab[p] = { color, label }; };
    if (b.lib) put(b.lib, HOLDER, 'Libertadores (atual campeão da Libertadores)');
    if (b.sul) put(b.sul, HOLDER, 'Libertadores (atual campeão da Sul-Americana)');
    b.group.forEach(id => put(id, id === b.cdb || id === b.cdbVice ? CDBC : Z.lib, id === b.cdb ? 'Libertadores (campeão da Copa do Brasil)' : id === b.cdbVice ? 'Libertadores (vice da Copa do Brasil)' : 'Libertadores (fase de grupos)'));
    b.f2.forEach(id => put(id, Z.prelib, 'Libertadores (2ª fase)'));
    b.sula.forEach(id => put(id, Z.sula, 'Sul-Americana'));
    for (let p = 16; p < 20; p++) lab[p] = { color: Z.rel, label: 'Rebaixamento' };
    const zones = [];
    for (let p = 0; p < b.order.length; p++) {
      const z = lab[p]; if (!z) continue;
      const last = zones[zones.length - 1];
      if (last && last.to === p && last.color === z.color && last.label === z.label) last.to = p + 1;
      else zones.push({ from: p + 1, to: p + 1, color: z.color, label: z.label });
    }
    return zones;
  }

  /* ---------- virada de temporada ---------- */
  function unfinished(d, s) { return compsOf(d, s).filter(c => !Reg.finished(c)); }
  function finishAll(d, s) {
    let guard = 0;
    while (unfinished(d, s).length && guard++ < 60) {
      compsOf(d, s).forEach(c => { prepare(d, c); if (Reg.awaiting(c) < 0 && !Reg.finished(c)) { apply(s, c); Reg.simulateAll(c); } });
    }
    compsOf(d, s).forEach(c => prepare(d, c));
  }
  // escolhe, estado por estado, os melhores dos estaduais que ainda não estão nas séries
  function statePicks(d, s, quotaMap, exclude, total) {
    const ex = new Set(exclude), lists = {};
    estaduais(d, s).forEach(c => { const uf = EST[c.part.slice(4)]; lists[uf] = finalOrder(c).filter(id => !ex.has(id)); });
    // reserva: clubes do estado que já estavam na competição (caso o estadual não tenha clubes suficientes)
    const states = Object.keys(quotaMap).sort((a, b) => quotaMap[b] - quotaMap[a] || a.localeCompare(b));
    const picks = {};
    states.forEach(uf => { picks[uf] = (lists[uf] || []).slice(0, quotaMap[uf]); });
    const out = [];
    const maxQ = Math.max(...states.map(uf => quotaMap[uf]));
    for (let k = 0; k < maxQ; k++) states.forEach(uf => { const id = picks[uf][k]; if (id && !out.includes(id)) out.push(id); });
    return total != null ? out.slice(0, total) : out;
  }
  // completa uma lista até n com os mais fortes de uma reserva
  const fill = (list, n, pool, ban) => {
    const set = new Set([...list, ...ban]);
    const extra = pool.filter(id => !set.has(id)).sort((a, b) => rating(b) - rating(a));
    return [...list, ...extra].slice(0, n);
  };

  function nextRosters(d, s) {
    const R = s.rosters, A = part(d, s, 'A'), Bc = part(d, s, 'B'), C = part(d, s, 'C'), D = part(d, s, 'D');
    const relA = out(A, 'Rebaixados para a Série B'), upB = out(Bc, 'Acesso à Série A'), relB = out(Bc, 'Rebaixados para a Série C');
    const upC = out(C, 'Acesso à Série B'), relC = out(C, 'Rebaixados para a Série D'), upD = out(D, 'Acesso à Série C');
    const nA = uniq([...R.A.filter(id => !relA.includes(id)), ...upB]);
    const nB = uniq([...R.B.filter(id => !upB.includes(id) && !relB.includes(id)), ...relA, ...upC]);
    const nC = uniq([...R.C.filter(id => !upC.includes(id) && !relC.includes(id)), ...relB, ...upD]);
    const inSeries = [...nA, ...nB, ...nC];
    const picksD = statePicks(d, s, QD, [...inSeries, ...relC], 96 - relC.length);
    const nD = fill(uniq([...relC, ...picksD]), 96, R.D.filter(id => !upD.includes(id)), inSeries);

    // Copa do Brasil: Série A na 5ª fase; 3ª fase = campeões da C e da D + o melhor de cada região na Série B
    const bOrder = finalOrder(Bc).filter(id => !nA.includes(id));
    // 3ª fase: campeões da Copa do Nordeste, Copa Norte, Copa Centro-Oeste, Série C e Série D; a vaga da Sul-Sudeste (suspensa) vai ao melhor do Sul/Sudeste na Série B
    const NE = part(d, s, 'NE'), V = part(d, s, 'VERDE'), ban = new Set(nA), f3 = [];
    const push = id => { if (id && !ban.has(id)) { f3.push(id); ban.add(id); } };
    push(cupPick(NE, 1, ban)); push(cupPick(V, 1, ban)); push(cupPick(V, 2, ban)); push(C.champion); push(D.champion);
    push(bOrder.find(id => regionOf(id) === 'SSE' && !ban.has(id)));
    if (!NE || !V) Object.keys(REGION).forEach(r => push(bOrder.find(id => regionOf(id) === r && !ban.has(id))));
    const nf3 = fill(f3, 6, bOrder, nA);
    const baseN = Object.values(QCDB).reduce((x, y) => x + y, 0);
    const base = fill(statePicks(d, s, QCDB, [...nA, ...nf3], baseN), baseN, [...nB, ...nC, ...nD], [...nA, ...nf3]);

    // Libertadores e Sul-Americana: Brasil pela Série A; os outros países pela liga simulada do ano
    const b = berths(d, s);
    const holders = b.holders, taken = new Set([...holders, ...b.group, ...b.f2, ...b.sula]);
    const g = [...holders, ...b.group], f2 = [...b.f2], f1 = [], sDirect = [...b.sula], sF1 = [];
    INT.forEach(([k]) => {
      const L = part(d, s, 'INT:' + k), q = QI[k];
      const order = (L ? tableOrder(L) : []).filter(id => !taken.has(id));
      const take = n => { const o = order.splice(0, n); o.forEach(id => taken.add(id)); return o; };
      g.push(...take(q.g)); f2.push(...take(q.f2)); f1.push(...take(q.f1));
      if (k === 'ARG') sDirect.push(...take(q.su)); else sF1.push(...take(q.su));
    });
    // se algum país ficou sem clubes suficientes, completa com a lista do ano anterior
    const pad = (list, n, pool) => fill(list, n, pool.filter(id => !taken.has(id)), [...taken]);
    const LIB = { g: pad(g, 28, R.LIB.g).slice(0, 28), f2: pad(f2, 13, R.LIB.f2).slice(0, 13), f1: pad(f1, 6, R.LIB.f1).slice(0, 6) };
    const SULA = { direct: pad(sDirect, 12, R.SULA.direct).slice(0, 12), f1: pad(sF1, 32, R.SULA.f1).slice(0, 32) };

    const RG = regionalRosters(d, s, { LIB, SULA });
    return { A: nA, B: nB, C: nC, D: nD, CDB: { a: nA, f3: nf3, base }, LIB, SULA, NE: RG.NE, VERDE: RG.VERDE,
      moves: { relA, upB, relB, upC, relC, upD, holders, cdb: b.cdb, berths: b } };
  }
  /* ---------- força dos clubes (só no Modo Brasil) ---------- */
  // a cada virada de ano a força muda um pouco: campanha na série, títulos, acesso e queda.
  // O ajuste antigo perde 30% por ano e o total fica entre −6 e +6 (a força de um clube vai de ~45 a ~90).
  const BOOST_MAX = 6, KEEP = 0.7;
  // O que conta é a surpresa: posição final comparada com a ordem de força do site (sem ajustes).
  // Favorito que confirma não ganha nada; quem termina acima do esperado sobe, quem decepciona cai.
  function evolve(d, s, R) {
    const prev = s.boost || {}, delta = {};
    const base = rating;   // aqui os ajustes da temporada já foram desligados: é a força da tela Clubes
    const surprise = (o, w) => { const ex = o.slice().sort((x, y) => base(y) - base(x)), at = {}; ex.forEach((id, k) => { at[id] = k; }); o.forEach((id, p) => add(id, 2 * w * (at[id] - p) / Math.max(1, o.length - 1))); };
    // título vale mais para quem não era favorito (cheio a partir do 5º mais forte; zero para o mais forte)
    const title = (c, v) => { const all = uniq(Object.values(c.entries).flat()).sort((x, y) => base(y) - base(x)); add(c.champion, v * Math.min(1, all.indexOf(c.champion) / 4)); };
    const add = (id, v) => { if (id) delta[id] = (delta[id] || 0) + v; };
    const series = [['A', 1.2], ['B', 0.8], ['C', 0.6]];
    series.forEach(([k, w]) => {
      const c = part(d, s, k); if (!c) return;
      surprise(k === 'C' ? finalOrder(c) : tableOrder(c), w);
    });
    foreign(d, s).forEach(c => surprise(tableOrder(c), 1.0));
    const Dc = part(d, s, 'D'); if (Dc) finalOrder(Dc).slice(0, 16).forEach((id, p) => add(id, 0.4 * (1 - p / 15)));
    ['A', 'CDB', 'LIB', 'SULA'].forEach(k => { const c = part(d, s, k); if (c && c.champion) title(c, k === 'LIB' ? 0.8 : 0.5); });
    const m = R.moves;
    [...m.upB, ...m.upC, ...m.upD].forEach(id => add(id, 0.4));
    [...m.relA, ...m.relB, ...m.relC].forEach(id => add(id, -0.4));
    const out = {};
    new Set([...Object.keys(prev), ...Object.keys(delta)]).forEach(id => {
      const v = Math.max(-BOOST_MAX, Math.min(BOOST_MAX, KEEP * (prev[id] || 0) + (delta[id] || 0)));
      if (Math.abs(v) >= 0.05) out[id] = Math.round(v * 10) / 10;
    });
    return out;
  }
  // aplica a força da temporada nas simulações feitas por aqui (e devolve como estava)
  // fase do ano: cada temporada sorteia altos e baixos (±4 no máximo), independente da campanha
  const ZEBRA = 20;          // fator zebra extra dentro do Modo Brasil
  const ROTATION = 1;        // quem joga Libertadores/Sul-Americana poupa um pouco nas competições nacionais
  function form(s) {
    if (s.form) return s.form;
    const f = {}, R = s.rosters, ids = uniq([...R.A, ...R.B, ...R.C, ...R.D, ...R.LIB.g, ...R.LIB.f2, ...R.LIB.f1, ...R.SULA.direct, ...R.SULA.f1]);
    ids.forEach(id => { const g = (Math.random() + Math.random() + Math.random() - 1.5) * 3.2; const v = Math.round(Math.max(-4, Math.min(4, g)) * 10) / 10; if (Math.abs(v) >= 0.2) f[id] = v; });
    return (s.form = f);
  }
  // força usada numa competição: ajuste acumulado + fase do ano − rodízio (só A, B, C, D e Copa do Brasil)
  function boostFor(s, comp) {
    const out = { ...(s.boost || {}) }, f = form(s);
    Object.entries(f).forEach(([id, v]) => { out[id] = (out[id] || 0) + v; });
    if (comp && ['A', 'B', 'C', 'D', 'CDB'].includes(comp.part)) {
      const R = s.rosters;
      [...R.LIB.g, ...R.LIB.f2, ...R.LIB.f1, ...R.SULA.direct, ...R.SULA.f1].forEach(id => { out[id] = (out[id] || 0) - ROTATION; });
    }
    return out;
  }
  function apply(s, comp) { Engine.setBoost(boostFor(s, comp)); Engine.setChaosAdd(ZEBRA); }
  function release() { Engine.setBoost(null); Engine.setChaosAdd(0); }
  function withBoost(s, fn) { apply(s, null); try { return fn(); } finally { release(); } }

  function createNext(d, s) {
    withBoost(s, () => finishAll(d, s));
    const R = nextRosters(d, s);
    const boost = evolve(d, s, R);
    const n = createSeason(d, { year: s.year + 1, rosters: R, prev: s.id });
    s.next = n.id;
    n.moves = R.moves;
    n.boost = boost;
    delete n.rosters.moves;
    return n;
  }
  function removeSeason(d, s) {
    d.comps = d.comps.filter(c => c.brs !== s.id);
    d.brSeasons = allSeasons(d).filter(x => x.id !== s.id);
    allSeasons(d).forEach(x => { if (x.next === s.id) x.next = null; if (x.prev === s.id) x.prev = null; });
  }
  function progress(d, s) {
    const cs = compsOf(d, s); if (!cs.length) return 0;
    return cs.reduce((n, c) => n + Engine.progress(c), 0) / cs.length;
  }
  // títulos somados de todas as temporadas (Série A, Copa do Brasil, Libertadores, Sul-Americana)
  function hall(d) {
    const rows = {};
    seasons(d).forEach(s => ['A', 'CDB', 'LIB', 'SULA'].forEach(k => {
      const c = part(d, s, k); if (!c || !c.champion) return;
      const r = (rows[c.champion] = rows[c.champion] || { id: c.champion, A: [], CDB: [], LIB: [], SULA: [] });
      r[k].push(s.year);
    }));
    return Object.values(rows).sort((x, y) => (y.LIB.length - x.LIB.length) || (y.A.length - x.A.length) || (y.CDB.length - x.CDB.length) || (y.SULA.length - x.SULA.length));
  }

  return { boostFor, apply, release, form, ensure, INT, foreign, BOOST_MAX, withBoost, PARTS, EST, REGION_CUP, seasons, season, compsOf, part, estaduais, createSeason, prepare, waitingFor, berths, zonesA, unfinished, finishAll, nextRosters, createNext, removeSeason, progress, hall, finalOrder, stateOf };
})();

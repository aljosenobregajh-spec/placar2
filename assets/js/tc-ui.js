/* Placar — telas do Modo Técnico. Só declara funções; app.js chama tcInit() antes da primeira tela. */
const tcCar = () => { const p = location.hash.replace(/^#\/?/, '').split('/'); return p[0] === 'tecnico' ? TC.get(Store.d, p[1]) : null; };
const tcLogo = (f, n, dir = 'marcas/mk-') => (f ? `<img src="assets/${dir}${f}.png" alt="${esc(n)}">` : `<b class="tc-word">${esc(n)}</b>`);
const tcDate = (car, slot, o = { day: 'numeric', month: 'short' }) => TC.dateOf(car.year, slot).toLocaleDateString('pt-BR', o).replace('.', '');
const tcShort = n => n.replace(/^Campeonato /, '').replace(/^Brasileirão /, '').replace(/^Copa (Libertadores|Sul-Americana)/, '$1').replace(/ \d{4}.*$/, '');
const tcIn = n => (/^(Série|Copa)/.test(tcShort(n)) ? 'na ' : 'no ') + tcShort(n);
const tcHints = e => { const h = TC.hint(e || {}); return h.length ? `<span class="tc-ef">${h.map(x => `<i class="${x.up ? 'u' : 'd'}">${x.t}</i>`).join('')}</span>` : ''; };
const TC_PAST = { jogador: ['Ex-jogador', 'o elenco já respeita você'], professor: ['Professor', 'o time entrosa mais rápido'], analista: ['Analista', 'relatórios melhores do adversário'], empresario: ['Empresário', 'reforços 10% mais baratos'] };
const TC_STYLE = { ofensivo: 'Ofensivo', equilibrado: 'Equilibrado', contra: 'Contra-ataque', defensivo: 'Defensivo' };

function tcPromoHTML() {
  const n = TC.list(Store.d).length;
  return `<a class="wc-promo br-promo" href="#/tecnico"><div class="br-promo-logos">${I.trophy.replace('<svg', '<svg width="64" height="64"')}</div>
    <div><h3>Modo Técnico</h3><p>Assuma um clube brasileiro, prepare os jogos, encare a coletiva e cuide do dinheiro. O resultado é definitivo, e a diretoria cobra.</p></div>
    <span class="btn btn-lime btn-sm">${n ? `Abrir (${n} carreira${n > 1 ? 's' : ''})` : 'Começar'}</span></a>`;
}

/* ---------- lista e criação ---------- */
function tcListPage() {
  const l = TC.list(Store.d).slice().reverse();
  return `<section class="page"><div class="wrap"><div class="page-head"><div><h1>Modo Técnico</h1><p>Uma carreira por vez ou várias em paralelo. Aqui não se preenche placar: você prepara, mexe no time e responde pelo resultado.</p></div>
    <div class="head-acts">${l.length ? bulkBtn('tc') : ''}<button class="btn btn-lime" data-act="tcNew">${I.plus} Nova carreira</button></div></div>
    ${l.length ? `<div class="comp-list">${l.map(c => `<a class="comp-card" href="#/tecnico/${c.id}"><div class="t">${c.club ? crest(c.club, 44) : `<span class="wc-badge">${I.trophy}</span>`}<div><h4>${esc(c.name)}</h4><div class="f">${c.fired || !c.club ? 'Sem clube' : esc(nameOf(c.club))} · ${c.year}</div></div></div><div class="foot"><span>Reputação ${Math.round(c.rep)}</span><span>${c.titles.length} título${c.titles.length === 1 ? '' : 's'} · ${c.games} jogos</span></div></a>`).join('')}</div>`
    : `<div class="panel empty"><h3>Nenhuma carreira ainda</h3><p>Escolha qualquer clube brasileiro ou comece de baixo, com as propostas que aparecerem.</p><p style="margin-top:14px"><button class="btn btn-dark" data-act="tcNew">Começar a carreira</button></p></div>`}</div></section>`;
}
function tcWizHTML() {
  const W = UI.tcWiz, q = W.q.trim().toLowerCase();
  const opt = (k, o, sel) => Object.entries(o).map(([v, x]) => `<button class="tc-opt ${sel === v ? 'on' : ''}" data-act="tcWiz" data-k="${k}" data-v="${v}">${Array.isArray(x) ? `${x[0]}<small>${x[1]}</small>` : x}</button>`).join('');
  const L = W.path === 'clube' ? W.pool.filter(t => !q || t.name.toLowerCase().includes(q)).slice(0, 24) : [];
  return `<div class="modal-head"><h3>Nova carreira</h3><button class="close" data-act="close" aria-label="Fechar">${I.x}</button></div>
    <label class="tc-lab" for="tcName">Seu nome</label><input id="tcName" class="search tc-in" type="text" maxlength="28" value="${esc(W.name)}" data-inp="tcName" placeholder="Como a imprensa vai chamar você">
    <p class="tc-lab">Seu passado</p><div class="tc-opts four">${opt('past', TC_PAST, W.past)}</div>
    <p class="tc-lab">Seu estilo</p><div class="tc-opts four">${opt('style', TC_STYLE, W.style)}</div>
    <p class="tc-lab">Como começar</p><div class="tc-opts">${opt('path', { baixo: ['Começar de baixo', 'reputação 8 e propostas de clubes pequenos'], clube: ['Escolher o clube', 'a cobrança acompanha o tamanho dele'] }, W.path)}</div>
    ${W.path === 'clube' ? `<input class="search tc-in" type="text" value="${esc(W.q)}" data-inp="tcSearch" placeholder="Buscar clube" aria-label="Buscar clube" style="margin-top:12px"><div class="picker-grid tc-pick">${L.map(t => `<button class="pick-team ${W.club === t.id ? 'on' : ''}" data-act="tcWiz" data-k="club" data-v="${t.id}">${crest(t.id, 26)}<span>${esc(t.name)}</span><span class="o">${ovr(t)}</span></button>`).join('')}</div>` : ''}
    <div class="modal-foot"><span class="hint">Resultados não voltam atrás nesta carreira.</span><button class="btn btn-lime" data-act="tcCreate" ${W.name.trim() && (W.path === 'baixo' || W.club) ? '' : 'disabled'}>Começar</button></div>`;
}

/* ---------- moldura ---------- */
function tcFrame(car, sub, body) {
  const pos = car.club && !car.offers ? TC.position(Store.d, car) : null;
  const tabs = [['', 'Painel'], ['clube', 'Clube'], ['competicoes', 'Competições'], ['carreira', 'Carreira']];
  return `<section class="page tc"><div class="wrap"><a class="back-link" href="#/tecnico">${I.left} Carreiras</a>
    <div class="tc-top">${car.club && !car.fired ? crest(car.club, 56) : `<span class="wc-badge">${I.trophy}</span>`}<div><h1>${car.club && !car.fired ? esc(nameOf(car.club)) : 'Sem clube'}</h1><p>${esc(car.name)} · ${tcDate(car, car.slot, { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="tc-nums">${car.goal && !car.offers ? `<div><b>${pos ? pos + 'º' : '–'}</b><small>meta: ${esc(car.goal.label)}</small></div>` : ''}<div><b>${Math.round(car.rep)}</b><small>reputação</small></div>${car.club && !car.offers ? `<div><b class="${car.cash < 0 ? 'wc-down' : ''}">${TC.brl(car.cash)}</b><small>caixa</small></div>` : ''}</div></div>
    ${car.offers || car.end ? '' : `<nav class="tabs tc-tabs">${tabs.map(([k, l]) => `<a class="${sub === k ? 'on' : ''}" href="#/tecnico/${car.id}${k ? '/' + k : ''}">${l}</a>`).join('')}</nav>`}${body}</div></section>`;
}
function tcPage(id, sub = '') {
  const car = TC.get(Store.d, id); if (!car) return tcListPage();
  if (car.offers) return tcFrame(car, '', tcOffers(car));
  if (car.end) return tcFrame(car, '', tcEnd(car));
  if (car.live) return tcFrame(car, '', tcLive(car));
  if (car.press) return tcFrame(car, '', tcPress(car));
  if (sub === 'jogo') return tcFrame(car, '', tcPrep(car));
  if (sub === 'clube') return tcFrame(car, sub, tcClub(car));
  if (sub === 'competicoes') return tcFrame(car, sub, tcComps(car));
  if (sub === 'carreira') return tcFrame(car, sub, tcCareer(car));
  return tcFrame(car, '', tcPanel(car));
}

/* ---------- painel ---------- */
const tcForm = car => `<span class="tbl"><span class="form">${car.results.slice(0, 5).reverse().map(r => { const k = r.gf > r.ga ? 'V' : r.gf === r.ga ? 'E' : 'D'; return `<i class="${k}">${k}</i>`; }).join('')}</span></span>`;
const tcVs = (car, u, s = 60) => `<div class="tc-vs"><div>${crest(u.m.h, s)}<span>${esc(nameOf(u.m.h))}</span></div><i>×</i><div>${crest(u.m.a, s)}<span>${esc(nameOf(u.m.a))}</span></div></div>`;
const tcWhere = (car, u) => (u.m.neutral ? 'campo neutro' : u.m.h === car.club ? 'em casa' : 'fora');
function tcRound(u) { const L = Engine.locate(u.c, u.m.id), sp = u.c.spec[L.si]; return L.st.type === 'rr' ? `rodada ${L.st.rounds.findIndex(r => r.includes(u.m)) + 1}` : `${L.st.rounds[L.ri].name.toLowerCase()}${u.tie.m.length > 1 ? (u.leg ? ', volta' : ', ida') : ''}`; }
function tcNext(car) {
  const u = TC.upcoming(Store.d, car, 1)[0], lock = car.inbox.length;
  if (!u) return `<div class="tc-next"><div><small>Sem jogo marcado</small><p class="tc-big">${TC.alive(Store.d, car) ? 'Esperando o próximo confronto' : 'A temporada do clube acabou'}</p></div><div class="tc-go"><button class="btn btn-lime" data-act="tcAdvance" ${lock ? 'disabled' : ''}>${TC.alive(Store.d, car) ? 'Avançar' : 'Encerrar o ano'}</button>${lock ? '<small>Resolva o assunto da semana antes</small>' : ''}</div></div>`;
  const pd = TC.pending(Store.d, car);
  if (pd) return `<div class="tc-next"><div><small>${esc(tcShort(pd.name))} · ${tcDate(car, Math.max(car.slot, TC.slotFor(pd, 0)))}</small><p class="tc-big">Seu adversário ainda vai ser definido</p></div><span></span><div class="tc-go"><button class="btn btn-lime" data-act="tcAdvance" ${lock ? 'disabled' : ''}>Avançar</button>${lock ? '<small>Resolva o assunto da semana antes</small>' : ''}</div></div>`;
  const big = TC.isBig(Store.d, car, u);
  return `<div class="tc-next">${tcVs(car, u)}<div class="tc-info"><small>${esc(tcShort(u.c.name))}, ${esc(tcRound(u))} · ${tcDate(car, u.slot)}, ${tcWhere(car, u)}</small><p class="tc-big">${big ? `${big}: pede preparação` : (car.results.length ? `Seus últimos jogos ${tcForm(car)}` : 'Sua estreia')}</p>${car.at.fis < 45 ? `<p>Elenco cansado: físico em ${Math.round(car.at.fis)}. Vale rodar o time.</p>` : ''}</div>
    <div class="tc-go">${big ? `<button class="btn btn-lime" data-act="tcPrep" ${lock ? 'disabled' : ''}>Preparar jogo</button>` : `<button class="btn btn-lime" data-act="tcPlay" ${lock ? 'disabled' : ''}>Entrar em campo</button><button class="btn btn-line tc-line" data-act="tcPrep" ${lock ? 'disabled' : ''}>Preparar jogo</button>`}${lock ? '<small>Resolva o assunto da semana antes</small>' : ''}</div></div>`;
}
function tcInbox(car) {
  if (!car.inbox.length) return '';
  return `<div class="tc-card"><h3>Precisam de você nesta semana</h3>${car.inbox.map((it, i) => `<div class="tc-ev"><span class="tc-lg">${it.type === 'sp' ? tcLogo(it.sp.f, it.sp.n) : crest(it.type === 'job' ? it.club : car.club, 42)}</span><div><b>${esc(it.t)}</b><p>${esc(it.x)}</p>
    <div class="tc-op">${it.o.map((o, k) => `<button data-act="tcAnswer" data-i="${i}" data-v="${k}">${esc(o.l)}${o.n ? `<span class="tc-ef"><i>${o.n}</i></span>` : tcHints(o.e)}</button>`).join('')}</div></div></div>`).join('')}</div>`;
}
const TC_M = { dir: 'Diretoria', ele: 'Elenco', tor: 'Torcida', red: 'Redes' }, TC_A = { mor: 'Moral', ent: 'Entrosamento', fis: 'Físico', ban: 'Banco' };
const tcBar = v => `<div class="tc-bar"><i style="width:${Math.round(v)}%;${v < 30 ? 'background:var(--red)' : v < 48 ? 'background:#E58A1F' : ''}"></i></div>`;
const tcMeters = car => `<div class="tc-card"><h3>Sua situação</h3>${car.ult ? `<p class="tc-ult">Ultimato: ${Math.max(0, 4 - car.ult.pts)} ponto${4 - car.ult.pts === 1 ? '' : 's'} em ${car.ult.left} jogo${car.ult.left === 1 ? '' : 's'}, ou você está fora.</p>` : ''}<div class="tc-m">${Object.entries(TC_M).map(([k, l]) => { const v = car.mv[k]; return `<div><span>${l} ${v ? `<em class="${v > 0 ? 'u' : 'd'}">${v > 0 ? '▲' : '▼'} ${Math.max(1, Math.round(Math.abs(v)))}</em>` : ''}</span><b>${Math.round(car.m[k])}</b>${tcBar(car.m[k])}<p>${esc(car.last[k])}</p></div>`; }).join('')}</div></div>`;
function tcTable(car) {
  const c = Store.d.comps.find(x => x.id === car.goal.comp); if (!c || !c.stages[0]) return '';
  let ids, val, title = tcShort(c.name);
  const si = c.stages.map((s, i) => (s && s.type === 'rr' && s.groups.some(g => g.teams.includes(car.club)) ? i : -1)).filter(i => i >= 0).pop();
  if (si == null) return '';
  const gi = c.stages[si].groups.findIndex(g => g.teams.includes(car.club)), R = Reg.rank(c, si, gi), at = R.findIndex(r => r.id === car.club), a = Math.max(0, Math.min(at - 2, R.length - 5));
  return `<div class="tc-card"><h3>${esc(title)}${c.stages[si].groups.length > 1 ? ` · ${esc(c.stages[si].groups[gi].name)}` : ''}</h3><table class="tc-tb">${R.slice(a, a + 5).map((r, k) => `<tr class="${r.id === car.club ? 'me' : ''}"><td>${a + k + 1}</td><td>${crest(r.id, 20)}<span>${esc(nameOf(r.id))}</span></td><td>${r.j} j</td><td>${r.p} pts</td></tr>`).join('')}</table><a class="tc-more" href="#/c/${c.id}">Ver tabela completa</a></div>`;
}
const tcTeam = car => { const f = TC.strength(Store.d, car); return `<div class="tc-card"><h3>Seu time hoje</h3><div class="tc-at"><span>Força</span><b>${f.toFixed(1).replace('.', ',')}</b>${tcBar(f)}</div>${Object.entries(TC_A).map(([k, l]) => `<div class="tc-at"><span>${l}</span><b>${Math.round(car.at[k])}</b>${tcBar(car.at[k])}</div>`).join('')}${car.temp.map(t => `<p class="hint">${t.v > 0 ? '+' : '−'}${String(Math.abs(t.v)).replace('.', ',')} de força: ${esc(t.why || 'evento')}</p>`).join('')}</div>`; };
const tcPaper = p => `<article class="tc-paper"><div>${p.f ? `<img src="assets/jornais/${p.f}.png" alt="${esc(p.n)}">` : `<b class="tc-word">${esc(p.n)}</b>`}<span>Simulação do jogo</span></div><h4>${esc(p.h)}</h4><p>${esc(p.s)}</p></article>`;
const tcFeed = car => `<div class="tc-card"><h3>O que estão dizendo</h3>${car.feed.slice(0, 4).map(p => `<div class="tc-tw"><b>${esc(p.a)}</b> <small>${esc(p.k)}</small><p>${esc(p.t)}</p><small>${p.l >= 1000 ? (p.l / 1000).toFixed(1).replace('.', ',') + ' mil' : p.l} curtidas</small></div>`).join('')}</div>`;
function tcPanel(car) {
  const U = TC.upcoming(Store.d, car, 5).slice(1);
  return `${tcInbox(car)}${tcNext(car)}<div class="tc-main"><div class="tc-col">${tcMeters(car)}<div class="tc-two">${tcTable(car)}${tcTeam(car)}</div>
    ${U.length ? `<div class="tc-card"><h3>Depois vem</h3><table class="tc-tb">${U.map(u => { const f = u.m.h === car.club ? u.m.a : u.m.h; return `<tr><td>${tcDate(car, u.slot)}</td><td>${crest(f, 20)}<span>${esc(nameOf(f))}</span></td><td>${tcWhere(car, u)}</td><td>${esc(tcShort(u.c.name))}</td></tr>`; }).join('')}</table></div>` : ''}</div>
    <div class="tc-col">${car.papers[0] ? tcPaper(car.papers[0]) : ''}${car.promises.length ? `<div class="tc-card"><h3>Promessas em aberto</h3>${car.promises.map(p => `<p>${esc(p.t)}</p>`).join('')}</div>` : ''}${tcFeed(car)}</div></div>`;
}

/* ---------- preparar, jogar, coletiva ---------- */
function tcPrep(car) {
  const u = TC.upcoming(Store.d, car, 1)[0]; if (!u) return tcPanel(car);
  const P = (UI.tcPrep = UI.tcPrep && UI.tcPrep.car === car.id ? UI.tcPrep : { car: car.id, ...car.prep }), foe = u.m.h === car.club ? u.m.a : u.m.h, st = TC.foeStyle(foe), ch = TC.chances(Store.d, car, u, P);
  const seg = (k, o, small) => Object.entries(o).map(([v, x]) => `<button class="tc-opt ${P[k] === v ? 'on' : ''}" data-act="tcSet" data-k="${k}" data-v="${v}">${x[0]}<small>${small ? small(v) : x[1]}</small></button>`).join('');
  const n = x => String(x).replace('.', ',');
  const rep = car.st.ana >= 2 ? { of: 'Ataca mais do que defende e deixa espaço para o contra-ataque.', df: 'Fecha a casa. Um time ofensivo tende a sofrer menos para criar.', eq: 'Time equilibrado, sem um ponto fraco claro.' }[st] : 'Seu clube quase não tem análise de desempenho: o relatório veio em branco.';
  return `<div class="tc-prep"><div class="tc-next tc-nx">${tcVs(car, u)}<div class="tc-info"><small>${esc(tcShort(u.c.name))}, ${esc(tcRound(u))} · ${tcWhere(car, u)}</small><p class="tc-big">${TC.isBig(Store.d, car, u) || 'Relatório do adversário'}</p><p>${rep}</p></div></div>
    <div class="tc-odds"><div style="flex:${ch[0]}"><b>${Math.round(ch[0] * 100)}%</b><small>vitória</small></div><div style="flex:${ch[1]}"><b>${Math.round(ch[1] * 100)}%</b><small>empate</small></div><div style="flex:${ch[2]}"><b>${Math.round(ch[2] * 100)}%</b><small>derrota</small></div></div>
    <p class="tc-lab">Postura</p><div class="tc-opts four">${seg('pos', TC.POS)}</div>
    <p class="tc-lab">Escalação <small>físico hoje: ${Math.round(car.at.fis)}</small></p><div class="tc-opts three">${seg('lin', TC.LIN, v => `${TC.linCost(car, v) ? `−${n(TC.linCost(car, v))} de força` : 'time titular'}, físico cai ${TC.LIN[v][2]}`)}</div>
    <p class="tc-lab">Conversa no vestiário</p><div class="tc-opts three">${seg('fala', TC.TALK)}</div>
    <div class="tc-foot"><a class="btn btn-ghost" href="#/tecnico/${car.id}">Voltar</a><button class="btn btn-dark" data-act="tcPlay">Entrar em campo</button></div></div>`;
}
function tcLive(car) {
  const L = car.live, u = { m: { h: L.home ? car.club : L.foe, a: L.home ? L.foe : car.club } };
  if (!UI.tcL || UI.tcL.id !== L.id || UI.tcL.seg !== L.seg) UI.tcL = { id: L.id, seg: L.seg, min: L.from };
  const min = UI.tcL.min, ev = L.ev.filter(e => e.m <= min && (e.s !== 'x' || e.m <= L.from)), g = s => ev.filter(e => e.g && e.s === s).length, stop = min >= L.to, over = stop && L.seg >= L.stops.length;
  tcTick();
  return `<div class="tc-prep"><div class="tc-next tc-nx tc-score"><div class="tc-vs"><div>${crest(u.m.h, 64)}<span>${esc(nameOf(u.m.h))}</span></div><b>${g('h')} – ${g('a')}</b><div>${crest(u.m.a, 64)}<span>${esc(nameOf(u.m.a))}</span></div></div><div class="tc-clock"><b id="tcMin">${over ? 'Fim de jogo' : `${min}'`}</b><div class="tc-bar"><i id="tcProg" style="width:${min / .9}%"></i></div></div></div>
    ${over ? `<div class="tc-foot"><span></span><button class="btn btn-dark" data-act="tcFinish">Ir para a coletiva</button></div>`
    : stop ? `<p class="tc-lab">Mexer no time <small>banco: ${Math.round(car.at.ban)}</small></p><div class="tc-opts">${TC.movesFor(car).map(k => `<button class="tc-opt" data-act="tcMove" data-v="${k}">${TC.MOVES[k][0]}<small>${TC.MOVES[k][1]}</small></button>`).join('')}</div>`
    : `<div class="tc-foot"><span class="hint">${L.big ? 'Você mexe no intervalo e aos 70 minutos.' : 'Você mexe no time aos 60 minutos.'}</span><button class="btn btn-ghost btn-sm" data-act="tcSkip">Pular</button></div>`}
    <div class="tc-card tc-evs">${ev.length ? ev.slice().reverse().map(e => `<div class="${e.g ? 'g' : ''}"><b>${e.m}'</b>${esc(e.t)}</div>`).join('') : '<p class="hint">A bola está rolando.</p>'}</div></div>`;
}
function tcTick() {
  if (UI.tcT) return;
  UI.tcT = setInterval(() => {
    const car = tcCar(), S = UI.tcL;
    if (!car || !car.live || !S) { clearInterval(UI.tcT); UI.tcT = null; return; }
    if (S.min >= car.live.to) { clearInterval(UI.tcT); UI.tcT = null; return; }
    S.min++;
    if (car.live.ev.some(e => e.m === S.min && e.s !== 'x') || S.min >= car.live.to) return render();
    const a = $('#tcMin'), b = $('#tcProg'); if (a) a.textContent = `${S.min}'`; if (b) b.style.width = `${S.min / .9}%`;
  }, reduced ? 40 : 130);
}
function tcPress(car) {
  const P = car.press, r = P.r, q = P.qs[P.i];
  return `<div class="tc-prep"><div class="tc-next tc-nx"><div class="tc-vs"><div>${crest(r.home ? car.club : r.foe, 52)}</div><b>${r.home ? r.gf : r.ga} – ${r.home ? r.ga : r.gf}</b><div>${crest(r.home ? r.foe : car.club, 52)}</div></div><div class="tc-info"><small>${esc(tcShort(r.cn))}${r.pen ? ` · pênaltis: ${r.pen[0]} a ${r.pen[1]}` : ''}</small><p class="tc-big">Coletiva</p></div></div>
    <div class="tc-card"><p class="tc-q">“${esc(q.q)}”</p>${P.qs.length > 1 ? `<small class="muted">Pergunta ${P.i + 1} de ${P.qs.length}</small>` : ''}</div>
    <p class="tc-lab">Sua resposta</p><div class="tc-opts one">${q.o.map((o, k) => `<button class="tc-opt" data-act="tcPress" data-v="${k}">${esc(o.l)}${tcHints(o.e)}${o.p ? '<span class="tc-ef"><i class="d">vira promessa</i></span>' : ''}</button>`).join('')}</div></div>`;
}

/* ---------- clube ---------- */
function tcClub(car) {
  const open = TC.windowOpen(car.slot), lvl = n => `<span class="tc-lv">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`;
  const sum = car.deals.filter(x => !x.own && x.slot !== 'pes').reduce((n, x) => n + x.v, 0);
  return `<div class="tc-main"><div class="tc-col">
    <div class="tc-card"><h3>Treino da semana</h3><div class="tc-opts four">${Object.entries(TC.TRAIN).map(([k, x]) => `<button class="tc-opt ${car.train === k ? 'on' : ''}" data-act="tcTrain" data-v="${k}">${x[0]}<small>${x[1]}</small></button>`).join('')}</div></div>
    <div class="tc-card"><h3>Mercado <small>${open ? 'janela aberta' : `janela fechada${TC.weekOf(car.slot) < 27 ? ', abre em julho' : ', abre em janeiro'}`}</small></h3><div class="tc-rows">${Object.entries(TC.MK).map(([k, x]) => { const c = TC.mkCost(car, k), no = !open || (k !== 'venda' && car.cash < c) || (k === 'venda' && (car.bought.venda || 0) >= 2); return `<div><div><b>${x[0]}</b><small>${x[1]} · força ${x[4] > 0 ? '+' : '−'}${String(Math.abs(x[4])).replace('.', ',')}</small></div><span class="${k === 'venda' ? 'wc-up' : ''}">${k === 'venda' ? '+' : ''}${TC.brl(Math.abs(c))}</span><button class="btn btn-sm ${no ? 'btn-ghost' : 'btn-dark'}" data-act="tcMarket" data-v="${k}" ${no ? 'disabled' : ''}>${k === 'venda' ? 'Vender' : 'Contratar'}</button></div>`; }).join('')}</div><p class="hint">Cada nova contratação do mesmo tipo no ano custa mais. Parte da força se perde na virada do ano.</p></div>
    <div class="tc-card"><h3>Estrutura</h3><div class="tc-rows">${Object.entries(TC.ST).map(([k, x]) => { const w = car.works.find(o => o.k === k), max = car.st[k] >= 5, c = max ? 0 : TC.stCost(car, k); return `<div><div><b>${x[0]}</b><small>${x[1]}</small></div>${lvl(car.st[k])}${w ? `<span class="hint">pronta em ${Math.max(1, Math.ceil((w.end - car.slot) / 2))} sem.</span>` : max ? '<span class="hint">nível máximo</span>' : `<button class="btn btn-sm ${car.cash < c ? 'btn-ghost' : 'btn-dark'}" data-act="tcBuild" data-v="${k}" ${car.cash < c ? 'disabled' : ''}>${TC.brl(c)}</button>`}</div>`; }).join('')}</div></div></div>
    <div class="tc-col"><div class="tc-card"><h3>Patrocínios</h3>${car.deals.length ? car.deals.map(x => `<div class="tc-deal"><span class="tc-lg">${tcLogo(x.f, x.n)}</span><div><b>${TCD.SLOT[x.slot].n}</b><small>${x.own ? 'contrato que já existia' : `${TC.brl(x.v)} por ano`} · até ${x.until}</small></div></div>`).join('') : '<p class="hint">Nenhum contrato. As propostas chegam pelo painel.</p>'}</div>
    <div class="tc-card"><h3>Dinheiro em ${car.year}</h3><p class="tc-cash">${TC.brl(car.cash)}</p><p class="hint">Receita do clube: ${TC.brl(car.rev)} por ano, quase toda gasta em folha e custos fixos. ${sum ? `Os contratos que você fechou somam ${TC.brl(sum)} por ano.` : ''}</p>${car.fin.slice(0, 9).map(f => `<div class="tc-fin"><span>${esc(f.why)}</span><b class="${f.v < 0 ? 'wc-down' : 'wc-up'}">${f.v > 0 ? '+' : ''}${TC.brl(f.v)}</b></div>`).join('')}</div></div></div>`;
}

/* ---------- competições acompanhadas ---------- */
function tcComps(car) {
  const s = TC.season(Store.d, car), all = BR.compsOf(Store.d, s).filter(c => !c.part.startsWith('INT:')), mine = TC.compsWith(Store.d, car), ev = all.filter(c => ['LIB', 'SULA'].includes(c.part) && !mine.includes(c)), rest = all.filter(c => !mine.includes(c) && !ev.includes(c)), fol = rest.filter(c => car.follow.includes(c.part));
  const row = c => { const p = c.champion; return `<a class="br-int-row" href="#/c/${c.id}">${compBadge(c, 28)}<span class="nm">${esc(tcShort(c.name))}</span>${p ? `<span class="champ-tag">${crest(p, 18)} ${esc(nameOf(p))}</span>` : `<small class="muted">${Math.round(Engine.progress(c) * 100)}%</small>`}</a>`; };
  return `<h3 class="tc-h">Do seu clube</h3><div class="br-int">${mine.map(row).join('')}</div>${ev.length ? `<h3 class="tc-h">Continentais</h3><div class="br-int">${ev.map(row).join('')}</div>` : ''}
    <h3 class="tc-h">Você acompanha <small>${fol.length} de 6</small></h3>${fol.length ? `<div class="br-int">${fol.map(row).join('')}</div>` : '<p class="hint">Escolha abaixo até 6 competições. As outras correm sem aparecer.</p>'}
    <div class="tc-chips">${rest.map(c => `<button class="br-chip ${car.follow.includes(c.part) ? 'on' : ''}" data-act="tcFollow" data-v="${c.part}" ${!car.follow.includes(c.part) && fol.length >= 6 ? 'disabled' : ''}>${esc(tcShort(c.name))}</button>`).join('')}</div>`;
}

/* ---------- carreira, propostas e fim de ano ---------- */
function tcCareer(car) {
  const R = car.results;
  return `<div class="tc-main"><div class="tc-col"><div class="tc-card"><h3>Títulos</h3>${car.titles.length ? car.titles.slice().reverse().map(t => `<div class="tc-deal">${crest(t.club, 34)}<div><b>${esc(t.n)}</b><small>${esc(nameOf(t.club))}</small></div></div>`).join('') : '<p class="hint">O primeiro ainda está por vir.</p>'}</div>
    <div class="tc-card"><h3>Trabalhos</h3>${car.hist.length ? car.hist.map(h => `<div class="tc-deal">${crest(h.club, 34)}<div><b>${esc(nameOf(h.club))} · ${h.y}</b><small>${esc(h.how)} · ${h.w} V, ${h.e} E, ${h.l} D${h.pos ? ` · ${h.pos}º ${esc(tcIn(h.comp || ''))}` : ''}</small></div></div>`).join('') : '<p class="hint">O trabalho atual entra aqui no fim da temporada.</p>'}</div>
    <div class="tc-card"><h3>Últimos jogos</h3>${R.length ? `<table class="tc-tb">${R.slice(0, 12).map(r => `<tr><td><span class="tbl"><span class="form"><i class="${r.gf > r.ga ? 'V' : r.gf === r.ga ? 'E' : 'D'}">${r.gf > r.ga ? 'V' : r.gf === r.ga ? 'E' : 'D'}</i></span></span></td><td>${crest(r.foe, 20)}<span>${esc(nameOf(r.foe))}</span></td><td>${r.gf} a ${r.ga}${r.pen ? ` (${r.pen[0]}–${r.pen[1]} pên.)` : ''}</td><td>${esc(tcShort(r.cn))}</td></tr>`).join('')}</table>` : '<p class="hint">Nenhum jogo ainda.</p>'}</div></div>
    <div class="tc-col"><div class="tc-card"><h3>Perfil</h3><p>${TC_PAST[car.past][0]}, estilo ${TC_STYLE[car.style].toLowerCase()}</p><p class="hint">Com reputação ${Math.round(car.rep)}, clubes de força até ${Math.round(TC.maxF(car.rep))} podem procurar você.</p></div>${car.papers.length ? `<h3 class="tc-h" style="margin-top:4px">Manchetes</h3>${car.papers.slice(0, 5).map(tcPaper).join('')}` : ''}</div></div>`;
}
const tcOfferCard = (car, id, act) => { const c = { ...car, club: id }, m = TC.main(Store.d, car, id), f = TC.strength(Store.d, car, id); return `<button class="tc-offer" data-act="${act}" data-v="${id}">${crest(id, 48)}<span><b>${esc(nameOf(id))}</b><small>${esc(tcShort(m.name))} · força ${Math.round(f)}</small><small>Meta: ${esc(TC.goalFor(Store.d, c).label)}</small></span></button>`; };
const tcOffers = car => `<div class="tc-prep"><h2 class="tc-h2">${car.fired ? `O ${esc(nameOf(car.was))} demitiu você` : 'Quem quer você'}</h2><p class="hint">${car.fired ? 'Reputação menor, telefone tocando menos. Estes clubes ainda têm jogos no ano.' : 'São clubes pequenos. Um bom trabalho abre portas maiores.'}</p><div class="tc-offers">${car.offers.map(id => tcOfferCard(car, id, 'tcTake')).join('')}</div></div>`;
function tcEnd(car) {
  const E = car.end;
  return `<div class="tc-prep"><h2 class="tc-h2">Fim da temporada ${car.year}</h2><div class="tc-card"><p class="tc-q">${E.champ.length ? `Campeão: ${E.champ.map(n => esc(tcShort(n))).join(' e ')}. ` : ''}${E.pos ? `${E.pos}º lugar ${esc(tcIn(E.comp))}.` : ''}</p><p style="margin-top:8px">A meta era ${esc(E.label)}: <b class="${E.ok ? 'wc-up' : 'wc-down'}">${E.ok ? 'cumprida' : 'não cumprida'}</b>. Sua reputação agora é ${Math.round(car.rep)}.</p>${E.sacked ? `<p style="margin-top:8px">A diretoria do ${esc(nameOf(car.club))} encerrou o seu trabalho.</p>` : ''}</div>
    ${E.sacked ? '' : `<button class="btn btn-lime tc-stay" data-act="tcYear" data-v="${car.club}">Seguir no ${esc(nameOf(car.club))} em ${car.year + 1}</button>`}${E.offers.length ? `<p class="tc-lab">${E.sacked ? 'Clubes interessados' : 'Ou aceitar outra proposta'}</p><div class="tc-offers">${E.offers.map(id => tcOfferCard(car, id, 'tcYear')).join('')}</div>` : ''}</div>`;
}

/* ---------- ações ---------- */
function tcInit() {
  Pages.tecnico = (id, sub) => (id ? tcPage(id, sub) : tcListPage());
  const home = car => { const h = `#/tecnico/${car.id}`; if (location.hash !== h) location.hash = h; else { render(); window.scrollTo(0, 0); } };
  const go = f => el => { const car = tcCar(); if (!car) return; const r = f(car, el); if (r === false) return; Store.save(); render(); };
  const start = (car, prep) => { const r = TC.advance(Store.d, car); if (r !== 'jogo' || !prep) { Store.save(); home(car); return; } TC.kickoff(Store.d, car, prep); UI.tcPrep = null; Store.save(); home(car); };
  Object.assign(Actions, {
    tcNew: () => { const pool = TC.pool().map(id => Teams.get(id)).sort((a, b) => ovr(b) - ovr(a)); UI.tcWiz = { name: '', past: 'jogador', style: 'equilibrado', path: 'baixo', club: null, q: '', pool }; Modal.open(tcWizHTML, 'wide'); },
    tcWiz: el => { UI.tcWiz[el.dataset.k] = el.dataset.v; Modal.refresh(); },
    tcCreate: () => { const W = UI.tcWiz, car = TC.create(Store.d, { name: W.name.trim(), past: W.past, style: W.style, club: W.path === 'clube' ? W.club : null, rep: W.path === 'baixo' ? 8 : undefined }); Store.save(); Modal.close(); location.hash = `#/tecnico/${car.id}`; },
    tcTake: go((car, el) => { TC.takeOver(Store.d, car, el.dataset.v); window.scrollTo(0, 0); }),
    tcAdvance: () => { const car = tcCar(); if (car) start(car, null); },
    tcPlay: () => { const car = tcCar(); if (!car || TC.blocked(car)) return; const P = location.hash.endsWith('/jogo') && UI.tcPrep ? UI.tcPrep : car.prep; start(car, { pos: P.pos, lin: P.lin, fala: P.fala }); },
    tcPrep: () => { const car = tcCar(); if (!car) return; const r = TC.advance(Store.d, car); Store.save(); if (r === 'jogo') { UI.tcPrep = null; location.hash = `#/tecnico/${car.id}/jogo`; } else home(car); },
    tcSet: el => { UI.tcPrep[el.dataset.k] = el.dataset.v; render(); },
    tcMove: go((car, el) => { TC.intervene(Store.d, car, el.dataset.v); }),
    tcSkip: () => { const car = tcCar(); if (car && car.live && UI.tcL) { UI.tcL.min = car.live.to; render(); } },
    tcFinish: go(car => { TC.finish(Store.d, car); UI.tcL = null; window.scrollTo(0, 0); }),
    tcPress: go((car, el) => { TC.pressAnswer(car, +el.dataset.v); window.scrollTo(0, 0); }),
    tcAnswer: go((car, el) => { const t = TC.answer(Store.d, car, +el.dataset.i, +el.dataset.v); if (t) toast(esc(t)); }),
    tcTrain: go((car, el) => { car.train = el.dataset.v; }),
    tcMarket: go((car, el) => { if (!TC.market(Store.d, car, el.dataset.v)) return false; toast(`${TC.MK[el.dataset.v][0]}: negócio fechado.`); }),
    tcBuild: go((car, el) => { if (!TC.build(car, el.dataset.v)) return false; toast('Obra começou.'); }),
    tcFollow: go((car, el) => { const v = el.dataset.v; car.follow = car.follow.includes(v) ? car.follow.filter(x => x !== v) : [...car.follow, v].slice(0, 6); }),
    tcYear: go((car, el) => { TC.nextYear(Store.d, car, el.dataset.v); toast(`Começa ${car.year}.`); window.scrollTo(0, 0); })
  });
  Object.assign(Inputs, {
    tcName: el => { UI.tcWiz.name = el.value; const b = Modal.el.querySelector('[data-act=tcCreate]'), W = UI.tcWiz; b.disabled = !(W.name.trim() && (W.path === 'baixo' || W.club)); },
    tcSearch: el => { UI.tcWiz.q = el.value; const p = el.selectionStart; Modal.refresh(); const n = $('[data-inp=tcSearch]'); n.focus(); n.setSelectionRange(p, p); }
  });
}

/* Placar — telas do Modo Brasil (lista de temporadas, painel da temporada e a barra de abas nas competições).
   Só declara funções; app.js chama brInit() antes de desenhar a primeira tela. */

const brSeason = id => BR.season(Store.d, id);
const brCurrent = () => { const p = location.hash.replace(/^#\/?/, '').split('/'); return brSeason(p[1]); };
const BR_LOGO = 'assets/logos/brasileirao-serie-a.png';

function brPromoHTML() {
  const n = BR.seasons(Store.d).length;
  return `<a class="wc-promo br-promo" href="#/brasil">
    <div class="br-promo-logos"><img src="${BR_LOGO}" alt=""><img src="assets/logos/copa-do-brasil.png" alt=""><img src="assets/logos/copa-libertadores.png" alt=""></div>
    <div><h3>Modo Brasil</h3><p>Temporadas seguidas: Séries A, B, C e D, Copa do Brasil, Libertadores, Sul-Americana e os estaduais. Quem sobe, cai e se classifica passa sozinho para o ano seguinte.</p></div>
    <span class="btn btn-lime btn-sm">${n ? `Abrir (${n} temporada${n > 1 ? 's' : ''})` : 'Começar'}</span>
  </a>`;
}

// barra de abas: aparece no painel e em cada competição da temporada
function brTabsHTML(s, on) {
  const P = k => BR.part(Store.d, s, k);
  const lab = Object.fromEntries(BR.PARTS);
  const chip = (k, l, h) => {
    const c = k !== 'resumo' && k !== 'est' && P(k);
    return h ? `<a href="${h}" class="br-chip${on === k ? ' on' : ''}">${l}${c && c.champion ? `<span class="br-done" title="Encerrada · campeão: ${esc(nameOf(c.champion))}">${crest(c.champion, 16)}</span>` : ''}</a>` : '';
  };
  const part = k => chip(k, lab[k], P(k) ? `#/c/${P(k).id}` : null);
  const grp = (title, keys) => { const h = keys.map(part).join(''); return h ? `<div class="br-grp"><small>${title}</small><div>${h}</div></div>` : ''; };
  return `<a class="back-link" href="#/brasil">${I.left} Modo Brasil · ${esc(s.name)}</a>
    <nav class="br-tabs">
      <div class="br-grp"><small>Temporada</small><div>${chip('resumo', 'Resumo', `#/brasil/${s.id}`)}${chip('est', 'Estaduais', `#/brasil/${s.id}/estaduais`)}</div></div>
      ${grp('Brasileirão', ['A', 'B', 'C', 'D'])}
      ${grp('Copas nacionais', ['CDB', 'NE', 'VERDE'])}
      ${grp('Continentais', ['LIB', 'SULA'])}
    </nav>`;
}

function brSeasonCard(s) {
  const pct = BR.progress(Store.d, s), A = BR.part(Store.d, s, 'A');
  return `<a class="comp-card" href="#/brasil/${s.id}">
    <div class="t"><span class="crest" style="--s:40px"><img src="${BR_LOGO}" alt=""></span><div><h4>${esc(s.name)}</h4><div class="f">Séries A–D, Copa do Brasil, Libertadores, Sul-Americana e 27 estaduais</div></div></div>
    <div class="progress"><span style="width:${pct * 100}%"></span></div>
    <div class="foot">${A && A.champion ? `<span class="champ-tag">${crest(A.champion, 20)} Campeão brasileiro: ${esc(nameOf(A.champion))}</span>` : `<span>${Math.round(pct * 100)}% concluído</span>`}<span>${new Date(s.created).toLocaleDateString('pt-BR')}</span></div>
  </a>`;
}
function brHallHTML() {
  const H = BR.hall(Store.d);
  if (!H.length) return '';
  const col = (r, k) => (r[k].length ? `<b>${r[k].length}</b><small class="wc-yrs">${r[k].join(', ')}</small>` : '–');
  return `<div class="section-head" style="margin-top:40px"><h2 style="font-size:22px">Títulos no Modo Brasil</h2></div>
    <div class="table-wrap"><table class="tbl br-hall"><thead><tr><th>#</th><th class="l">Clube</th><th>Libertadores</th><th>Série A</th><th>Copa do Brasil</th><th>Sul-Americana</th></tr></thead>
    <tbody>${H.map((r, i) => `<tr><td class="pos">${i + 1}</td><td class="l"><span class="team">${crest(r.id, 24)}${esc(nameOf(r.id))}</span></td><td>${col(r, 'LIB')}</td><td>${col(r, 'A')}</td><td>${col(r, 'CDB')}</td><td>${col(r, 'SULA')}</td></tr>`).join('')}</tbody></table></div>`;
}
function brListPage() {
  const ss = BR.seasons(Store.d).slice().sort((a, b) => b.year - a.year);
  return `<section class="page"><div class="wrap">
    <div class="page-head"><div><h1>Modo Brasil</h1><p>Começa em 2027 com os clubes reais de cada série e copa. Cada aba se simula sozinha; ao fim do ano, acessos, rebaixamentos e vagas montam a temporada seguinte.</p></div>
      ${ss.length ? bulkBtn('br') : `<button class="btn btn-lime" data-act="brNew">${I.plus} Começar 2027</button>`}</div>
    ${ss.length ? `<div class="comp-list">${ss.map(brSeasonCard).join('')}</div>${brHallHTML()}`
    : `<div class="panel empty"><h3>Nenhuma temporada criada</h3><p>A temporada 2027 sai montada com as Séries A, B, C (24 clubes) e D (96), a Copa do Brasil, a Libertadores, a Sul-Americana e os 27 estaduais.</p><p style="margin-top:14px"><button class="btn btn-dark" data-act="brNew">Começar 2027</button></p></div>`}
  </div></section>`;
}

// vagas brasileiras na Libertadores e Sul-Americana do ano seguinte
function brBerthsHTML(s) {
  const b = BR.berths(Store.d, s), y = s.year + 1;
  const L = BR.part(Store.d, s, 'LIB'), SU = BR.part(Store.d, s, 'SULA'), CB = BR.part(Store.d, s, 'CDB'), A = BR.part(Store.d, s, 'A');
  const pos = id => { const p = b.order.indexOf(id); return p >= 0 ? `${p + 1}º` : 'fora da A'; };
  const li = (id, why) => `<li>${crest(id, 20)}<span class="nm">${esc(nameOf(id))}</span><small>${why}</small></li>`;
  if (!A || !Engine.allMatches(A).some(m => m.played)) return `<p class="hint br-note">As vagas de ${y} na Libertadores e na Sul-Americana aparecem aqui quando a Série A começar. Elas se ajustam sozinhas aos campeões da Copa do Brasil, da Libertadores e da Sul-Americana.</p>`;
  const prov = !(A && Reg.finished(A) && CB && CB.champion && L && L.champion && SU && SU.champion);
  return `<div class="br-berths">
    <div class="wc-block"><div class="wc-block-h"><img src="assets/logos/copa-libertadores.png" alt=""><div><h4>Libertadores ${y}</h4><small class="muted">Vagas do Brasil${prov ? ' · parcial, muda até o fim das competições' : ''}</small></div></div>
      <ul class="br-list">${b.holders.map(id => li(id, `campeão ${L && L.champion === id ? 'da Libertadores' : 'da Sul-Americana'}`)).join('')}
        ${b.cdb ? '' : `<li class="br-pend"><span class="nm">Campeão da Copa do Brasil</span><small>grupos · a definir</small></li>`}
        ${b.group.map(id => li(id, id === b.cdb ? 'campeão da Copa do Brasil · grupos' : id === b.cdbVice ? 'vice da Copa do Brasil (campeão já classificado) · grupos' : `${pos(id)} na Série A · grupos`)).join('')}
        ${b.f2.map(id => li(id, `${pos(id)} na Série A · 2ª fase`)).join('')}</ul></div>
    <div class="wc-block"><div class="wc-block-h"><img src="assets/logos/copa-sudamericana.png" alt=""><div><h4>Sul-Americana ${y}</h4><small class="muted">Os 6 seguintes da Série A</small></div></div>
      <ul class="br-list">${b.sula.map(id => li(id, `${pos(id)} na Série A`)).join('')}</ul></div>
  </div>`;
}
function brMovesHTML(s) {
  const m = s.moves;
  if (!m) return '';
  const row = (t, ids, cls) => ids && ids.length ? `<div class="outcome" style="--oc:${cls}"><small>${t}</small><div>${ids.map(id => `<span>${crest(id, 22)}${esc(nameOf(id))}</span>`).join('')}</div></div>` : '';
  const Z = ZONE_COLORS;
  return `<div class="section-head" style="margin-top:28px"><h3>O que mudou de ${s.year - 1} para ${s.year}</h3></div>
    <div class="outcomes">${row('Subiram para a Série A', m.upB, Z.up)}${row('Caíram para a Série B', m.relA, Z.rel)}${row('Subiram para a Série B', m.upC, Z.up)}${row('Caíram para a Série C', m.relB, Z.rel)}${row('Subiram para a Série C', m.upD, Z.up)}${row('Caíram para a Série D', m.relC, Z.rel)}</div>`;
}
// ajustes de força desta temporada (só valem no Modo Brasil)
function brBoostHTML(s) {
  const B = BR.boostFor(s, null), ks = Object.keys(B).filter(k => Math.abs(B[k]) >= 0.1);
  if (!ks.length) return `<p class="hint" style="margin-top:22px">Força dos clubes: em ${s.year} todos começam com a força normal do site. A cada virada de ano, a força muda um pouco: sobe quem superou o esperado e cai quem decepcionou, só dentro deste modo.</p>`;
  const up = ks.filter(k => B[k] > 0).sort((a, b) => B[b] - B[a]).slice(0, 8), dn = ks.filter(k => B[k] < 0).sort((a, b) => B[a] - B[b]).slice(0, 8);
  const v = x => `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(1).replace('.', ',')}`;
  const li = (id, cls) => `<li>${crest(id, 20)}<span class="nm">${esc(nameOf(id))}</span><small class="${cls}">${v(B[id])}</small></li>`;
  return `<div class="section-head" style="margin-top:28px"><h3>Força em ${s.year}</h3><span class="aside">${ks.length} clubes com ajuste</span></div>
    <div class="br-berths"><div class="wc-block"><h4 style="margin-bottom:8px">Em alta</h4><ul class="br-list">${up.map(id => li(id, 'wc-up')).join('')}</ul></div>
      <div class="wc-block"><h4 style="margin-bottom:8px">Em baixa</h4><ul class="br-list">${dn.map(id => li(id, 'wc-down')).join('')}</ul></div></div>
    <p class="hint" style="margin-top:12px">Só dentro do Modo Brasil. Soma duas coisas: o ajuste acumulado (sobe quem vai melhor do que a sua força indicava, cai quem decepciona; título, acesso e queda também contam; perde 30% por ano e fica entre −${BR.BOOST_MAX} e +${BR.BOOST_MAX}) e a fase do ano, sorteada a cada temporada (até ±4). Quem joga Libertadores ou Sul-Americana perde 1 de força nas competições nacionais (rodízio do elenco), e o fator zebra é 20 pontos maior que no resto do site.</p>`;
}
function brSeasonPage(id, sub) {
  const s = brSeason(id);
  if (!s) return `<section class="page"><div class="wrap"><div class="panel empty"><h3>Temporada não encontrada</h3><p>Ela pode ter sido excluída.</p><p style="margin-top:14px"><a class="btn btn-dark" href="#/brasil">Ver temporadas</a></p></div></div></section>`;
  { const n = Store.d.comps.length; BR.ensure(Store.d, s); if (Store.d.comps.length !== n) Store.save(); }
  BR.compsOf(Store.d, s).forEach(c => BR.prepare(Store.d, c));
  const next = s.next && brSeason(s.next);
  const pend = BR.unfinished(Store.d, s);
  const est = BR.estaduais(Store.d, s);
  const hero = `<div class="comp-hero wc-hero br-hero">
      <div class="badge"><img src="${BR_LOGO}" alt=""></div>
      <div><h1>${esc(s.name)}</h1><div class="f">${pend.length ? `${BR.compsOf(Store.d, s).length - pend.length} de ${BR.compsOf(Store.d, s).length} competições encerradas` : 'Todas as competições encerradas'}</div>
        <div class="progress"><span style="width:${BR.progress(Store.d, s) * 100}%"></span></div></div>
      <div class="acts">
        ${next ? `<a class="btn btn-lime" href="#/brasil/${next.id}">Abrir ${esc(next.name)}</a>` : `<button class="btn btn-lime" data-act="brNext">Criar temporada ${s.year + 1}</button>`}
        ${pend.length ? `<button class="btn btn-line" style="border-color:var(--lime);color:var(--lime)" data-act="brSimAll">Simular tudo até o fim</button>` : ''}
        <div class="row"><button class="btn btn-ghost btn-sm btn-danger" data-act="brDelete">Excluir temporada</button></div>
      </div></div>`;
  let body;
  if (sub === 'estaduais') {
    const left = est.filter(c => !Reg.finished(c)).length;
    body = `<div class="toolbar"><p class="hint" style="flex:1;margin:0">Os estaduais de ${s.year} definem a Série D e boa parte da Copa do Brasil de ${s.year + 1}: em cada estado, os mais bem colocados que não estão nas Séries A, B e C ficam com as vagas.</p>
      ${left ? `<button class="btn btn-dark btn-sm" data-act="brSimEst">Simular os ${left} estaduais restantes</button>` : ''}</div>
      <div class="comp-list">${est.slice().sort((a, b) => a.name.replace(/^Campeonato\s+/, '').localeCompare(b.name.replace(/^Campeonato\s+/, ''), 'pt')).map(compCard).join('')}</div>`;
  } else {
    const main = BR.PARTS.map(([k]) => BR.part(Store.d, s, k)).filter(Boolean);
    body = `${brBerthsHTML(s)}
      <div class="section-head" style="margin-top:28px"><h3>Competições</h3></div>
      <div class="comp-list">${main.map(compCard).join('')}</div>
      <div class="section-head" style="margin-top:28px"><h3>Ligas estrangeiras</h3><span class="aside">simuladas em segundo plano</span></div>
      <p class="hint" style="margin:-4px 0 12px">Argentina, Uruguai, Paraguai, Chile, Bolívia, Peru, Equador, Colômbia e Venezuela rodam sozinhas na virada do ano (ou em "Simular tudo"). A tabela de cada uma define quem vai à Libertadores e à Sul-Americana de ${s.year + 1}.</p>
      <div class="br-int">${BR.foreign(Store.d, s).map(c => `<a class="br-int-row" href="#/c/${c.id}">${compBadge(c, 28)}<span class="nm">${esc(c.name.replace(/ \d{4}$/, '').replace(/^Liga /, ''))}</span>${c.champion ? `<span class="champ-tag">${crest(c.champion, 18)} ${esc(nameOf(c.champion))}</span>` : '<small class="muted">a simular</small>'}</a>`).join('')}</div>
      ${brMovesHTML(s)}
      ${brBoostHTML(s)}
      <p class="hint" style="margin-top:22px">Cada aba se simula sozinha, sem calendário comum. A Sul-Americana recebe os clubes que caem da Libertadores assim que a fase correspondente termina. Ao criar a temporada seguinte, o que ainda faltar é simulado antes.</p>`;
  }
  return `<section class="page"><div class="wrap">${brTabsHTML(s, sub === 'estaduais' ? 'est' : 'resumo')}${hero}${body}</div></section>`;
}

function brInit() {
  Pages.brasil = (id, sub) => (id ? brSeasonPage(id, sub) : brListPage());
  Object.assign(Actions, {
    brNew: () => {
      const s = BR.createSeason(Store.d, {});
      Store.save(); location.hash = `#/brasil/${s.id}`;
      toast('<b>Temporada 2027</b> criada com todas as competições.');
    },
    brSimAll: () => {
      const s = brCurrent(); if (!s) return;
      if (!confirm(`Simular até o fim tudo o que falta em ${s.name}? Não dá para desfazer de uma vez.`)) return;
      BR.withBoost(s, () => BR.finishAll(Store.d, s)); Store.save(); render(); toast('Temporada simulada até o fim.');
    },
    brSimEst: () => {
      const s = brCurrent(); if (!s) return;
      BR.estaduais(Store.d, s).forEach(c => { if (!Reg.finished(c)) { BR.apply(s, c); Reg.simulateAll(c); } }); BR.release();
      Store.save(); render(); toast('Estaduais simulados.');
    },
    brNext: () => {
      const s = brCurrent(); if (!s) return;
      const left = BR.unfinished(Store.d, s).length;
      if (left && !confirm(`Ainda ${left === 1 ? 'falta 1 competição' : `faltam ${left} competições`} em ${s.name}. Para criar ${s.year + 1}, o que falta será simulado agora. Continuar?`)) return;
      try {
        const n = BR.createNext(Store.d, s);
        Store.save(); location.hash = `#/brasil/${n.id}`;
        toast(`<b>${esc(n.name)}</b> criada com acessos, rebaixamentos e vagas.`);
      } catch (err) { console.error(err); toast(esc(err.message)); }
    },
    brDelete: () => {
      const s = brCurrent(); if (!s) return;
      if (!confirm(`Excluir ${s.name} com todas as competições? Não dá para desfazer.`)) return;
      BR.removeSeason(Store.d, s); Store.save(); location.hash = '#/brasil';
    }
  });
}

/* Placar — Modo Técnico: textos (eventos, coletivas, manchetes, redes, patrocinadores).
   Só dados. Efeitos: dir diretoria, ele elenco, tor torcida, red redes, mor moral, ent entrosamento, fis físico, ban banco,
   cash fração da receita anual, frc força por algumas semanas, rep reputação. */
const TCD = (() => {
  // o que cada evento recebe para decidir se cabe agora: X = { car, f força, wk semana, pos, form últimos 5, big, small }
  const EV = [
    // vestiário
    ['folga', X => X.car.at.fis < 62, 'Capitão pede folga na segunda-feira', 'O grupo jogou muito nos últimos dias e reclama de cansaço.', [['Dar a folga', { ele: 5, fis: 9, ent: -3 }], ['Manter o treino', { ent: 3, ele: -5 }]]],
    ['briga', X => X.car.m.ele < 65, 'Dois titulares discutem no treino', 'A conversa subiu de tom e todo mundo viu.', [['Afastar os dois por um jogo', { ele: -3, dir: 3, frc: [-1.5, 1] }], ['Resolver no vestiário', { ele: 4, mor: 2, red: -2 }], ['Fingir que não viu', { ele: -6, mor: -4 }]]],
    ['bicho', X => X.form >= 9, 'Elenco pede bônus pela boa fase', 'Os líderes querem que você leve o pedido à diretoria.', [['Levar o pedido', { ele: 6, dir: -5, cash: -.006 }], ['Dizer que não é hora', { ele: -5, dir: 3 }]]],
    ['reserva', X => X.car.at.ban < 60, 'Reservas querem mais minutos', 'Quem está no banco se sente esquecido.', [['Prometer rodízio', { ele: 4, ban: 5, ent: -2 }], ['Cobrar mais no treino', { ban: 3, ele: -4 }]]],
    ['churrasco', X => X.car.m.ele < 75, 'Churrasco do elenco', 'O capitão convidou a comissão técnica.', [['Ir e ficar até o fim', { ele: 7, mor: 3, fis: -4 }], ['Passar rapidinho', { ele: 3 }], ['Não ir', { ele: -4, dir: 1 }]]],
    ['atraso', () => true, 'Titular chega atrasado pela terceira vez', 'O regulamento interno prevê multa.', [['Multar', { dir: 3, ele: -3 }], ['Conversar em particular', { ele: 3, dir: -2 }], ['Deixar no banco', { frc: [-1, 1], dir: 4, ele: -1 }]]],
    ['lider', X => X.car.m.ele > 60, 'Elenco quer mudar a faixa de capitão', 'O grupo tem um novo líder natural.', [['Trocar o capitão', { ele: 5, mor: 3, ent: -2 }], ['Manter o atual', { ent: 2, ele: -3 }]]],
    ['musica', X => X.form >= 8, 'Som alto no vestiário virou marca do time', 'A diretoria acha exagero.', [['Defender o grupo', { ele: 5, red: 4, dir: -4 }], ['Pedir para baixar', { dir: 3, ele: -3 }]]],
    ['jovem', () => true, 'Garoto da base arrebenta no treino', 'A comissão acha que ele aguenta jogar.', [['Subir para o elenco', { ban: 6, tor: 4, ele: -1 }], ['Dar mais tempo', { ent: 1 }]]],
    ['veterano', X => X.f < 72, 'Veterano pede para virar auxiliar', 'Ele quer encerrar a carreira ajudando você.', [['Aceitar', { ele: 6, ent: 4, ban: -3 }], ['Pedir que jogue até o fim do ano', { ban: 2, ele: -2 }]]],
    ['lesao', () => true, 'Dois titulares sentem dores', 'O departamento médico pede cuidado.', [['Poupar os dois', { frc: [-2, 2], fis: 4, ele: 3 }], ['Contar com eles', { fis: -9, ele: -2 }]]],
    ['conversa', X => X.car.at.mor < 45, 'Vestiário em silêncio', 'O grupo perdeu a confiança.', [['Reunião aberta com todos', { mor: 9, ele: 3 }], ['Treino recreativo', { mor: 6, ent: -2, fis: 3 }], ['Cobrança dura', { mor: -3, dir: 4, ent: 3 }]]],
    ['video', X => X.car.at.ent < 60, 'Analista quer mais sessões de vídeo', 'O time ainda erra movimentos simples.', [['Dobrar as sessões', { ent: 7, ele: -3 }], ['Manter como está', { ele: 1 }]]],
    // diretoria
    ['corte', X => X.car.cash < X.car.rev * .03, 'Diretoria pede corte de gastos', 'O caixa preocupa o presidente.', [['Aceitar reduzir o elenco', { cash: .03, ban: -9, dir: 7 }], ['Bater o pé', { dir: -8, ele: 5 }]]],
    ['amistoso', X => !X.busy, 'Convite para amistoso', 'Paga bem, mas a viagem é longa.', [['Aceitar', { cash: .012, fis: -9, red: 3 }], ['Recusar', { fis: 4, dir: -3 }]]],
    ['palpite', () => true, 'Presidente sugere a escalação', 'Ele quer ver um conhecido em campo.', [['Atender desta vez', { dir: 7, ele: -6, frc: [-1, 1] }], ['Explicar suas escolhas', { dir: -2, ele: 2 }], ['Responder que a escalação é sua', { dir: -8, ele: 7, red: 3 }]]],
    ['eleicao', X => X.wk > 30, 'Eleição no clube', 'Um candidato quer o seu apoio público.', [['Apoiar a situação', { dir: 8, tor: -5 }], ['Ficar neutro', { dir: -1, ele: 2 }], ['Falar bem da oposição', { dir: -10, tor: 7 }]]],
    ['relatorio', () => true, 'Diretoria cobra relatório do trabalho', 'Querem entender o plano até o fim do ano.', [['Apresentar com calma', { dir: 6, fis: -2 }], ['Mandar um resumo', { dir: 1 }], ['Dizer que o campo responde', { dir: -4, red: 4 }]]],
    ['premio', X => X.form >= 10, 'Diretoria oferece prêmio pela fase', 'O presidente está animado.', [['Dividir com o grupo', { ele: 9, red: 4 }], ['Pedir reforço em vez disso', { dir: -2, cash: .015 }]]],
    ['ct', X => X.car.st.ct < 3, 'Gramado do CT está ruim', 'Os treinos rendem menos.', [['Pagar a reforma', { cash: -.012, fis: 5, ele: 4 }], ['Treinar em outro campo', { ent: -3, dir: 1 }]]],
    ['salario', X => X.small, 'Salários vão atrasar', 'A diretoria pede paciência ao elenco.', [['Segurar o grupo com conversa', { ele: -3, dir: 5 }], ['Cobrar a diretoria', { ele: 8, dir: -7 }], ['Abrir mão do seu salário', { ele: 9, tor: 6, red: 6, dir: 2 }]]],
    ['onibus', X => X.small, 'Ônibus do time quebrou', 'A viagem é amanhã.', [['Alugar outro', { cash: -.01, ele: 3 }], ['Ir em carros de torcedores', { tor: 7, red: 6, fis: -6 }]]],
    // torcida
    ['protesto', X => X.car.m.tor < 40, 'Protesto na porta do CT', 'A torcida quer explicações.', [['Sair e conversar', { tor: 9, red: 4, ele: 2 }], ['Mandar um recado pela assessoria', { tor: -2, dir: 2 }], ['Ignorar', { tor: -7 }]]],
    ['treinoaberto', () => true, 'Torcida pede treino aberto', 'Seria a primeira vez no ano.', [['Abrir os portões', { tor: 7, red: 3, ent: -3 }], ['Fazer portões fechados', { ent: 3, tor: -4 }]]],
    ['ingresso', X => !X.small, 'Preço do ingresso vira briga', 'A diretoria quer subir, a torcida quer baixar.', [['Defender ingresso barato', { tor: 9, dir: -6, cash: -.005 }], ['Ficar fora do assunto', { tor: -3, dir: 2 }]]],
    ['mosaico', X => X.car.m.tor > 65, 'Torcida prepara mosaico', 'Querem uma mensagem sua para o telão.', [['Gravar a mensagem', { tor: 5, red: 5 }], ['Deixar a festa para eles', { tor: 2, ele: 1 }]]],
    ['idolo', () => true, 'Ídolo do passado critica o time', 'A entrevista repercute entre torcedores.', [['Convidar para visitar o CT', { tor: 6, mor: 3 }], ['Rebater em público', { red: 7, tor: -6, ele: 3 }], ['Não responder', { red: -1 }]]],
    ['crianca', () => true, 'Escola do bairro convida você', 'As crianças torcem para o clube.', [['Ir com três jogadores', { tor: 5, red: 5, fis: -1 }], ['Mandar camisas', { tor: 2 }]]],
    // mídia e redes
    ['viral', () => true, 'Seu grito na beira do campo virou meme', 'Está em todo lugar.', [['Entrar na brincadeira', { red: 9, tor: 4, dir: -2 }], ['Não comentar', { red: 2 }], ['Pedir respeito', { red: -5, dir: 3 }]]],
    ['vazou', () => true, 'Escalação vazou antes do jogo', 'Alguém de dentro contou.', [['Procurar o responsável', { ele: -5, dir: 3 }], ['Mudar o esquema em segredo', { ent: -4, ele: 2, mor: 2 }], ['Deixar para lá', { dir: -2 }]]],
    ['tv', X => X.car.m.red > 55, 'Convite para programa de TV', 'Gravação na véspera de treino.', [['Participar', { red: 8, dir: -3, ent: -1 }], ['Recusar', { dir: 3, red: -2 }]]],
    ['podcast', () => true, 'Podcast quer duas horas de conversa', 'Eles adoram histórias de vestiário.', [['Ir e contar tudo', { red: 9, ele: -6 }], ['Ir e falar só de futebol', { red: 4 }], ['Não ir', { ele: 1 }]]],
    ['critica', X => X.form < 6, 'Comentarista pede sua saída', 'O corte do vídeo circula muito.', [['Responder com números', { red: 3, dir: 2 }], ['Usar como motivação', { mor: 5, ele: 3 }], ['Bater boca', { red: 6, dir: -6, tor: 3 }]]],
    ['perfil', X => X.car.m.red < 60, 'Assessoria sugere abrir um perfil seu', 'Você ficaria mais perto do torcedor.', [['Abrir', { red: 8, dir: -1 }], ['Prefiro trabalhar quieto', { dir: 2, red: -2 }]]],
    ['frase', X => X.car.m.red > 65, 'Sua frase virou camiseta', 'Uma loja vende sem autorização.', [['Doar os direitos à torcida', { tor: 7, red: 5 }], ['Lançar a versão oficial', { cash: .006, red: 2, tor: -1 }]]],
    ['documentario', X => X.form >= 8, 'Produtora quer filmar os bastidores', 'As câmeras ficariam um mês no vestiário.', [['Autorizar', { cash: .012, red: 9, ele: -6 }], ['Proteger o vestiário', { ele: 5, red: -2 }]]],
    // mercado
    ['sondagem', X => X.wk < 11 || (X.wk > 26 && X.wk < 35), '{rival} quer o seu destaque', 'A proposta chegou à diretoria: {valor}.', [['Vender', { cash: .10, frc: [-2, 30], tor: -7, dir: 6 }], ['Segurar', { tor: 5, dir: -5, ele: 2 }], ['Vender só no fim do ano', { cash: .03, ele: -3 }]], { valor: .10 }],
    ['barato', X => X.car.cash > X.car.rev * .03, 'Aparece um reforço de última hora', 'Ele está sem clube e custa {valor}.', [['Contratar', { cash: -.03, frc: [1.5, 30], ele: -1 }], ['Passar', { dir: 2 }]], { valor: .03 }],
    ['empresario', () => true, 'Empresário oferece três jogadores', 'Ele promete muito e explica pouco.', [['Testar um deles', { ban: 4, dir: -2 }], ['Agradecer e recusar', { dir: 2 }]]],
    ['renovacao', () => true, 'Destaque quer renovar com aumento', 'Outros clubes já perguntaram por ele.', [['Pagar o aumento', { cash: -.02, ele: 4, mor: 4 }], ['Oferecer metade', { ele: -2 }], ['Não renovar', { ele: -6, dir: 4, frc: [-1, 10] }]]],
    ['emprestimo', X => X.big, 'Clube menor pede jogador emprestado', 'Ele quase não joga aqui.', [['Emprestar', { ele: 2, ban: -4, cash: .004 }], ['Manter no grupo', { ban: 1, ele: -1 }]]],
    // imprevistos
    ['virose', () => true, 'Virose no elenco', 'Meio time passou mal na madrugada.', [['Dar dois dias de descanso', { fis: -5, ele: 4 }], ['Treinar com quem está bem', { fis: -11, ent: 1 }]]],
    ['chuva', () => true, 'Chuva alaga o campo de treino', 'A semana inteira está comprometida.', [['Treinar na academia', { fis: 6, ent: -3 }], ['Treinar tática na quadra', { ent: 2 }]]],
    ['calor', X => X.wk < 14, 'Onda de calor', 'Os treinos da tarde viraram um forno.', [['Treinar às 6 da manhã', { fis: 5, ele: -3 }], ['Reduzir a carga', { fis: 3, ent: -3 }]]],
    ['apagao', X => X.small, 'Refletores do estádio falham', 'A federação dá prazo para o conserto.', [['Consertar já', { cash: -.012, dir: 3 }], ['Jogar à tarde', { fis: -5, tor: -2 }]]],
    ['roupeiro', () => true, 'Roupeiro faz 30 anos de clube', 'O elenco quer uma homenagem.', [['Parar o treino para a festa', { ele: 6, mor: 4, ent: -1 }], ['Homenagear no estádio', { tor: 5, red: 3 }]]],
    ['arbitro', X => X.car.results.length > 2, 'Arbitragem polêmica ainda rende assunto', 'A diretoria quer um protesto formal.', [['Assinar o protesto', { dir: 4, tor: 4, red: -2 }], ['Pedir foco no próximo jogo', { ele: 3, dir: -3 }]]],
    ['datafifa', X => X.fifa && X.f >= 70, 'Data FIFA: convocados se apresentam', 'Sobraram duas semanas com metade do grupo.', [['Treino tático com quem ficou', { ent: 5, fis: 3 }], ['Descanso geral', { fis: 12, ele: 3 }], ['Amistoso', { cash: .008, ban: 5, fis: -4 }]]],
    ['superstit', X => X.form >= 9, 'Você usou a mesma camisa nas vitórias', 'O elenco proibiu lavar.', [['Manter a tradição', { mor: 5, red: 5 }], ['Lavar a camisa', { mor: -1, dir: 1 }]]],
    ['psicologo', X => X.car.at.mor < 60, 'Psicólogo do esporte se oferece', 'Ele trabalhou com clubes maiores.', [['Contratar', { cash: -.008, mor: 9, ele: 3 }], ['Não por enquanto', {}]]],
    ['cozinha', () => true, 'Nutricionista quer mudar o cardápio', 'O feijão de sexta está ameaçado.', [['Mudar tudo', { fis: 7, ele: -5 }], ['Salvar o feijão', { ele: 5, mor: 2, fis: -1 }]]],
    ['estatua', X => X.car.titles.length > 0, 'Torcida pede uma placa com seu nome', 'O título ainda está fresco.', [['Aceitar com orgulho', { tor: 6, red: 5, ele: -1 }], ['Pedir uma placa do elenco', { ele: 8, tor: 4 }]]],
    ['curso', () => true, 'Convite para dar palestra', 'Um curso de treinadores quer ouvir você.', [['Dar a palestra', { rep: 1, red: 3, ent: -1 }], ['Ficar no CT', { ent: 2 }]]],
    ['rival', X => X.car.results.length > 3, 'Técnico adversário provoca', 'Ele disse que o seu time joga feio.', [['Rir da provocação', { red: 5, mor: 2 }], ['Responder à altura', { tor: 6, red: 5, dir: -4 }], ['Silêncio', { dir: 2 }]]]
  ];

  // coletivas: [id, condição, pergunta, respostas [texto, efeitos, promessa?]]
  const PR = [
    ['v1', R => R.w, 'O que explica a vitória?', [['“O grupo comprou a ideia.”', { ele: 5, mor: 2 }], ['“Treino. Não tem mistério.”', { dir: 3, ent: 1 }], ['“Podem continuar duvidando.”', { red: 7, tor: 3, dir: -2 }]]],
    ['v2', R => R.w && R.run >= 3, 'Três vitórias seguidas. Dá para sonhar alto?', [['“Vamos brigar por tudo. Podem cobrar.”', { tor: 6, red: 7 }, 'win'], ['“Um jogo de cada vez.”', { dir: 2, ele: 2 }], ['“O elenco merece esse sonho.”', { ele: 6 }]]],
    ['v3', R => R.w && R.diff >= 3, 'Goleada. Sobrou facilidade?', [['“Respeito o adversário.”', { dir: 3, ele: 1 }], ['“Podia ter sido mais.”', { tor: 6, red: 5, dir: -2 }], ['“O torcedor merecia.”', { tor: 5 }]]],
    ['v4', R => R.w && R.away, 'Ganhar fora mudou a cara do time?', [['“Mostramos personalidade.”', { mor: 4, ele: 2 }], ['“A torcida que viajou empurrou.”', { tor: 6 }], ['“Ainda erramos demais.”', { ent: 2, ele: -2, dir: 2 }]]],
    ['v5', R => R.w && R.up, 'Quase ninguém apostava em vocês. Recado para alguém?', [['“Está dado em campo.”', { red: 6, tor: 3 }], ['“Só gratidão ao grupo.”', { ele: 6 }], ['“O presidente também duvidou.”', { red: 9, dir: -10 }]]],
    ['d1', R => R.l, 'O que deu errado hoje?', [['“A responsabilidade é minha.”', { ele: 6, dir: -2, tor: 1 }], ['“Faltou atitude dos jogadores.”', { ele: -8, tor: 3, dir: 2 }], ['“Os detalhes decidiram.”', { red: -2 }]]],
    ['d2', R => R.l && R.lose >= 2, 'Você teme perder o emprego?', [['“Vencemos o próximo. Podem anotar.”', { tor: 5, dir: 4, red: 4 }, 'win'], ['“Confio no trabalho.”', { dir: 1, ele: 2 }], ['“Pergunte ao presidente.”', { red: 7, dir: -8 }]]],
    ['d3', R => R.l && R.diff <= -3, 'Como explicar um placar desses ao torcedor?', [['“Peço desculpas.”', { tor: 6, dir: 1 }], ['“Noite para esquecer.”', { ele: 2, tor: -2 }], ['“O elenco é o que temos.”', { ele: -8, dir: -5, red: 4 }]]],
    ['d4', R => R.l && R.fis < 50, 'O time parece cansado. Falta preparo?', [['“O calendário é cruel.”', { ele: 3, red: 2 }], ['“Vou rodar mais o elenco.”', { ele: 4, ban: 3 }], ['“Falta é vontade.”', { ele: -7, tor: 3 }]]],
    ['d5', R => R.l && R.home, 'As vaias incomodaram?', [['“O torcedor tem razão.”', { tor: 6, ele: -2 }], ['“Precisamos de apoio, não de vaia.”', { tor: -6, ele: 5 }], ['“Nem ouvi.”', { red: 3, tor: -2 }]]],
    ['e1', R => R.e, 'Empate com gosto de quê?', [['“De ponto ganho.”', { dir: 1, tor: -2, mor: 2 }], ['“De derrota.”', { tor: 3, mor: -2, dir: 2 }], ['“De trabalho em andamento.”', { ent: 1 }]]],
    ['e2', R => R.e && R.up, 'Segurar um time maior era o plano?', [['“Era, e funcionou.”', { dir: 3, red: 2, mor: 2 }], ['“Merecíamos vencer.”', { tor: 5, ele: 3 }]]],
    ['e3', R => R.e && !R.up, 'O torcedor esperava mais. Concorda?', [['“Concordo. Vamos entregar no próximo.”', { tor: 5 }, 'win'], ['“Futebol não é matemática.”', { red: 3, tor: -3 }], ['“O rival também joga.”', { dir: 1 }]]],
    ['g1', () => true, 'O que o elenco precisa agora?', [['“De reforços.”', { dir: -5, tor: 4, ele: -2 }], ['“De tempo.”', { dir: 1, ent: 1 }], ['“De nada. Confio em quem está aqui.”', { ele: 6, dir: 3 }]]],
    ['g2', () => true, 'E a arbitragem?', [['“Prefiro não falar.”', { dir: 2 }], ['“Foi decisiva, infelizmente.”', { tor: 5, red: 5, dir: -4 }], ['“Erramos mais que eles.”', { dir: 3, ele: -2 }]]],
    ['g3', R => R.m.dir < 45, 'Sua relação com a diretoria está desgastada?', [['“É a melhor possível.”', { dir: 5, red: -1 }], ['“Cada um faz a sua parte.”', { dir: -3, ele: 2 }], ['“Falta apoio.”', { dir: -9, tor: 5, ele: 5, red: 6 }]]],
    ['g4', R => R.big, 'O que muda num jogo desse tamanho?', [['“Tudo. É o que o torcedor quer.”', { tor: 6, mor: 1 }], ['“Nada. São três pontos.”', { dir: 2, tor: -3 }], ['“Muda a noite de sono.”', { red: 6 }]]],
    ['g5', R => R.m.red > 70, 'Você virou assunto nas redes. Atrapalha?', [['“Eu me divirto.”', { red: 6, dir: -2 }], ['“Quero que falem do time.”', { ele: 5, dir: 2 }], ['“Nem tenho tempo de ver.”', { dir: 1, red: -3 }]]]
  ];

  // jornais por estado (nat = nacional). tom: 0 tranquilo, 1 equilibrado, 2 incisivo
  const JN = [
    { n: 'Lance!', f: 'jn-lance', t: 2, nat: 1 }, { n: 'ge', f: 'jn-globo-esporte-ge', t: 1, nat: 1 }, { n: 'Folha de S.Paulo', f: 'jn-folha-de-s-paulo', t: 1, nat: 1, uf: 'SP' },
    { n: 'Estadão', f: 'jn-estadao', t: 0, nat: 1, uf: 'SP' }, { n: 'O Globo', f: 'jn-o-globo', t: 1, nat: 1, uf: 'RJ' }, { n: 'Jornal do Commercio', f: null, t: 1, uf: 'PE' },
    { n: 'Zero Hora', f: 'jn-zero-hora', t: 2, uf: 'RS' }, { n: 'Estado de Minas', f: 'jn-estado-de-minas', t: 0, uf: 'MG' }
  ];
  const HD = {
    otima: [['{clube} vive mês para guardar', '{clube} encontra o caminho', 'A calma de {tec} dá resultado'], ['{clube} de {tec} embala e muda de patamar', 'Por que o {clube} está funcionando', 'O mês em que tudo deu certo para o {clube}'], ['Quem segura o {clube}?', '{tec} cala os críticos', 'Agora respeitem o {clube}']],
    boa: [['{clube} fecha o mês em alta', 'Trabalho de {tec} ganha confiança'], ['{clube} soma pontos e respira', '{tec} acerta o time aos poucos'], ['{clube} vence, mas ainda deve futebol', '{tec} convence. Por enquanto']],
    media: [['Mês de altos e baixos no {clube}', '{clube} busca regularidade'], ['{clube} oscila e {tec} procura respostas', 'O {clube} ainda não disse a que veio'], ['{clube} patina', 'Afinal, qual é a cara do {clube}?', '{tec} deve explicações']],
    ruim: [['{clube} atravessa momento difícil', '{tec} pede tempo para trabalhar'], ['Pressão cresce sobre {tec}', 'O que está travando o {clube}'], ['Fim da linha para {tec}?', '{clube} afunda e ninguém explica', 'Até quando, {clube}?']]
  };
  const SUB = { otima: '{v} vitórias em {j} jogos no mês. {pos}', boa: '{v} vitórias em {j} jogos no mês. {pos}', media: 'Balanço do mês: {v} vitórias, {e} empates e {d} derrotas. {pos}', ruim: '{d} derrotas em {j} jogos no mês. {pos}' };

  // redes: [situação, autor, tipo, texto]
  const TW = {
    w: [['Arquibancada Viva', 'torcedor', 'Que jogo! Vou trabalhar rouco amanhã.'], ['Zé da Geral', 'torcedor', 'Eu sempre acreditei. Pode ver meu histórico. Não vejam.'], ['Prancheta Tática', 'analista', 'A mudança de postura decidiu. Leitura muito boa de {tec}.'], ['Resenha FC', 'humor', 'O {riv} pediu para sair antes do apito.'], ['Dona Lurdes', 'torcedora', 'Meu neto nasceu e o {clube} ganhou. Que dia.'], ['Mesa de Bar', 'humor', 'Hoje a conta é por minha conta. Mentira, mas valeu a intenção.'], ['Repórter de Campo', 'jornalista', 'Vestiário em festa. {tec} abraçou um por um.'], ['Setor Norte', 'torcedor', '{gf} a {ga}. Vou emoldurar.']],
    l: [['Arquibancada Viva', 'torcedor', 'Cansado. Só isso.'], ['Zé da Geral', 'torcedor', 'Gastei a passagem para ver isso?'], ['Prancheta Tática', 'analista', 'Meio-campo aberto o jogo inteiro. {tec} demorou a mexer.'], ['Resenha FC', 'humor', 'O {clube} entrou em campo? Alguém confirma?'], ['Dona Lurdes', 'torcedora', 'Vou dormir. Amanhã a gente xinga com calma.'], ['Repórter de Campo', 'jornalista', 'Clima pesado na saída. Ninguém parou para falar.'], ['Mesa de Bar', 'humor', 'Garçom, desce mais uma. E troca o canal.'], ['Setor Norte', 'torcedor', '{ga} a {gf} para o {riv}. Desliguei o celular.']],
    e: [['Zé da Geral', 'torcedor', 'Empate é igual feijão sem sal.'], ['Prancheta Tática', 'analista', 'Jogo equilibrado. O {clube} criou pouco depois do intervalo.'], ['Resenha FC', 'humor', 'Empatou com o {riv}. Meu domingo também empatou.'], ['Setor Norte', 'torcedor', 'Um ponto é um ponto. Repito até acreditar.'], ['Repórter de Campo', 'jornalista', '{tec} saiu gesticulando muito com o quarto árbitro.'], ['Dona Lurdes', 'torcedora', 'Pelo menos não perdeu, meu filho.']]
  };

  // patrocinadores: [arquivo, nome, segmento, força mínima, força máxima do clube]
  const SP = {
    mat: [['nike', 'Nike', 76, 99], ['adidas', 'Adidas', 75, 99], ['puma', 'Puma', 74, 99], ['new-balance', 'New Balance', 72, 90], ['umbro', 'Umbro', 68, 84], ['under-armour', 'Under Armour', 70, 86], ['castore', 'Castore', 68, 84], ['kappa', 'Kappa', 62, 80], ['macron', 'Macron', 60, 78], ['joma', 'Joma', 60, 78], ['hummel', 'Hummel', 60, 78], ['diadora', 'Diadora', 58, 76], ['le-coq-sportif', 'Le Coq Sportif', 60, 77], ['mizuno', 'Mizuno', 62, 78], ['errea', 'Errea', 54, 72], ['volt-sport', 'Volt Sport', 48, 73], ['penalty', 'Penalty', 40, 68], ['topper', 'Topper', 40, 66], ['athleta', 'Athleta', 40, 62], ['lupo', 'Lupo', 46, 68]],
    mas: [['betano', 'Betano', 72, 99, 1], ['superbet', 'Superbet', 70, 99, 1], ['sportingbet', 'Sportingbet', 70, 99, 1], ['novibet', 'Novibet', 60, 78, 1], ['betnacional', 'Betnacional', 58, 82, 1], ['vbet', 'Vbet', 60, 82, 1], ['stake', 'Stake', 68, 90, 1], ['emirates', 'Emirates', 80, 99], ['qatar-airways', 'Qatar Airways', 80, 99], ['caixa', 'Caixa', 58, 84], ['banco-do-brasil', 'Banco do Brasil', 62, 90], ['itau', 'Itaú', 70, 99], ['bradesco', 'Bradesco', 66, 90], ['nubank', 'Nubank', 66, 95], ['brb', 'BRB', 58, 86], ['bmg', 'Banco BMG', 58, 82], ['crefisa', 'Crefisa', 66, 92], ['mercado-pago', 'Mercado Pago', 64, 90], ['picpay', 'PicPay', 58, 80], ['magazine-luiza', 'Magalu', 56, 82], ['casas-bahia', 'Casas Bahia', 50, 74], ['havan', 'Havan', 46, 74], ['assai', 'Assaí', 46, 78], ['unimed', 'Unimed', 40, 70], ['hapvida', 'Hapvida', 40, 70], ['positivo', 'Positivo', 44, 72], ['ipiranga', 'Ipiranga', 44, 74], ['petrobras', 'Petrobras', 66, 90], ['fiat', 'Fiat', 60, 84], ['chevrolet', 'Chevrolet', 60, 84], ['byd', 'BYD', 62, 90], ['shopee', 'Shopee', 60, 86], ['amazon', 'Amazon', 72, 99]],
    man: [['brahma', 'Brahma', 56, 92, 0, 1], ['heineken', 'Heineken', 70, 99, 0, 1], ['itaipava', 'Itaipava', 40, 72, 0, 1], ['guarana-antarctica', 'Guaraná Antarctica', 52, 90], ['coca-cola', 'Coca-Cola', 60, 99], ['pepsi', 'Pepsi', 54, 88], ['gatorade', 'Gatorade', 60, 95], ['red-bull', 'Red Bull', 64, 92], ['monster-energy', 'Monster Energy', 56, 86], ['vivo', 'Vivo', 60, 95], ['claro', 'Claro', 56, 92], ['tim', 'TIM', 56, 92], ['gol', 'GOL', 58, 90], ['azul', 'Azul', 54, 88], ['latam', 'LATAM', 62, 95], ['ifood', 'iFood', 54, 90], ['rappi', 'Rappi', 54, 84], ['99', '99', 48, 84], ['uber', 'Uber', 56, 92], ['samsung', 'Samsung', 66, 99], ['motorola', 'Motorola', 56, 84], ['carrefour', 'Carrefour', 56, 84], ['volkswagen', 'Volkswagen', 60, 90], ['jeep', 'Jeep', 58, 86], ['spotify', 'Spotify', 66, 99], ['c6-bank', 'C6 Bank', 58, 84], ['xp-investimentos', 'XP Investimentos', 62, 90], ['santander', 'Santander', 64, 95], ['unimed', 'Unimed', 40, 66], ['ipiranga', 'Ipiranga', 40, 70]],
    pes: [['ea-sports', 'EA Sports', 70, 99], ['playstation', 'PlayStation', 68, 99], ['samsung', 'Samsung', 68, 99], ['audi', 'Audi', 74, 99], ['toyota', 'Toyota', 62, 90], ['hyundai', 'Hyundai', 58, 85], ['lupo', 'Lupo', 44, 75], ['ifood', 'iFood', 50, 88], ['rakuten', 'Rakuten', 66, 95], ['allianz', 'Allianz', 66, 95]]
  };
  const SLOT = { mas: { n: 'Peito da camisa', k: .075 }, mat: { n: 'Material esportivo', k: .05 }, man: { n: 'Manga', k: .022 }, pes: { n: 'Seu contrato pessoal', k: .004 } };
  return { EV, PR, JN, HD, SUB, TW, SP, SLOT };
})();
globalThis.TCD = TCD;

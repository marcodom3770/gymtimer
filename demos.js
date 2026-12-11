/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — VÍDEOS DE EXECUÇÃO (v4)
   Gera uma animação biomecânica do exercício (boneco com cinemática
   inversa), com fases, tempo, dicas e erros comuns. Pode ser baixada
   como vídeo (.webm). Funciona offline — não depende de IA.
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const L = { tronco: 52, braco: 30, antebraco: 28, coxa: 44, canela: 42, pe: 14, pescoco: 6, cabeca: 11 };
  const CHAO = 250;

  // ── BIBLIOTECA DE MOVIMENTOS ───────────────────────────────────────
  // Cada padrão tem duas poses (A = início, B = fim). Posições em px numa cena 360x270.
  // maosRel = mãos relativas ao ombro · pes = tornozelos absolutos · ombro (opcional) fixa o ombro
  const P = {
    agachamento: {
      nome: 'Agachamento', vista: 'lado', equip: 'barra', banco: null,
      A: { quadril: [180, 159], tronco: -88, maosRel: [[-12, -10], [-6, -12]], pes: [[180, 244], [186, 244]] },
      B: { quadril: [150, 208], tronco: -52, maosRel: [[-12, -10], [-6, -12]], pes: [[180, 244], [186, 244]] },
      fases: ['DESÇA CONTROLANDO', 'SUBA EMPURRANDO O CHÃO'], tempo: [2, 1.2],
      dicas: ['Pés na largura dos ombros, pontas levemente para fora', 'Desça como se fosse sentar numa cadeira, quadril para trás', 'Joelhos acompanham a direção dos pés', 'Peito aberto e coluna neutra o tempo todo', 'Expire na subida'],
      erros: ['Joelhos caindo para dentro', 'Calcanhares saindo do chão', 'Arredondar a lombar no fundo']
    },
    terra: {
      nome: 'Levantamento terra / Stiff', vista: 'lado', equip: 'barra',
      A: { quadril: [180, 159], tronco: -88, maosRel: [[2, 56], [6, 56]], pes: [[182, 244], [188, 244]] },
      B: { quadril: [160, 172], tronco: -18, maosRel: [[0, 54], [4, 54]], pes: [[182, 244], [188, 244]] },
      fases: ['LEVE O QUADRIL PARA TRÁS', 'SUBA CONTRAINDO GLÚTEOS'], tempo: [2, 1.2],
      dicas: ['Barra sempre colada às pernas', 'Movimento vem do quadril (dobradiça), não da coluna', 'Joelhos levemente flexionados', 'Sinta alongar a parte de trás das coxas', 'Trave o abdômen antes de subir'],
      erros: ['Coluna arredondada', 'Barra longe do corpo', 'Hiperestender a lombar no topo']
    },
    supino: {
      nome: 'Supino', vista: 'lado', equip: 'barra', banco: [100, 186, 150, 12],
      A: { quadril: [205, 180], tronco: 180, maosRel: [[0, -56], [4, -56]], pes: [[252, 244], [258, 244]] },
      B: { quadril: [205, 180], tronco: 180, maosRel: [[6, -12], [10, -12]], pes: [[252, 244], [258, 244]] },
      fases: ['DESÇA ATÉ O PEITO', 'EMPURRE PARA CIMA'], tempo: [2, 1],
      dicas: ['Escápulas juntas e "encaixadas" no banco', 'Pés firmes no chão', 'Barra desce na linha do meio do peito', 'Cotovelos a ~45° do tronco', 'Expire ao empurrar'],
      erros: ['Quicar a barra no peito', 'Tirar o quadril do banco', 'Cotovelos totalmente abertos (90°)']
    },
    crucifixo: {
      nome: 'Crucifixo', vista: 'lado', equip: 'halter', banco: [100, 186, 150, 12],
      A: { quadril: [205, 180], tronco: 180, maosRel: [[0, -56], [4, -56]], pes: [[252, 244], [258, 244]], cot: -1 },
      B: { quadril: [205, 180], tronco: 180, maosRel: [[-34, -6], [-30, -6]], pes: [[252, 244], [258, 244]], cot: -1 },
      fases: ['ABRA EM ARCO', 'FECHE "ABRAÇANDO"'], tempo: [2, 1.2],
      dicas: ['Cotovelos levemente flexionados e fixos', 'Desça até sentir alongar o peitoral', 'Feche como se abraçasse uma árvore'],
      erros: ['Esticar e dobrar os cotovelos (vira supino)', 'Descer demais e forçar o ombro']
    },
    flexao: {
      nome: 'Flexão de braço', vista: 'lado', equip: null,
      A: { quadril: [205, 208], tronco: 186, maosRel: null, maos: [[150, 244], [156, 244]], pes: [[282, 242], [286, 242]], cot: 1 },
      B: { quadril: [208, 228], tronco: 182, maosRel: null, maos: [[150, 244], [156, 244]], pes: [[282, 242], [286, 242]], cot: 1 },
      fases: ['DESÇA O CORPO INTEIRO', 'EMPURRE O CHÃO'], tempo: [1.8, 1],
      dicas: ['Mãos um pouco mais abertas que os ombros', 'Corpo reto como uma prancha', 'Abdômen e glúteos contraídos', 'Peito quase toca o chão'],
      erros: ['Quadril caindo', 'Bumbum para cima', 'Descer só a cabeça']
    },
    desenvolvimento: {
      nome: 'Desenvolvimento de ombros', vista: 'lado', equip: 'halter', banco: [150, 196, 50, 10],
      A: { quadril: [172, 192], tronco: -90, maosRel: [[8, -4], [12, -4]], pes: [[214, 244], [220, 244]], cot: 1 },
      B: { quadril: [172, 192], tronco: -90, maosRel: [[4, -60], [8, -60]], pes: [[214, 244], [220, 244]], cot: 1 },
      fases: ['EMPURRE PARA CIMA', 'DESÇA ATÉ A ORELHA'], tempo: [1, 2], inverter: true,
      dicas: ['Coluna apoiada e abdômen firme', 'Halteres partem da altura das orelhas', 'Suba sem travar totalmente os cotovelos'],
      erros: ['Arquear a lombar', 'Descer pouco (amplitude curta)']
    },
    lateral: {
      nome: 'Elevação lateral', vista: 'frente', equip: 'halter',
      A: { quadril: [180, 159], tronco: -90, maosRel: [[16, 54]], pes: [[196, 244]] },
      B: { quadril: [180, 159], tronco: -90, maosRel: [[56, 4]], pes: [[196, 244]] },
      fases: ['ELEVE ATÉ OS OMBROS', 'DESÇA EM 3 SEGUNDOS'], tempo: [1.2, 2.5], inverter: true,
      dicas: ['Cotovelos levemente dobrados', 'Suba só até a linha dos ombros', 'Imagine "derramar uma jarra" no topo', 'Sem balançar o tronco'],
      erros: ['Usar impulso do corpo', 'Subir acima dos ombros', 'Encolher o trapézio']
    },
    frontal: {
      nome: 'Elevação frontal', vista: 'lado', equip: 'halter',
      A: { quadril: [180, 159], tronco: -90, maosRel: [[6, 56], [10, 56]], pes: [[180, 244], [186, 244]], cot: 1 },
      B: { quadril: [180, 159], tronco: -90, maosRel: [[56, -2], [6, 56]], pes: [[180, 244], [186, 244]], cot: 1 },
      fases: ['ELEVE À FRENTE', 'DESÇA CONTROLANDO'], tempo: [1.2, 2], inverter: true,
      dicas: ['Braço quase estendido', 'Suba até a altura dos ombros', 'Tronco imóvel'],
      erros: ['Balançar o corpo', 'Subir demais']
    },
    remada: {
      nome: 'Remada', vista: 'lado', equip: 'barra',
      A: { quadril: [166, 172], tronco: -28, maosRel: [[4, 54], [8, 54]], pes: [[186, 244], [192, 244]], cot: -1 },
      B: { quadril: [166, 172], tronco: -28, maosRel: [[-28, 26], [-24, 26]], pes: [[186, 244], [192, 244]], cot: -1 },
      fases: ['PUXE ATÉ O UMBIGO', 'ESTENDA OS BRAÇOS'], tempo: [1, 2], inverter: true,
      dicas: ['Tronco inclinado ~45°, coluna reta', 'Puxe com os cotovelos, não com as mãos', 'Junte as escápulas no topo', 'Joelhos semiflexionados'],
      erros: ['Arredondar as costas', 'Dar "tranco" com o tronco', 'Encolher os ombros']
    },
    remadaAlta: {
      nome: 'Remada alta', vista: 'lado', equip: 'barra',
      A: { quadril: [180, 159], tronco: -90, maosRel: [[6, 56], [10, 56]], pes: [[180, 244], [186, 244]], cot: -1 },
      B: { quadril: [180, 159], tronco: -90, maosRel: [[14, -2], [18, -2]], pes: [[180, 244], [186, 244]], cot: -1 },
      fases: ['PUXE ATÉ O PEITO', 'DESÇA CONTROLANDO'], tempo: [1, 2], inverter: true,
      dicas: ['Barra perto do corpo', 'Cotovelos sempre acima das mãos', 'Pare na altura do peito'],
      erros: ['Subir até o queixo forçando o ombro', 'Balanço do tronco']
    },
    puxada: {
      nome: 'Puxada / Barra fixa', vista: 'lado', equip: 'cabo', ancora: [176, 18], banco: [140, 196, 60, 10],
      A: { quadril: [168, 192], tronco: -96, maosRel: [[8, -58], [12, -58]], pes: [[214, 244], [220, 244]], cot: -1 },
      B: { quadril: [168, 192], tronco: -104, maosRel: [[14, -4], [18, -4]], pes: [[214, 244], [220, 244]], cot: -1 },
      fases: ['PUXE ATÉ O PEITO', 'SUBA ESTICANDO OS BRAÇOS'], tempo: [1, 2], inverter: true,
      dicas: ['Peito aberto, leve inclinação para trás', 'Puxe levando os cotovelos para baixo e para trás', 'Barra até a parte de cima do peito', 'Volte devagar até alongar as costas'],
      erros: ['Puxar atrás da nuca', 'Balançar o tronco', 'Não estender os braços na volta']
    },
    rosca: {
      nome: 'Rosca bíceps', vista: 'lado', equip: 'halter',
      A: { quadril: [180, 159], tronco: -90, maosRel: [[4, 57], [8, 57]], pes: [[180, 244], [186, 244]], cot: -1 },
      B: { quadril: [180, 159], tronco: -90, maosRel: [[22, 8], [26, 8]], pes: [[180, 244], [186, 244]], cot: -1 },
      fases: ['SUBA CONTRAINDO', 'DESÇA EM 2 SEGUNDOS'], tempo: [1, 2], inverter: true,
      dicas: ['Cotovelos colados ao corpo e parados', 'Punhos firmes', 'Desça até estender o braço'],
      erros: ['Jogar o tronco para trás', 'Cotovelos indo para frente', 'Meia repetição']
    },
    triceps: {
      nome: 'Tríceps', vista: 'lado', equip: 'cabo', ancora: [236, 30],
      A: { quadril: [180, 159], tronco: -82, maosRel: [[24, 10], [28, 10]], pes: [[178, 244], [184, 244]], cot: -1 },
      B: { quadril: [180, 159], tronco: -82, maosRel: [[10, 56], [14, 56]], pes: [[178, 244], [184, 244]], cot: -1 },
      fases: ['ESTENDA OS BRAÇOS', 'VOLTE ATÉ 90°'], tempo: [1, 2], inverter: true,
      dicas: ['Cotovelos fixos ao lado do corpo', 'Só o antebraço se move', 'Contraia o tríceps embaixo'],
      erros: ['Cotovelos abrindo', 'Usar o peso do corpo', 'Subir as mãos além do peito']
    },
    mergulho: {
      nome: 'Mergulho / Paralelas', vista: 'lado', equip: null, banco: [96, 190, 56, 12],
      A: { quadril: [146, 196], tronco: -84, maos: [[132, 188], [136, 188]], pes: [[250, 244], [256, 244]], cot: -1 },
      B: { quadril: [150, 226], tronco: -80, maos: [[132, 188], [136, 188]], pes: [[250, 244], [256, 244]], cot: -1 },
      fases: ['DESÇA ATÉ 90°', 'EMPURRE PARA CIMA'], tempo: [2, 1],
      dicas: ['Ombros longe das orelhas', 'Cotovelos apontando para trás', 'Desça até os cotovelos formarem 90°'],
      erros: ['Descer demais forçando o ombro', 'Cotovelos abrindo para os lados']
    },
    legpress: {
      nome: 'Leg press', vista: 'lado', equip: 'plataforma', banco: [96, 196, 90, 12],
      A: { quadril: [146, 198], tronco: -150, maosRel: [[26, 30], [30, 30]], pes: [[196, 150], [202, 150]], cot: 1 },
      B: { quadril: [146, 198], tronco: -150, maosRel: [[26, 30], [30, 30]], pes: [[222, 124], [228, 124]], cot: 1 },
      fases: ['EMPURRE A PLATAFORMA', 'DESÇA ATÉ 90°'], tempo: [1.2, 2], inverter: true,
      dicas: ['Lombar e quadril sempre apoiados', 'Pés na largura dos ombros', 'Não trave os joelhos no final'],
      erros: ['Tirar o quadril do banco', 'Joelhos para dentro', 'Travar os joelhos']
    },
    extensora: {
      nome: 'Cadeira extensora', vista: 'lado', equip: 'rolo', banco: [128, 196, 82, 12],
      A: { quadril: [166, 190], tronco: -96, maosRel: [[10, 40], [14, 40]], pes: [[208, 232], [212, 232]], cot: 1 },
      B: { quadril: [166, 190], tronco: -96, maosRel: [[10, 40], [14, 40]], pes: [[252, 188], [256, 188]], cot: 1 },
      fases: ['ESTENDA AS PERNAS', 'DESÇA EM 3 SEGUNDOS'], tempo: [1, 2.5], inverter: true,
      dicas: ['Joelho alinhado ao eixo da máquina', 'Segure 1s no topo', 'Volte devagar'],
      erros: ['Dar chute rápido', 'Tirar o quadril do banco']
    },
    flexora: {
      nome: 'Mesa flexora', vista: 'lado', equip: 'rolo', banco: [96, 196, 170, 12],
      A: { quadril: [172, 186], tronco: 180, maosRel: [[-14, 10], [-10, 10]], pes: [[258, 186], [262, 186]], cot: 1 },
      B: { quadril: [172, 186], tronco: 180, maosRel: [[-14, 10], [-10, 10]], pes: [[196, 128], [200, 128]], cot: 1 },
      fases: ['CALCANHAR AO GLÚTEO', 'DESÇA CONTROLANDO'], tempo: [1, 2.5], inverter: true,
      dicas: ['Quadril colado no banco', 'Contraia atrás da coxa no topo', 'Volte sem bater o peso'],
      erros: ['Levantar o quadril', 'Movimento rápido demais']
    },
    afundo: {
      nome: 'Afundo / Passada', vista: 'lado', equip: 'halter',
      A: { quadril: [176, 160], tronco: -90, maosRel: [[2, 56], [6, 56]], pes: [[214, 244], [140, 240]], cot: -1 },
      B: { quadril: [176, 196], tronco: -88, maosRel: [[2, 56], [6, 56]], pes: [[214, 244], [140, 240]], cot: -1 },
      fases: ['DESÇA O JOELHO DE TRÁS', 'SUBA PELO CALCANHAR DA FRENTE'], tempo: [2, 1.2],
      dicas: ['Passo largo', 'Tronco ereto', 'Joelho da frente não passa muito da ponta do pé', 'Joelho de trás quase toca o chão'],
      erros: ['Passo curto demais', 'Joelho da frente para dentro', 'Inclinar o tronco para frente']
    },
    pelvica: {
      nome: 'Elevação pélvica / Hip thrust', vista: 'lado', equip: 'barra',
      A: { quadril: [192, 234], ombro: [140, 226], maosRel: [[44, 6], [48, 6]], pes: [[236, 244], [242, 244]], cot: 1, equipEm: 'quadril' },
      B: { quadril: [196, 196], ombro: [140, 222], maosRel: [[48, -24], [52, -24]], pes: [[236, 244], [242, 244]], cot: 1, equipEm: 'quadril' },
      fases: ['SUBA O QUADRIL', 'DESÇA CONTROLANDO'], tempo: [1, 2], inverter: true,
      dicas: ['Pés firmes, joelhos a 90° no topo', 'Esmague os glúteos 2s no topo', 'Queixo levemente para baixo'],
      erros: ['Hiperestender a lombar', 'Empurrar com a ponta dos pés']
    },
    panturrilha: {
      nome: 'Panturrilha em pé', vista: 'lado', equip: null,
      A: { quadril: [180, 159], tronco: -90, maosRel: [[4, 56], [8, 56]], pes: [[180, 244], [186, 244]], ponta: true },
      B: { quadril: [180, 147], tronco: -90, maosRel: [[4, 56], [8, 56]], pes: [[182, 232], [188, 232]], ponta: true },
      fases: ['SUBA NA PONTA DOS PÉS', 'DESÇA ALONGANDO'], tempo: [1, 2], inverter: true,
      dicas: ['Suba o máximo possível', 'Segure 1s no topo', 'Desça até alongar'],
      erros: ['Movimento curto e rápido', 'Dobrar os joelhos']
    },
    abdominal: {
      nome: 'Abdominal', vista: 'lado', equip: 'colchonete',
      A: { quadril: [192, 238], tronco: 180, maosRel: [[-6, -8], [-2, -8]], pes: [[240, 244], [246, 244]], cot: 1 },
      B: { quadril: [192, 238], tronco: 212, maosRel: [[-6, -8], [-2, -8]], pes: [[240, 244], [246, 244]], cot: 1 },
      fases: ['SUBA ENROLANDO O TRONCO', 'DESÇA DEVAGAR'], tempo: [1, 1.8], inverter: true,
      dicas: ['Mãos atrás da cabeça sem puxar o pescoço', 'Tire só as escápulas do chão', 'Expire ao subir'],
      erros: ['Puxar a cabeça com as mãos', 'Subir com impulso']
    },
    prancha: {
      nome: 'Prancha isométrica', vista: 'lado', equip: 'colchonete',
      A: { quadril: [204, 222], tronco: 186, maos: [[176, 244], [180, 244]], pes: [[282, 242], [286, 242]], cot: 1 },
      B: { quadril: [204, 220], tronco: 186, maos: [[176, 244], [180, 244]], pes: [[282, 242], [286, 242]], cot: 1 },
      fases: ['SEGURE — RESPIRE', 'MANTENHA O CORPO RETO'], tempo: [2, 2],
      dicas: ['Cotovelos embaixo dos ombros', 'Corpo em linha reta da cabeça aos pés', 'Contraia abdômen e glúteos', 'Respire normalmente'],
      erros: ['Quadril caindo', 'Quadril alto demais', 'Prender a respiração']
    },
    corrida: {
      nome: 'Corrida / Cardio', vista: 'lado', equip: null, ciclo: true,
      A: { quadril: [180, 160], tronco: -80, maosRel: [[18, 26], [-18, 34]], pes: [[214, 236], [150, 222]], cot: -1 },
      B: { quadril: [180, 156], tronco: -80, maosRel: [[-18, 34], [18, 26]], pes: [[150, 222], [214, 236]], cot: -1 },
      fases: ['PASSADA', 'PASSADA'], tempo: [0.45, 0.45],
      dicas: ['Postura levemente inclinada à frente', 'Braços a 90° balançando ao lado do corpo', 'Pisada sob o quadril', 'Respiração ritmada'],
      erros: ['Passadas longas demais (freiam)', 'Ombros tensos']
    },
    polichinelo: {
      nome: 'Polichinelo / HIIT', vista: 'frente', equip: null, ciclo: true,
      A: { quadril: [180, 159], tronco: -90, maosRel: [[12, 56]], pes: [[188, 244]] },
      B: { quadril: [180, 155], tronco: -90, maosRel: [[30, -52]], pes: [[214, 242]] },
      fases: ['ABRA', 'FECHE'], tempo: [0.4, 0.4],
      dicas: ['Aterrisse na ponta dos pés', 'Mantenha o ritmo constante', 'Abdômen firme'],
      erros: ['Aterrissar com o pé chapado', 'Braços sem amplitude']
    },
    generico: {
      nome: 'Exercício', vista: 'lado', equip: 'halter',
      A: { quadril: [180, 159], tronco: -90, maosRel: [[4, 56], [8, 56]], pes: [[180, 244], [186, 244]], cot: -1 },
      B: { quadril: [180, 159], tronco: -90, maosRel: [[22, 8], [26, 8]], pes: [[180, 244], [186, 244]], cot: -1 },
      fases: ['FASE CONCÊNTRICA (FORÇA)', 'FASE EXCÊNTRICA (VOLTA LENTA)'], tempo: [1, 2], inverter: true,
      dicas: ['Postura firme e abdômen contraído', 'Movimento controlado, sem impulso', 'Volte devagar (2–3s)', 'Expire no esforço'],
      erros: ['Usar impulso', 'Carga alta sacrificando a técnica']
    }
  };

  // ── IDENTIFICA O PADRÃO PELO NOME DO EXERCÍCIO ─────────────────────
  const REGRAS = [
    [/leg ?press/, 'legpress'], [/extensora/, 'extensora'], [/flexora|leg curl|mesa flex/, 'flexora'],
    [/supino|chest press|press de peito|peitoral na maquina/, 'supino'],
    [/crucifixo|voador|peck|crossover|fly/, 'crucifixo'],
    [/flexao de braco|flexoes|push.?up|flexao/, 'flexao'],
    [/remada alta|face pull/, 'remadaAlta'],
    [/remada|row|serrote|cavalinho/, 'remada'],
    [/puxada|pulldown|barra fixa|pull.?up|graviton|chin/, 'puxada'],
    [/desenvolvimento|militar|arnold|overhead|press de ombro/, 'desenvolvimento'],
    [/elevacao lateral|lateral/, 'lateral'], [/elevacao frontal|frontal/, 'frontal'],
    [/mergulho|paralela|dips?\b/, 'mergulho'],
    [/rosca|curl|biceps/, 'rosca'],
    [/triceps|frances|testa|coice|kickback de braco|pulley/, 'triceps'],
    [/hip thrust|elevacao pelvica|ponte/, 'pelvica'],
    [/stiff|romeno|terra|deadlift|good morning|levantamento/, 'terra'],
    [/afundo|avanco|passada|bulgaro|lunge|recuo/, 'afundo'],
    [/agachamento|squat|goblet|hack|smith|sumo/, 'agachamento'],
    [/panturrilha|gemeos|calf/, 'panturrilha'],
    [/prancha|plank|isometri/, 'prancha'],
    [/abdominal|crunch|supra|infra|russian|canivete|obliquo|abdomen/, 'abdominal'],
    [/corrida|esteira|sprint|caminhada|trote|bicicleta|bike|spinning|ergometrica|eliptico|escada/, 'corrida'],
    [/polichinelo|burpee|jumping|corda|circuito|hiit|funcional|mountain/, 'polichinelo'],
    [/abdu|gluteo|kickback|coice/, 'pelvica']
  ];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function identificar(nome) {
    const n = norm(nome);
    let cache = {}; try { cache = JSON.parse(localStorage.getItem('gym_demo_cache') || '{}'); } catch (e) {}
    if (cache[n] && P[cache[n]]) return cache[n];
    for (const [re, id] of REGRAS) if (re.test(n)) return id;
    return 'generico';
  }
  // Para nomes desconhecidos, pede à IA para classificar (em segundo plano, fica em cache)
  async function classificarComIA(nome) {
    if (!window.IA) return null;
    try {
      const r = await IA.json(`Classifique o exercício de academia "${nome}" em UM destes padrões de movimento: ${Object.keys(P).filter(k => k !== 'generico').join(', ')}. Responda {"padrao":"..."}`, { agente: 'treinador' });
      const id = r.dados && r.dados.padrao;
      if (P[id]) {
        const cache = JSON.parse(localStorage.getItem('gym_demo_cache') || '{}'); cache[norm(nome)] = id;
        localStorage.setItem('gym_demo_cache', JSON.stringify(cache));
        return id;
      }
    } catch (e) {}
    return null;
  }

  // ── CINEMÁTICA ─────────────────────────────────────────────────────
  const rad = d => d * Math.PI / 180;
  const pol = (o, ang, len) => [o[0] + Math.cos(rad(ang)) * len, o[1] + Math.sin(rad(ang)) * len];
  function ik(raiz, alvo, a, b, dobra) {
    const dx = alvo[0] - raiz[0], dy = alvo[1] - raiz[1];
    const d = Math.min(Math.hypot(dx, dy), a + b - 0.01) || 0.01;
    const base = Math.atan2(dy, dx);
    const c = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const ang = base + dobra * c;
    const meio = [raiz[0] + Math.cos(ang) * a, raiz[1] + Math.sin(ang) * a];
    const a2 = Math.atan2(alvo[1] - meio[1], alvo[0] - meio[0]);
    const fim = [meio[0] + Math.cos(a2) * b, meio[1] + Math.sin(a2) * b];
    return [meio, fim];
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerpP = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];
  const suave = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  function poseInterp(A, B, t) {
    const o = { quadril: lerpP(A.quadril, B.quadril, t), cot: A.cot || -1, ponta: A.ponta, equipEm: A.equipEm };
    if (A.ombro) o.ombro = lerpP(A.ombro, B.ombro, t); else o.tronco = lerp(A.tronco, B.tronco, t);
    if (A.maosRel) o.maosRel = A.maosRel.map((m, i) => lerpP(m, B.maosRel[i], t));
    if (A.maos) o.maos = A.maos.map((m, i) => lerpP(m, B.maos[i], t));
    o.pes = A.pes.map((p, i) => lerpP(p, B.pes[i], t));
    return o;
  }

  function esqueleto(pose, vista) {
    const q = pose.quadril;
    const ombro = pose.ombro || pol(q, pose.tronco, L.tronco);
    const dirT = Math.atan2(ombro[1] - q[1], ombro[0] - q[0]);
    const cabeca = [ombro[0] + Math.cos(dirT) * (L.pescoco + L.cabeca), ombro[1] + Math.sin(dirT) * (L.pescoco + L.cabeca)];
    const maos = pose.maos || (pose.maosRel || []).map(m => [ombro[0] + m[0], ombro[1] + m[1]]);
    const bracos = maos.map(m => ik(ombro, m, L.braco, L.antebraco, pose.cot));
    const pernas = pose.pes.map(p => {
      // joelho sempre "para frente" (sentido +x) quando em pé
      const s1 = ik(q, p, L.coxa, L.canela, -1), s2 = ik(q, p, L.coxa, L.canela, 1);
      return (s1[0][0] >= s2[0][0]) ? s1 : s2;
    });
    return { quadril: q, ombro, cabeca, maos, bracos, pernas, vista };
  }

  // ── DESENHO ────────────────────────────────────────────────────────
  function cores() {
    const cs = getComputedStyle(document.documentElement);
    const g = k => (cs.getPropertyValue('--' + k + '-rgb') || '0,240,255').trim();
    return { cyan: g('cyan'), pink: g('pink'), yellow: g('yellow'), green: g('green'), orange: g('orange'), text: g('text'), bg: (cs.getPropertyValue('--bg-rgb') || '5,5,16').trim(), claro: document.documentElement.classList.contains('tema-claro') };
  }

  function desenhar(ctx, W, H, pad, sk, t, info, c) {
    const S = Math.min(W / 360, H / 280);
    ctx.save();
    ctx.fillStyle = `rgb(${c.bg})`; ctx.fillRect(0, 0, W, H);
    // grade
    ctx.strokeStyle = `rgba(${c.cyan},.07)`; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 24 * S) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 24 * S) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.translate((W - 360 * S) / 2, (H - 280 * S) / 2 + 6 * S);
    ctx.scale(S, S);
    // chão
    ctx.strokeStyle = `rgba(${c.text},.25)`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(20, CHAO); ctx.lineTo(340, CHAO); ctx.stroke();
    // banco / apoio
    if (pad.banco) {
      const [x, y, w, h] = pad.banco;
      ctx.fillStyle = `rgba(${c.text},.12)`; ctx.strokeStyle = `rgba(${c.text},.35)`;
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
      ctx.beginPath(); ctx.moveTo(x + 10, y + h); ctx.lineTo(x + 10, CHAO); ctx.moveTo(x + w - 10, y + h); ctx.lineTo(x + w - 10, CHAO); ctx.stroke();
    }
    if (pad.equip === 'colchonete') { ctx.fillStyle = `rgba(${c.cyan},.15)`; ctx.fillRect(90, CHAO - 4, 210, 4); }
    if (pad.equip === 'plataforma') {
      const p = sk.pernas[0][1];
      ctx.strokeStyle = `rgba(${c.yellow},.8)`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(p[0] + 4 - 22, p[1] - 22); ctx.lineTo(p[0] + 4 + 22, p[1] + 22); ctx.stroke();
    }

    const linha = (pts, cor, w) => { ctx.strokeStyle = cor; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
    const corLonge = `rgba(${c.cyan},.45)`, corPerto = `rgb(${c.cyan})`, corCorpo = c.claro ? `rgb(${c.text})` : '#ffffff';
    const espelho = p => [2 * sk.quadril[0] - p[0], p[1]];

    // membros do fundo
    if (sk.vista === 'frente') {
      sk.pernas.forEach(([j, p]) => linha([espelho(sk.quadril), espelho(j), espelho(p)], corPerto, 9));
      sk.bracos.forEach(([e, m]) => linha([espelho(sk.ombro), espelho(e), espelho(m)], corPerto, 7));
    } else {
      if (sk.pernas[1]) { const [j, p] = sk.pernas[1]; linha([sk.quadril, j, p], corLonge, 9); }
      if (sk.bracos[1]) { const [e, m] = sk.bracos[1]; linha([sk.ombro, e, m], corLonge, 7); }
    }
    // tronco e cabeça
    if (sk.vista === 'frente') {
      const om = sk.ombro, q = sk.quadril;
      linha([[q[0] - 10, q[1]], [om[0] - 16, om[1]], [om[0] + 16, om[1]], [q[0] + 10, q[1]], [q[0] - 10, q[1]]], corCorpo, 6);
    } else linha([sk.quadril, sk.ombro], corCorpo, 12);
    ctx.fillStyle = corCorpo; ctx.beginPath(); ctx.arc(sk.cabeca[0], sk.cabeca[1], L.cabeca, 0, 6.283); ctx.fill();
    // pés
    const desenharPe = (p, lado) => {
      const ponta = info.ponta ? [p[0] + 12 * lado, CHAO - 2] : [p[0] + L.pe * lado, p[1] + 2];
      linha([p, ponta], corPerto, 6);
    };
    // membros da frente
    sk.pernas.slice(0, sk.vista === 'frente' ? 99 : 1).forEach(([j, p]) => { linha([sk.quadril, j, p], corPerto, 10); desenharPe(p, 1); });
    if (sk.vista === 'frente') sk.pernas.forEach(([j, p]) => desenharPe(espelho(p), -1));
    else if (sk.pernas[1]) desenharPe(sk.pernas[1][1], 1);
    sk.bracos.slice(0, sk.vista === 'frente' ? 99 : 1).forEach(([e, m]) => linha([sk.ombro, e, m], corCorpo, 8));
    // articulações
    ctx.fillStyle = `rgb(${c.pink})`;
    [sk.ombro, sk.quadril].concat(sk.pernas.map(p => p[0])).concat(sk.bracos.map(b => b[0])).forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, 6.283); ctx.fill(); });

    // equipamento nas mãos
    const maosEquip = sk.vista === 'frente' ? sk.maos.concat(sk.maos.map(espelho)) : sk.maos.slice(0, 1);
    const pontoEq = info.equipEm === 'quadril' ? [[sk.quadril[0], sk.quadril[1] - 8]] : maosEquip;
    ctx.fillStyle = `rgb(${c.yellow})`; ctx.strokeStyle = `rgb(${c.yellow})`;
    if (pad.equip === 'barra') pontoEq.forEach(m => { ctx.beginPath(); ctx.arc(m[0], m[1], 15, 0, 6.283); ctx.globalAlpha = .9; ctx.fill(); ctx.globalAlpha = 1; ctx.fillStyle = `rgb(${c.bg})`; ctx.beginPath(); ctx.arc(m[0], m[1], 3, 0, 6.283); ctx.fill(); ctx.fillStyle = `rgb(${c.yellow})`; });
    if (pad.equip === 'halter') pontoEq.forEach(m => { ctx.fillRect(m[0] - 9, m[1] - 4, 18, 8); ctx.fillRect(m[0] - 11, m[1] - 8, 5, 16); ctx.fillRect(m[0] + 6, m[1] - 8, 5, 16); });
    if (pad.equip === 'cabo' && pad.ancora) {
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(pad.ancora[0], pad.ancora[1]); ctx.lineTo(sk.maos[0][0], sk.maos[0][1]); ctx.stroke();
      ctx.beginPath(); ctx.arc(pad.ancora[0], pad.ancora[1], 6, 0, 6.283); ctx.stroke();
      ctx.fillRect(sk.maos[0][0] - 12, sk.maos[0][1] - 2, 24, 4);
    }
    if (pad.equip === 'rolo') { const p = sk.pernas[0][1]; ctx.beginPath(); ctx.arc(p[0] + 2, p[1] - 4, 7, 0, 6.283); ctx.fill(); }
    ctx.restore();

    // ── textos sobrepostos ──
    const fs = Math.max(12, Math.round(W / 26));
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = `bold ${fs}px ${getComputedStyle(document.documentElement).getPropertyValue('--font') || 'monospace'}`;
    ctx.fillStyle = `rgb(${c.yellow})`; ctx.fillText(info.titulo.toUpperCase().slice(0, 34), fs * .7, fs * .6);
    ctx.font = `bold ${Math.round(fs * .8)}px monospace`;
    ctx.fillStyle = `rgb(${c.green})`; ctx.fillText(info.fase, fs * .7, fs * 2);
    ctx.textAlign = 'right'; ctx.fillStyle = `rgb(${c.cyan})`;
    ctx.fillText('REP ' + info.rep + ' · ' + info.seg, W - fs * .7, fs * .6);
    // barra de fase
    ctx.fillStyle = `rgba(${c.cyan},.15)`; ctx.fillRect(0, H - 6, W, 6);
    ctx.fillStyle = `rgb(${info.ida ? c.green : c.pink})`; ctx.fillRect(0, H - 6, W * info.prog, 6);
    ctx.textAlign = 'right'; ctx.font = `bold ${Math.round(fs * .62)}px monospace`; ctx.fillStyle = `rgba(${c.text},.45)`;
    ctx.fillText('MARCODOM GYM', W - fs * .7, H - fs * 1.4);
  }

  // ── PLAYER ─────────────────────────────────────────────────────────
  let atual = null; // { raf, padrao, nome, inicio, ... }

  function montarModal() {
    if (document.getElementById('modal-demo')) return;
    const m = document.createElement('div');
    m.id = 'modal-demo'; m.className = 'modal-overlay'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
    m.innerHTML = `
      <div class="panel demo-panel" style="border-color:var(--green)">
        <div class="corner-tr" style="border-color:var(--green)"></div><div class="corner-bl" style="border-color:var(--green)"></div>
        <div class="demo-topo"><div class="glitch" id="demo-titulo" data-text="COMO FAZER" style="font-size:clamp(15px,4.6vw,20px);color:var(--green)">COMO FAZER</div>
          <button class="chat-close" onclick="Demo.fechar()" aria-label="Fechar">✕</button></div>
        <div class="demo-sub" id="demo-sub">// DEMONSTRAÇÃO ANIMADA</div>
        <canvas id="demo-canvas" width="720" height="540"></canvas>
        <div class="demo-ctrl">
          <button class="btn-mini" onclick="Demo.velocidade(-1)" aria-label="Mais lento">🐢</button>
          <button class="btn-mini destaque" id="demo-btn-play" onclick="Demo.pausar()">⏸ PAUSAR</button>
          <button class="btn-mini" onclick="Demo.velocidade(1)" aria-label="Mais rápido">🐇</button>
          <button class="btn-mini" onclick="Demo.narrar()" aria-label="Ouvir">🔊</button>
        </div>
        <div class="demo-info" id="demo-info"></div>
        <div class="demo-ia" id="demo-ia"></div>
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="btn-sec green" style="flex:1;font-size:12px;padding:11px 4px" id="demo-btn-gravar" onclick="Demo.gravar()">🎬 BAIXAR VÍDEO</button>
          <button class="btn-sec" style="flex:1;font-size:12px;padding:11px 4px;border-color:var(--pink);color:var(--pink)" onclick="Demo.perguntarIA()">🤖 DICAS DA IA</button>
        </div>
        <div class="cfg-hint-line" style="text-align:center;margin-top:6px">// Animação ilustrativa. Na dúvida, peça ajuda ao professor da academia.</div>
      </div>`;
    document.body.appendChild(m);
  }

  function iniciarLoop() {
    const cv = document.getElementById('demo-canvas'), ctx = cv.getContext('2d');
    const c = cores();
    const pad = P[atual.padrao];
    const ciclo = pad.tempo[0] + pad.tempo[1];
    let ultimo = performance.now();
    const quadro = (agora) => {
      if (!atual) return;
      const dt = (agora - ultimo) / 1000; ultimo = agora;
      if (!atual.pausado) atual.tempo += dt * atual.vel;
      const tt = atual.tempo % ciclo, rep = Math.floor(atual.tempo / ciclo) + 1;
      let k, ida, prog, faseTxt, faseDur, faseRest;
      if (tt < pad.tempo[0]) { prog = tt / pad.tempo[0]; k = suave(prog); ida = true; faseTxt = pad.fases[0]; faseDur = pad.tempo[0]; faseRest = pad.tempo[0] - tt; }
      else { prog = (tt - pad.tempo[0]) / pad.tempo[1]; k = 1 - suave(prog); ida = false; faseTxt = pad.fases[1]; faseDur = pad.tempo[1]; faseRest = ciclo - tt; }
      // Para exercícios em que a pose B é o "esforço", a 1ª fase é a ida A→B (já tratado pela ordem dos textos)
      const pose = poseInterp(pad.A, pad.B, k);
      const sk = esqueleto(pose, pad.vista);
      desenhar(ctx, cv.width, cv.height, pad, sk, atual.tempo, {
        titulo: atual.nome, fase: '▶ ' + faseTxt + ' (' + faseDur + 's)', rep, seg: Math.ceil(faseRest) + 's',
        ida, prog, ponta: pad.A.ponta, equipEm: pad.A.equipEm
      }, c);
      atual.raf = requestAnimationFrame(quadro);
    };
    atual.raf = requestAnimationFrame(quadro);
  }

  function abrir(nomeExercicio, extra) {
    montarModal();
    fechar(true);
    const padrao = (extra && extra.padrao) || identificar(nomeExercicio);
    const pad = P[padrao];
    atual = { padrao, nome: nomeExercicio || pad.nome, tempo: 0, vel: 1, pausado: false, instrucao: extra && extra.instrucao };
    const t = document.getElementById('demo-titulo'); t.textContent = 'COMO FAZER'; t.setAttribute('data-text', 'COMO FAZER');
    document.getElementById('demo-sub').textContent = '// ' + String(atual.nome).toUpperCase() + (padrao !== 'generico' ? ' · PADRÃO: ' + pad.nome.toUpperCase() : '');
    const ritmo = `⏱ RITMO: ${pad.fases[0].toLowerCase()} em ${pad.tempo[0]}s · ${pad.fases[1].toLowerCase()} em ${pad.tempo[1]}s`;
    document.getElementById('demo-info').innerHTML =
      (atual.instrucao ? `<div class="demo-bloco"><b>📋 INSTRUÇÃO DO SEU PLANO</b><p>${esc(atual.instrucao)}</p></div>` : '') +
      `<div class="demo-bloco"><b>✅ PASSO A PASSO</b><ol>${pad.dicas.map(d => '<li>' + esc(d) + '</li>').join('')}</ol><p class="demo-ritmo">${esc(ritmo)}</p></div>` +
      `<div class="demo-bloco erro"><b>⚠ ERROS COMUNS</b><ul>${pad.erros.map(d => '<li>' + esc(d) + '</li>').join('')}</ul></div>`;
    document.getElementById('demo-ia').innerHTML = '';
    document.getElementById('demo-btn-play').textContent = '⏸ PAUSAR';
    document.getElementById('modal-demo').classList.add('active');
    iniciarLoop();
    if (!extra || !extra.silencioso) setTimeout(narrar, 500);
    // nome desconhecido → tenta classificar com IA e reabre com o padrão certo
    if (padrao === 'generico' && nomeExercicio) classificarComIA(nomeExercicio).then(id => { if (id && atual && atual.nome === nomeExercicio) abrir(nomeExercicio, Object.assign({}, extra, { padrao: id, silencioso: true })); });
    if (window.Assistente) Assistente.registrar('demo', nomeExercicio);
  }

  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }

  function narrar() {
    if (!atual || typeof falar !== 'function') return;
    const pad = P[atual.padrao];
    falar(`${atual.nome}. ${pad.dicas.slice(0, 4).join('. ')}. Atenção para não ${pad.erros[0].toLowerCase()}.`, atual.nome);
  }

  function fechar(silencioso) {
    if (atual && atual.raf) cancelAnimationFrame(atual.raf);
    if (atual && atual.gravador && atual.gravador.state === 'recording') try { atual.gravador.stop(); } catch (e) {}
    atual = null;
    const m = document.getElementById('modal-demo');
    if (m && !silencioso) m.classList.remove('active');
  }

  function pausar() {
    if (!atual) return;
    atual.pausado = !atual.pausado;
    document.getElementById('demo-btn-play').textContent = atual.pausado ? '▶ CONTINUAR' : '⏸ PAUSAR';
  }
  function velocidade(d) {
    if (!atual) return;
    atual.vel = Math.max(.25, Math.min(2, atual.vel + d * .25));
    if (typeof toast === 'function') toast('Velocidade ' + Math.round(atual.vel * 100) + '%', 'info', 1000);
  }

  // Grava 3 repetições do canvas em vídeo .webm
  function gravar() {
    if (!atual) return;
    const cv = document.getElementById('demo-canvas');
    if (!cv.captureStream || !window.MediaRecorder) { toast('Seu navegador não permite gravar vídeo.', 'erro'); return; }
    const pad = P[atual.padrao];
    const dur = Math.min(20, (pad.tempo[0] + pad.tempo[1]) * 3 / atual.vel + .4);
    const tipos = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    const tipo = tipos.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    const stream = cv.captureStream(30);
    const rec = new MediaRecorder(stream, tipo ? { mimeType: tipo, videoBitsPerSecond: 2500000 } : undefined);
    const partes = [];
    rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
    rec.onstop = () => {
      const blob = new Blob(partes, { type: tipo || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'Como fazer - ' + String(atual ? atual.nome : 'exercicio').replace(/[^\w\sÀ-ú-]/g, '') + (tipo.includes('mp4') ? '.mp4' : '.webm');
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      const b = document.getElementById('demo-btn-gravar'); if (b) { b.disabled = false; b.textContent = '🎬 BAIXAR VÍDEO'; }
      toast('🎬 Vídeo salvo nos downloads', 'ok');
    };
    atual.tempo = 0; atual.pausado = false; atual.gravador = rec;
    rec.start(250);
    const b = document.getElementById('demo-btn-gravar'); b.disabled = true;
    let falta = Math.ceil(dur);
    b.textContent = '⏺ GRAVANDO ' + falta + 's';
    const it = setInterval(() => { falta--; if (b) b.textContent = '⏺ GRAVANDO ' + Math.max(0, falta) + 's'; if (falta <= 0) clearInterval(it); }, 1000);
    setTimeout(() => { try { rec.stop(); } catch (e) {} }, dur * 1000);
  }

  async function perguntarIA() {
    if (!atual) return;
    const box = document.getElementById('demo-ia');
    box.innerHTML = '<div class="demo-bloco"><b>🤖 COACH IA</b><p>⏳ Analisando a técnica...</p></div>';
    try {
      const r = await IA.texto(`Explique como executar corretamente o exercício "${atual.nome}" em até 6 tópicos curtos: posição inicial, execução, respiração, amplitude, ativação muscular sentida e uma variação mais fácil. Seja técnico e seguro.`,
        { agente: 'treinador', onFila: s => { box.innerHTML = `<div class="demo-bloco"><b>🤖 COACH IA</b><p>⏳ Na fila da IA gratuita... ~${s}s</p></div>`; } });
      box.innerHTML = `<div class="demo-bloco"><b>🤖 COACH IA <small>· ${IA.NOMES_PROV[r.provedor] || r.provedor}</small></b><div>${typeof mdSeguro === 'function' ? mdSeguro(r.texto) : esc(r.texto)}</div></div>`;
    } catch (e) {
      box.innerHTML = `<div class="demo-bloco"><b>🤖 COACH IA</b><p>IA online indisponível agora. As dicas acima são do motor local e já cobrem a execução correta.</p></div>`;
    }
  }

  window.Demo = { abrir, fechar, pausar, velocidade, gravar, narrar, perguntarIA, identificar, PADROES: P };
})();

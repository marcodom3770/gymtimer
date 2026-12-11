/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — NUTRI IA (v4)
   · Marmitas: monta cardápios por objetivo, orçamento e o que você tem em casa
   · Prato por foto: identifica alimentos e calcula macros
   · Diário: soma o que você comeu no dia contra suas metas
   Valores nutricionais aproximados por 100 g (Tabela TACO / USDA).
   Preços: estimativa média de mercado no Brasil (podem variar).
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // [id, nome, categoria, kcal, prot, carb, gord, R$/kg comprado, rendimento (cozido÷cru), apelidos, flags]
  // flags: v=vegetariano, l=contém lactose, g=contém glúten, p=porco, f=peixe
  const BASE = [
    ['frango', 'Peito de frango grelhado', 'prot', 159, 32, 0, 2.5, 22, 0.7, 'frango|peito de frango|file de frango|chicken', ''],
    ['coxa', 'Coxa/sobrecoxa assada', 'prot', 215, 26, 0, 12, 14, 0.7, 'coxa|sobrecoxa|frango assado', ''],
    ['patinho', 'Carne moída (patinho)', 'prot', 219, 35.9, 0, 7.3, 42, 0.75, 'carne moida|patinho|moida|ground beef', ''],
    ['alcatra', 'Bife de alcatra grelhado', 'prot', 241, 31.9, 0, 11.6, 55, 0.7, 'bife|alcatra|carne grelhada|steak|contrafile', ''],
    ['acem', 'Carne de panela (acém)', 'prot', 215, 27, 0, 11, 36, 0.65, 'acem|carne de panela|musculo|carne cozida', ''],
    ['ovo', 'Ovo cozido', 'prot', 146, 13.3, 0.6, 9.5, 20, 1, 'ovo|ovos|egg|ovo cozido', 'v'],
    ['ovofrito', 'Ovo frito / omelete', 'prot', 240, 15.6, 1.2, 18.6, 20, 1, 'ovo frito|omelete|omelet|ovo mexido', 'v'],
    ['tilapia', 'Tilápia grelhada', 'prot', 128, 26, 0, 2.6, 45, 0.75, 'tilapia|peixe|file de peixe|fish', 'f'],
    ['atum', 'Atum em lata (água)', 'prot', 116, 26, 0, 1, 60, 1, 'atum|tuna', 'f'],
    ['sardinha', 'Sardinha em lata', 'prot', 285, 15.9, 0, 24, 35, 1, 'sardinha', 'f'],
    ['lombo', 'Lombo suíno assado', 'prot', 210, 35.7, 0, 6.4, 32, 0.7, 'lombo|porco|carne de porco|pork', 'p'],
    ['tofu', 'Tofu', 'prot', 76, 8, 1.9, 4.8, 40, 1, 'tofu', 'v'],
    ['graodebico', 'Grão-de-bico cozido', 'leg', 164, 8.9, 27.4, 2.6, 18, 2.5, 'grao de bico|grao-de-bico|chickpea', 'v'],
    ['lentilha', 'Lentilha cozida', 'leg', 93, 6.3, 16.3, 0.5, 15, 2.5, 'lentilha|lentil', 'v'],
    ['feijao', 'Feijão carioca cozido', 'leg', 76, 4.8, 13.6, 0.5, 8, 2.6, 'feijao|feijao carioca|beans|caldo de feijao', 'v'],
    ['feijaopreto', 'Feijão preto cozido', 'leg', 77, 4.5, 14, 0.5, 9, 2.6, 'feijao preto|black beans', 'v'],
    ['queijo', 'Queijo minas frescal', 'prot', 264, 17.4, 3.2, 20.2, 45, 1, 'queijo|queijo branco|minas|cheese', 'vl'],
    ['mussarela', 'Queijo muçarela', 'prot', 330, 22.6, 3, 25.2, 50, 1, 'mussarela|muçarela|mozzarella', 'vl'],
    ['iogurte', 'Iogurte natural', 'prot', 51, 4.1, 1.9, 3, 15, 1, 'iogurte|yogurt', 'vl'],
    ['whey', 'Whey protein', 'prot', 400, 78, 8, 6, 120, 1, 'whey|proteina em po', 'vl'],
    ['arroz', 'Arroz branco cozido', 'carb', 128, 2.5, 28.1, 0.2, 6, 2.5, 'arroz|arroz branco|rice', 'v'],
    ['arrozint', 'Arroz integral cozido', 'carb', 124, 2.6, 25.8, 1, 8, 2.4, 'arroz integral|brown rice', 'v'],
    ['batatadoce', 'Batata-doce cozida', 'carb', 77, 0.6, 18.4, 0.1, 6, 1, 'batata doce|batata-doce|sweet potato', 'v'],
    ['batata', 'Batata inglesa cozida', 'carb', 52, 1.2, 11.9, 0, 6, 1, 'batata|batata cozida|potato', 'v'],
    ['mandioca', 'Mandioca cozida', 'carb', 125, 0.6, 30.1, 0.3, 7, 1, 'mandioca|aipim|macaxeira|cassava', 'v'],
    ['macarrao', 'Macarrão cozido', 'carb', 158, 5.8, 30.9, 0.9, 10, 2.2, 'macarrao|massa|espaguete|pasta|talharim|penne', 'vg'],
    ['macarraoint', 'Macarrão integral cozido', 'carb', 149, 6, 30, 1.7, 14, 2.2, 'macarrao integral', 'vg'],
    ['quinoa', 'Quinoa cozida', 'carb', 120, 4.4, 21.3, 1.9, 50, 2.7, 'quinoa', 'v'],
    ['cuscuz', 'Cuscuz de milho', 'carb', 113, 2.2, 25.3, 0.7, 7, 2.2, 'cuscuz|flocao|couscous', 'v'],
    ['aveia', 'Aveia em flocos', 'carb', 394, 13.9, 66.6, 8.5, 14, 1, 'aveia|oats', 'vg'],
    ['paofrances', 'Pão francês', 'carb', 300, 8, 58.6, 3.1, 16, 1, 'pao|pao frances|paozinho|bread', 'vg'],
    ['paoint', 'Pão integral', 'carb', 253, 9.4, 49.9, 3.7, 20, 1, 'pao integral', 'vg'],
    ['banana', 'Banana prata', 'fruta', 98, 1.3, 26, 0.1, 6, 1, 'banana', 'v'],
    ['maca', 'Maçã', 'fruta', 56, 0.3, 15.2, 0, 10, 1, 'maca|apple', 'v'],
    ['milho', 'Milho verde', 'carb', 98, 3.2, 17.1, 2.4, 20, 1, 'milho|corn', 'v'],
    ['abobora', 'Abóbora cozida', 'carb', 48, 1.4, 10.8, 0.7, 5, 1, 'abobora|cabotia|moranga|pumpkin', 'v'],
    ['brocolis', 'Brócolis cozido', 'veg', 25, 2.1, 4.4, 0.5, 15, 1, 'brocolis|broccoli', 'v'],
    ['couve', 'Couve refogada', 'veg', 45, 2.9, 4.3, 2, 20, 1, 'couve|kale', 'v'],
    ['cenoura', 'Cenoura cozida', 'veg', 30, 0.8, 6.7, 0.2, 6, 1, 'cenoura|carrot', 'v'],
    ['abobrinha', 'Abobrinha refogada', 'veg', 15, 1.1, 3, 0.2, 6, 1, 'abobrinha|zucchini', 'v'],
    ['vagem', 'Vagem cozida', 'veg', 25, 1.4, 5.3, 0.3, 12, 1, 'vagem|green beans', 'v'],
    ['chuchu', 'Chuchu cozido', 'veg', 19, 0.4, 4.8, 0, 5, 1, 'chuchu', 'v'],
    ['repolho', 'Repolho refogado', 'veg', 17, 0.9, 3.9, 0.1, 4, 1, 'repolho|cabbage', 'v'],
    ['beterraba', 'Beterraba cozida', 'veg', 32, 1.3, 7.2, 0.1, 6, 1, 'beterraba|beet', 'v'],
    ['mixlegumes', 'Mix de legumes', 'veg', 50, 2.5, 9, 0.5, 18, 1, 'legumes|mix de legumes|seleta|jardineira', 'v'],
    ['tomate', 'Tomate', 'salada', 15, 1.1, 3.1, 0.2, 8, 1, 'tomate|tomato', 'v'],
    ['alface', 'Alface', 'salada', 11, 1.3, 1.7, 0.2, 15, 1, 'alface|salada verde|lettuce|folhas', 'v'],
    ['pepino', 'Pepino', 'salada', 10, 0.9, 2, 0, 6, 1, 'pepino|cucumber', 'v'],
    ['azeite', 'Azeite de oliva', 'gord', 884, 0, 0, 100, 66, 1, 'azeite|olive oil', 'v'],
    ['oleo', 'Óleo de soja', 'gord', 884, 0, 0, 100, 9, 1, 'oleo|oleo de soja', 'v'],
    ['abacate', 'Abacate', 'fruta', 96, 1.2, 6, 8.4, 10, 1, 'abacate|avocado', 'v'],
    ['amendoim', 'Pasta de amendoim', 'gord', 588, 25, 20, 50, 40, 1, 'pasta de amendoim|amendoim|peanut', 'v'],
    ['castanha', 'Castanha-do-pará', 'gord', 643, 14.5, 15.1, 63.5, 90, 1, 'castanha|castanhas|nuts', 'v'],
    ['leite', 'Leite integral', 'prot', 61, 3.2, 4.7, 3.3, 5, 1, 'leite|milk', 'vl'],
    ['molhotomate', 'Molho de tomate', 'veg', 38, 1.4, 7.7, 0.2, 15, 1, 'molho de tomate|molho', 'v'],
    ['strogonoff', 'Strogonoff de frango', 'prato', 157, 14, 4, 9, 0, 1, 'strogonoff|estrogonofe', 'l'],
    ['lasanha', 'Lasanha', 'prato', 160, 8, 17, 6, 0, 1, 'lasanha|lasagna', 'lg'],
    ['pizza', 'Pizza de muçarela', 'prato', 266, 11.4, 33, 10, 0, 1, 'pizza', 'vlg'],
    ['hamburguer', 'Hambúrguer (sanduíche)', 'prato', 250, 12, 28, 10, 0, 1, 'hamburguer|burger|sanduiche|x-burguer|lanche', 'lg'],
    ['batatafrita', 'Batata frita', 'prato', 267, 5, 35.6, 13.1, 0, 1, 'batata frita|fritas|french fries', 'v'],
    ['farofa', 'Farofa', 'prato', 406, 2.1, 80.5, 9.1, 0, 1, 'farofa', 'v'],
    ['feijoada', 'Feijoada', 'prato', 117, 8.7, 11.6, 6.5, 0, 1, 'feijoada', 'p'],
    ['pure', 'Purê de batata', 'prato', 88, 1.8, 13.4, 2.9, 0, 1, 'pure|pure de batata|mashed', 'vl'],
    ['salpicao', 'Salpicão / maionese', 'prato', 190, 9, 8, 14, 0, 1, 'salpicao|maionese|salada de maionese', ''],
    ['acai', 'Açaí na tigela', 'prato', 247, 1.6, 36.6, 11, 0, 1, 'acai', 'v'],
    ['tapioca', 'Tapioca (pronta)', 'carb', 240, 0.5, 59, 0.2, 18, 1, 'tapioca|beiju', 'v']
  ].map(r => ({ id: r[0], nome: r[1], cat: r[2], kcal: r[3], p: r[4], c: r[5], g: r[6], preco: r[7], rend: r[8], apelidos: r[9].split('|'), flags: r[10] }));
  const POR_ID = Object.fromEntries(BASE.map(a => [a.id, a]));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

  function acharAlimento(nome) {
    const n = norm(nome); if (!n) return null;
    let melhor = null, nota = 0;
    for (const a of BASE) {
      for (const ap of [norm(a.nome)].concat(a.apelidos.map(norm))) {
        let s = 0;
        if (n === ap) s = 100;
        else if (n.includes(ap)) s = 50 + ap.length;
        else if (ap.includes(n) && n.length >= 4) s = 30 + n.length;
        if (s > nota) { nota = s; melhor = a; }
      }
    }
    return nota >= 34 ? melhor : null;
  }
  const macros = (a, gramas) => ({ kcal: a.kcal * gramas / 100, p: a.p * gramas / 100, c: a.c * gramas / 100, g: a.g * gramas / 100 });
  const r0 = n => Math.round(n), r1 = n => Math.round(n * 10) / 10;
  // Medidas caseiras para facilitar a montagem
  function unidade(a, g) {
    const u = { ovo: [50, 'ovo', 'ovos'], ovofrito: [50, 'ovo', 'ovos'], azeite: [8, 'colher de sopa', 'colheres de sopa'], arroz: [45, 'colher de servir', 'colheres de servir'], arrozint: [45, 'colher de servir', 'colheres de servir'], feijao: [140, 'concha', 'conchas'], feijaopreto: [140, 'concha', 'conchas'], banana: [80, 'banana', 'bananas'] }[a.id];
    if (!u) return '';
    const n = Math.round(g / u[0] * 2) / 2;
    return n > 0 ? ` <small style="color:var(--dim)">(~${String(n).replace('.', ',')} ${n > 1 ? u[2] : u[1]})</small>` : '';
  }
  const brl = v => 'R$ ' + v.toFixed(2).replace('.', ',');
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  // ── METAS DIÁRIAS (a partir do painel de Dieta) ───────────────────
  function perfil() {
    let d = {}; try { d = JSON.parse(localStorage.getItem('gym_dieta_dados') || 'null') || {}; } catch (e) {}
    const peso = parseFloat(d['dieta-peso']) || 0, alt = parseFloat(d['dieta-altura']) || 0, idade = parseInt(d['dieta-idade']) || 0;
    const sexo = d['dieta-sexo'] || 'm', fat = parseFloat(d['dieta-atividade']) || 1.55;
    const obj = estado.objetivo;
    let tdee = 0;
    if (peso && alt && idade) tdee = (10 * peso + 6.25 * alt - 5 * idade + (sexo === 'm' ? 5 : -161)) * fat;
    const kcal = tdee ? Math.round(obj === 'emagrecer' ? Math.max(1200, tdee - 500) : obj === 'massa' ? tdee + 400 : tdee) : (obj === 'emagrecer' ? 1800 : obj === 'massa' ? 2800 : 2200);
    const pesoRef = peso || 70;
    const p = Math.round(pesoRef * (obj === 'emagrecer' ? 2.0 : obj === 'massa' ? 1.8 : 1.6));
    const g = Math.round(kcal * 0.27 / 9);
    const c = Math.max(50, Math.round((kcal - p * 4 - g * 9) / 4));
    return { peso, temDados: !!tdee, kcal, p, c, g };
  }

  const estado = {
    aba: 'marmitas',
    objetivo: localStorage.getItem('gym_nutri_obj') || 'manter',
    despensa: JSON.parse(localStorage.getItem('gym_nutri_despensa') || '[]'),
    restricoes: JSON.parse(localStorage.getItem('gym_nutri_restr') || '[]'),
    prato: [], fotoUrl: '', ultimoPlano: null
  };
  const salvarEstado = () => {
    localStorage.setItem('gym_nutri_obj', estado.objetivo);
    localStorage.setItem('gym_nutri_despensa', JSON.stringify(estado.despensa));
    localStorage.setItem('gym_nutri_restr', JSON.stringify(estado.restricoes));
  };

  // ── GERADOR DE MARMITAS ────────────────────────────────────────────
  function permitido(a) {
    const r = estado.restricoes;
    if (r.includes('vegetariano') && !a.flags.includes('v')) return false;
    if (r.includes('semlactose') && a.flags.includes('l')) return false;
    if (r.includes('semgluten') && a.flags.includes('g')) return false;
    if (r.includes('semporco') && a.flags.includes('p')) return false;
    if (r.includes('sempeixe') && a.flags.includes('f')) return false;
    return true;
  }

  function gerarMarmitas(op) {
    const { qtd, kcalAlvo, orcamento, variedade } = op;
    const obj = estado.objetivo;
    const tem = id => estado.despensa.includes(id);
    const protAlvo = obj === 'emagrecer' ? 40 : obj === 'massa' ? 45 : 35;
    const vegG = obj === 'emagrecer' ? 160 : 120;
    const proteinas = BASE.filter(a => (a.cat === 'prot' && a.preco > 0 && a.p >= 12 && a.id !== 'whey' && a.id !== 'iogurte' && a.id !== 'leite' && a.id !== 'mussarela') && permitido(a));
    if (estado.restricoes.includes('vegetariano')) proteinas.push(...BASE.filter(a => a.cat === 'leg' && (a.id === 'graodebico' || a.id === 'lentilha')));
    const carbs = BASE.filter(a => a.cat === 'carb' && a.preco > 0 && !['aveia', 'paofrances', 'paoint', 'milho', 'tapioca'].includes(a.id) && permitido(a));
    const vegs = BASE.filter(a => a.cat === 'veg' && a.id !== 'molhotomate' && permitido(a));
    const feijao = permitido(POR_ID.feijao) ? POR_ID.feijao : null;

    const custo = (a, gCozido) => tem(a.id) ? 0 : (gCozido / (a.rend || 1)) / 1000 * a.preco;

    function montar(pr, cb, vg, comFeijao) {
      const itens = [];
      const add = (a, g) => { if (g > 0) itens.push({ a, g: Math.round(g / 5) * 5 }); };
      const fj = comFeijao && feijao ? (obj === 'emagrecer' ? 80 : 100) : 0;
      const somaP = (vg.p * vegG + (fj ? feijao.p * fj : 0)) / 100;
      let gp = Math.max(80, Math.min(pr.id === 'ovo' ? 150 : 260, (protAlvo - somaP) / pr.p * 100));
      const oleo = obj === 'emagrecer' ? 4 : 6;
      const kcalFixo = (pr.kcal * gp + vg.kcal * vegG + (fj ? feijao.kcal * fj : 0)) / 100 + 8.84 * oleo;
      let gc = Math.max(obj === 'emagrecer' ? 60 : 90, Math.min(380, (kcalAlvo - kcalFixo) / cb.kcal * 100));
      if (pr.cat === 'leg') gc = Math.max(50, gc * 0.6);
      add(pr, gp); add(cb, gc); add(vg, vegG); if (fj) add(feijao, fj); add(POR_ID.azeite, oleo);
      const m = itens.reduce((s, it) => { const x = macros(it.a, it.g); s.kcal += x.kcal; s.p += x.p; s.c += x.c; s.g += x.g; return s; }, { kcal: 0, p: 0, c: 0, g: 0 });
      const preco = itens.reduce((s, it) => s + custo(it.a, it.g), 0);
      const naDespensa = itens.filter(it => tem(it.a.id)).length;
      return { itens, m, preco, naDespensa };
    }

    const candidatos = [];
    proteinas.forEach(pr => carbs.forEach(cb => vegs.forEach(vg => [true, false].forEach(fj => {
      if (fj && (cb.id === 'macarrao' || cb.id === 'macarraoint' || cb.id === 'quinoa' || cb.id === 'cuscuz' || pr.cat === 'leg')) return;
      const c = montar(pr, cb, vg, fj);
      const desvio = Math.abs(c.m.kcal - kcalAlvo) / kcalAlvo + Math.max(0, protAlvo - c.m.p) / protAlvo;
      c.nota = c.preco * (orcamento ? 1.6 : 0.6) - c.naDespensa * 2.2 + desvio * 8 + Math.random() * 0.9;
      c.chave = pr.id + '|' + cb.id + '|' + vg.id;
      candidatos.push(c);
    }))));
    candidatos.sort((a, b) => a.nota - b.nota);
    // escolhe cardápios variados (proteínas e carboidratos diferentes quando possível)
    const escolhidos = [], usadosP = new Set(), usadosC = new Set();
    for (const c of candidatos) {
      if (escolhidos.length >= variedade) break;
      const p = c.itens[0].a.id, cb = c.itens[1].a.id;
      if (usadosP.has(p) && escolhidos.length < Math.min(variedade, proteinas.length)) continue;
      if (usadosC.has(cb) && escolhidos.length < Math.min(variedade, carbs.length) && Math.random() < .7) continue;
      escolhidos.push(c); usadosP.add(p); usadosC.add(cb);
    }
    while (escolhidos.length < variedade && candidatos.length > escolhidos.length) {
      const c = candidatos.find(x => !escolhidos.includes(x)); if (!c) break; escolhidos.push(c);
    }
    // distribui quantidades
    const base = Math.floor(qtd / escolhidos.length);
    let resto = qtd % escolhidos.length;
    const cardapios = escolhidos.map(c => ({ ...c, unidades: base + (resto-- > 0 ? 1 : 0) })).filter(c => c.unidades > 0);

    // lista de compras (peso cru)
    const compras = {};
    cardapios.forEach(c => c.itens.forEach(it => {
      const cru = it.g / (it.a.rend || 1) * c.unidades;
      if (!compras[it.a.id]) compras[it.a.id] = { a: it.a, gCru: 0, gCozido: 0 };
      compras[it.a.id].gCru += cru; compras[it.a.id].gCozido += it.g * c.unidades;
    }));
    const listaCompras = Object.values(compras).map(x => ({ ...x, preco: tem(x.a.id) ? 0 : x.gCru / 1000 * x.a.preco, temEmCasa: tem(x.a.id) }));
    const total = listaCompras.reduce((s, x) => s + x.preco, 0);
    return { cardapios, listaCompras, total, orcamento, kcalAlvo, protAlvo, qtd, objetivo: obj };
  }

  // Quando o orçamento não fecha, tenta reduzir variedade e trocar por itens mais baratos
  function gerarDentroDoOrcamento(op) {
    let plano = gerarMarmitas(op);
    if (!op.orcamento || plano.total <= op.orcamento) return plano;
    let melhor = plano;
    for (let i = 0; i < 25; i++) {
      const p = gerarMarmitas(Object.assign({}, op, { variedade: Math.max(1, op.variedade - (i % 3)) }));
      if (p.total < melhor.total) melhor = p;
      if (p.total <= op.orcamento) return p;
    }
    melhor.estourou = true;
    return melhor;
  }

  function modoPreparo(plano) {
    const passos = [];
    const porCat = { prot: [], carb: [], veg: [], leg: [] };
    plano.listaCompras.forEach(x => { if (porCat[x.a.cat]) porCat[x.a.cat].push(x); });
    porCat.leg.forEach(x => passos.push(`Deixe ${r0(x.gCru)} g de ${x.a.nome.split(' ')[0].toLowerCase()} de molho (8h) e cozinhe na pressão ~25 min com alho e louro.`));
    porCat.carb.forEach(x => passos.push(x.a.rend > 1.5
      ? `Cozinhe ${r0(x.gCru)} g (crus) de ${x.a.nome.replace(/ cozid[oa]/, '').toLowerCase()} — rende ~${r0(x.gCozido)} g.`
      : `Cozinhe ${r0(x.gCru)} g de ${x.a.nome.replace(/ cozid[oa]/, '').toLowerCase()} em água com sal até ficar macio (~20 min) ou asse a 200 °C.`));
    porCat.prot.forEach(x => passos.push(`Tempere ${r0(x.gCru)} g de ${x.a.nome.replace(/ (grelhad[oa]|assad[oa]|cozid[oa])/, '').toLowerCase()} (alho, limão, sal, páprica) e ${/ovo/.test(x.a.id) ? 'cozinhe por 10 min' : 'grelhe/asse até dourar'} — não cozinhe demais para não ressecar.`));
    porCat.veg.forEach(x => passos.push(`Cozinhe no vapor ou refogue rapidamente ${r0(x.gCru)} g de ${x.a.nome.replace(/ (cozid[oa]|refogad[oa])/, '').toLowerCase()} (fica crocante e dura mais).`));
    passos.push('Espere esfriar 20–30 min, pese cada item com uma balança e monte as marmitas conforme o cardápio.');
    passos.push('Geladeira: até 4 dias · Congelador: até 30 dias. Descongele na geladeira de um dia para o outro.');
    return passos;
  }

  // ── UI ─────────────────────────────────────────────────────────────
  function montarTela() {
    if (document.getElementById('screen-nutri')) return;
    const s = document.createElement('div');
    s.className = 'screen'; s.id = 'screen-nutri';
    s.innerHTML = `
      <button class="btn-back" onclick="irPara('screen-home')" style="border-color:var(--green);color:var(--green)">&lt; Voltar</button>
      <div class="config-scroll" id="nutri-scroll">
        <div class="panel" style="border-color:var(--green)">
          <div class="corner-tr" style="border-color:var(--green)"></div><div class="corner-bl" style="border-color:var(--green)"></div>
          <div class="glitch" data-text="NUTRI IA" style="font-size:clamp(20px,6vw,30px);color:var(--green);margin:22px 0 2px">NUTRI IA</div>
          <div class="cfg-sub" style="margin-bottom:10px">// MARMITAS · MACROS POR FOTO · DIÁRIO</div>
          <div class="seg nutri-abas" id="nutri-abas">
            <button data-v="marmitas" onclick="Nutri.aba('marmitas')">🍱 MARMITAS</button>
            <button data-v="prato" onclick="Nutri.aba('prato')">📸 PRATO</button>
            <button data-v="diario" onclick="Nutri.aba('diario')">📒 DIÁRIO</button>
          </div>
          <div class="cfg-label">SEU OBJETIVO</div>
          <div class="seg" id="nutri-obj">
            <button data-v="emagrecer" onclick="Nutri.objetivo('emagrecer')">🔥 EMAGRECER</button>
            <button data-v="manter" onclick="Nutri.objetivo('manter')">⚖️ MANTER</button>
            <button data-v="massa" onclick="Nutri.objetivo('massa')">💪 MASSA</button>
          </div>
          <div class="nutri-metas" id="nutri-metas"></div>
          <div id="nutri-conteudo"></div>
        </div>
      </div>`;
    const ref = document.getElementById('screen-music') || document.body.lastChild;
    ref.parentNode.insertBefore(s, ref);
  }

  function abrir(aba) {
    montarTela();
    if (aba) estado.aba = aba;
    render();
    irPara('screen-nutri');
    if (window.Assistente) Assistente.registrar('tela', 'nutri-' + estado.aba);
  }

  function render() {
    const marcar = (id, v) => document.querySelectorAll('#' + id + ' button').forEach(b => b.classList.toggle('ativo', b.dataset.v === v));
    marcar('nutri-abas', estado.aba); marcar('nutri-obj', estado.objetivo);
    const pf = perfil();
    document.getElementById('nutri-metas').innerHTML = `
      <div class="nm"><b>${pf.kcal}</b><span>KCAL/DIA</span></div><div class="nm"><b style="color:var(--pink)">${pf.p}g</b><span>PROTEÍNA</span></div>
      <div class="nm"><b style="color:var(--yellow)">${pf.c}g</b><span>CARBO</span></div><div class="nm"><b style="color:var(--orange)">${pf.g}g</b><span>GORDURA</span></div>
      ${pf.temDados ? '' : '<div class="cfg-hint-line" style="grid-column:1/-1;margin:2px 0 0">// Metas estimadas. Preencha peso/altura/idade em 🥗 Dieta para valores exatos.</div>'}`;
    const c = document.getElementById('nutri-conteudo');
    if (estado.aba === 'marmitas') c.innerHTML = htmlMarmitas();
    if (estado.aba === 'prato') c.innerHTML = htmlPrato();
    if (estado.aba === 'diario') c.innerHTML = htmlDiario();
    if (estado.aba === 'marmitas' && estado.ultimoPlano) renderPlano(estado.ultimoPlano);
    if (estado.aba === 'prato') renderPrato();
  }

  // ── ABA MARMITAS ───────────────────────────────────────────────────
  function htmlMarmitas() {
    const pf = perfil();
    const kcalSug = Math.round(pf.kcal * (estado.objetivo === 'massa' ? 0.3 : 0.28) / 10) * 10;
    const grupos = [['prot', '🍗 Proteínas'], ['leg', '🫘 Leguminosas'], ['carb', '🍚 Carboidratos'], ['veg', '🥦 Legumes'], ['gord', '🫒 Temperos/gorduras']];
    const restr = [['vegetariano', '🌱 Vegetariano'], ['semlactose', '🥛 Sem lactose'], ['semgluten', '🌾 Sem glúten'], ['semporco', '🐖 Sem porco'], ['sempeixe', '🐟 Sem peixe']];
    return `
      <div class="cfg-label">QUANTAS MARMITAS?</div>
      <div class="seg" id="nm-qtd">${[5, 7, 10, 14].map(n => `<button data-v="${n}" onclick="Nutri.setQtd(${n})">${n}</button>`).join('')}</div>
      <div class="nutri-linha">
        <label>KCAL POR MARMITA<input class="nutri-input" id="nm-kcal" type="number" inputmode="numeric" value="${kcalSug}" min="250" max="1500"></label>
        <label>ORÇAMENTO TOTAL (R$)<input class="nutri-input" id="nm-orc" type="number" inputmode="decimal" placeholder="opcional" min="0"></label>
      </div>
      <div class="cfg-label">VARIEDADE DE CARDÁPIOS</div>
      <div class="seg" id="nm-var">${[1, 2, 3, 4].map(n => `<button data-v="${n}" onclick="Nutri.setVar(${n})">${n} ${n === 1 ? 'TIPO' : 'TIPOS'}</button>`).join('')}</div>
      <div class="cfg-label">RESTRIÇÕES</div>
      <div class="chips">${restr.map(([id, n]) => `<button class="chip ${estado.restricoes.includes(id) ? 'ativo' : ''}" onclick="Nutri.toggleRestr('${id}',this)">${n}</button>`).join('')}</div>
      <div class="cfg-label">O QUE VOCÊ JÁ TEM EM CASA? <span class="cfg-hint">${estado.despensa.length} itens</span></div>
      <div class="cfg-hint-line">// Itens marcados entram com custo zero e têm prioridade no cardápio.</div>
      ${grupos.map(([cat, t]) => `<div class="chips-grupo"><small>${t}</small><div class="chips">${BASE.filter(a => a.cat === cat && a.preco > 0).map(a =>
        `<button class="chip ${estado.despensa.includes(a.id) ? 'ativo' : ''}" onclick="Nutri.toggleDespensa('${a.id}',this)">${esc(a.nome.replace(/ (grelhad[oa]|cozid[oa]|assad[oa]|refogad[oa])$/, ''))}</button>`).join('')}</div></div>`).join('')}
      <textarea class="nutri-input" id="nm-texto" rows="2" placeholder="Ou escreva: 'tenho 1kg de frango, arroz, 6 ovos e cenoura'" style="text-align:left;margin-top:6px"></textarea>
      <button class="btn-sec green" style="font-size:15px;padding:15px;margin-top:10px" onclick="Nutri.gerar()">🍱 MONTAR MINHAS MARMITAS</button>
      <div id="nm-resultado"></div>`;
  }
  let qtdSel = parseInt(localStorage.getItem('gym_nutri_qtd')) || 10, varSel = parseInt(localStorage.getItem('gym_nutri_var')) || 2;
  function marcarSeg2() {
    document.querySelectorAll('#nm-qtd button').forEach(b => b.classList.toggle('ativo', +b.dataset.v === qtdSel));
    document.querySelectorAll('#nm-var button').forEach(b => b.classList.toggle('ativo', +b.dataset.v === varSel));
  }

  function lerTextoDespensa() {
    const t = (document.getElementById('nm-texto') || {}).value || '';
    if (!t.trim()) return [];
    const achados = [];
    t.split(/,|\be\b|;|\n/).forEach(parte => { const a = acharAlimento(parte.replace(/\d+\s*(kg|g|gramas|unidades?|un|ovos?)?/gi, '')); if (a && !achados.includes(a.id)) achados.push(a.id); });
    return achados;
  }

  function gerar() {
    if (typeof clickBeep === 'function') clickBeep();
    lerTextoDespensa().forEach(id => { if (!estado.despensa.includes(id)) estado.despensa.push(id); });
    salvarEstado();
    const kcal = Math.max(250, Math.min(1500, parseInt(document.getElementById('nm-kcal').value) || 550));
    const orc = parseFloat(String(document.getElementById('nm-orc').value).replace(',', '.')) || 0;
    const plano = gerarDentroDoOrcamento({ qtd: qtdSel, kcalAlvo: kcal, orcamento: orc, variedade: varSel });
    plano.passos = modoPreparo(plano);
    estado.ultimoPlano = plano;
    localStorage.setItem('gym_nutri_qtd', qtdSel); localStorage.setItem('gym_nutri_var', varSel);
    render();
    setTimeout(() => { const r = document.getElementById('nm-resultado'); if (r) r.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 80);
    const msg = `Montei ${plano.qtd} marmitas em ${plano.cardapios.length} cardápio${plano.cardapios.length > 1 ? 's' : ''}, com cerca de ${r0(plano.cardapios[0].m.kcal)} calorias e ${r0(plano.cardapios[0].m.p)} gramas de proteína cada. Custo estimado: ${r0(plano.total)} reais.`;
    if (typeof falar === 'function') falar(msg, 'Marmitas prontas!');
    if (window.Assistente) Assistente.registrar('marmitas', plano);
  }

  function renderPlano(plano) {
    const r = document.getElementById('nm-resultado'); if (!r) return;
    const nomes = { emagrecer: 'EMAGRECIMENTO', manter: 'MANUTENÇÃO', massa: 'GANHO DE MASSA' };
    r.innerHTML = `
      <div class="nutri-resumo">
        <div><b>${plano.qtd}</b><span>MARMITAS</span></div>
        <div><b style="color:var(--orange)">${brl(plano.total)}</b><span>CUSTO ESTIMADO</span></div>
        <div><b>${brl(plano.total / plano.qtd)}</b><span>POR MARMITA</span></div>
      </div>
      ${plano.orcamento ? `<div class="nutri-aviso ${plano.estourou ? 'erro' : 'ok'}">${plano.estourou ? '⚠ Não coube no orçamento de ' + brl(plano.orcamento) + '. Este é o plano mais barato possível com suas escolhas — marque mais itens que tem em casa ou reduza a quantidade.' : '✔ Dentro do orçamento de ' + brl(plano.orcamento) + ' (sobra ' + brl(plano.orcamento - plano.total) + ')'}</div>` : ''}
      <div class="cfg-label">🍱 CARDÁPIOS · FOCO EM ${nomes[plano.objetivo]}</div>
      ${plano.cardapios.map((c, i) => `
        <div class="marmita-card">
          <div class="mc-topo"><b>MARMITA ${String.fromCharCode(65 + i)}</b><span>× ${c.unidades}</span></div>
          ${c.itens.map(it => `<div class="mc-item"><span>${esc(it.a.nome)}</span><b>${it.g} g${unidade(it.a, it.g)}</b></div>`).join('')}
          <div class="mc-macros"><span>🔥 ${r0(c.m.kcal)} kcal</span><span style="color:var(--pink)">P ${r0(c.m.p)}g</span><span style="color:var(--yellow)">C ${r0(c.m.c)}g</span><span style="color:var(--orange)">G ${r0(c.m.g)}g</span><span>${brl(c.preco)}</span></div>
        </div>`).join('')}
      <div class="cfg-label">🛒 LISTA DE COMPRAS (PESO CRU)</div>
      <div class="lista-compras">${plano.listaCompras.map(x => `<div class="lc-item ${x.temEmCasa ? 'casa' : ''}"><span>${x.temEmCasa ? '🏠 ' : '☐ '}${esc(x.a.nome.replace(/ (grelhad[oa]|cozid[oa]|assad[oa]|refogad[oa])$/, ''))}</span><b>${x.gCru >= 1000 ? r1(x.gCru / 1000) + ' kg' : r0(x.gCru) + ' g'}</b><em>${x.temEmCasa ? 'em casa' : brl(x.preco)}</em></div>`).join('')}</div>
      <div class="cfg-label">👨‍🍳 MODO DE PREPARO (TUDO DE UMA VEZ)</div>
      <ol class="nutri-passos">${plano.passos.map(p => '<li>' + esc(p) + '</li>').join('')}</ol>
      <div id="nm-ia"></div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn-sec" style="flex:1;font-size:12px;padding:11px 4px;border-color:var(--pink);color:var(--pink)" onclick="Nutri.melhorarComIA()">✨ RECEITAS COM IA</button>
        <button class="btn-sec yellow" style="flex:1;font-size:12px;padding:11px 4px" onclick="Nutri.compartilhar()">📤 COMPARTILHAR</button>
      </div>
      <div class="cfg-hint-line">// Preços e macros são estimativas (Tabela TACO). Ajuste conforme o mercado da sua região.</div>`;
    marcarSeg2();
  }

  async function melhorarComIA() {
    const p = estado.ultimoPlano; if (!p) return;
    const box = document.getElementById('nm-ia');
    box.innerHTML = '<div class="demo-bloco"><b>✨ NUTRI IA</b><p>⏳ Criando receitas e temperos...</p></div>';
    const resumo = p.cardapios.map((c, i) => `Marmita ${String.fromCharCode(65 + i)}: ` + c.itens.map(it => `${it.g}g ${it.a.nome}`).join(', ')).join('\n');
    try {
      const r = await IA.texto(`Tenho estas marmitas para a semana (objetivo: ${p.objetivo}):\n${resumo}\n\nPara cada marmita, dê: um nome apetitoso, temperos/molho leve que combinam (sem mudar muito as calorias) e uma dica para não enjoar. Depois, 3 dicas de conservação. Use tópicos curtos.`,
        { agente: 'nutri', onFila: s => { box.innerHTML = `<div class="demo-bloco"><b>✨ NUTRI IA</b><p>⏳ Na fila da IA gratuita... ~${s}s</p></div>`; } });
      box.innerHTML = `<div class="demo-bloco"><b>✨ NUTRI IA <small>· ${IA.NOMES_PROV[r.provedor]}</small></b><div>${mdSeguro(r.texto)}</div></div>`;
    } catch (e) {
      box.innerHTML = '<div class="demo-bloco"><b>✨ NUTRI IA</b><p>IA online indisponível no momento. Dica: alho, cebola, limão, páprica defumada, cúrcuma e ervas secas dão sabor sem calorias extras.</p></div>';
    }
  }

  function compartilhar() {
    const p = estado.ultimoPlano; if (!p) return;
    const txt = `🍱 MARMITAS — Marcodom GYM\n${p.qtd} marmitas · ${brl(p.total)}\n\n` +
      p.cardapios.map((c, i) => `MARMITA ${String.fromCharCode(65 + i)} (×${c.unidades}) — ${r0(c.m.kcal)} kcal · P${r0(c.m.p)} C${r0(c.m.c)} G${r0(c.m.g)}\n` + c.itens.map(it => `• ${it.g}g ${it.a.nome}`).join('\n')).join('\n\n') +
      '\n\n🛒 COMPRAS\n' + p.listaCompras.filter(x => !x.temEmCasa).map(x => `☐ ${x.a.nome}: ${x.gCru >= 1000 ? r1(x.gCru / 1000) + 'kg' : r0(x.gCru) + 'g'}`).join('\n');
    const final = txt;
    if (navigator.share) navigator.share({ title: 'Minhas marmitas', text: final }).catch(() => {});
    else if (navigator.clipboard) navigator.clipboard.writeText(final).then(() => toast('📋 Copiado! Cole no WhatsApp ou notas.', 'ok'));
  }

  // ── ABA PRATO (FOTO → MACROS) ──────────────────────────────────────
  function htmlPrato() {
    return `
      <div class="foto-drop" onclick="document.getElementById('np-foto').click()">
        <div id="np-preview">${estado.fotoUrl ? `<img src="${estado.fotoUrl}" alt="Foto do prato">` : '<span>📸</span><b>TIRAR FOTO DO PRATO</b><small>ou escolher da galeria</small>'}</div>
      </div>
      <input type="file" id="np-foto" accept="image/*" capture="environment" style="display:none" onchange="Nutri.analisarFoto(this.files[0]); this.value=''">
      <div id="np-status"></div>
      <div class="cfg-label">ALIMENTOS DO PRATO <span class="cfg-hint">ajuste as gramas se precisar</span></div>
      <div id="np-itens"></div>
      <div class="nutri-busca">
        <input class="nutri-input" id="np-busca" placeholder="➕ Adicionar alimento (ex: arroz)" oninput="Nutri.buscar(this.value)" autocomplete="off">
        <div id="np-sugestoes"></div>
      </div>
      <div id="np-total"></div>
      <div style="display:flex;gap:8px;margin-top:8px">
        <button class="btn-sec green" style="flex:1;font-size:12px;padding:12px 4px" onclick="Nutri.salvarRefeicao()">✔ SALVAR NO DIÁRIO</button>
        <button class="btn-sec pink" style="flex:1;font-size:12px;padding:12px 4px" onclick="Nutri.limparPrato()">✕ LIMPAR</button>
      </div>`;
  }

  async function analisarFoto(arquivo) {
    if (!arquivo) return;
    if (estado.fotoUrl) URL.revokeObjectURL(estado.fotoUrl);
    estado.fotoUrl = URL.createObjectURL(arquivo);
    document.getElementById('np-preview').innerHTML = `<img src="${estado.fotoUrl}" alt="Foto do prato"><div class="scan-linha"></div>`;
    const st = document.getElementById('np-status');
    st.innerHTML = '<div class="nutri-aviso">👁️ Analisando o prato...</div>';
    if (window.Assistente) Assistente.registrar('foto-prato');
    try {
      const r = await IA.visao(`Você é nutricionista. Identifique cada alimento visível neste prato e estime o peso em gramas de cada porção (considere um prato raso de 24 cm como referência). Use nomes de alimentos brasileiros simples. Responda no formato:
{"itens":[{"nome":"arroz branco cozido","gramas":150,"kcal100":128,"p100":2.5,"c100":28,"g100":0.2}],"comentario":"frase curta avaliando o prato"}`, [arquivo], { json: true });
      const itens = (r.dados && r.dados.itens) || [];
      estado.prato = itens.map(it => {
        const a = acharAlimento(it.nome);
        const g = Math.max(5, Math.min(1200, Math.round(+it.gramas || 100)));
        if (a) return { id: a.id, nome: a.nome, g, base: a, ia: it.nome };
        return { id: null, nome: String(it.nome || 'Alimento'), g, base: { kcal: +it.kcal100 || 100, p: +it.p100 || 0, c: +it.c100 || 0, g: +it.g100 || 0 }, ia: it.nome };
      });
      st.innerHTML = `<div class="nutri-aviso ok">✔ ${estado.prato.length} alimento(s) identificados por ${IA.NOMES_PROV[r.provedor]}.${r.dados && r.dados.comentario ? '<br>💬 ' + esc(r.dados.comentario) : ''}</div>`;
      renderPrato();
      const t = totalPrato();
      if (typeof falar === 'function') falar(`Seu prato tem cerca de ${r0(t.kcal)} calorias: ${r0(t.p)} gramas de proteína, ${r0(t.c)} de carboidratos e ${r0(t.g)} de gordura.`, r0(t.kcal) + ' calorias');
    } catch (e) {
      if (e.semVisao) {
        st.innerHTML = `<div class="nutri-aviso erro">📷 Para ler fotos, conecte a <b>IA Turbo</b> (conta Puter grátis, sem chave).<br>
          <button class="chip ativo" style="margin-top:6px" onclick="iaConectarTurbo().then(ok=>{ if(ok) Nutri.reanalisar(); })">⚡ CONECTAR E ANALISAR</button>
          <br><small>Ou adicione os alimentos abaixo — os macros são calculados na hora.</small></div>`;
        estado._ultimoArquivo = arquivo;
      } else st.innerHTML = `<div class="nutri-aviso erro">Não consegui analisar: ${esc(e.message)}. Adicione os alimentos manualmente abaixo.</div>`;
    }
  }

  function totalPrato() {
    return estado.prato.reduce((s, it) => { s.kcal += it.base.kcal * it.g / 100; s.p += it.base.p * it.g / 100; s.c += it.base.c * it.g / 100; s.g += it.base.g * it.g / 100; return s; }, { kcal: 0, p: 0, c: 0, g: 0 });
  }

  function renderPrato() {
    const box = document.getElementById('np-itens'); if (!box) return;
    box.innerHTML = estado.prato.length ? estado.prato.map((it, i) => {
      const k = it.base.kcal * it.g / 100;
      return `<div class="np-item"><div class="np-nome">${esc(it.nome)}<small>${r0(k)} kcal · P${r1(it.base.p * it.g / 100)} C${r1(it.base.c * it.g / 100)} G${r1(it.base.g * it.g / 100)}</small></div>
        <div class="np-g"><button onclick="Nutri.ajustar(${i},-10)">−</button><input type="number" value="${it.g}" onchange="Nutri.setG(${i},this.value)" inputmode="numeric"><span>g</span><button onclick="Nutri.ajustar(${i},10)">+</button><button class="np-x" onclick="Nutri.remover(${i})">✕</button></div></div>`;
    }).join('') : '<div class="empty-msg">Nenhum alimento ainda. Tire uma foto ou adicione abaixo.</div>';
    const t = totalPrato(), pf = perfil();
    const tot = document.getElementById('np-total');
    if (tot) tot.innerHTML = estado.prato.length ? `
      <div class="nutri-resumo macros4">
        <div><b>${r0(t.kcal)}</b><span>KCAL</span></div><div><b style="color:var(--pink)">${r0(t.p)}g</b><span>PROTEÍNA</span></div>
        <div><b style="color:var(--yellow)">${r0(t.c)}g</b><span>CARBO</span></div><div><b style="color:var(--orange)">${r0(t.g)}g</b><span>GORDURA</span></div>
      </div>
      <div class="cfg-hint-line" style="text-align:center">// Este prato = ${r0(t.kcal / pf.kcal * 100)}% das suas calorias do dia · ${r0(t.p / pf.p * 100)}% da proteína</div>` : '';
  }

  function buscar(txt) {
    const box = document.getElementById('np-sugestoes');
    const n = norm(txt);
    if (n.length < 2) { box.innerHTML = ''; return; }
    const res = BASE.filter(a => norm(a.nome).includes(n) || a.apelidos.some(x => x.includes(n))).slice(0, 6);
    box.innerHTML = res.map(a => `<button class="sug" onclick="Nutri.addItem('${a.id}')">${esc(a.nome)} <small>${a.kcal} kcal/100g</small></button>`).join('') || '<div class="cfg-hint-line">// Não encontrado na base local.</div>';
  }
  function porcaoPadrao(a) { return { prot: 120, leg: 100, carb: 150, veg: 80, salada: 60, gord: 10, fruta: 100, prato: 250 }[a.cat] || 100; }
  function addItem(id) {
    const a = POR_ID[id]; if (!a) return;
    estado.prato.push({ id, nome: a.nome, g: porcaoPadrao(a), base: a });
    document.getElementById('np-busca').value = ''; document.getElementById('np-sugestoes').innerHTML = '';
    renderPrato();
  }
  function ajustar(i, d) { const it = estado.prato[i]; if (!it) return; it.g = Math.max(5, it.g + d); renderPrato(); }
  function setG(i, v) { const it = estado.prato[i]; if (!it) return; it.g = Math.max(1, Math.min(2000, parseInt(v) || it.g)); renderPrato(); }
  function remover(i) { estado.prato.splice(i, 1); renderPrato(); }
  function limparPrato() { estado.prato = []; if (estado.fotoUrl) URL.revokeObjectURL(estado.fotoUrl); estado.fotoUrl = ''; render(); }

  // ── DIÁRIO ─────────────────────────────────────────────────────────
  const DIARIO_KEY = 'gym_nutri_diario_v1';
  const hojeK = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function diario() { try { return JSON.parse(localStorage.getItem(DIARIO_KEY) || '{}'); } catch (e) { return {}; } }
  function salvarDiario(d) {
    const chaves = Object.keys(d).sort(); while (chaves.length > 90) delete d[chaves.shift()];
    localStorage.setItem(DIARIO_KEY, JSON.stringify(d));
  }
  function salvarRefeicao() {
    if (!estado.prato.length) { toast('Adicione alimentos primeiro.', 'aviso'); return; }
    const t = totalPrato();
    const h = new Date();
    const tipo = h.getHours() < 10 ? 'Café da manhã' : h.getHours() < 15 ? 'Almoço' : h.getHours() < 18 ? 'Lanche' : 'Jantar';
    const d = diario(); const k = hojeK(); d[k] = d[k] || [];
    d[k].push({ hora: String(h.getHours()).padStart(2, '0') + ':' + String(h.getMinutes()).padStart(2, '0'), tipo, itens: estado.prato.map(it => ({ nome: it.nome, g: it.g })), kcal: r0(t.kcal), p: r1(t.p), c: r1(t.c), g: r1(t.g) });
    salvarDiario(d);
    toast('✔ ' + tipo + ' salvo no diário (' + r0(t.kcal) + ' kcal)', 'ok');
    estado.prato = []; estado.fotoUrl = '';
    estado.aba = 'diario'; render();
  }
  function htmlDiario() {
    const d = diario(), k = hojeK(), lista = d[k] || [], pf = perfil();
    const t = lista.reduce((s, x) => { s.kcal += x.kcal; s.p += x.p; s.c += x.c; s.g += x.g; return s; }, { kcal: 0, p: 0, c: 0, g: 0 });
    const barra = (v, meta, cor, nome, un) => `<div class="db"><div class="db-t"><span>${nome}</span><b>${r0(v)}${un} / ${meta}${un}</b></div><div class="db-bg"><div style="width:${Math.min(100, v / meta * 100)}%;background:${cor}"></div></div></div>`;
    const rest = pf.kcal - t.kcal;
    // últimos 7 dias
    const dias = [];
    for (let i = 6; i >= 0; i--) { const x = new Date(); x.setDate(x.getDate() - i); const kk = x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); dias.push({ l: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'][x.getDay()], v: (d[kk] || []).reduce((s, e) => s + e.kcal, 0) }); }
    const mx = Math.max(pf.kcal, ...dias.map(x => x.v));
    return `
      <div class="cfg-label">HOJE <span class="cfg-hint">${rest >= 0 ? 'faltam ' + r0(rest) + ' kcal' : 'passou ' + r0(-rest) + ' kcal'}</span></div>
      ${barra(t.kcal, pf.kcal, 'var(--cyan)', '🔥 CALORIAS', '')}
      ${barra(t.p, pf.p, 'var(--pink)', '🥩 PROTEÍNA', 'g')}
      ${barra(t.c, pf.c, 'var(--yellow)', '🍚 CARBOIDRATO', 'g')}
      ${barra(t.g, pf.g, 'var(--orange)', '🫒 GORDURA', 'g')}
      <div class="cfg-label">REFEIÇÕES</div>
      ${lista.length ? lista.map((x, i) => `<div class="diario-ref"><div><b>${esc(x.hora)} · ${esc(x.tipo)}</b><small>${x.itens.map(it => esc(it.nome) + ' ' + it.g + 'g').join(' · ')}</small></div><div class="dr-k">${x.kcal}<small>kcal</small><button onclick="Nutri.removerRef(${i})" aria-label="Remover">✕</button></div></div>`).join('')
        : '<div class="empty-msg">Nada registrado hoje.<br>Use 📸 PRATO para registrar uma refeição.</div>'}
      <div class="cfg-label">ÚLTIMOS 7 DIAS (KCAL)</div>
      <div class="agenda-semana-graf" style="height:80px">${dias.map(x => `<div class="bar"><b>${x.v || ''}</b><i style="height:${Math.round(x.v / mx * 52)}px"></i><b>${x.l}</b></div>`).join('')}</div>
      <button class="btn-sec" style="font-size:12px;padding:11px;margin-top:10px;border-color:var(--pink);color:var(--pink)" onclick="Nutri.analisarDia()">🤖 AVALIAR MEU DIA COM IA</button>
      <div id="nd-ia"></div>`;
  }
  function removerRef(i) { const d = diario(), k = hojeK(); (d[k] || []).splice(i, 1); salvarDiario(d); render(); }
  async function analisarDia() {
    const d = diario()[hojeK()] || [], pf = perfil(), box = document.getElementById('nd-ia');
    if (!d.length) { toast('Registre refeições primeiro.', 'aviso'); return; }
    box.innerHTML = '<div class="demo-bloco"><b>🤖 NUTRI IA</b><p>⏳ Avaliando...</p></div>';
    const txt = d.map(x => `${x.hora} ${x.tipo}: ${x.itens.map(i => i.g + 'g ' + i.nome).join(', ')} (${x.kcal} kcal, P${x.p} C${x.c} G${x.g})`).join('\n');
    try {
      const r = await IA.texto(`Meu objetivo: ${estado.objetivo}. Metas diárias: ${pf.kcal} kcal, ${pf.p}g proteína, ${pf.c}g carbo, ${pf.g}g gordura.\nHoje comi:\n${txt}\nAvalie em 4 tópicos curtos e sugira o que comer no resto do dia para bater as metas.`, { agente: 'nutri', onFila: s => { box.innerHTML = `<div class="demo-bloco"><b>🤖 NUTRI IA</b><p>⏳ Na fila da IA gratuita... ~${s}s</p></div>`; } });
      box.innerHTML = `<div class="demo-bloco"><b>🤖 NUTRI IA <small>· ${IA.NOMES_PROV[r.provedor]}</small></b><div>${mdSeguro(r.texto)}</div></div>`;
    } catch (e) {
      const t = d.reduce((s, x) => { s.p += x.p; s.kcal += x.kcal; return s; }, { p: 0, kcal: 0 });
      const faltaP = pf.p - t.p;
      box.innerHTML = `<div class="demo-bloco"><b>🧠 MOTOR LOCAL</b><p>${faltaP > 15 ? `Faltam ~${r0(faltaP)}g de proteína: ${r0(faltaP / 0.32)}g de frango, ou ${Math.ceil(faltaP / 6.5)} ovos, ou 1 scoop de whey + iogurte.` : 'Proteína do dia em dia! 👏'} ${pf.kcal - t.kcal > 300 ? `Ainda cabem ~${r0(pf.kcal - t.kcal)} kcal.` : 'Calorias próximas da meta.'}</p></div>`;
    }
  }

  window.Nutri = {
    BASE, acharAlimento, abrir, render, perfil,
    aba(a) { if (typeof clickBeep === 'function') clickBeep(); estado.aba = a; render(); if (window.Assistente) Assistente.registrar('tela', 'nutri-' + a); },
    objetivo(o) { if (typeof clickBeep === 'function') clickBeep(); estado.objetivo = o; salvarEstado(); render(); },
    setQtd(n) { qtdSel = n; marcarSeg2(); }, setVar(n) { varSel = n; marcarSeg2(); },
    toggleDespensa(id, b) { const i = estado.despensa.indexOf(id); if (i >= 0) estado.despensa.splice(i, 1); else estado.despensa.push(id); b.classList.toggle('ativo'); salvarEstado(); },
    toggleRestr(id, b) { const i = estado.restricoes.indexOf(id); if (i >= 0) estado.restricoes.splice(i, 1); else estado.restricoes.push(id); b.classList.toggle('ativo'); salvarEstado(); },
    gerar, melhorarComIA, compartilhar, analisarFoto, reanalisar() { if (estado._ultimoArquivo) analisarFoto(estado._ultimoArquivo); },
    buscar, addItem, ajustar, setG, remover, limparPrato, salvarRefeicao, removerRef, analisarDia,
    gerarMarmitas, estado
  };
  // primeira renderização das seleções quando a aba abre
  const _render = render;
  render = function () { _render(); marcarSeg2(); };
  window.Nutri.render = render;
})();

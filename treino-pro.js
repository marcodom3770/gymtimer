/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — TREINO PRO (v5)
   · Registro de carga × repetições por série + sobrecarga progressiva automática
   · Recordes (1RM estimado) com aviso na hora
   · Check-in de prontidão: ajusta o treino do dia ao seu estado (sono, energia...)
   · "Aparelho ocupado?": troca inteligente por exercício equivalente
   · Ferramentas: calculadora de anilhas, 1RM e séries de aquecimento
   · Evolução: histórico por exercício e volume semanal por músculo
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const CARGAS_KEY = 'gym_cargas_v1', PRONT_KEY = 'gym_prontidao_v1', TP_CFG = 'gym_tp_cfg';
  let cfg = Object.assign({ checkin: true, registrar: true, passo: 2.5 }, JSON.parse(localStorage.getItem(TP_CFG) || '{}'));
  const salvarCfg = () => localStorage.setItem(TP_CFG, JSON.stringify(cfg));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const hoje = () => agendaChaveDia();
  const e1rm = (kg, reps) => reps <= 0 || kg <= 0 ? 0 : (reps === 1 ? kg : kg * (1 + reps / 30));
  const fmtKg = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
  const escH = t => (typeof esc === 'function' ? esc(t) : String(t));

  // ── BANCO DE CARGAS ────────────────────────────────────────────────
  function db() { try { return JSON.parse(localStorage.getItem(CARGAS_KEY) || '{}'); } catch (e) { return {}; } }
  function salvarDb(d) { localStorage.setItem(CARGAS_KEY, JSON.stringify(d)); }
  function historico(nome) { const d = db()[norm(nome)]; return d ? d.hist : []; }
  function melhor(nome, excetoHoje) {
    let m = { e: 0, kg: 0, reps: 0, data: '' };
    historico(nome).forEach(h => { if (excetoHoje && h.data === hoje()) return; h.series.forEach(s => { const v = e1rm(s.kg, s.reps); if (v > m.e) m = { e: v, kg: s.kg, reps: s.reps, data: h.data }; }); });
    return m;
  }
  function faixaReps(txt) {
    const m = String(txt || '').match(/(\d+)\s*(?:-|a|–|~)\s*(\d+)/);
    if (m) return { min: +m[1], max: +m[2] };
    const n = parseInt(txt); if (n > 0 && !/s|min/i.test(String(txt))) return { min: Math.max(1, n - 2), max: n };
    return { min: 8, max: 12 };
  }
  // Sobrecarga progressiva: bateu o topo da faixa em todas as séries → sobe carga; senão, +1 rep
  function sugestao(nome, serieIdx, faixa) {
    const hist = historico(nome).filter(h => h.data !== hoje());
    const hojeEnt = historico(nome).find(h => h.data === hoje());
    const ult = hist[hist.length - 1];
    if (hojeEnt && hojeEnt.series.length && !ult) { const s = hojeEnt.series[hojeEnt.series.length - 1]; return { kg: s.kg, reps: s.reps, motivo: 'repetindo sua última série de hoje' }; }
    if (!ult) return { kg: 0, reps: faixa.max, motivo: 'primeira vez — escolha uma carga que permita ' + faixa.min + '–' + faixa.max + ' reps com boa técnica' };
    const ref = ult.series[Math.min(serieIdx, ult.series.length - 1)] || ult.series[0];
    const todasNoTopo = ult.series.length && ult.series.every(s => s.reps >= faixa.max);
    if (todasNoTopo && ref.kg > 0) {
      const passo = ref.kg < 12 ? 1 : cfg.passo;
      return { kg: ref.kg + passo, reps: faixa.min, motivo: `você fez ${faixa.max}+ reps em todas as séries — suba para ${fmtKg(ref.kg + passo)} kg`, subiu: true };
    }
    return { kg: ref.kg, reps: Math.min(faixa.max, ref.reps + 1), motivo: `mesma carga, tente ${Math.min(faixa.max, ref.reps + 1)} reps (última: ${ult.series.map(s => s.reps).join(', ')})` };
  }

  // ── SESSÃO ATUAL ───────────────────────────────────────────────────
  const ses = { nome: '', faixa: { min: 8, max: 12 }, kg: 0, reps: 10, contexto: '' };
  function exercicioAtual() {
    const tela = (document.querySelector('.screen.active') || {}).id;
    try {
      if (tela === 'screen-pt-treino' && ptDiaExecAtual) { const e = ptDiaExecAtual.exercicios[ptExercicioIdx]; return { nome: e.nome, faixa: faixaReps(e.reps), ctx: 'ia' }; }
      if (modoPlanejadoAtivo && listaTreinosDia[idxTreinoAtual]) { const e = listaTreinosDia[idxTreinoAtual]; return { nome: e.nome, faixa: faixaReps(e.reps || '8-12'), ctx: 'rotina' }; }
      if (tela === 'screen-timer' && modoTreino === 'musculacao') { const n = (document.getElementById('tp-livre-nome') || {}).value || ses.livre || ''; return n ? { nome: n, faixa: { min: 8, max: 12 }, ctx: 'livre' } : { nome: '', ctx: 'livre' }; }
    } catch (e) {}
    return null;
  }
  function seriesHoje(nome) { const h = historico(nome).find(x => x.data === hoje()); return h ? h.series : []; }

  function registrar(kg, reps, silencioso) {
    const ex = exercicioAtual(); if (!ex || !ex.nome) { toast('Informe o nome do exercício para registrar.', 'aviso'); return false; }
    kg = Math.max(0, +kg || 0); reps = Math.max(1, Math.round(+reps || 0));
    const antes = melhor(ex.nome, true);
    const d = db(), k = norm(ex.nome);
    d[k] = d[k] || { nome: ex.nome, hist: [] };
    d[k].nome = ex.nome;
    let ent = d[k].hist.find(h => h.data === hoje());
    if (!ent) { ent = { data: hoje(), series: [] }; d[k].hist.push(ent); }
    ent.series.push({ kg, reps, t: Date.now() });
    if (d[k].hist.length > 80) d[k].hist.splice(0, d[k].hist.length - 80);
    salvarDb(d);
    const novo = e1rm(kg, reps);
    if (!silencioso && antes.e > 0 && novo > antes.e + 0.01) {
      toast(`🏆 NOVO RECORDE em ${ex.nome}: ${fmtKg(kg)} kg × ${reps} (1RM ≈ ${Math.round(novo)} kg)`, 'ok', 6000);
      if (typeof falar === 'function') falar(`Novo recorde, ${nomeUsuario}! ${fmtKg(kg)} quilos por ${reps} repetições no ${ex.nome}!`, 'Novo recorde!');
      if (typeof vibrar === 'function') vibrar('conclusao');
    }
    renderCard();
    return true;
  }
  function apagarSerie(i) {
    const ex = exercicioAtual(); if (!ex || !ex.nome) return;
    const d = db(), k = norm(ex.nome), ent = d[k] && d[k].hist.find(h => h.data === hoje());
    if (!ent) return;
    ent.series.splice(i, 1); if (!ent.series.length) d[k].hist = d[k].hist.filter(h => h !== ent);
    salvarDb(d); renderCard();
  }

  // ── CARTÃO DE REGISTRO (cronômetro e Personal IA) ──────────────────
  function htmlCard(ex) {
    if (!ex) return '';
    if (!ex.nome) return `<div class="tp-card"><div class="tp-topo">📈 REGISTRAR CARGA <small>(opcional)</small></div>
      <input class="nutri-input" id="tp-livre-nome" list="tp-lista-ex" placeholder="Nome do exercício (ex: Supino reto)" onchange="TreinoPro.definirLivre(this.value)" style="text-align:left">
      <datalist id="tp-lista-ex">${Object.values(db()).map(x => `<option value="${escH(x.nome)}">`).join('')}</datalist></div>`;
    const feitas = seriesHoje(ex.nome);
    const sug = sugestao(ex.nome, feitas.length, ex.faixa);
    if (ses.nome !== ex.nome || ses._n !== feitas.length) { ses.nome = ex.nome; ses._n = feitas.length; ses.kg = feitas.length ? feitas[feitas.length - 1].kg : sug.kg; ses.reps = sug.reps; }
    const rec = melhor(ex.nome);
    return `<div class="tp-card">
      <div class="tp-topo">📈 SÉRIE ${feitas.length + 1} · ${escH(ex.nome.toUpperCase())}</div>
      <div class="tp-sug ${sug.subiu ? 'sobe' : ''}">🎯 ${sug.kg ? fmtKg(sug.kg) + ' kg × ' : ''}${ex.faixa.min}–${ex.faixa.max} reps <small>· ${escH(sug.motivo)}</small></div>
      <div class="tp-steps">
        <div class="tp-step"><button onclick="TreinoPro.ajustar('kg',-1)" aria-label="Menos carga">−</button><input id="tp-kg" type="number" inputmode="decimal" step="0.5" value="${ses.kg}" onchange="TreinoPro.setar('kg',this.value)"><span>KG</span><button onclick="TreinoPro.ajustar('kg',1)" aria-label="Mais carga">+</button></div>
        <div class="tp-step"><button onclick="TreinoPro.ajustar('reps',-1)" aria-label="Menos repetições">−</button><input id="tp-reps" type="number" inputmode="numeric" value="${ses.reps}" onchange="TreinoPro.setar('reps',this.value)"><span>REPS</span><button onclick="TreinoPro.ajustar('reps',1)" aria-label="Mais repetições">+</button></div>
      </div>
      <button class="tp-feita" onclick="TreinoPro.feita()">✔ SÉRIE FEITA${ex.ctx === 'ia' ? '' : ' · INICIAR DESCANSO'}</button>
      ${feitas.length ? `<div class="tp-feitas">${feitas.map((s, i) => `<span onclick="TreinoPro.apagar(${i})" title="Toque para apagar">S${i + 1} ${fmtKg(s.kg)}×${s.reps}</span>`).join('')}</div>` : ''}
      ${rec.e ? `<div class="tp-rec">🏆 Recorde: ${fmtKg(rec.kg)} kg × ${rec.reps} · 1RM ≈ ${Math.round(rec.e)} kg</div>` : ''}
      <div class="tp-acoes"><button onclick="TreinoPro.ocupado()">🔄 APARELHO OCUPADO?</button><button onclick="TreinoPro.abrirFerramentas('anilhas', ${ses.kg || 0})">🧮 ANILHAS</button></div>
    </div>`;
  }
  function renderCard() {
    ['tp-slot-timer', 'tp-slot-ia'].forEach(id => {
      const slot = document.getElementById(id); if (!slot) return;
      if (!cfg.registrar) { slot.innerHTML = ''; return; }
      const tela = (document.querySelector('.screen.active') || {}).id;
      const ex = exercicioAtual();
      const ok = (id === 'tp-slot-timer' && tela === 'screen-timer' && ex && (ex.ctx === 'rotina' || (ex.ctx === 'livre' && modoTreino === 'musculacao'))) || (id === 'tp-slot-ia' && tela === 'screen-pt-treino');
      slot.innerHTML = ok ? htmlCard(ex) : '';
    });
  }
  function ajustar(campo, d) {
    if (typeof clickBeep === 'function') clickBeep();
    if (campo === 'kg') ses.kg = Math.max(0, Math.round((+ses.kg + d * (ses.kg < 12 ? 1 : cfg.passo)) * 100) / 100);
    else ses.reps = Math.max(1, +ses.reps + d);
    const el = document.getElementById('tp-' + campo); if (el) el.value = ses[campo];
  }
  function setar(campo, v) { ses[campo] = campo === 'kg' ? Math.max(0, parseFloat(String(v).replace(',', '.')) || 0) : Math.max(1, parseInt(v) || 1); }
  function feita() {
    const kg = parseFloat(String((document.getElementById('tp-kg') || {}).value || ses.kg).replace(',', '.')) || 0;
    const reps = parseInt((document.getElementById('tp-reps') || {}).value || ses.reps) || 0;
    if (!registrar(kg, reps)) return;
    const tela = (document.querySelector('.screen.active') || {}).id;
    if (tela === 'screen-pt-treino') ptSerieFeita();
    else if (!timerRodando && contador < metaSeries) togglePlayPause();
  }

  // Última série (no aviso de "próximo exercício" e no resumo final)
  function htmlUltima() {
    const ex = exercicioAtual(); if (!cfg.registrar || !ex || !ex.nome) return '';
    const f = seriesHoje(ex.nome); const ult = f[f.length - 1];
    const kg = ult ? ult.kg : ses.kg, reps = ult ? ult.reps : ses.reps;
    return `<div class="tp-ultima"><span>📈 Registrar última série de <b>${escH(ex.nome)}</b>:</span>
      <div><input id="tp-u-kg" type="number" inputmode="decimal" value="${kg}"> kg × <input id="tp-u-reps" type="number" inputmode="numeric" value="${reps}"> <button onclick="TreinoPro.registrarUltima(this)">✔</button></div></div>`;
  }
  function registrarUltima(btn) {
    if (registrar(parseFloat(document.getElementById('tp-u-kg').value) || 0, parseInt(document.getElementById('tp-u-reps').value) || 0)) {
      btn.closest('.tp-ultima').innerHTML = '<span style="color:var(--green)">✔ Última série registrada</span>';
    }
  }

  // ── CHECK-IN DE PRONTIDÃO ──────────────────────────────────────────
  const PERGUNTAS = [['sono', '😴 Como você dormiu?', ['Péssimo', 'Mal', 'Ok', 'Bem', 'Ótimo']], ['energia', '⚡ Sua energia agora', ['Zerada', 'Baixa', 'Normal', 'Boa', 'Máxima']],
    ['dor', '💢 Dor muscular', ['Muita', 'Bastante', 'Moderada', 'Pouca', 'Nenhuma']], ['estresse', '🧠 Estresse', ['Altíssimo', 'Alto', 'Médio', 'Baixo', 'Zero']]];
  let ajuste = null, checkinResp = {};
  function prontidaoHoje() { try { return (JSON.parse(localStorage.getItem(PRONT_KEY) || '{}'))[hoje()] || null; } catch (e) { return null; } }
  function calcularAjuste(score) {
    if (score >= 80) return { modo: 'forte', series: 0, descanso: 0, txt: '🔥 Dia excelente! Tente bater recorde no exercício principal.' };
    if (score >= 55) return { modo: 'normal', series: 0, descanso: 0, txt: '✅ Prontidão boa. Treino normal.' };
    if (score >= 35) return { modo: 'leve', series: -1, descanso: 15, txt: '🟡 Prontidão moderada: −1 série por exercício e +15s de descanso.' };
    return { modo: 'recuperacao', series: -2, descanso: 30, txt: '🔴 Prontidão baixa: treino leve (−2 séries, +30s de descanso). Considere só mobilidade ou descanso.' };
  }
  function abrirCheckin(depois) {
    montarModais();
    checkinResp = {};
    const box = document.getElementById('tp-checkin-perguntas');
    box.innerHTML = PERGUNTAS.map(([k, p, ops]) => `<div class="tp-q"><b>${p}</b><div class="tp-q-ops">${ops.map((o, i) => `<button data-k="${k}" data-v="${i + 1}" onclick="TreinoPro.responder('${k}',${i + 1},this)">${['😫', '😕', '😐', '🙂', '😁'][i]}<small>${o}</small></button>`).join('')}</div></div>`).join('');
    document.getElementById('tp-checkin-res').innerHTML = '';
    document.getElementById('tp-checkin-ok').onclick = () => { fecharCheckin(true); depois && depois(); };
    document.getElementById('tp-checkin-pular').onclick = () => {
      ajuste = null; fecharCheckin(false);
      const all = JSON.parse(localStorage.getItem(PRONT_KEY) || '{}'); all[hoje()] = { pulou: true }; localStorage.setItem(PRONT_KEY, JSON.stringify(all));
      depois && depois();
    };
    document.getElementById('tp-modal-checkin').classList.add('active');
    if (typeof falar === 'function') falar('Antes de começar, um check-in rápido: como você está hoje?', 'Check-in');
  }
  function responder(k, v, btn) {
    checkinResp[k] = v;
    btn.parentNode.querySelectorAll('button').forEach(b => b.classList.toggle('ativo', b === btn));
    const n = Object.keys(checkinResp).length;
    if (n === PERGUNTAS.length) {
      const score = Math.round(Object.values(checkinResp).reduce((a, x) => a + (x - 1) / 4, 0) / PERGUNTAS.length * 100);
      const aj = calcularAjuste(score);
      document.getElementById('tp-checkin-res').innerHTML = `<div class="tp-score"><b>${score}</b><span>PRONTIDÃO</span></div><div class="nutri-aviso ${aj.modo === 'forte' || aj.modo === 'normal' ? 'ok' : 'erro'}">${aj.txt}</div>`;
      checkinResp._score = score;
    }
  }
  function fecharCheckin(aplicar) {
    document.getElementById('tp-modal-checkin').classList.remove('active');
    if (!aplicar || checkinResp._score == null) return;
    const all = JSON.parse(localStorage.getItem(PRONT_KEY) || '{}');
    all[hoje()] = Object.assign({}, checkinResp, { score: checkinResp._score });
    const ks = Object.keys(all).sort(); while (ks.length > 120) delete all[ks.shift()];
    localStorage.setItem(PRONT_KEY, JSON.stringify(all));
    ajuste = calcularAjuste(checkinResp._score);
    toast(ajuste.txt, ajuste.series < 0 ? 'aviso' : 'ok', 5000);
  }

  // ── APARELHO OCUPADO → SUBSTITUTOS ─────────────────────────────────
  const SUBS = {
    supino: ['Supino reto com halteres', 'Supino inclinado com halteres', 'Chest press (máquina)', 'Flexão de braço', 'Crossover na polia'],
    crucifixo: ['Crucifixo com halteres', 'Peck deck (voador)', 'Crossover na polia', 'Flexão de braço'],
    flexao: ['Supino reto com halteres', 'Flexão inclinada (mãos no banco)', 'Chest press (máquina)'],
    desenvolvimento: ['Desenvolvimento com halteres', 'Desenvolvimento na máquina', 'Arnold press', 'Elevação frontal com anilha'],
    lateral: ['Elevação lateral com halteres', 'Elevação lateral na polia', 'Elevação lateral com elástico', 'Remada alta'],
    frontal: ['Elevação frontal com anilha', 'Elevação frontal na polia', 'Desenvolvimento com halteres'],
    remada: ['Remada curvada com barra', 'Remada unilateral (serrote)', 'Remada baixa na polia', 'Remada na máquina', 'Remada com elástico'],
    remadaAlta: ['Remada alta com halteres', 'Remada alta na polia', 'Elevação lateral com halteres'],
    puxada: ['Puxada frente na polia', 'Barra fixa (ou graviton)', 'Puxada com triângulo', 'Remada unilateral (serrote)', 'Pulldown com elástico'],
    rosca: ['Rosca direta com barra', 'Rosca alternada com halteres', 'Rosca martelo', 'Rosca na polia', 'Rosca Scott'],
    triceps: ['Tríceps na polia (corda)', 'Tríceps francês com halter', 'Tríceps testa', 'Mergulho no banco', 'Tríceps coice'],
    mergulho: ['Mergulho no banco', 'Tríceps na polia (corda)', 'Flexão fechada'],
    agachamento: ['Agachamento livre', 'Agachamento no Smith', 'Leg press 45°', 'Agachamento goblet', 'Agachamento búlgaro', 'Hack machine'],
    legpress: ['Leg press 45°', 'Agachamento no Smith', 'Hack machine', 'Agachamento goblet'],
    extensora: ['Cadeira extensora', 'Agachamento sissy', 'Afundo com halteres', 'Leg press com pés baixos'],
    flexora: ['Mesa flexora', 'Cadeira flexora', 'Stiff com halteres', 'Flexora em pé unilateral'],
    terra: ['Stiff com halteres', 'Levantamento terra romeno', 'Good morning', 'Mesa flexora', 'Elevação pélvica'],
    afundo: ['Afundo com halteres', 'Agachamento búlgaro', 'Passada caminhando', 'Step-up no banco'],
    pelvica: ['Elevação pélvica com barra', 'Ponte de glúteo no chão', 'Glúteo na máquina (kickback)', 'Cadeira abdutora'],
    panturrilha: ['Panturrilha em pé', 'Panturrilha sentado', 'Panturrilha no leg press', 'Panturrilha unilateral no degrau'],
    abdominal: ['Abdominal supra', 'Abdominal na polia', 'Elevação de pernas', 'Prancha', 'Abdominal infra'],
    prancha: ['Prancha frontal', 'Prancha lateral', 'Dead bug', 'Abdominal supra'],
    corrida: ['Esteira', 'Bicicleta ergométrica', 'Elíptico', 'Escada (simulador)', 'Remo ergômetro', 'Pular corda'],
    polichinelo: ['Polichinelo', 'Burpee', 'Pular corda', 'Mountain climber', 'Corrida estacionária']
  };
  function substitutos(nome) {
    const p = window.Demo ? Demo.identificar(nome) : 'generico';
    return (SUBS[p] || []).filter(x => norm(x) !== norm(nome));
  }
  function ocupado() {
    const ex = exercicioAtual(); if (!ex || !ex.nome) { toast('Nenhum exercício em andamento.', 'aviso'); return; }
    montarModais();
    const lista = substitutos(ex.nome);
    const box = document.getElementById('tp-subs-lista');
    document.getElementById('tp-subs-titulo').textContent = 'TROCAR ' + ex.nome.toUpperCase();
    box.innerHTML = (lista.length ? lista : ['(sem sugestões automáticas para este exercício)']).map((n, i) => lista.length ? `<button class="tp-sub" onclick="TreinoPro.trocar(${JSON.stringify(n).replace(/"/g, '&quot;')})"><b>${i + 1}</b> ${escH(n)}</button>` : `<div class="cfg-hint-line">${n}</div>`).join('');
    document.getElementById('tp-subs-outro').value = '';
    document.getElementById('tp-modal-subs').classList.add('active');
    if (window.Assistente && lista.length) Assistente.registrar('ocupado', ex.nome);
  }
  function trocar(novo) {
    novo = String(novo || '').trim(); if (!novo) return;
    document.getElementById('tp-modal-subs').classList.remove('active');
    const tela = (document.querySelector('.screen.active') || {}).id;
    if (tela === 'screen-pt-treino' && ptDiaExecAtual) {
      ptDiaExecAtual = Object.assign({}, ptDiaExecAtual, { exercicios: ptDiaExecAtual.exercicios.slice() });
      ptDiaExecAtual.exercicios[ptExercicioIdx] = Object.assign({}, ptDiaExecAtual.exercicios[ptExercicioIdx], { nome: novo, instrucao: 'Substituto escolhido porque o aparelho estava ocupado. Toque em 🎬 para ver a execução.' });
      carregarExercicioIA();
    } else if (modoPlanejadoAtivo) {
      listaTreinosDia = listaTreinosDia.slice();
      listaTreinosDia[idxTreinoAtual] = Object.assign({}, listaTreinosDia[idxTreinoAtual], { nome: novo });
      const c = contador; prepararTreinoAtual(); contador = c; setSeries(c);
    }
    toast('🔄 Trocado por ' + novo + ' (só neste treino)', 'ok');
    if (typeof falar === 'function') falar('Beleza! Trocamos por ' + novo + '. Mesmo grupo muscular, mesmo estímulo.', 'Exercício trocado');
    renderCard();
  }

  // ── FERRAMENTAS ────────────────────────────────────────────────────
  let ferrAba = 'anilhas';
  function abrirFerramentas(aba, valor) {
    montarTelas();
    if (aba) ferrAba = aba;
    if (valor) setTimeout(() => { const i = document.getElementById('fr-alvo') || document.getElementById('fr-kg'); if (i) { i.value = valor; calcular(); } }, 50);
    document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
    renderFerramentas();
    irPara('screen-ferramentas');
  }
  function renderFerramentas() {
    document.querySelectorAll('#fr-abas button').forEach(b => b.classList.toggle('ativo', b.dataset.v === ferrAba));
    const c = document.getElementById('fr-conteudo');
    const ant = JSON.parse(localStorage.getItem('gym_fr_anilhas') || '[25,20,15,10,5,2.5,1.25]');
    if (ferrAba === 'anilhas') c.innerHTML = `
      <div class="nutri-linha"><label>PESO TOTAL DESEJADO (KG)<input class="nutri-input" id="fr-alvo" type="number" inputmode="decimal" value="60" oninput="TreinoPro.calcular()"></label>
      <label>BARRA<select class="cfg-select" id="fr-barra" style="margin:0" onchange="TreinoPro.calcular()"><option value="20">Olímpica 20 kg</option><option value="15">Feminina 15 kg</option><option value="10">W/curta 10 kg</option><option value="0">Sem barra (máquina)</option></select></label></div>
      <div class="cfg-label">ANILHAS DISPONÍVEIS</div>
      <div class="chips">${[25, 20, 15, 10, 5, 2.5, 1.25].map(a => `<button class="chip ${ant.includes(a) ? 'ativo' : ''}" onclick="TreinoPro.toggleAnilha(${a},this)">${String(a).replace('.', ',')} kg</button>`).join('')}</div>
      <div id="fr-res"></div>`;
    if (ferrAba === '1rm') c.innerHTML = `
      <div class="nutri-linha"><label>CARGA (KG)<input class="nutri-input" id="fr-kg" type="number" inputmode="decimal" value="60" oninput="TreinoPro.calcular()"></label>
      <label>REPETIÇÕES<input class="nutri-input" id="fr-reps" type="number" inputmode="numeric" value="8" oninput="TreinoPro.calcular()"></label></div><div id="fr-res"></div>`;
    if (ferrAba === 'aquecimento') c.innerHTML = `
      <div class="nutri-linha"><label>CARGA DE TRABALHO (KG)<input class="nutri-input" id="fr-kg" type="number" inputmode="decimal" value="80" oninput="TreinoPro.calcular()"></label>
      <label>BARRA<select class="cfg-select" id="fr-barra" style="margin:0" onchange="TreinoPro.calcular()"><option value="20">20 kg</option><option value="15">15 kg</option><option value="0">Sem barra</option></select></label></div><div id="fr-res"></div>`;
    calcular();
  }
  function porLado(total, barra, disp) {
    let lado = Math.max(0, (total - barra) / 2), res = [];
    disp.slice().sort((a, b) => b - a).forEach(a => { while (lado >= a - 1e-9) { res.push(a); lado = Math.round((lado - a) * 1000) / 1000; } });
    return { res, sobra: lado };
  }
  function calcular() {
    const r = document.getElementById('fr-res'); if (!r) return;
    const disp = JSON.parse(localStorage.getItem('gym_fr_anilhas') || '[25,20,15,10,5,2.5,1.25]');
    if (ferrAba === 'anilhas') {
      const alvo = parseFloat(document.getElementById('fr-alvo').value) || 0, barra = +document.getElementById('fr-barra').value;
      if (alvo < barra) { r.innerHTML = '<div class="nutri-aviso erro">O peso é menor que a barra.</div>'; return; }
      const { res, sobra } = porLado(alvo, barra, disp);
      const real = barra + res.reduce((a, x) => a + x, 0) * 2;
      const cores = { 25: '#e53935', 20: '#1e88e5', 15: '#fdd835', 10: '#43a047', 5: '#f5f5f5', 2.5: '#9e9e9e', 1.25: '#bdbdbd' };
      r.innerHTML = `<div class="fr-barra-vis">${res.slice().reverse().map(a => `<i style="background:${cores[a]};height:${30 + a * 3}px"></i>`).join('')}<em></em>${res.map(a => `<i style="background:${cores[a]};height:${30 + a * 3}px"></i>`).join('')}</div>
        <div class="nutri-resumo"><div><b>${res.length ? res.map(x => String(x).replace('.', ',')).join(' + ') : '—'}</b><span>EM CADA LADO</span></div><div><b>${fmtKg(real)} kg</b><span>TOTAL MONTADO</span></div></div>
        ${sobra > 0.001 ? `<div class="nutri-aviso">⚠ Faltam ${fmtKg(sobra * 2)} kg para o valor exato com as anilhas marcadas.</div>` : ''}`;
    }
    if (ferrAba === '1rm') {
      const kg = parseFloat(document.getElementById('fr-kg').value) || 0, reps = parseInt(document.getElementById('fr-reps').value) || 1;
      const epley = e1rm(kg, reps), brzycki = reps < 37 ? kg * 36 / (37 - reps) : epley, rm = (epley + brzycki) / 2;
      r.innerHTML = `<div class="nutri-resumo"><div><b>${Math.round(rm)} kg</b><span>1RM ESTIMADO</span></div><div><b>${Math.round(epley)}</b><span>EPLEY</span></div><div><b>${Math.round(brzycki)}</b><span>BRZYCKI</span></div></div>
        <table class="fr-tab"><tr><th>%1RM</th><th>CARGA</th><th>REPS (APROX.)</th><th>OBJETIVO</th></tr>${[[100, 1, 'Força máx.'], [95, 2, 'Força'], [90, 4, 'Força'], [85, 6, 'Força/hipertrofia'], [80, 8, 'Hipertrofia'], [75, 10, 'Hipertrofia'], [70, 12, 'Hipertrofia'], [65, 15, 'Resistência'], [60, 20, 'Resistência']].map(([p, n, o]) => `<tr><td>${p}%</td><td><b>${fmtKg(Math.round(rm * p / 100 * 2) / 2)}</b></td><td>${n}</td><td>${o}</td></tr>`).join('')}</table>
        <div class="cfg-hint-line">// Estimativa. Nunca teste 1RM real sem aquecimento e alguém para ajudar.</div>`;
    }
    if (ferrAba === 'aquecimento') {
      const kg = parseFloat(document.getElementById('fr-kg').value) || 0, barra = +document.getElementById('fr-barra').value;
      const pl = [[0, 10, 'só a barra'], [40, 8], [60, 5], [75, 3], [85, 1]].map(([p, n, t]) => { const c = p ? Math.max(barra, Math.round(kg * p / 100 / 2.5) * 2.5) : barra; return { c, n, t: t || p + '%' }; });
      r.innerHTML = `<div class="cfg-label">SÉRIES DE AQUECIMENTO</div>${pl.map((x, i) => `<div class="mc-item"><span>${i + 1}. ${fmtKg(x.c)} kg × ${x.n} <small style="color:var(--dim)">(${x.t})</small></span><b>${barra ? porLado(x.c, barra, disp).res.map(a => String(a).replace('.', ',')).join('+') || '—' : ''}</b></div>`).join('')}
        <div class="mc-item"><span><b style="color:var(--green)">▶ TRABALHO: ${fmtKg(kg)} kg</b></span><b></b></div>
        <div class="cfg-hint-line">// Descanse 60–90s entre as de aquecimento. Elas preparam articulações e sistema nervoso sem cansar.</div>`;
    }
  }
  function toggleAnilha(a, b) {
    let d = JSON.parse(localStorage.getItem('gym_fr_anilhas') || '[25,20,15,10,5,2.5,1.25]');
    d = d.includes(a) ? d.filter(x => x !== a) : d.concat([a]);
    localStorage.setItem('gym_fr_anilhas', JSON.stringify(d)); b.classList.toggle('ativo'); calcular();
  }

  // ── EVOLUÇÃO ───────────────────────────────────────────────────────
  const MUSCULOS = { agachamento: ['Quadríceps', 'Glúteos'], terra: ['Posterior', 'Glúteos'], supino: ['Peito', 'Tríceps'], crucifixo: ['Peito'], flexao: ['Peito', 'Tríceps'],
    desenvolvimento: ['Ombros', 'Tríceps'], lateral: ['Ombros'], frontal: ['Ombros'], remada: ['Costas', 'Bíceps'], remadaAlta: ['Ombros', 'Costas'], puxada: ['Costas', 'Bíceps'],
    rosca: ['Bíceps'], triceps: ['Tríceps'], mergulho: ['Tríceps', 'Peito'], legpress: ['Quadríceps', 'Glúteos'], extensora: ['Quadríceps'], flexora: ['Posterior'],
    afundo: ['Quadríceps', 'Glúteos'], pelvica: ['Glúteos'], panturrilha: ['Panturrilha'], abdominal: ['Abdômen'], prancha: ['Abdômen'] };
  function sparkline(vals) {
    if (vals.length < 2) return '';
    const mx = Math.max(...vals), mn = Math.min(...vals), w = 90, h = 26;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - (mx === mn ? h / 2 : (v - mn) / (mx - mn) * (h - 4) + 2)).toFixed(1)}`).join(' ');
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline points="${pts}" fill="none" stroke="var(--green)" stroke-width="2"/></svg>`;
  }
  function abrirEvolucao(detalhe) {
    montarTelas();
    const c = document.getElementById('ev-conteudo');
    const d = db();
    // volume semanal por músculo (séries registradas desde segunda)
    const ini = new Date(); ini.setDate(ini.getDate() - ((ini.getDay() + 6) % 7));
    const iniK = agendaChaveDia(ini);
    const vol = {};
    Object.values(d).forEach(x => {
      const p = window.Demo ? Demo.identificar(x.nome) : 'generico'; const ms = MUSCULOS[p]; if (!ms) return;
      x.hist.filter(h => h.data >= iniK).forEach(h => ms.forEach((m, i) => { vol[m] = (vol[m] || 0) + h.series.length * (i ? 0.5 : 1); }));
    });
    const grupos = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Quadríceps', 'Posterior', 'Glúteos', 'Panturrilha', 'Abdômen'];
    const lista = Object.values(d).map(x => {
      const pts = x.hist.map(h => Math.max(...h.series.map(s => e1rm(s.kg, s.reps))));
      const rec = melhor(x.nome), ult = x.hist[x.hist.length - 1];
      const prim = pts[0] || 0, ganho = prim ? Math.round((Math.max(...pts) - prim) / prim * 100) : 0;
      return { x, pts, rec, ult, ganho };
    }).sort((a, b) => (b.ult ? b.ult.data : '').localeCompare(a.ult ? a.ult.data : ''));
    if (detalhe) {
      const it = lista.find(l => norm(l.x.nome) === norm(detalhe));
      if (it) {
        c.innerHTML = `<button class="btn-mini" onclick="TreinoPro.abrirEvolucao()" style="margin-bottom:8px">← TODOS OS EXERCÍCIOS</button>
          <div class="cfg-label">${escH(it.x.nome.toUpperCase())}</div>
          <div class="nutri-resumo"><div><b>${Math.round(it.rec.e)} kg</b><span>1RM ESTIMADO</span></div><div><b>${fmtKg(it.rec.kg)}×${it.rec.reps}</b><span>MELHOR SÉRIE</span></div><div><b style="color:${it.ganho >= 0 ? 'var(--green)' : 'var(--pink)'}">${it.ganho >= 0 ? '+' : ''}${it.ganho}%</b><span>DESDE O INÍCIO</span></div></div>
          <div style="text-align:center;margin:6px 0">${sparkline(it.pts).replace('width="90" height="26"', 'width="100%" height="70" preserveAspectRatio="none"')}</div>
          ${it.x.hist.slice().reverse().map(h => `<div class="mc-item"><span>${h.data.split('-').reverse().join('/')}</span><b>${h.series.map(s => fmtKg(s.kg) + '×' + s.reps).join(' · ')}</b></div>`).join('')}
          <button class="btn-sec" style="font-size:12px;padding:10px;margin-top:10px" onclick="Demo.abrir(${JSON.stringify(it.x.nome).replace(/"/g, '&quot;')})">🎬 VER EXECUÇÃO</button>`;
        irPara('screen-evolucao'); return;
      }
    }
    const prs = lista.filter(l => l.rec.data && l.rec.data >= iniK).length;
    c.innerHTML = `
      <div class="nutri-resumo"><div><b>${lista.length}</b><span>EXERCÍCIOS</span></div><div><b>${Object.values(d).reduce((a, x) => a + x.hist.reduce((b, h) => b + h.series.length, 0), 0)}</b><span>SÉRIES REGISTRADAS</span></div><div><b style="color:var(--yellow)">${prs}</b><span>RECORDES NA SEMANA</span></div></div>
      <div class="cfg-label">VOLUME DA SEMANA POR MÚSCULO <span class="cfg-hint">ideal: 10–20 séries</span></div>
      ${grupos.map(g => { const v = Math.round((vol[g] || 0) * 10) / 10; const cor = v >= 10 && v <= 20 ? 'var(--green)' : v > 20 ? 'var(--orange)' : 'var(--cyan)'; return `<div class="db"><div class="db-t"><span>${g}</span><b>${v} séries</b></div><div class="db-bg"><div style="width:${Math.min(100, v / 20 * 100)}%;background:${cor}"></div></div></div>`; }).join('')}
      <div class="cfg-hint-line">// Conta as séries registradas com carga. Músculo secundário conta meia série.</div>
      <div class="cfg-label">EXERCÍCIOS</div>
      ${lista.length ? lista.map(l => `<div class="ev-item" onclick="TreinoPro.abrirEvolucao(${JSON.stringify(l.x.nome).replace(/"/g, '&quot;')})"><div><b>${escH(l.x.nome)}</b><small>${l.ult ? 'Último: ' + l.ult.data.split('-').reverse().slice(0, 2).join('/') + ' · ' + l.ult.series.map(s => fmtKg(s.kg) + '×' + s.reps).join(', ') : ''}</small></div><div class="ev-dir">${sparkline(l.pts)}<small>🏆 ${Math.round(l.rec.e)} kg</small></div></div>`).join('')
        : '<div class="empty-msg">Nenhuma carga registrada ainda.<br><br>Durante o treino, use o cartão <b style="color:var(--green)">📈 SÉRIE</b> para anotar peso e repetições — o app calcula sua progressão e avisa quando você bater recorde.</div>'}`;
    irPara('screen-evolucao');
  }

  // ── MONTAGEM DE TELAS E MODAIS ─────────────────────────────────────
  function montarTelas() {
    if (document.getElementById('screen-ferramentas')) return;
    const ref = document.getElementById('screen-music');
    const f = document.createElement('div'); f.className = 'screen'; f.id = 'screen-ferramentas';
    f.innerHTML = `<button class="btn-back" onclick="irPara('screen-home')">&lt; Voltar</button><div class="config-scroll"><div class="panel" style="border-color:var(--yellow)">
      <div class="corner-tr" style="border-color:var(--yellow)"></div><div class="corner-bl" style="border-color:var(--yellow)"></div>
      <div class="glitch" data-text="FERRAMENTAS" style="font-size:clamp(20px,6vw,30px);color:var(--yellow);margin:22px 0 2px">FERRAMENTAS</div>
      <div class="cfg-sub">// CALCULADORAS DE ACADEMIA</div>
      <div class="seg" id="fr-abas"><button data-v="anilhas" onclick="TreinoPro.abrirFerramentas('anilhas')">🏋️ ANILHAS</button><button data-v="1rm" onclick="TreinoPro.abrirFerramentas('1rm')">💯 1RM</button><button data-v="aquecimento" onclick="TreinoPro.abrirFerramentas('aquecimento')">🔥 AQUECER</button></div>
      <div id="fr-conteudo"></div></div></div>`;
    ref.parentNode.insertBefore(f, ref);
    const e = document.createElement('div'); e.className = 'screen'; e.id = 'screen-evolucao';
    e.innerHTML = `<button class="btn-back" onclick="irPara('screen-home')">&lt; Voltar</button><div class="config-scroll"><div class="panel" style="border-color:var(--green)">
      <div class="corner-tr" style="border-color:var(--green)"></div><div class="corner-bl" style="border-color:var(--green)"></div>
      <div class="glitch" data-text="EVOLUÇÃO" style="font-size:clamp(20px,6vw,30px);color:var(--green);margin:22px 0 2px">EVOLUÇÃO</div>
      <div class="cfg-sub">// CARGAS, RECORDES E VOLUME</div><div id="ev-conteudo"></div></div></div>`;
    ref.parentNode.insertBefore(e, ref);
  }
  function montarModais() {
    if (document.getElementById('tp-modal-checkin')) return;
    const m = document.createElement('div');
    m.innerHTML = `
      <div id="tp-modal-checkin" class="modal-overlay" role="dialog" aria-modal="true"><div class="panel" style="border-color:var(--cyan);width:94%;max-width:420px;max-height:92vh;overflow-y:auto">
        <div class="glitch" data-text="CHECK-IN" style="font-size:clamp(18px,5.4vw,24px);color:var(--cyan)">CHECK-IN</div>
        <div class="cfg-sub" style="margin-bottom:8px">// 10 SEGUNDOS · AJUSTA O TREINO AO SEU DIA</div>
        <div id="tp-checkin-perguntas"></div><div id="tp-checkin-res"></div>
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn-sec" id="tp-checkin-pular" style="flex:1;font-size:12px">PULAR</button><button class="btn-sec green" id="tp-checkin-ok" style="flex:1.4;font-size:12px">✔ APLICAR E TREINAR</button></div>
      </div></div>
      <div id="tp-modal-subs" class="modal-overlay" role="dialog" aria-modal="true"><div class="panel" style="border-color:var(--orange);width:92%;max-width:400px">
        <div class="glitch" id="tp-subs-titulo" data-text="TROCAR" style="font-size:clamp(14px,4.4vw,19px);color:var(--orange)">TROCAR</div>
        <div class="cfg-sub" style="margin-bottom:8px">// APARELHO OCUPADO? ESCOLHA UM EQUIVALENTE</div>
        <div id="tp-subs-lista"></div>
        <input class="nutri-input" id="tp-subs-outro" placeholder="Ou digite outro exercício" style="text-align:left;margin-top:8px" onkeydown="if(event.key==='Enter')TreinoPro.trocar(this.value)">
        <div style="display:flex;gap:8px;margin-top:8px"><button class="btn-sec" style="flex:1;font-size:12px" onclick="document.getElementById('tp-modal-subs').classList.remove('active')">CANCELAR</button><button class="btn-sec yellow" style="flex:1;font-size:12px" onclick="TreinoPro.trocar(document.getElementById('tp-subs-outro').value)">✔ USAR DIGITADO</button></div>
      </div></div>`;
    while (m.firstElementChild) document.body.appendChild(m.firstElementChild);
  }
  function inserirSlots() {
    if (!document.getElementById('tp-slot-timer')) {
      const alvo = document.querySelector('#screen-timer .timer-ajuste-row');
      if (alvo) { const s = document.createElement('div'); s.id = 'tp-slot-timer'; alvo.parentNode.insertBefore(s, alvo.previousElementSibling); }
    }
    if (!document.getElementById('tp-slot-ia')) {
      const alvo = document.querySelector('#screen-pt-treino .timer-btn-row');
      if (alvo) { const s = document.createElement('div'); s.id = 'tp-slot-ia'; alvo.parentNode.insertBefore(s, alvo.nextSibling); }
    }
    ['modal-proximo-treino', 'modal-resumo'].forEach(id => {
      const m = document.getElementById(id); if (!m || m.querySelector('.tp-u-slot')) return;
      const btn = m.querySelector('#modal-prox-btn') || m.querySelector('.btn-sec');
      const s = document.createElement('div'); s.className = 'tp-u-slot';
      if (btn) btn.parentNode.insertBefore(s, btn);
    });
  }

  // ── GANCHOS NAS FUNÇÕES DO APP ─────────────────────────────────────
  function envolver(nome, antes, depois) {
    const orig = window[nome]; if (typeof orig !== 'function' || orig._tp) return;
    window[nome] = function () {
      if (antes) { const r = antes.apply(this, arguments); if (r === false) return; }
      const out = orig.apply(this, arguments);
      if (depois) depois.apply(this, arguments);
      return out;
    };
    window[nome]._tp = true;
  }
  function instalar() {
    inserirSlots(); montarModais();
    // Check-in antes do treino da rotina e do Personal IA (uma vez por dia, se ativado)
    let liberado = false;
    const pedirCheckin = (fnNome, args) => {
      if (liberado || !cfg.checkin || prontidaoHoje()) { liberado = false; return true; }
      abrirCheckin(() => { liberado = true; window[fnNome].apply(null, args); });
      return false;
    };
    envolver('iniciarTreinoDoDia', function () { if (!(planejamentoSemanal[diaSelecionado] || []).length) return true; return pedirCheckin('iniciarTreinoDoDia', arguments); });
    envolver('iniciarTreinoDiaIA', function () { return pedirCheckin('iniciarTreinoDiaIA', arguments); });
    // aplica o ajuste do check-in em cada exercício
    envolver('prepararTreinoAtual', null, function () {
      if (!ajuste) { const p = prontidaoHoje(); if (p && p.score != null) ajuste = calcularAjuste(p.score); }
      if (ajuste && (ajuste.series || ajuste.descanso)) {
        metaSeries = Math.max(1, metaSeries + ajuste.series); tempoAtual += ajuste.descanso;
        resetTimer(true);
        document.getElementById('lbl-status').textContent = `EX ${idxTreinoAtual + 1}/${listaTreinosDia.length} · ${fmtSeg(tempoAtual)} · MODO ${ajuste.modo.toUpperCase()}`;
      }
      renderCard();
    });
    envolver('carregarExercicioIA', null, function () {
      if (ajuste && ajuste.descanso) { ptDescansoTotal += ajuste.descanso; ptDescansoRestante = ptDescansoTotal; }
      renderCard();
    });
    envolver('selecionarModo', null, renderCard);
    envolver('concluirDescanso', null, renderCard);
    envolver('mostrarProximoTreino', null, () => { const s = document.querySelector('#modal-proximo-treino .tp-u-slot'); if (s) s.innerHTML = htmlUltima(); });
    envolver('mostrarResumo', null, () => { const s = document.querySelector('#modal-resumo .tp-u-slot'); if (s) s.innerHTML = modoPlanejadoAtivo ? htmlUltima() : ''; });
    window.addEventListener('tema-mudou', renderCard);
  }

  window.TreinoPro = {
    registrar, apagar: apagarSerie, ajustar, setar, feita, registrarUltima, renderCard, sugestao, historico, melhor, faixaReps,
    abrirCheckin, responder, ocupado, trocar, substitutos, abrirFerramentas, calcular, toggleAnilha, abrirEvolucao,
    definirLivre(n) { ses.livre = String(n || '').trim(); renderCard(); },
    cfg, salvarCfg, get ajuste() { return ajuste; }, porLado, e1rm
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar); else instalar();
})();

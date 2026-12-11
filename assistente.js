/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — ASSISTENTE PESSOAL (v4)
   Avatar animado (robô, nuvem, onda sonora ou orbe de energia) que fala,
   escuta (voz), lê o que você escreve e entende cliques. Observa o uso do
   app e oferece ajuda no momento certo.
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const CHAVE = 'gym_assist_v1';
  const PADRAO = { tipo: 'onda', nome: 'Max', cor: 'tema', corCustom: '#00f0ff', voz: true, proatividade: 'ativo', lado: 'direita', tamanho: 62, oculto: false };
  let cfg = Object.assign({}, PADRAO);
  try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) {}
  const salvarCfg = () => { try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) {} };

  const TIPOS = [
    { id: 'onda', nome: 'Onda sonora', emoji: '🔊' },
    { id: 'robo', nome: 'Robozinho', emoji: '🤖' },
    { id: 'nuvem', nome: 'Nuvem', emoji: '☁️' },
    { id: 'energia', nome: 'Orbe de energia', emoji: '🔮' }
  ];

  const st = { falando: false, amp: 0, ampAlvo: 0, aberto: false, ouvindo: false, historico: [], eventos: [], ultimaSugestao: 0, sugeridos: new Set(), telaDesde: Date.now(), tela: '', cliquesTela: 0, trocas: [] };

  // ── CORES ──────────────────────────────────────────────────────────
  function rgb() {
    if (cfg.cor === 'custom') { const h = cfg.corCustom.replace('#', ''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].join(','); }
    const cs = getComputedStyle(document.documentElement);
    return (cs.getPropertyValue('--' + (cfg.cor === 'tema' ? 'cyan' : cfg.cor) + '-rgb') || '0,240,255').trim();
  }
  const rgb2 = () => (getComputedStyle(document.documentElement).getPropertyValue('--pink-rgb') || '255,0,60').trim();

  // ── DESENHO DOS AVATARES ───────────────────────────────────────────
  function desenharAvatar(ctx, S, t, amp, tipo, c1, c2, olhando) {
    ctx.clearRect(0, 0, S, S);
    const cx = S / 2, cy = S / 2, R = S * 0.36;
    ctx.save();
    if (tipo === 'onda') {
      // mancha sonora: várias camadas que deformam com a fala
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        const def = 0.05 + amp * 0.26, fase = t * (1.4 + k * 0.5) + k * 2.1;
        for (let i = 0; i <= 64; i++) {
          const a = i / 64 * Math.PI * 2;
          const r = R * (0.86 + k * 0.05) * (1 + def * (Math.sin(a * 3 + fase) * 0.6 + Math.sin(a * 5 - fase * 1.3) * 0.4 * (0.5 + amp)));
          const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        const g = ctx.createRadialGradient(cx - R * .2, cy - R * .25, R * .1, cx, cy, R * 1.2);
        g.addColorStop(0, `rgba(255,255,255,${0.35 - k * 0.08})`);
        g.addColorStop(0.45, `rgba(${k === 1 ? c2 : c1},${0.55 - k * 0.12})`);
        g.addColorStop(1, `rgba(${k === 1 ? c2 : c1},0)`);
        ctx.fillStyle = g; ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // núcleo
      const nucleo = R * (0.28 + amp * 0.12);
      const g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, nucleo * 1.8);
      g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(.4, `rgba(${c1},.6)`); g2.addColorStop(1, `rgba(${c1},0)`);
      ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(cx, cy, nucleo * 1.8, 0, 6.283); ctx.fill();
    } else if (tipo === 'energia') {
      for (let k = 0; k < 4; k++) {
        const p = ((t * 0.6 + k / 4) % 1);
        ctx.strokeStyle = `rgba(${k % 2 ? c2 : c1},${(1 - p) * (0.5 + amp * 0.5)})`;
        ctx.lineWidth = 2 + amp * 3;
        ctx.beginPath(); ctx.arc(cx, cy, R * (0.55 + p * 0.55), 0, 6.283); ctx.stroke();
      }
      const r = R * (0.5 + amp * 0.18 + Math.sin(t * 3) * 0.03);
      const g = ctx.createRadialGradient(cx - r * .3, cy - r * .3, r * .1, cx, cy, r);
      g.addColorStop(0, '#fff'); g.addColorStop(.35, `rgb(${c1})`); g.addColorStop(1, `rgba(${c2},.85)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.283); ctx.fill();
      // faíscas
      for (let i = 0; i < 6; i++) {
        const a = t * 1.7 + i * 1.047, d = R * (0.75 + Math.sin(t * 2 + i) * 0.08);
        ctx.fillStyle = `rgba(255,255,255,${0.4 + amp * 0.6})`;
        ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1.6 + amp * 1.5, 0, 6.283); ctx.fill();
      }
    } else if (tipo === 'nuvem') {
      const bob = Math.sin(t * 1.6) * S * 0.025;
      const y0 = cy + bob + S * 0.04;
      ctx.shadowColor = `rgba(${c1},.7)`; ctx.shadowBlur = S * 0.12;
      const g = ctx.createLinearGradient(0, y0 - R, 0, y0 + R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(1, `rgb(${c1})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      [[-.48, .12, .36], [-.18, -.18, .44], [.24, -.12, .40], [.52, .14, .32], [0, .2, .42]].forEach(([dx, dy, r]) => {
        ctx.moveTo(cx + dx * R + r * R, y0 + dy * R); ctx.arc(cx + dx * R, y0 + dy * R, r * R * (1 + amp * 0.06), 0, 6.283);
      });
      ctx.fill(); ctx.shadowBlur = 0;
      // rosto
      const piscar = (t % 4.2) < 0.12 ? 0.15 : 1;
      ctx.fillStyle = '#1a2233';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.28 + olhando * R * .06, y0 - R * 0.02, R * 0.07, R * 0.1 * piscar, 0, 0, 6.283); ctx.fill(); });
      ctx.beginPath();
      ctx.ellipse(cx + olhando * R * .05, y0 + R * 0.2, R * (0.1 + amp * 0.06), R * (0.03 + amp * 0.13), 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(${c2},.45)`;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.46, y0 + R * 0.12, R * 0.08, R * 0.05, 0, 0, 6.283); ctx.fill(); });
    } else { // robo
      const bob = Math.sin(t * 2) * S * 0.015;
      const w = R * 1.55, h = R * 1.3, x = cx - w / 2, y = cy - h / 2 + S * 0.06 + bob;
      // antena
      ctx.strokeStyle = `rgb(${c1})`; ctx.lineWidth = S * 0.025;
      ctx.beginPath(); ctx.moveTo(cx, y); ctx.lineTo(cx, y - R * 0.32); ctx.stroke();
      ctx.fillStyle = (Math.sin(t * 4) > 0 || amp > .2) ? `rgb(${c2})` : `rgba(${c2},.35)`;
      ctx.beginPath(); ctx.arc(cx, y - R * 0.38, R * 0.11, 0, 6.283); ctx.fill();
      // cabeça
      ctx.shadowColor = `rgba(${c1},.8)`; ctx.shadowBlur = S * 0.1;
      ctx.fillStyle = '#121a2b'; ctx.strokeStyle = `rgb(${c1})`; ctx.lineWidth = S * 0.03;
      const rr = R * 0.32;
      ctx.beginPath();
      ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
      // orelhas
      ctx.fillStyle = `rgb(${c1})`;
      ctx.fillRect(x - S * 0.04, cy - R * 0.1 + bob, S * 0.04, R * 0.45); ctx.fillRect(x + w, cy - R * 0.1 + bob, S * 0.04, R * 0.45);
      // olhos
      const piscar = (t % 3.6) < 0.12 ? 0.12 : 1;
      ctx.fillStyle = `rgb(${c1})`; ctx.shadowColor = `rgb(${c1})`; ctx.shadowBlur = S * 0.08;
      [-1, 1].forEach(s => {
        const ex = cx + s * w * 0.22 + olhando * w * 0.04, ey = y + h * 0.38;
        ctx.beginPath(); ctx.ellipse(ex, ey, w * 0.09, h * 0.13 * piscar, 0, 0, 6.283); ctx.fill();
      });
      ctx.shadowBlur = 0;
      // boca equalizador
      const bw = w * 0.44, bx = cx - bw / 2, by = y + h * 0.72;
      const barras = 7;
      for (let i = 0; i < barras; i++) {
        const v = amp > 0.05 ? (0.25 + amp * Math.abs(Math.sin(t * 17 + i * 1.7) * Math.sin(t * 5.3 + i))) : 0.12;
        const bh = h * 0.2 * v;
        ctx.fillStyle = i % 2 ? `rgb(${c2})` : `rgb(${c1})`;
        ctx.fillRect(bx + i * bw / barras + 1, by - bh / 2, bw / barras - 2, Math.max(2, bh));
      }
    }
    ctx.restore();
  }

  // ── ELEMENTOS DA INTERFACE ─────────────────────────────────────────
  function montarUI() {
    if (document.getElementById('assist-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'assist-fab'; fab.setAttribute('aria-label', 'Abrir assistente');
    fab.innerHTML = '<canvas width="128" height="128"></canvas>';
    fab.onclick = () => (st.aberto ? fechar() : abrir());
    document.body.appendChild(fab);

    const bolha = document.createElement('div');
    bolha.id = 'assist-bolha'; bolha.setAttribute('role', 'status'); bolha.setAttribute('aria-live', 'polite');
    document.body.appendChild(bolha);

    const painel = document.createElement('div');
    painel.id = 'assist-painel'; painel.setAttribute('role', 'dialog'); painel.setAttribute('aria-label', 'Assistente');
    painel.innerHTML = `
      <div class="as-topo">
        <canvas id="assist-grande" width="220" height="220"></canvas>
        <div class="as-id"><b id="assist-nome">MAX</b><small id="assist-status">pronto para ajudar</small></div>
        <button class="chat-close" onclick="Assistente.config()" aria-label="Personalizar assistente" title="Personalizar">⚙</button>
        <button class="chat-close" onclick="Assistente.fechar()" aria-label="Fechar">✕</button>
      </div>
      <div class="as-msgs" id="assist-msgs"></div>
      <div class="as-chips" id="assist-chips"></div>
      <div class="as-entrada">
        <button class="as-mic" id="assist-mic" onclick="Assistente.ouvir()" aria-label="Falar">🎤</button>
        <input id="assist-input" type="text" placeholder="Digite ou toque no 🎤 e fale..." autocomplete="off" enterkeyhint="send">
        <button class="as-env" onclick="Assistente.enviar()" aria-label="Enviar">➤</button>
      </div>`;
    document.body.appendChild(painel);
    document.getElementById('assist-input').addEventListener('keydown', e => { if (e.key === 'Enter') enviar(); });
    aplicarCfg();
    loop();
  }

  function aplicarCfg() {
    const fab = document.getElementById('assist-fab'); if (!fab) return;
    fab.style.setProperty('--as-tam', cfg.tamanho + 'px');
    fab.classList.toggle('esq', cfg.lado === 'esquerda');
    fab.style.display = cfg.oculto ? 'none' : '';
    document.getElementById('assist-bolha').classList.toggle('esq', cfg.lado === 'esquerda');
    document.getElementById('assist-nome').textContent = String(cfg.nome || 'Max').toUpperCase();
  }

  // ── LOOP DE ANIMAÇÃO ───────────────────────────────────────────────
  let t0 = performance.now();
  function loop(agora) {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const t = ((agora || performance.now()) - t0) / 1000;
    const falandoAgora = st.falando || ('speechSynthesis' in window && speechSynthesis.speaking);
    st.ampAlvo = falandoAgora ? 0.35 + 0.65 * Math.abs(Math.sin(t * 9.3) * Math.sin(t * 4.1 + 1)) : (st.ouvindo ? 0.25 + 0.2 * Math.sin(t * 6) : 0);
    st.amp += (st.ampAlvo - st.amp) * 0.25;
    const c1 = rgb(), c2 = rgb2(), olhar = Math.sin(t * 0.7) * 0.6;
    const fab = document.querySelector('#assist-fab canvas');
    if (fab && !cfg.oculto) desenharAvatar(fab.getContext('2d'), 128, t, st.amp, cfg.tipo, c1, c2, olhar);
    if (st.aberto) { const g = document.getElementById('assist-grande'); if (g) desenharAvatar(g.getContext('2d'), 220, t, st.amp, cfg.tipo, c1, c2, olhar); }
    document.querySelectorAll('canvas[data-avatar-preview]').forEach(cv => desenharAvatar(cv.getContext('2d'), cv.width, t, (Math.sin(t * 2) + 1) * 0.3, cv.dataset.avatarPreview, c1, c2, olhar));
  }

  // ── MENSAGENS ──────────────────────────────────────────────────────
  function addMsg(texto, quem, html) {
    const box = document.getElementById('assist-msgs'); if (!box) return;
    const d = document.createElement('div');
    d.className = 'as-msg ' + quem;
    if (html) d.innerHTML = html; else if (quem === 'ia' && typeof mdSeguro === 'function') d.innerHTML = mdSeguro(texto); else d.textContent = texto;
    box.appendChild(d); box.scrollTop = box.scrollHeight;
    st.historico.push({ role: quem === 'eu' ? 'user' : 'assistant', content: String(texto).slice(0, 600) });
    if (st.historico.length > 12) st.historico = st.historico.slice(-12);
    return d;
  }
  function dizer(texto, op = {}) {
    if (!document.getElementById('assist-msgs')) return;
    addMsg(texto, 'ia');
    if (!st.aberto && !op.silenciosoNaBolha) mostrarBolha(texto, op.chips);
    if (cfg.voz && op.falar !== false && typeof falar === 'function') falar(texto.replace(/[*_#>`]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ''), op.curto || '');
  }
  function chips(lista) {
    const box = document.getElementById('assist-chips'); if (!box) return;
    box.innerHTML = '';
    (lista || []).forEach(([rot, acao]) => {
      const b = document.createElement('button'); b.className = 'chip'; b.textContent = rot;
      b.onclick = () => { addMsg(rot, 'eu'); executarTexto(typeof acao === 'string' ? acao : rot, typeof acao === 'function' ? acao : null); };
      box.appendChild(b);
    });
  }

  let _bolhaT = 0;
  function mostrarBolha(texto, lista) {
    const b = document.getElementById('assist-bolha'); if (!b || cfg.oculto) return;
    b.innerHTML = '';
    const p = document.createElement('div'); p.className = 'ab-txt'; p.textContent = texto; b.appendChild(p);
    const linha = document.createElement('div'); linha.className = 'ab-acoes';
    (lista || [['Abrir', () => abrir()]]).slice(0, 3).forEach(([rot, acao]) => {
      const x = document.createElement('button'); x.textContent = rot;
      x.onclick = (e) => { e.stopPropagation(); esconderBolha(); if (typeof acao === 'function') acao(); else { abrir(); addMsg(rot, 'eu'); executarTexto(acao); } };
      linha.appendChild(x);
    });
    const f = document.createElement('button'); f.textContent = '✕'; f.className = 'ab-x'; f.onclick = (e) => { e.stopPropagation(); esconderBolha(); };
    linha.appendChild(f); b.appendChild(linha);
    b.classList.add('vis');
    clearTimeout(_bolhaT); _bolhaT = setTimeout(esconderBolha, 12000);
  }
  function esconderBolha() { const b = document.getElementById('assist-bolha'); if (b) b.classList.remove('vis'); }

  function abrir(textoInicial) {
    montarUI(); esconderBolha();
    st.aberto = true;
    document.getElementById('assist-painel').classList.add('vis');
    document.getElementById('assist-fab').classList.add('ativo');
    if (!document.getElementById('assist-msgs').children.length) saudacao();
    else chips(chipsContexto());
    atualizarStatusLinha();
    if (textoInicial) { addMsg(textoInicial, 'eu'); executarTexto(textoInicial); }
    setTimeout(() => { const i = document.getElementById('assist-input'); if (i && window.innerWidth > 700) i.focus(); }, 200);
  }
  function fechar() {
    st.aberto = false;
    const p = document.getElementById('assist-painel'); if (p) p.classList.remove('vis');
    const f = document.getElementById('assist-fab'); if (f) f.classList.remove('ativo');
    pararOuvir();
  }
  async function atualizarStatusLinha() {
    const s = document.getElementById('assist-status'); if (!s || !window.IA) return;
    const v = await IA.temVisao();
    s.textContent = (v ? '⚡ IA Turbo conectada · ' : '🧠 motor local + IA grátis · ') + (cfg.voz ? 'voz ligada' : 'voz desligada');
  }

  function primeiroNome() { return String(nomeUsuario || 'atleta').split(' ')[0]; }

  function saudacao() {
    const h = new Date().getHours();
    const s = h >= 5 && h < 12 ? 'Bom dia' : h < 18 && h >= 12 ? 'Boa tarde' : 'Boa noite';
    const chave = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'][new Date().getDay()];
    const qtd = (planejamentoSemanal && planejamentoSemanal[chave] || []).length;
    dizer(`${s}, ${primeiroNome()}! Eu sou ${cfg.nome}, seu assistente. ${qtd ? `Hoje você tem ${qtd} exercícios na rotina.` : 'Hoje não tem treino planejado.'} O que você quer fazer? Pode falar, escrever ou tocar numa opção.`, { silenciosoNaBolha: true });
    chips(chipsContexto());
  }

  // ── CONTEXTO DO APP (para a IA e para as sugestões) ────────────────
  function telaAtual() { const a = document.querySelector('.screen.active'); return a ? a.id : ''; }
  function contextoApp() {
    const partes = [`Usuário: ${nomeUsuario || ''}.`, `Tela atual: ${telaAtual()}.`];
    try {
      const chave = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'][new Date().getDay()];
      const l = planejamentoSemanal[chave] || [];
      partes.push(`Treino de hoje: ${l.length ? l.map(x => x.nome + ' ' + x.series + 'x').join(', ') : 'nenhum'}.`);
      if (timerRodando || contador) partes.push(`Treino em andamento: série ${contador}/${metaSeries}.`);
      partes.push(`Sequência: ${agendaCalcularStreak(agendaCarregarHistorico())} dias.`);
      const pf = window.Nutri ? Nutri.perfil() : null;
      if (pf) partes.push(`Metas nutricionais: ${pf.kcal} kcal, ${pf.p}g proteína.`);
      if (ptPlanoAtual) partes.push(`Tem plano do Personal IA: ${ptPlanoAtual.subtitulo}.`);
    } catch (e) {}
    return partes.join(' ');
  }

  function chipsContexto() {
    const tela = telaAtual();
    if (tela === 'screen-timer') return [['🎬 Como faz este exercício?', 'como faz'], ['⏭ Pular descanso', 'pular descanso'], ['+15s', 'mais 15 segundos'], ['⏸ Pausar', 'pausar']];
    if (tela === 'screen-pt-treino') return [['🎬 Como faz?', 'como faz'], ['✔ Série feita', () => ptSerieFeita()], ['⏭ Próximo', () => ptProximoExercicio()]];
    if (tela === 'screen-personal') return [['📷 Usar fotos dos equipamentos', 'fotos equipamentos'], ['🤖 Criar meu treino', () => gerarTreinoIA()], ['❓ Qual divisão escolher?', 'qual divisao de treino escolher para mim?']];
    if (tela === 'screen-nutri') return [['🍱 Montar marmitas', 'marmitas'], ['📸 Foto do prato', 'analisar prato'], ['📒 Meu diário', 'diario']];
    if (tela === 'screen-dieta') return [['🍱 Marmitas', 'marmitas'], ['📸 Macros do prato', 'analisar prato'], ['💧 Bebi água', 'bebi agua']];
    return [['▶ Treino de hoje', 'iniciar treino de hoje'], ['⚡ Treino livre', 'treino livre'], ['🍱 Marmitas', 'marmitas'], ['📸 Macros do prato', 'analisar prato'], ['🤖 Criar treino', 'criar treino'], ['🎨 Trocar tema', 'temas']];
  }

  // ── ENTENDIMENTO LOCAL (instantâneo, offline) ──────────────────────
  const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[?!.,]/g, ' ').replace(/\s+/g, ' ').trim();
  function exercicioAtual() {
    const tela = telaAtual();
    if (tela === 'screen-pt-treino' && ptDiaExecAtual) { const e = ptDiaExecAtual.exercicios[ptExercicioIdx]; return e ? { nome: e.nome, instrucao: e.instrucao } : null; }
    if (tela === 'screen-timer' && modoPlanejadoAtivo && listaTreinosDia) { const e = listaTreinosDia[idxTreinoAtual]; return e ? { nome: e.nome } : null; }
    if (tela === 'screen-timer') return { nome: ({ musculacao: 'Musculação', cardio: 'Corrida', hiit: 'Polichinelo' })[modoTreino] || 'Exercício' };
    return null;
  }

  function intencaoLocal(txt) {
    const t = nrm(txt);
    const tem = (...p) => p.some(x => t.includes(x));
    const tela = telaAtual();

    // como fazer exercício → vídeo
    let m = t.match(/(?:como (?:se )?(?:faz|faco|fazer|executa|executar|realiza|realizo)|video (?:do|da|de)|mostra(?:r)? (?:o|a)? ?(?:execucao|movimento)(?: do| da| de)?|demonstra(?:cao)?(?: do| da| de)?)\s*(?:o |a |um |uma )?(.*)$/);
    if (m || t === 'como faz' || t === 'como faco') {
      let alvo = m && m[1] ? m[1].replace(/^(exercicio|esse|este|isso)\s*/, '').trim() : '';
      if (!alvo || /^(esse|este|isso|ele|ela|exercicio)$/.test(alvo)) { const e = exercicioAtual(); if (e) return () => { Demo.abrir(e.nome, { instrucao: e.instrucao }); return `Abri a demonstração de ${e.nome}. Siga o ritmo e as dicas na tela. Quer baixar o vídeo? Toque em 🎬.`; }; }
      if (alvo) return () => { Demo.abrir(alvo); return `Aqui está como fazer ${alvo}. Você pode pausar, mudar a velocidade e baixar o vídeo.`; };
      return () => 'Me diga o nome do exercício, por exemplo: "como faz supino".';
    }
    // controle do cronômetro
    if (tela === 'screen-timer') {
      if (tem('pular', 'acabei', 'terminei o descanso')) return () => { pularDescanso(); return 'Descanso encerrado. Bora para a próxima série!'; };
      if (tem('mais 15', '+15', 'aumenta', 'mais tempo')) return () => { ajustarDescanso(15); return 'Adicionei 15 segundos ao descanso.'; };
      if (tem('menos 15', '-15', 'diminui', 'menos tempo')) return () => { ajustarDescanso(-15); return 'Tirei 15 segundos do descanso.'; };
      if (tem('pausa', 'pausar', 'continua', 'continuar', 'iniciar descanso', 'comecar descanso', 'play')) return () => { togglePlayPause(); return timerRodando ? 'Descanso iniciado.' : 'Pausado.'; };
    }
    if (tem('treino de hoje', 'treino do dia', 'iniciar treino', 'comecar treino', 'bora treinar', 'vamos treinar')) return () => { fechar(); iniciarTreinoDeHoje(); return 'Iniciando o treino de hoje. Foco total!'; };
    m = t.match(/treino livre(?: de)? ?(musculacao|cardio|hiit)?/);
    if (m) return () => { if (m[1]) selecionarModo(m[1]); else irParaSelecao(); return m[1] ? 'Treino livre de ' + m[1] + ' pronto.' : 'Escolha o tipo: musculação, cardio ou HIIT.'; };
    if (tem('marmita')) return () => { Nutri.abrir('marmitas'); return 'Vamos montar suas marmitas! Escolha a quantidade, o orçamento e marque o que você tem em casa — eu monto os cardápios, a lista de compras e o modo de preparo.'; };
    if (tem('prato', 'macro', 'calorias da comida', 'quantas calorias', 'foto da comida', 'foto do prato')) return () => { Nutri.abrir('prato'); setTimeout(() => { const f = document.getElementById('np-foto'); if (f) f.click(); }, 400); return 'Tire uma foto do seu prato que eu calculo calorias, proteínas, carboidratos e gorduras.'; };
    if (tem('diario', 'o que comi')) return () => { Nutri.abrir('diario'); return 'Aqui está seu diário alimentar de hoje.'; };
    if (tem('fotos equipamento', 'foto dos equipamento', 'foto do equipamento', 'meus equipamentos', 'fotos da academia')) return () => { abrirPersonalIA(); setTimeout(() => { const f = document.getElementById('pt-fotos-input'); if (f) f.click(); }, 500); return 'Tire fotos dos seus equipamentos e do local. Eu identifico tudo e monto o treino com o que você tem.'; };
    if (tem('criar treino', 'montar treino', 'novo treino', 'personal', 'plano de treino')) return () => { abrirPersonalIA(); return 'Abri o Personal IA. Preencha seus dados — se quiser, mande fotos dos seus equipamentos que eu adapto o treino.'; };
    if (tem('bebi agua', 'bebi um copo', 'tomei agua', 'registrar agua', 'mais um copo', '+1 copo')) return () => {
      verificarResetAgua(); carregarTotalCopos();
      if (coposConsumidos < totalCopos) { toggleCopo(coposConsumidos + 1); return `Registrado! ${coposConsumidos} de ${totalCopos} copos hoje.`; }
      return 'Você já bateu a meta de água hoje! 💧';
    };
    if (tem('quanto de agua', 'quantos copos', 'minha agua', 'hidratacao')) return () => { verificarResetAgua(); carregarTotalCopos(); return `Você bebeu ${coposConsumidos} de ${totalCopos} copos hoje (${coposConsumidos * CFG.copoMl} ml).`; };
    if (tem('sequencia', 'streak', 'quantos treinos', 'meu progresso', 'estatistica')) return () => { const h = agendaCarregarHistorico(); return `Sua sequência atual é de ${agendaCalcularStreak(h)} dias e o recorde é ${agendaCalcularRecorde(h)}. ${carregarSessoes().length} sessões registradas no total.`; };
    m = t.match(/(?:tema|aparencia)(?: para| de)? ?(.*)/);
    if (m || tem('modo claro', 'modo escuro', 'amoled')) return () => {
      if (tem('modo claro')) { temaSet('modo', 'claro'); return 'Modo claro ativado.'; }
      if (tem('modo escuro')) { temaSet('modo', 'escuro'); return 'Modo escuro ativado.'; }
      if (tem('amoled')) { temaSet('modo', 'amoled'); return 'Modo AMOLED ativado.'; }
      const alvo = nrm(m && m[1]);
      const p = alvo && TEMA.PRESETS.find(x => nrm(x.nome).includes(alvo) || alvo.includes(nrm(x.nome)));
      if (p) { temaEscolherPreset(p.id); return 'Tema ' + p.nome + ' aplicado!'; }
      irParaTemas(); return 'Abri os temas. Temos ' + TEMA.PRESETS.map(x => x.nome).slice(0, 8).join(', ') + ' e outros.';
    };
    const NAV = [
      [['rotina', 'semana'], () => abrirSemana(), 'Abri sua rotina semanal.'],
      [['agenda', 'calendario', 'historico'], () => abrirAgenda(), 'Abri a agenda com seu histórico.'],
      [['dieta', 'imc', 'hidratacao'], () => abrirDieta(), 'Abri dieta e hidratação.'],
      [['musica', 'player', 'radio'], () => muzAbrirPlayer(), 'Abri o player de músicas.'],
      [['ajuste', 'configurac', 'config'], () => irParaConfig(), 'Abri os ajustes.'],
      [['voz'], () => irParaVozConfig(), 'Abri as configurações de voz.'],
      [['inicio', 'home', 'tela inicial', 'voltar'], () => irPara('screen-home'), 'Voltei para a tela inicial.']
    ];
    for (const [ps, fn, r] of NAV) if (ps.some(p => t.includes(p)) && /abr|ir |vai|mostr|quero|ver|leva|entra|^(\w+)$/.test(t)) return () => { fn(); return r; };
    if (tem('silencio', 'para de falar', 'cala', 'parar de falar')) return () => { try { speechSynthesis.cancel(); } catch (e) {} return 'Ok, fico quietinho.'; };
    if (tem('desliga a voz', 'sem voz', 'desligar voz')) return () => { cfg.voz = false; salvarCfg(); atualizarStatusLinha(); return 'Voz do assistente desligada. Vou responder só por texto.'; };
    if (tem('liga a voz', 'ligar voz', 'com voz')) return () => { cfg.voz = true; salvarCfg(); atualizarStatusLinha(); return 'Voz ligada!'; };
    if (tem('conectar ia', 'ia turbo', 'puter')) return () => { iaConectarTurbo(); return 'Vou abrir o login da IA Turbo (conta Puter grátis). Com ela eu enxergo fotos.'; };
    if (tem('o que voce faz', 'ajuda', 'o que voce sabe', 'comandos', 'como funciona')) return () =>
      'Posso: ▶ iniciar seu treino · 🎬 mostrar como fazer qualquer exercício (com vídeo) · 🤖 criar treino até por fotos dos seus equipamentos · 🍱 montar marmitas pelo seu orçamento e o que tem em casa · 📸 calcular macros pela foto do prato · 💧 registrar água · 🎨 trocar o tema · e responder dúvidas de treino e nutrição. É só pedir!';
    if (/^(oi|ola|e ai|eae|bom dia|boa tarde|boa noite|hey|opa)\b/.test(t) && t.length < 20) return () => `Oi, ${primeiroNome()}! Como posso ajudar?`;
    if (/^(obrigad|valeu|vlw|show|top|beleza)/.test(t)) return () => 'Tamo junto! 💪 Se precisar, é só chamar.';
    return null;
  }

  // ── PROCESSAMENTO ──────────────────────────────────────────────────
  async function executarTexto(txt, fn) {
    if (fn) { const r = fn(); if (typeof r === 'string') dizer(r); chips(chipsContexto()); return; }
    const local = intencaoLocal(txt);
    if (local) {
      const antes = telaAtual();
      const r = local();
      st.trocas = [];
      // Se a ação abriu outra tela ou um vídeo, recolhe o painel para não cobrir o conteúdo
      const abriuAlgo = telaAtual() !== antes || document.querySelector('#modal-demo.active');
      if (abriuAlgo) {
        fechar();
        if (r) { addMsg(r, 'ia'); mostrarBolha(r, [['💬 Continuar conversa', () => abrir()]]); if (cfg.voz && typeof falar === 'function') falar(r, ''); }
      } else if (r) dizer(r);
      setTimeout(() => chips(chipsContexto()), 300);
      return;
    }
    // Pergunta aberta → IA online (com contexto do app e ações permitidas)
    const pensando = addMsg('...', 'ia pensando', '<span class="as-dots"><i></i><i></i><i></i></span>');
    const ACOES = 'abrir_rotina, abrir_agenda, abrir_dieta, abrir_marmitas, abrir_prato, criar_treino, treino_hoje, treino_livre, abrir_temas, abrir_musica, demo:<nome do exercício>';
    const agente = /comer|aliment|caloria|proteina|carbo|dieta|marmita|nutri|suplement|whey|creatina/.test(nrm(txt)) ? 'nutri' : /treino|exercic|serie|repetic|musculo|dor|lesao|carga|hipertrofia|cardio/.test(nrm(txt)) ? 'treinador' : 'assistente';
    try {
      const r = await IA.texto(`Contexto do app: ${contextoApp()}\n\nMensagem do usuário: "${txt}"\n\nResponda de forma curta e prática (máx. 5 frases ou tópicos). Se fizer sentido levar o usuário a uma função do app, termine com uma linha "ACAO: <id>" usando um destes: ${ACOES}.`,
        { agente, historico: st.historico.slice(-6, -1), onFila: s => { pensando.innerHTML = `<span class="as-dots"><i></i><i></i><i></i></span> <small>na fila da IA grátis ~${s}s</small>`; } });
      pensando.remove();
      let texto = r.texto, acao = null;
      const am = texto.match(/ACAO:\s*([^\n]+)\s*$/i);
      if (am) { acao = am[1].trim(); texto = texto.replace(am[0], '').trim(); }
      dizer(texto);
      if (acao) executarAcaoIA(acao);
      const lbl = document.querySelector('#assist-msgs .as-msg.ia:last-child');
      if (lbl) lbl.insertAdjacentHTML('beforeend', `<small class="as-prov">${IA.AGENTES[agente].emoji} ${IA.AGENTES[agente].nome} · ${IA.NOMES_PROV[r.provedor]}</small>`);
    } catch (e) {
      pensando.remove();
      dizer('Não consegui falar com a IA online agora, mas posso fazer muita coisa direto no app. Tente: "iniciar treino de hoje", "como faz agachamento", "montar marmitas" ou "analisar prato".', { falar: false });
    }
    chips(chipsContexto());
  }
  function executarAcaoIA(a) {
    const mapa = {
      abrir_rotina: () => abrirSemana(), abrir_agenda: () => abrirAgenda(), abrir_dieta: () => abrirDieta(),
      abrir_marmitas: () => Nutri.abrir('marmitas'), abrir_prato: () => Nutri.abrir('prato'), criar_treino: () => abrirPersonalIA(),
      treino_hoje: () => iniciarTreinoDeHoje(), treino_livre: () => irParaSelecao(), abrir_temas: () => irParaTemas(), abrir_musica: () => muzAbrirPlayer()
    };
    const id = a.toLowerCase().replace(/[^a-z_:].*$/, '');
    if (/^demo:/i.test(a)) { const nome = a.split(':').slice(1).join(':').trim(); chipsAcao([['🎬 Ver como faz ' + nome, () => Demo.abrir(nome)]]); return; }
    if (mapa[id]) chipsAcao([['➡ ' + ({ abrir_rotina: 'Abrir rotina', abrir_agenda: 'Abrir agenda', abrir_dieta: 'Abrir dieta', abrir_marmitas: 'Montar marmitas', abrir_prato: 'Analisar prato', criar_treino: 'Criar treino', treino_hoje: 'Iniciar treino de hoje', treino_livre: 'Treino livre', abrir_temas: 'Trocar tema', abrir_musica: 'Abrir músicas' })[id], () => { mapa[id](); }]]);
  }
  function chipsAcao(lista) {
    const box = document.getElementById('assist-chips'); if (!box) return;
    lista.forEach(([rot, fn]) => { const b = document.createElement('button'); b.className = 'chip ativo'; b.textContent = rot; b.onclick = () => { fn(); }; box.prepend(b); });
  }

  function enviar() {
    const i = document.getElementById('assist-input'); const v = i.value.trim(); if (!v) return;
    i.value = ''; addMsg(v, 'eu'); executarTexto(v);
  }

  // ── RECONHECIMENTO DE VOZ ──────────────────────────────────────────
  let rec = null;
  function ouvir() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Seu navegador não suporta comando de voz. Use o Chrome.', 'aviso'); return; }
    if (st.ouvindo) { pararOuvir(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    const input = document.getElementById('assist-input');
    let final = '';
    rec.onresult = e => { let parcial = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript; else parcial += e.results[i][0].transcript; } input.value = final || parcial; };
    rec.onerror = e => { if (e.error === 'not-allowed') toast('Permita o uso do microfone para falar com o assistente.', 'aviso', 4000); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Não entendi o áudio (' + e.error + ').', 'aviso'); };
    rec.onend = () => { st.ouvindo = false; document.getElementById('assist-mic').classList.remove('on'); if (final.trim()) { input.value = ''; addMsg(final.trim(), 'eu'); executarTexto(final.trim()); } };
    st.ouvindo = true; document.getElementById('assist-mic').classList.add('on');
    input.value = ''; input.placeholder = '🎙 Ouvindo... fale agora';
    try { rec.start(); } catch (e) { st.ouvindo = false; }
    setTimeout(() => { input.placeholder = 'Digite ou toque no 🎤 e fale...'; }, 6000);
  }
  function pararOuvir() { if (rec) try { rec.stop(); } catch (e) {} st.ouvindo = false; const m = document.getElementById('assist-mic'); if (m) m.classList.remove('on'); }

  // ── OBSERVADOR (ajuda proativa) ────────────────────────────────────
  function registrar(tipo, dado) {
    st.eventos.push({ tipo, dado, t: Date.now() }); if (st.eventos.length > 60) st.eventos.shift();
  }
  function sugerir(chave, texto, lista, forcar) {
    if (cfg.proatividade === 'off' || cfg.oculto) return;
    if (st.sugeridos.has(chave)) return;
    if (!forcar && Date.now() - st.ultimaSugestao < 60000) return;
    if (st.aberto || document.querySelector('.modal-overlay.active')) return;
    st.sugeridos.add(chave); st.ultimaSugestao = Date.now();
    addMsg(texto, 'ia');
    mostrarBolha(texto, lista);
    if (cfg.proatividade === 'ativo' && cfg.voz && typeof falar === 'function' && !(timerRodando)) falar(texto, '');
  }
  function aoTrocarTela(id) {
    const agora = Date.now();
    st.trocas.push(agora); st.trocas = st.trocas.filter(x => agora - x < 12000);
    st.tela = id; st.telaDesde = agora; st.cliquesTela = 0;
    registrar('tela', id);
    if (st.aberto) chips(chipsContexto());
    if (st.trocas.length >= 6) sugerir('perdido', 'Está procurando alguma coisa? Me diga o que quer fazer que eu te levo até lá.', [['💬 Falar com ' + cfg.nome, () => abrir()]]);
    if (id === 'screen-timer' && modoPlanejadoAtivo) setTimeout(() => { if (telaAtual() === 'screen-timer') sugerir('dica-demo', 'Dúvida na execução? Toque em 🎬 COMO FAZER ou me pergunte "como faz" que eu mostro um vídeo do movimento.', [['🎬 Ver agora', () => { const e = exercicioAtual(); if (e) Demo.abrir(e.nome); }]]); }, 5000);
    if (id === 'screen-home' && !st.sugeridos.has('boasvindas')) setTimeout(() => {
      if (telaAtual() !== 'screen-home') return;
      st.sugeridos.add('boasvindas');
      mostrarBolha(`Oi, ${primeiroNome()}! O que vamos fazer hoje?`, [['▶ Treinar', 'iniciar treino de hoje'], ['🍱 Marmitas', 'marmitas'], ['💬 Conversar', () => abrir()]]);
    }, 2500);
  }
  // Ociosidade / hesitação por tela
  setInterval(() => {
    const id = telaAtual(), parado = (Date.now() - st.telaDesde) / 1000;
    if (id === 'screen-personal' && parado > 25) sugerir('ajuda-personal', 'Quer ajuda para montar seu treino? Posso usar fotos dos seus equipamentos e do local para criar algo sob medida.', [['📷 Usar fotos', 'fotos equipamentos'], ['💬 Tirar dúvida', () => abrir()]]);
    if (id === 'screen-dia' && parado > 20 && diaSelecionado && !(planejamentoSemanal[diaSelecionado] || []).length) sugerir('dia-vazio-' + diaSelecionado, 'Esse dia está vazio. Quer que eu crie um treino com IA ou copie de outro dia?', [['🤖 Criar com IA', 'criar treino'], ['💬 Ajuda', () => abrir()]]);
    if (id === 'screen-dieta' && parado > 25 && !localStorage.getItem('gym_dieta_dados')) sugerir('dieta-vazia', 'Preencha peso, altura e idade que eu calculo suas calorias, macros e meta de água.', null);
    if (id === 'screen-nutri' && parado > 20 && window.Nutri && Nutri.estado.aba === 'prato' && !Nutri.estado.prato.length) sugerir('prato-foto', 'Tire uma foto do seu prato que eu calculo as calorias e os macros na hora.', [['📸 Tirar foto', () => document.getElementById('np-foto').click()]]);
    if (id === 'screen-config' && parado > 40) sugerir('config', 'Quer que eu ajuste algo para você? Ex.: "mudar tema para tempestade" ou "modo claro".', [['💬 Pedir ajuste', () => abrir()]]);
  }, 5000);

  // ── GANCHOS NO APP ─────────────────────────────────────────────────
  function instalarGanchos() {
    // animação de fala sincronizada com o módulo de voz
    const mi = window.mostrarIndicador;
    if (typeof mi === 'function' && !mi._assist) {
      window.mostrarIndicador = function (a) { st.falando = !!a; return mi.apply(this, arguments); };
      window.mostrarIndicador._assist = true;
    }
    // observa troca de telas
    const ip = window.irPara;
    if (typeof ip === 'function' && !ip._assist) {
      window.irPara = function (id) { const r = ip.apply(this, arguments); try { aoTrocarTela(id); } catch (e) {} return r; };
      window.irPara._assist = true;
    }
    // erros mostrados ao usuário → oferece ajuda
    const tt = window.toast;
    if (typeof tt === 'function' && !tt._assist) {
      window.toast = function (msg, tipo) { const r = tt.apply(this, arguments); if (tipo === 'erro') sugerir('erro-' + String(msg).slice(0, 30), 'Vi que apareceu um erro: "' + msg + '". Quer que eu ajude a resolver?', [['💬 Sim, ajudar', () => abrir('Apareceu o erro: ' + msg + '. O que faço?')]], true); return r; };
      window.toast._assist = true;
    }
    document.addEventListener('click', () => { st.cliquesTela++; }, true);
  }

  // ── CONFIGURAÇÕES DO ASSISTENTE (em Ajustes) ───────────────────────
  function renderConfig() {
    const box = document.getElementById('assist-cfg'); if (!box) return;
    box.innerHTML = `
      <div class="cfg-label">APARÊNCIA DO ASSISTENTE</div>
      <div class="assist-tipos">${TIPOS.map(x => `<button class="assist-tipo ${cfg.tipo === x.id ? 'ativo' : ''}" onclick="Assistente.set('tipo','${x.id}')"><canvas width="96" height="96" data-avatar-preview="${x.id}"></canvas><span>${x.nome.toUpperCase()}</span></button>`).join('')}</div>
      <div class="nutri-linha">
        <label>NOME<input class="nutri-input" value="${String(cfg.nome).replace(/"/g, '&quot;')}" maxlength="14" onchange="Assistente.set('nome', this.value.trim() || 'Max')"></label>
        <label>COR<select class="cfg-select" style="margin:0" onchange="Assistente.set('cor', this.value)">
          ${[['tema', 'Do tema'], ['pink', 'Alerta'], ['yellow', 'Destaque'], ['green', 'Sucesso'], ['orange', 'Quente'], ['custom', 'Personalizada']].map(([v, n]) => `<option value="${v}" ${cfg.cor === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      ${cfg.cor === 'custom' ? `<div style="margin-top:6px"><input type="color" value="${cfg.corCustom}" oninput="Assistente.set('corCustom', this.value, true)"></div>` : ''}
      <div class="cfg-label">AJUDA PROATIVA</div>
      <div class="seg">${[['off', 'DESLIGADA'], ['discreto', 'SÓ BALÃO'], ['ativo', 'BALÃO + VOZ']].map(([v, n]) => `<button class="${cfg.proatividade === v ? 'ativo' : ''}" onclick="Assistente.set('proatividade','${v}')">${n}</button>`).join('')}</div>
      <div class="cfg-hint-line">// O assistente observa o uso do app e oferece ajuda quando você parece travado ou algo dá errado.</div>
      <div class="cfg-label">POSIÇÃO NA TELA</div>
      <div class="seg">${[['direita', '➡ DIREITA'], ['esquerda', '⬅ ESQUERDA']].map(([v, n]) => `<button class="${cfg.lado === v ? 'ativo' : ''}" onclick="Assistente.set('lado','${v}')">${n}</button>`).join('')}</div>
      <div class="slider-row"><span class="slider-lbl">TAMANHO</span><input type="range" min="46" max="90" step="2" value="${cfg.tamanho}" oninput="Assistente.set('tamanho', parseInt(this.value), true)"><span class="slider-val">${cfg.tamanho}px</span></div>
      <div class="toggle-row"><span class="toggle-label">VOZ DO ASSISTENTE</span><div class="toggle-switch ${cfg.voz ? 'on' : ''}" role="switch" tabindex="0" onclick="Assistente.set('voz', ${!cfg.voz})"><div class="toggle-knob"></div></div></div>
      <div class="toggle-row"><span class="toggle-label">MOSTRAR BOTÃO FLUTUANTE</span><div class="toggle-switch ${!cfg.oculto ? 'on' : ''}" role="switch" tabindex="0" onclick="Assistente.set('oculto', ${!cfg.oculto})"><div class="toggle-knob"></div></div></div>
      <button class="btn-sec" style="font-size:12px;padding:11px;margin-top:8px" onclick="Assistente.abrir()">💬 CONVERSAR COM ${String(cfg.nome).toUpperCase()}</button>`;
  }
  function set(k, v, semRender) {
    cfg[k] = v; salvarCfg(); aplicarCfg();
    if (!semRender) renderConfig();
    else if (k === 'tamanho') { const s = document.querySelector('#assist-cfg .slider-val'); if (s) s.textContent = v + 'px'; }
    atualizarStatusLinha();
  }
  function config() { fechar(); irParaConfig(); setTimeout(() => { renderConfig(); scrollToCfg('sec-ia'); }, 80); }

  window.Assistente = { abrir, fechar, dizer, enviar, ouvir, registrar, sugerir, set, config, renderConfig, cfg, TIPOS, desenharAvatar, executar: t => { abrir(); addMsg(t, 'eu'); executarTexto(t); } };

  function iniciar() { montarUI(); instalarGanchos(); renderConfig(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

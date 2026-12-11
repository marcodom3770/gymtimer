/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — HUB DE IAs (v4)
   Divide o trabalho entre vários "agentes" e vários provedores grátis:

   PROVEDORES (todos sem chave de API):
   · local      → motor próprio do app: navegação, cálculos, treinos, marmitas,
                  macros, vídeos. Sempre disponível, offline e ilimitado.
   · puter      → "IA Turbo" via Puter.js (GPT/Gemini/Claude). Entra com conta
                  Puter grátis (1 toque). Único com VISÃO no celular.
   · nano       → Gemini Nano embutido no Chrome do computador (on-device).
   · pollinations → texto grátis sem conta (fila: 1 pedido a cada ~30s por IP).

   AGENTES: assistente · treinador · nutri · visao
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const CHAVE = 'gym_ia_v4';
  const PADRAO = { puterAtivo: false, nanoAtivo: true, pollAtivo: true, preferencia: 'auto' };
  let cfg = Object.assign({}, PADRAO);
  try { cfg = Object.assign(cfg, JSON.parse(localStorage.getItem(CHAVE) || '{}')); } catch (e) {}
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(cfg)); } catch (e) {} };

  const estado = {
    puter: { carregado: false, logado: false, erro: '' },
    nano: { disponivel: 'desconhecido' },
    poll: { ultimo: 0, fila: 0, erro: '' },
    stats: JSON.parse(localStorage.getItem('gym_ia_stats') || '{"local":0,"puter":0,"nano":0,"pollinations":0}')
  };
  function contar(p) { estado.stats[p] = (estado.stats[p] || 0) + 1; try { localStorage.setItem('gym_ia_stats', JSON.stringify(estado.stats)); } catch (e) {} }

  const AGENTES = {
    assistente: { nome: 'Assistente', emoji: '🤖', sistema: 'Você é o assistente pessoal do app de academia Marcodom GYM. Fala português do Brasil, é direto, simpático e motivador. Respostas curtas (até 4 frases) a menos que peçam detalhes.' },
    treinador:  { nome: 'Coach de Treino', emoji: '🏋️', sistema: 'Você é um personal trainer certificado (CREF) e especialista em biomecânica. Responde em português do Brasil com precisão técnica, segurança em primeiro lugar e linguagem simples.' },
    nutri:      { nome: 'Nutri IA', emoji: '🥗', sistema: 'Você é um nutricionista esportivo brasileiro. Usa alimentos comuns no Brasil, medidas caseiras e valores da Tabela TACO. Responde em português do Brasil. Não substitui acompanhamento profissional.' },
    visao:      { nome: 'Visão', emoji: '👁️', sistema: 'Você analisa fotos com precisão e responde somente com JSON válido quando solicitado.' }
  };

  // ── PUTER ────────────────────────────────────────────────────────────
  function carregarPuter() {
    if (window.puter) { estado.puter.carregado = true; return Promise.resolve(window.puter); }
    if (carregarPuter._p) return carregarPuter._p;
    carregarPuter._p = new Promise((ok, falha) => {
      const s = document.createElement('script');
      s.src = 'https://js.puter.com/v2/';
      s.async = true;
      s.onload = () => { estado.puter.carregado = true; ok(window.puter); };
      s.onerror = () => { carregarPuter._p = null; estado.puter.erro = 'Sem conexão com o Puter'; falha(new Error('Não foi possível carregar a IA Turbo (Puter).')); };
      document.head.appendChild(s);
    });
    return carregarPuter._p;
  }
  async function puterLogado() {
    try { const p = await carregarPuter(); estado.puter.logado = !!(p.auth && p.auth.isSignedIn && p.auth.isSignedIn()); } catch (e) { estado.puter.logado = false; }
    return estado.puter.logado;
  }
  async function conectarPuter() {
    const p = await carregarPuter();
    if (!(p.auth.isSignedIn && p.auth.isSignedIn())) await p.auth.signIn();
    estado.puter.logado = !!p.auth.isSignedIn();
    cfg.puterAtivo = estado.puter.logado; salvar();
    atualizarStatusUI();
    return estado.puter.logado;
  }
  async function desconectarPuter() {
    try { const p = await carregarPuter(); if (p.auth.signOut) await p.auth.signOut(); } catch (e) {}
    estado.puter.logado = false; cfg.puterAtivo = false; salvar(); atualizarStatusUI();
  }
  function textoDaResposta(r) {
    if (r == null) return '';
    if (typeof r === 'string') return r;
    const c = r.message && r.message.content;
    if (typeof c === 'string') return c;
    if (Array.isArray(c)) return c.map(b => b.text || '').join('');
    if (r.text) return r.text;
    try { return String(r); } catch (e) { return ''; }
  }
  async function puterTexto(sistema, prompt, historico) {
    const p = await carregarPuter();
    const msgs = [{ role: 'system', content: sistema }].concat(historico || []).concat([{ role: 'user', content: prompt }]);
    const r = await p.ai.chat(msgs, false, {});
    return textoDaResposta(r);
  }
  async function puterVisao(prompt, arquivos) {
    const p = await carregarPuter();
    const lista = arquivos.length === 1 ? arquivos[0] : arquivos;
    const r = await p.ai.chat(prompt, lista, false, {});
    return textoDaResposta(r);
  }

  // ── GEMINI NANO (Chrome desktop) ────────────────────────────────────
  async function nanoDisponivel(comImagem) {
    if (!cfg.nanoAtivo || !('LanguageModel' in window)) { estado.nano.disponivel = 'nao'; return false; }
    try {
      const op = { expectedInputs: [{ type: 'text', languages: ['en'] }].concat(comImagem ? [{ type: 'image' }] : []), expectedOutputs: [{ type: 'text', languages: ['en'] }] };
      const a = await window.LanguageModel.availability(op);
      estado.nano.disponivel = a;
      return a === 'available';
    } catch (e) { estado.nano.disponivel = 'nao'; return false; }
  }
  async function nanoTexto(sistema, prompt) {
    const s = await window.LanguageModel.create({ initialPrompts: [{ role: 'system', content: sistema + ' Always answer in Brazilian Portuguese.' }], expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });
    try { return await s.prompt(prompt); } finally { try { s.destroy(); } catch (e) {} }
  }
  async function nanoVisao(prompt, arquivos) {
    const s = await window.LanguageModel.create({ expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });
    try {
      const conteudo = [{ type: 'text', value: prompt }];
      for (const f of arquivos) conteudo.push({ type: 'image', value: f });
      return await s.prompt([{ role: 'user', content: conteudo }]);
    } finally { try { s.destroy(); } catch (e) {} }
  }

  // ── POLLINATIONS (texto, sem conta, com fila) ───────────────────────
  const ESPACO_POLL = 31000;
  let filaPoll = Promise.resolve();
  function pollTexto(sistema, prompt, historico, onFila) {
    estado.poll.fila++;
    const tarefa = filaPoll.then(async () => {
      const espera = Math.max(0, estado.poll.ultimo + ESPACO_POLL - Date.now());
      if (espera > 0 && onFila) onFila(Math.ceil(espera / 1000));
      if (espera > 0) await new Promise(r => setTimeout(r, espera));
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 90000);
        try {
          estado.poll.ultimo = Date.now();
          const resp = await fetch('https://text.pollinations.ai/openai', {
            method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: [{ role: 'system', content: sistema }].concat(historico || []).concat([{ role: 'user', content: prompt }]), private: true })
          });
          clearTimeout(t);
          if (resp.status === 402 || resp.status === 429) {
            const ra = parseInt(resp.headers.get('Retry-After')) || 31;
            if (onFila) onFila(ra);
            await new Promise(r => setTimeout(r, ra * 1000));
            continue;
          }
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          const data = await resp.json();
          const txt = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
          if (!txt) throw new Error('Resposta vazia');
          estado.poll.erro = '';
          return txt;
        } catch (e) { clearTimeout(t); estado.poll.erro = e.message; if (tentativa === 1) throw e; }
      }
      throw new Error('IA gratuita ocupada');
    });
    filaPoll = tarefa.catch(() => {}).finally(() => { estado.poll.fila = Math.max(0, estado.poll.fila - 1); });
    return tarefa;
  }

  // ── JSON robusto ────────────────────────────────────────────────────
  function extrairJSON(txt) {
    if (typeof window.extrairJSON === 'function') { try { return window.extrairJSON(txt); } catch (e) {} }
    const limpo = String(txt).replace(/```[\w]*\n?/g, '').replace(/```/g, '').trim();
    try { return JSON.parse(limpo); } catch (e) {}
    const i = limpo.search(/[\[{]/); if (i < 0) throw new Error('Sem JSON na resposta');
    const abre = limpo[i], fecha = abre === '{' ? '}' : ']';
    let d = 0, j = i;
    for (; j < limpo.length; j++) { if (limpo[j] === abre) d++; else if (limpo[j] === fecha) { d--; if (!d) break; } }
    return JSON.parse(limpo.slice(i, j + 1));
  }

  // ── ROTEADOR ────────────────────────────────────────────────────────
  // Ordem de tentativa por tarefa. Devolve { texto, provedor }.
  async function texto(prompt, op = {}) {
    const ag = AGENTES[op.agente || 'assistente'] || AGENTES.assistente;
    const sistema = (op.sistema || ag.sistema) + (op.json ? ' Responda APENAS com JSON válido, sem markdown e sem texto extra.' : '');
    const erros = [];
    const ordem = [];
    if (cfg.puterAtivo) ordem.push('puter');
    if (cfg.nanoAtivo && !op.semNano) ordem.push('nano');
    if (cfg.pollAtivo) ordem.push('pollinations');
    if (op.preferir) ordem.sort((a, b) => (b === op.preferir) - (a === op.preferir));
    for (const p of ordem) {
      try {
        if (p === 'puter') { if (!(await puterLogado())) continue; const t = await puterTexto(sistema, prompt, op.historico); if (t) { contar(p); return { texto: t, provedor: p }; } }
        if (p === 'nano') { if (!(await nanoDisponivel(false))) continue; const t = await nanoTexto(sistema, prompt); if (t) { contar(p); return { texto: t, provedor: p }; } }
        if (p === 'pollinations') { if (!navigator.onLine) continue; const t = await pollTexto(sistema, prompt, op.historico, op.onFila); if (t) { contar(p); return { texto: t, provedor: p }; } }
      } catch (e) { erros.push(p + ': ' + e.message); }
    }
    const err = new Error(erros.length ? 'IAs online indisponíveis (' + erros.join(' · ') + ')' : 'Nenhuma IA online disponível');
    err.semIA = true;
    throw err;
  }
  async function json(prompt, op = {}) {
    const r = await texto(prompt, Object.assign({}, op, { json: true }));
    return { dados: extrairJSON(r.texto), provedor: r.provedor };
  }
  async function temVisao() {
    if (cfg.puterAtivo && await puterLogado()) return 'puter';
    if (await nanoDisponivel(true)) return 'nano';
    return '';
  }
  // Análise de imagens: só Puter (celular e PC) e Gemini Nano (PC) enxergam fotos
  async function visao(prompt, arquivos, op = {}) {
    const imgs = [];
    for (const f of arquivos) imgs.push(await reduzirImagem(f, op.maxLado || 1024));
    const p = await temVisao();
    if (!p) { const e = new Error('Nenhuma IA com visão conectada'); e.semVisao = true; throw e; }
    const instr = prompt + (op.json ? '\nResponda APENAS com JSON válido, sem markdown.' : '');
    const t = p === 'puter' ? await puterVisao(instr, imgs) : await nanoVisao(instr, imgs);
    contar(p);
    return { texto: t, provedor: p, dados: op.json ? extrairJSON(t) : null };
  }

  // Reduz fotos grandes da câmera (economiza dados e acelera a IA)
  function reduzirImagem(arquivo, maxLado) {
    return new Promise((ok) => {
      if (!arquivo || !/^image\//.test(arquivo.type || '')) return ok(arquivo);
      const url = URL.createObjectURL(arquivo);
      const img = new Image();
      img.onload = () => {
        const esc = Math.min(1, maxLado / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => ok(b ? new File([b], (arquivo.name || 'foto').replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : arquivo), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); ok(arquivo); };
      img.src = url;
    });
  }

  const NOMES_PROV = { local: 'Motor local', puter: 'IA Turbo (Puter)', nano: 'Gemini Nano (Chrome)', pollinations: 'Pollinations (grátis)' };

  // ── UI DE STATUS (Ajustes → IA) ─────────────────────────────────────
  async function atualizarStatusUI() {
    const box = document.getElementById('ia-hub-status'); if (!box) return;
    const pl = cfg.puterAtivo ? await puterLogado() : false;
    const nano = await nanoDisponivel(true);
    const linha = (on, nome, desc, extra) => `<div class="ia-prov ${on ? 'on' : ''}"><span class="ia-prov-dot"></span><div><b>${nome}</b><small>${desc}</small></div>${extra || ''}</div>`;
    box.innerHTML =
      linha(true, '🧠 Motor local', 'Sempre ativo · offline · navegação, cálculos, treinos, marmitas, macros e vídeos') +
      linha(pl, '⚡ IA Turbo (Puter)', pl ? 'Conectada · conversa avançada + análise de FOTOS' : 'Conta Puter grátis, sem chave. Necessária para fotos no celular.',
        pl ? '<button class="ia-prov-btn" onclick="IA.desconectarPuter()">SAIR</button>' : '<button class="ia-prov-btn on" onclick="iaConectarTurbo()">CONECTAR</button>') +
      linha(nano, '💻 Gemini Nano', nano ? 'Disponível neste Chrome · funciona offline' : 'Só no Chrome de computador compatível', '') +
      linha(cfg.pollAtivo && navigator.onLine, '🌐 Pollinations', 'Texto grátis sem conta · 1 pedido a cada ~30s' + (estado.poll.erro ? ' · último erro: ' + estado.poll.erro : ''),
        `<button class="ia-prov-btn" onclick="IA.alternar('pollAtivo')">${cfg.pollAtivo ? 'DESLIGAR' : 'LIGAR'}</button>`);
    const ag = document.getElementById('ia-hub-agentes');
    if (ag) ag.innerHTML = Object.keys(AGENTES).map(k => `<span class="ia-agente">${AGENTES[k].emoji} ${AGENTES[k].nome}</span>`).join('') +
      `<div class="cfg-hint-line" style="width:100%">// Uso: ${Object.keys(estado.stats).map(k => (NOMES_PROV[k] || k) + ' ' + estado.stats[k]).join(' · ')}</div>`;
  }

  window.iaConectarTurbo = async function () {
    try {
      if (typeof toast === 'function') toast('Abrindo login da IA Turbo (Puter)...', 'info', 2500);
      const ok = await conectarPuter();
      if (typeof toast === 'function') toast(ok ? '⚡ IA Turbo conectada! Fotos liberadas.' : 'Login não concluído.', ok ? 'ok' : 'aviso', 3500);
      if (ok && window.Assistente) Assistente.dizer('IA Turbo conectada! Agora consigo analisar fotos dos seus equipamentos e dos seus pratos.');
      return ok;
    } catch (e) { if (typeof toast === 'function') toast('Não foi possível conectar: ' + e.message, 'erro', 4500); return false; }
  };

  window.IA = {
    AGENTES, NOMES_PROV, cfg, estado,
    texto, json, visao, temVisao, extrairJSON, reduzirImagem,
    conectarPuter, desconectarPuter, puterLogado,
    alternar(k) { cfg[k] = !cfg[k]; salvar(); atualizarStatusUI(); },
    atualizarStatusUI
  };

  // Se já tinha conectado antes, carrega o Puter em segundo plano
  if (cfg.puterAtivo) setTimeout(() => puterLogado().then(atualizarStatusUI), 1500);
})();

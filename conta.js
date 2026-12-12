/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — CONTA, PERFIS E SINCRONIZAÇÃO (v5)
   · Entrar com Google (Google Identity Services)
   · Dados salvos no Google Drive do próprio usuário (pasta oculta do app),
     sincronizados entre celular e computador — sem servidor próprio
   · Vários perfis no mesmo aparelho (cada pessoa com seus treinos)
══════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const CLIENT_ID = (window.GYM_CONFIG && window.GYM_CONFIG.googleClientId || '').trim();
  const ESCOPOS = 'openid email profile https://www.googleapis.com/auth/drive.appdata';
  const ARQ = 'marcodom-gym-dados.json';
  const PREF = ['gym_', 'pt_'];
  const ehDoApp = k => PREF.some(p => k.startsWith(p));

  const ls = {
    get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set: (k, v) => localStorage.setItem(k, JSON.stringify(v))
  };
  const est = { token: null, exp: 0, tokenClient: null, enviando: false, timer: 0, status: '' };

  // ── PERFIS ─────────────────────────────────────────────────────────
  function perfis() { return ls.get('mgym_perfis') || []; }
  function ativo() {
    let id = localStorage.getItem('mgym_perfil_ativo');
    let lista = perfis();
    if (!id || !lista.find(p => p.id === id)) {
      id = 'local'; if (!lista.find(p => p.id === 'local')) { lista.push({ id: 'local', nome: localStorage.getItem('gym_nome') || 'Perfil local', tipo: 'local' }); ls.set('mgym_perfis', lista); }
      localStorage.setItem('mgym_perfil_ativo', id);
    }
    return lista.find(p => p.id === id);
  }
  function chavesApp() { const out = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (ehDoApp(k)) out.push(k); } return out; }
  function capturar() { const d = {}; chavesApp().forEach(k => { d[k] = localStorage.getItem(k); }); return d; }
  function limpar() { chavesApp().forEach(k => origRemove.call(localStorage, k)); }
  function restaurar(d) { limpar(); Object.keys(d || {}).forEach(k => { if (ehDoApp(k)) origSet.call(localStorage, k, d[k]); }); }
  function temDados() { return !!(localStorage.getItem('gym_plan') || localStorage.getItem('gym_sessoes_v1') || localStorage.getItem('gym_agenda_v1') || localStorage.getItem('pt_plano_v1') || localStorage.getItem('gym_cargas_v1')); }

  function trocarPerfil(id) {
    const atual = ativo();
    if (atual && atual.id === id) return;
    ls.set('mgym_snap_' + atual.id, capturar());
    restaurar(ls.get('mgym_snap_' + id) || {});
    localStorage.removeItem('mgym_snap_' + id);
    localStorage.setItem('mgym_perfil_ativo', id);
    location.reload();
  }
  function novoPerfilLocal(nome) {
    nome = String(nome || '').trim(); if (!nome) return;
    const id = 'p_' + Date.now().toString(36);
    const lista = perfis(); lista.push({ id, nome, tipo: 'local' }); ls.set('mgym_perfis', lista);
    const atual = ativo();
    ls.set('mgym_snap_' + atual.id, capturar());
    limpar(); origSet.call(localStorage, 'gym_nome', nome);
    localStorage.setItem('mgym_perfil_ativo', id);
    location.reload();
  }
  async function removerPerfil(id) {
    const p = perfis().find(x => x.id === id); if (!p) return;
    if (!(await confirmar(`Remover o perfil "${p.nome}" deste aparelho?${p.tipo === 'google' ? '\nOs dados continuam salvos no Google Drive dessa conta.' : '\nOs dados locais desse perfil serão apagados.'}`, { titulo: 'REMOVER PERFIL', sim: '🗑 REMOVER', perigo: true }))) return;
    ls.set('mgym_perfis', perfis().filter(x => x.id !== id));
    localStorage.removeItem('mgym_snap_' + id); localStorage.removeItem('mgym_sync_' + id);
    if (ativo().id === id) { limpar(); localStorage.removeItem('mgym_perfil_ativo'); location.reload(); } else renderConta();
  }

  // ── MARCA ALTERAÇÕES PARA SINCRONIZAR ──────────────────────────────
  const origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
  Storage.prototype.setItem = function (k, v) { origSet.call(this, k, v); if (this === localStorage && ehDoApp(k)) marcarSujo(); };
  Storage.prototype.removeItem = function (k) { origRemove.call(this, k); if (this === localStorage && ehDoApp(k)) marcarSujo(); };
  function meta() { return ls.get('mgym_sync_' + ativo().id) || {}; }
  function salvarMeta(m) { origSet.call(localStorage, 'mgym_sync_' + ativo().id, JSON.stringify(m)); }
  function marcarSujo() {
    const p = ativo(); if (!p || p.tipo !== 'google') return;
    const m = meta(); if (!m.sujo) { m.sujo = true; salvarMeta(m); }
    clearTimeout(est.timer); est.timer = setTimeout(() => sincronizar({ silencioso: true }), 20000);
  }

  // ── GOOGLE ─────────────────────────────────────────────────────────
  function carregarGIS() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (carregarGIS._p) return carregarGIS._p;
    carregarGIS._p = new Promise((ok, falha) => {
      const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = () => ok(); s.onerror = () => { carregarGIS._p = null; falha(new Error('Sem conexão com o Google')); };
      document.head.appendChild(s);
    });
    return carregarGIS._p;
  }
  function pedirToken(prompt, dica) {
    return new Promise(async (ok, falha) => {
      try { await carregarGIS(); } catch (e) { return falha(e); }
      const tc = google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID, scope: ESCOPOS,
        callback: r => { if (r.error) return falha(new Error(r.error_description || r.error)); est.token = r.access_token; est.exp = Date.now() + (r.expires_in - 60) * 1000; ok(r.access_token); },
        error_callback: e => falha(new Error(e && e.type === 'popup_closed' ? 'Login cancelado' : (e && e.message) || 'Falha no login'))
      });
      tc.requestAccessToken({ prompt: prompt || '', login_hint: dica || undefined });
    });
  }
  const tokenValido = () => est.token && Date.now() < est.exp;
  async function api(url, op = {}) {
    if (!tokenValido()) throw new Error('Sessão do Google expirou');
    const r = await fetch(url, Object.assign({}, op, { headers: Object.assign({ Authorization: 'Bearer ' + est.token }, op.headers || {}) }));
    if (!r.ok) throw new Error('Google respondeu ' + r.status);
    return r;
  }
  async function arquivoRemoto() {
    const r = await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${ARQ}'`)}&fields=files(id,modifiedTime)`);
    const j = await r.json(); return (j.files || [])[0] || null;
  }
  async function baixar(id) { const r = await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`); return r.json(); }
  async function enviar() {
    const pacote = { app: 'Marcodom GYM', versao: window.APP_VERSAO, atualizadoEm: new Date().toISOString(), dados: capturar() };
    let arq = await arquivoRemoto();
    if (!arq) {
      const r = await api('https://www.googleapis.com/drive/v3/files', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: ARQ, parents: ['appDataFolder'] }) });
      arq = await r.json();
    }
    await api(`https://www.googleapis.com/upload/drive/v3/files/${arq.id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pacote) });
    salvarMeta({ sujo: false, remotoEm: pacote.atualizadoEm, ultimaSync: Date.now() });
  }

  async function entrarGoogle() {
    if (!CLIENT_ID) { mostrarAjudaConfig(); return false; }
    if (!navigator.onLine) { toast('Sem internet para entrar com Google.', 'erro'); return false; }
    try {
      await pedirToken('select_account');
      const u = await (await api('https://www.googleapis.com/oauth2/v3/userinfo')).json();
      const id = 'g_' + u.sub;
      const perfil = { id, tipo: 'google', nome: u.given_name || u.name || 'Atleta', email: u.email, foto: u.picture };
      let lista = perfis().filter(p => p.id !== id);
      const atual = ativo();
      // 1º login neste aparelho: os dados do perfil local passam a ser desta conta
      if (atual.tipo === 'local' && !ls.get('mgym_snap_' + id)) {
        lista = lista.filter(p => p.id !== atual.id);
        lista.push(perfil); ls.set('mgym_perfis', lista);
        localStorage.setItem('mgym_perfil_ativo', id);
      } else if (atual.id !== id) {
        lista.push(perfil); ls.set('mgym_perfis', lista);
        ls.set('mgym_snap_' + atual.id, capturar());
        restaurar(ls.get('mgym_snap_' + id) || {}); localStorage.removeItem('mgym_snap_' + id);
        localStorage.setItem('mgym_perfil_ativo', id);
      } else { lista.push(perfil); ls.set('mgym_perfis', lista); }
      if (!localStorage.getItem('gym_nome')) origSet.call(localStorage, 'gym_nome', perfil.nome);
      try { nomeUsuario = localStorage.getItem('gym_nome') || perfil.nome; atualizarDisplayNome(); } catch (e) {}
      await sincronizar({ login: true });
      toast('✔ Conectado como ' + perfil.email, 'ok');
      renderConta(); renderBoot();
      oferecerTurbo();
      return true;
    } catch (e) { toast('Login Google: ' + e.message, 'erro', 5000); return false; }
  }
  async function sair() {
    const p = ativo();
    if (!(await confirmar('Sair da conta ' + (p.email || '') + '?\nOs dados continuam salvos no seu Google Drive e neste aparelho.', { titulo: 'SAIR', sim: 'SAIR' }))) return;
    if (meta().sujo && tokenValido()) { try { await enviar(); } catch (e) {} }
    try { if (est.token && window.google) google.accounts.oauth2.revoke(est.token, () => {}); } catch (e) {}
    est.token = null;
    ls.set('mgym_snap_' + p.id, capturar());
    limpar(); localStorage.removeItem('mgym_perfil_ativo');
    location.reload();
  }

  async function sincronizar(op = {}) {
    const p = ativo(); if (!p || p.tipo !== 'google' || est.enviando) return;
    if (!tokenValido()) {
      if (op.silencioso) { est.status = 'pendente'; renderConta(); return; }
      try { await pedirToken('', p.email); } catch (e) { toast('Sincronização: ' + e.message, 'aviso'); return; }
    }
    est.enviando = true; est.status = 'sincronizando'; renderConta();
    try {
      const arq = await arquivoRemoto();
      const m = meta();
      if (!arq) await enviar();
      else {
        const remoto = await baixar(arq.id);
        const remotoNovo = remoto.atualizadoEm && remoto.atualizadoEm !== m.remotoEm;
        if (!remotoNovo && m.sujo) await enviar();
        else if (remotoNovo && (!m.sujo || !temDados())) { aplicarRemoto(remoto); return; }
        else if (remotoNovo && m.sujo) {
          const quando = new Date(remoto.atualizadoEm).toLocaleString('pt-BR');
          const nuvem = await confirmar(`Seus dados mudaram em outro aparelho (${quando}) e também aqui.\nQual versão manter?`, { titulo: 'SINCRONIZAR', sim: '☁️ NUVEM', nao: '📱 ESTE APARELHO' });
          if (nuvem) { aplicarRemoto(remoto); return; } else await enviar();
        }
      }
      est.status = 'ok';
      if (!op.silencioso && !op.login) toast('☁️ Dados sincronizados', 'ok', 1800);
    } catch (e) { est.status = 'erro'; if (!op.silencioso) toast('Sincronização: ' + e.message, 'erro'); }
    finally { est.enviando = false; renderConta(); }
  }
  function aplicarRemoto(remoto) {
    restaurar(remoto.dados || {});
    salvarMeta({ sujo: false, remotoEm: remoto.atualizadoEm, ultimaSync: Date.now() });
    toast('☁️ Dados da nuvem carregados. Recarregando...', 'ok');
    setTimeout(() => location.reload(), 700);
  }
  // envia alterações pendentes ao sair do app
  document.addEventListener('visibilitychange', () => { if (document.hidden && meta().sujo && tokenValido()) sincronizar({ silencioso: true }); });

  function oferecerTurbo() {
    if (window.IA && IA.cfg.puterAtivo) return;
    setTimeout(() => toast('⚡ Ative a IA Turbo para fotos e conversas mais rápidas (conta Puter grátis).', 'info', 9000, { rotulo: 'ATIVAR', fn: () => iaConectarTurbo() }), 1500);
  }
  function mostrarAjudaConfig() {
    confirmar('O login com Google ainda não foi ativado neste app.\n\nO administrador precisa colar o "ID do cliente OAuth" no arquivo config.js (passo a passo no README).\n\nEnquanto isso, você pode usar perfis locais normalmente.', { titulo: 'LOGIN GOOGLE', sim: 'ENTENDI', nao: 'FECHAR' });
  }

  // ── INTERFACE ──────────────────────────────────────────────────────
  const G_SVG = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  function avatarHtml(p, tam) {
    return p && p.foto ? `<img src="${p.foto}" alt="" width="${tam}" height="${tam}" referrerpolicy="no-referrer" style="border-radius:50%">` : `<span class="conta-ini" style="width:${tam}px;height:${tam}px">${String((p && p.nome) || '?').charAt(0).toUpperCase()}</span>`;
  }
  function renderBoot() {
    let box = document.getElementById('boot-conta');
    if (!box) {
      const ref = document.getElementById('btn-iniciar-boot'); if (!ref) return;
      box = document.createElement('div'); box.id = 'boot-conta';
      ref.parentNode.insertBefore(box, ref);
    }
    const p = ativo();
    const outros = perfis().filter(x => x.id !== p.id);
    box.innerHTML = p.tipo === 'google'
      ? `<div class="boot-user">${avatarHtml(p, 34)}<div><b>${esc(p.nome)}</b><small>${esc(p.email || '')} · ☁️ sincronizado</small></div></div>`
      : `<button class="btn-google" onclick="Conta.entrar()">${G_SVG}<span>ENTRAR COM GOOGLE</span></button>
         <div class="boot-ou">${CLIENT_ID ? 'seus treinos salvos na sua conta, em qualquer aparelho' : 'ou continue sem conta'}</div>`;
    if (outros.length) box.innerHTML += `<div class="boot-perfis">${outros.map(o => `<button onclick="Conta.trocar('${o.id}')">${avatarHtml(o, 22)} ${esc(o.nome)}</button>`).join('')}</div>`;
    const nomeBox = document.getElementById('boot-nome-container');
    if (nomeBox) nomeBox.style.display = p.tipo === 'google' && localStorage.getItem('gym_nome') ? 'none' : '';
  }
  function renderConta() {
    const box = document.getElementById('conta-cfg'); if (!box) return;
    const p = ativo(), m = meta();
    const st = { sincronizando: '🔄 Sincronizando...', ok: '✔ Sincronizado', erro: '⚠ Erro ao sincronizar', pendente: '⏳ Alterações pendentes — toque em sincronizar' }[est.status] || (m.ultimaSync ? '✔ Última sincronização: ' + new Date(m.ultimaSync).toLocaleString('pt-BR') : '');
    box.innerHTML = `
      <div class="conta-card">${avatarHtml(p, 44)}<div><b>${esc(p.nome)}</b><small>${p.tipo === 'google' ? esc(p.email) + '<br>' + st : 'Perfil local (somente neste aparelho)'}</small></div></div>
      ${p.tipo === 'google'
        ? `<div style="display:flex;gap:8px"><button class="btn-sec green" style="flex:1;font-size:12px;padding:10px 4px" onclick="Conta.sincronizar()">☁️ SINCRONIZAR</button><button class="btn-sec pink" style="flex:1;font-size:12px;padding:10px 4px" onclick="Conta.sair()">SAIR</button></div>`
        : `<button class="btn-google" onclick="Conta.entrar()">${G_SVG}<span>ENTRAR COM GOOGLE</span></button><div class="cfg-hint-line">// Com a conta Google seus treinos ficam salvos no seu Google Drive e aparecem em qualquer aparelho.${CLIENT_ID ? '' : ' (Login ainda não ativado pelo administrador — veja config.js)'}</div>`}
      <div class="cfg-label">PERFIS NESTE APARELHO</div>
      ${perfis().map(o => `<div class="perfil-linha ${o.id === p.id ? 'ativo' : ''}">${avatarHtml(o, 26)}<span>${esc(o.nome)}<small>${o.tipo === 'google' ? esc(o.email || '') : 'local'}</small></span>${o.id === p.id ? '<em>EM USO</em>' : `<button onclick="Conta.trocar('${o.id}')">USAR</button><button class="x" onclick="Conta.remover('${o.id}')">✕</button>`}</div>`).join('')}
      <div style="display:flex;gap:8px;margin-top:6px"><input class="nutri-input" id="conta-novo-nome" placeholder="Nome do novo perfil" maxlength="16" style="flex:1;text-align:left"><button class="btn-mini" style="flex:0 0 auto;padding:0 14px" onclick="Conta.novo(document.getElementById('conta-novo-nome').value)">＋ CRIAR</button></div>
      <div class="cfg-hint-line">// Cada pessoa tem sua rotina, cargas, agenda e dieta separadas. Ideal para dividir o celular ou usar com alunos.</div>
      <div class="cfg-hint-line"><a href="privacidade.html" target="_blank" style="color:var(--cyan)">Política de privacidade e termos de uso</a></div>`;
  }

  window.Conta = {
    entrar: entrarGoogle, sair, sincronizar: () => sincronizar(), trocar: trocarPerfil, novo: novoPerfilLocal, remover: removerPerfil,
    ativo, perfis, renderConta, renderBoot, configurado: !!CLIENT_ID,
    // chamado no toque em "INICIAR": renova o acesso ao Drive aproveitando o gesto do usuário
    aoIniciar() { const p = ativo(); if (p.tipo === 'google' && CLIENT_ID && navigator.onLine && !tokenValido()) pedirToken('', p.email).then(() => sincronizar({ silencioso: true })).catch(() => { est.status = 'pendente'; }); }
  };
  ativo();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { renderBoot(); renderConta(); }); else { renderBoot(); renderConta(); }
})();

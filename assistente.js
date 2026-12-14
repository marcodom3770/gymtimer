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
    { id: 'energia', nome: 'Orbe de energia', emoji: '🔮' },
    { id: 'halter', nome: 'Halterzinho', emoji: '🏋️' },
    { id: 'gato', nome: 'Gatinho', emoji: '🐱' },
    { id: 'alien', nome: 'Alien', emoji: '👽' },
    { id: 'coracao', nome: 'Coração', emoji: '❤️' },
    { id: 'olho', nome: 'Olho cibernético', emoji: '👁️' },
    { id: 'fantasma', nome: 'Fantasminha', emoji: '👻' }
  ];

  const st = { escolha: null, contagem: null, ultimaFoiVoz: false, falando: false, amp: 0, ampAlvo: 0, aberto: false, ouvindo: false, historico: [], eventos: [], ultimaSugestao: 0, sugeridos: new Set(), telaDesde: Date.now(), tela: '', cliquesTela: 0, trocas: [] };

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
    } else if (tipo === 'halter') {
      // mascote: haltere com rosto e braços que flexionam
      const bob = Math.sin(t * 2.4) * S * 0.02, y = cy + bob;
      const flex = 0.5 + 0.5 * Math.sin(t * 3) + amp * 0.5;
      ctx.strokeStyle = `rgb(${c1})`; ctx.lineWidth = S * 0.035; ctx.lineCap = 'round';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * R * 0.35, y + R * 0.05); ctx.lineTo(cx + s * R * 0.62, y + R * 0.38); ctx.lineTo(cx + s * R * (0.62 - 0.1 * flex), y + R * (0.38 - 0.45 * flex)); ctx.stroke(); });
      ctx.fillStyle = `rgb(${c2})`;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(cx + s * R * (0.6 - 0.1 * flex), y + R * (0.36 - 0.45 * flex), R * 0.09, 0, 6.283); ctx.fill(); });
      ctx.shadowColor = `rgba(${c1},.7)`; ctx.shadowBlur = S * 0.08;
      const g = ctx.createLinearGradient(0, y - R * .6, 0, y + R * .6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, `rgb(${c1})`);
      ctx.fillStyle = g;
      [-1, 1].forEach(s => { ctx.fillRect(cx + s * R * 0.62 - (s > 0 ? 0 : R * 0.26), y - R * 0.55, R * 0.26, R * 1.1); });
      ctx.fillRect(cx - R * 0.42, y - R * 0.38, R * 0.84, R * 0.76);
      ctx.shadowBlur = 0;
      const piscar = (t % 3.3) < 0.12 ? 0.15 : 1;
      ctx.fillStyle = '#111827';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.17 + olhando * R * 0.04, y - R * 0.08, R * 0.06, R * 0.09 * piscar, 0, 0, 6.283); ctx.fill(); });
      ctx.beginPath(); ctx.ellipse(cx, y + R * 0.17, R * (0.1 + amp * 0.05), R * (0.03 + amp * 0.1), 0, 0, Math.PI); ctx.fill();
    } else if (tipo === 'gato') {
      const bob = Math.sin(t * 1.8) * S * 0.015, y = cy + bob + S * 0.03;
      ctx.shadowColor = `rgba(${c1},.7)`; ctx.shadowBlur = S * 0.1;
      ctx.fillStyle = `rgb(${c1})`;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * R * 0.75, y - R * 0.2); ctx.lineTo(cx + s * R * 0.62, y - R * (0.95 + (s > 0 ? Math.max(0, Math.sin(t * 5)) * 0.08 : 0))); ctx.lineTo(cx + s * R * 0.2, y - R * 0.6); ctx.fill(); });
      ctx.beginPath(); ctx.ellipse(cx, y, R * 0.8, R * 0.66, 0, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      const piscar = (t % 4) < 0.14 ? 0.12 : 1;
      ctx.fillStyle = '#0f172a';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.3 + olhando * R * 0.04, y - R * 0.08, R * 0.1, R * 0.16 * piscar, 0, 0, 6.283); ctx.fill(); });
      ctx.fillStyle = `rgb(${c2})`; ctx.beginPath(); ctx.moveTo(cx - R * 0.07, y + R * 0.12); ctx.lineTo(cx + R * 0.07, y + R * 0.12); ctx.lineTo(cx, y + R * 0.2); ctx.fill();
      ctx.strokeStyle = '#0f172a'; ctx.lineWidth = S * 0.012;
      ctx.beginPath(); ctx.ellipse(cx, y + R * (0.27 + amp * 0.05), R * (0.08 + amp * 0.05), R * (0.02 + amp * 0.1), 0, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = 'rgba(15,23,42,.6)';
      [-1, 1].forEach(s => [0, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(cx + s * R * 0.25, y + R * (0.18 + k * 0.08)); ctx.lineTo(cx + s * R * 0.7, y + R * (0.1 + k * 0.16)); ctx.stroke(); }));
    } else if (tipo === 'alien') {
      const bob = Math.sin(t * 1.5) * S * 0.02, y = cy + bob;
      ctx.strokeStyle = `rgb(${c1})`; ctx.lineWidth = S * 0.02;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(cx + s * R * 0.25, y - R * 0.55); ctx.quadraticCurveTo(cx + s * R * 0.45, y - R * 0.95, cx + s * R * (0.5 + Math.sin(t * 3 + s) * 0.06), y - R * 1.0); ctx.stroke();
        ctx.fillStyle = `rgb(${c2})`; ctx.beginPath(); ctx.arc(cx + s * R * (0.5 + Math.sin(t * 3 + s) * 0.06), y - R * 1.0, R * 0.08, 0, 6.283); ctx.fill(); });
      ctx.shadowColor = `rgba(${c1},.8)`; ctx.shadowBlur = S * 0.12; ctx.fillStyle = `rgb(${c1})`;
      ctx.beginPath(); ctx.moveTo(cx, y + R * 0.75); ctx.bezierCurveTo(cx - R * 0.95, y + R * 0.3, cx - R * 0.85, y - R * 0.75, cx, y - R * 0.7); ctx.bezierCurveTo(cx + R * 0.85, y - R * 0.75, cx + R * 0.95, y + R * 0.3, cx, y + R * 0.75); ctx.fill(); ctx.shadowBlur = 0;
      const piscar = (t % 5) < 0.14 ? 0.12 : 1;
      ctx.fillStyle = '#05070d';
      [-1, 1].forEach(s => { ctx.save(); ctx.translate(cx + s * R * 0.33 + olhando * R * 0.04, y - R * 0.05); ctx.rotate(s * 0.5); ctx.beginPath(); ctx.ellipse(0, 0, R * 0.24, R * 0.13 * piscar, 0, 0, 6.283); ctx.fill(); ctx.restore(); });
      ctx.beginPath(); ctx.ellipse(cx, y + R * 0.38, R * (0.06 + amp * 0.04), R * (0.015 + amp * 0.07), 0, 0, 6.283); ctx.fill();
    } else if (tipo === 'coracao') {
      const pulso = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(t * 6.2)), 8) + amp * 0.12;
      ctx.save(); ctx.translate(cx, cy + S * 0.04); ctx.scale(pulso, pulso);
      ctx.shadowColor = `rgba(${c2},.8)`; ctx.shadowBlur = S * 0.14;
      const g = ctx.createRadialGradient(-R * .2, -R * .3, R * .1, 0, 0, R); g.addColorStop(0, '#fff'); g.addColorStop(.35, `rgb(${c2})`); g.addColorStop(1, `rgb(${c1})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, R * 0.7);
      ctx.bezierCurveTo(-R * 1.1, -R * 0.05, -R * 0.55, -R * 0.95, 0, -R * 0.35); ctx.bezierCurveTo(R * 0.55, -R * 0.95, R * 1.1, -R * 0.05, 0, R * 0.7); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = S * 0.018; ctx.beginPath();
      for (let i = 0; i <= 40; i++) { const x = cx - R * 0.6 + i / 40 * R * 1.2, f = (i / 40 + t * 0.8) % 1; const yv = f > .45 && f < .5 ? -R * 0.35 * (1 + amp) : f >= .5 && f < .55 ? R * 0.2 : 0; i ? ctx.lineTo(x, cy + S * 0.02 + yv) : ctx.moveTo(x, cy + S * 0.02 + yv); }
      ctx.stroke();
    } else if (tipo === 'olho') {
      ctx.strokeStyle = `rgba(${c1},.6)`; ctx.lineWidth = S * 0.02;
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + t * 0.4; ctx.beginPath(); ctx.arc(cx, cy, R * 0.95, a, a + 0.3); ctx.stroke(); }
      const piscar = (t % 4.5) < 0.16 ? 0.1 : 1;
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.8, R * 0.5 * piscar, 0, 0, 6.283); ctx.clip();
      ctx.fillStyle = '#e8f1ff'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      const ox = cx + Math.sin(t * 0.8) * R * 0.25, oy = cy + Math.cos(t * 1.1) * R * 0.08;
      const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, R * 0.38); g.addColorStop(0, `rgb(${c2})`); g.addColorStop(1, `rgb(${c1})`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ox, oy, R * 0.36, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(ox, oy, R * (0.13 + amp * 0.1), 0, 6.283); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox - R * 0.1, oy - R * 0.1, R * 0.05, 0, 6.283); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = `rgb(${c1})`; ctx.lineWidth = S * 0.025; ctx.beginPath(); ctx.ellipse(cx, cy, R * 0.8, R * 0.5 * piscar, 0, 0, 6.283); ctx.stroke();
    } else if (tipo === 'fantasma') {
      const bob = Math.sin(t * 1.7) * S * 0.035, y = cy + bob;
      ctx.shadowColor = `rgba(${c1},.8)`; ctx.shadowBlur = S * 0.14;
      ctx.fillStyle = 'rgba(255,255,255,.95)';
      ctx.beginPath(); ctx.moveTo(cx - R * 0.65, y + R * 0.6); ctx.lineTo(cx - R * 0.65, y - R * 0.1);
      ctx.arc(cx, y - R * 0.1, R * 0.65, Math.PI, 0);
      ctx.lineTo(cx + R * 0.65, y + R * 0.6);
      for (let i = 0; i < 4; i++) { const x0 = cx + R * 0.65 - (i + 1) * R * 0.325; ctx.quadraticCurveTo(x0 + R * 0.16, y + R * (0.85 + Math.sin(t * 4 + i) * 0.1), x0, y + R * 0.6); }
      ctx.fill(); ctx.shadowBlur = 0;
      const piscar = (t % 3.8) < 0.14 ? 0.12 : 1;
      ctx.fillStyle = `rgb(${c1})`;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(cx + s * R * 0.24 + olhando * R * 0.05, y - R * 0.12, R * 0.09, R * 0.13 * piscar, 0, 0, 6.283); ctx.fill(); });
      ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.ellipse(cx, y + R * 0.18, R * (0.07 + amp * 0.05), R * (0.05 + amp * 0.11), 0, 0, 6.283); ctx.fill();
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
    // Toque = abre o painel · Segurar = grava sua voz e executa (sem abrir o painel)
    let lpT = 0, segurou = false;
    const iniciaToque = e => {
      segurou = false;
      clearTimeout(lpT);
      lpT = setTimeout(() => { segurou = true; ouvir({ rapido: true, segurando: true }); }, 380);
    };
    const fimToque = () => {
      clearTimeout(lpT);
      if (segurou) setTimeout(() => { if (st.ouvindo) pararOuvir(); }, 250);
    };
    fab.addEventListener('pointerdown', iniciaToque);
    fab.addEventListener('pointerup', fimToque);
    fab.addEventListener('pointerleave', fimToque);
    fab.addEventListener('pointercancel', fimToque);
    fab.addEventListener('contextmenu', e => e.preventDefault());
    fab.onclick = e => { if (segurou) { e.preventDefault(); segurou = false; return; } st.aberto ? fechar() : abrir(); };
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
    if (tela === 'screen-evolucao') return [['📈 Volume da semana', 'rolar para cima'], ['🧰 Ferramentas', 'calculadora de anilhas'], ['🏠 Início', 'tela inicial']];
    if (tela === 'screen-ferramentas') return [['🏋️ Anilhas', 'clicar anilhas'], ['💯 1RM', 'clicar 1rm'], ['🔥 Aquecer', 'clicar aquecer']];
    if (tela === 'screen-timer') return [['▶ Começar', 'comecar'], ['🔄 Aparelho ocupado', 'aparelho ocupado'], ['🎬 Como faz?', 'como faz'], ['⏭ Pular descanso', 'pular descanso'], ['+15s', 'mais 15 segundos']];
    if (tela === 'screen-timer-OLD') return [['🎬 Como faz este exercício?', 'como faz'], ['⏭ Pular descanso', 'pular descanso'], ['+15s', 'mais 15 segundos'], ['⏸ Pausar', 'pausar']];
    if (tela === 'screen-pt-treino') return [['🎬 Como faz?', 'como faz'], ['✔ Série feita', () => ptSerieFeita()], ['⏭ Próximo', () => ptProximoExercicio()]];
    if (tela === 'screen-personal') return [['📷 Usar fotos dos equipamentos', 'fotos equipamentos'], ['🤖 Criar meu treino', () => gerarTreinoIA()], ['❓ Qual divisão escolher?', 'qual divisao de treino escolher para mim?']];
    if (tela === 'screen-nutri') return [['🍱 Montar marmitas', 'marmitas'], ['📸 Foto do prato', 'analisar prato'], ['📒 Meu diário', 'diario']];
    if (tela === 'screen-dieta') return [['🍱 Marmitas', 'marmitas'], ['📸 Macros do prato', 'analisar prato'], ['💧 Bebi água', 'bebi agua']];
    return [['▶ Treino de hoje', 'iniciar treino de hoje'], ['📅 Meu resumo do dia', 'resumo do dia'], ['🌦️ Previsão do tempo', 'previsao'], ['💪 Frase do dia', 'frase motivacional'], ['📈 Evolução', 'evolucao'], ['⚡ Treino livre', 'treino livre'], ['🍱 Marmitas', 'marmitas'], ['🤖 Criar treino', 'criar treino']];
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
      if (/^(comecar|comeca|iniciar|inicia|vai|bora|play|start|comecar agora|inicia agora|ja)$/.test(t) && !timerRodando) return () => { togglePlayPause(); return 'Começou! Bom treino.'; };
      if (tem('pausa', 'pausar', 'continua', 'continuar', 'iniciar descanso', 'comecar descanso', 'play')) return () => { togglePlayPause(); return timerRodando ? 'Descanso iniciado.' : 'Pausado.'; };
    }
    if (tem('treino de hoje', 'treino do dia', 'iniciar treino', 'comecar treino', 'bora treinar', 'vamos treinar')) return () => CMD('Iniciar treino de hoje') || 'Iniciando o treino de hoje. Foco total!';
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
    if (tem('o que posso falar', 'comandos', 'lista de comandos', 'opcoes')) return () => { listarCategorias(); return ''; };
    if (tem('o que voce faz', 'ajuda', 'o que voce sabe', 'como funciona')) return () =>
      'Posso: ▶ iniciar seu treino · 🎬 mostrar como fazer qualquer exercício (com vídeo) · 🤖 criar treino até por fotos dos seus equipamentos · 🍱 montar marmitas pelo seu orçamento e o que tem em casa · 📸 calcular macros pela foto do prato · 💧 registrar água · 🎨 trocar o tema · e responder dúvidas de treino e nutrição. É só pedir!';
    if (/^(oi|ola|e ai|eae|bom dia|boa tarde|boa noite|hey|opa)\b/.test(t) && t.length < 20) return () => `Oi, ${primeiroNome()}! Como posso ajudar?`;
    if (/^(obrigad|valeu|vlw|show|top|beleza)/.test(t)) return () => 'Tamo junto! 💪 Se precisar, é só chamar.';
    return null;
  }

  // ══════════════════════════════════════════════════════════════════
  //  COMANDOS AVANÇADOS (v4.1): escolhas numeradas, rádio por voz,
  //  contagens regressivas, catálogo com busca aproximada
  // ══════════════════════════════════════════════════════════════════
  const NUMEROS = { um: 1, uma: 1, primeiro: 1, primeira: 1, dois: 2, duas: 2, segundo: 2, segunda: 2, tres: 3, terceiro: 3, terceira: 3, quatro: 4, quarto: 4, quarta: 4,
    cinco: 5, quinto: 5, quinta: 5, seis: 6, sexto: 6, sexta: 6, sete: 7, setimo: 7, setima: 7, oito: 8, oitavo: 8, oitava: 8, nove: 9, nono: 9, nona: 9, dez: 10, decimo: 10, decima: 10,
    onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, noventa: 90, cem: 100 };
  // "3", "opção três", "a segunda", "número 12" → 3 / 2 / 12
  function lerNumero(t) {
    t = nrm(t).replace(/\b(opcao|numero|n|a|o|e|de|da|do|quero|escolho|toca|tocar|coloca|radio|estacao|item)\b/g, ' ').trim();
    const d = t.match(/\b(\d{1,3})\b/); if (d) return parseInt(d[1]);
    let soma = 0, achou = false;
    t.split(/\s+/).forEach(p => { if (NUMEROS[p] != null) { soma += NUMEROS[p]; achou = true; } });
    return achou ? soma : null;
  }
  // segundos em frases como "em 10 segundos", "daqui a meio minuto", "1 minuto e meio"
  function lerSegundos(t) {
    t = nrm(t);
    if (/meio minuto/.test(t)) return 30;
    const m = t.match(/(\d+|[a-z]+)\s*(segundo|seg|s\b|minuto|min)/);
    if (!m) return null;
    let n = /^\d+$/.test(m[1]) ? parseInt(m[1]) : NUMEROS[m[1]];
    if (n == null) return null;
    if (/^min/.test(m[2])) n *= 60;
    if (/e meio/.test(t) && /^min/.test(m[2])) n += 30;
    return n;
  }

  // ── Semelhança entre textos (para entender nomes "mais ou menos") ──
  const PARADAS = new Set(['a', 'o', 'as', 'os', 'de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'um', 'uma', 'pra', 'para', 'por', 'me', 'meu', 'minha', 'quero', 'queria', 'abre', 'abrir', 'abra', 'vai', 'ir', 'mostra', 'mostrar', 'ver', 'coloca', 'colocar', 'liga', 'ligar', 'tela', 'opcao', 'por', 'favor', 'agora', 'o', 'que', 'eu', 'voce', 'pode', 'ai', 'la', 'aqui']);
  const tokens = s => nrm(s).split(' ').filter(w => w.length > 1 && !PARADAS.has(w));
  function bigramas(s) { const x = ' ' + nrm(s) + ' '; const out = []; for (let i = 0; i < x.length - 1; i++) out.push(x.slice(i, i + 2)); return out; }
  function dice(a, b) {
    const A = bigramas(a), B = bigramas(b); if (!A.length || !B.length) return 0;
    const m = new Map(); A.forEach(g => m.set(g, (m.get(g) || 0) + 1));
    let inter = 0; B.forEach(g => { const c = m.get(g); if (c) { inter++; m.set(g, c - 1); } });
    return 2 * inter / (A.length + B.length);
  }
  function parecido(entrada, frase) {
    const te = tokens(entrada), tf = tokens(frase);
    if (!tf.length || !te.length) return 0;
    let hits = 0;
    tf.forEach(w => { if (te.some(x => x === w || (x.length > 3 && w.length > 3 && (x.startsWith(w.slice(0, 4)) || w.startsWith(x.slice(0, 4)))) || (w.length > 4 && dice(x, w) > .72))) hits++; });
    const cobertura = hits / tf.length, precisao = hits / te.length;
    return Math.max(dice(te.join(' '), tf.join(' ')) * .9, cobertura * .7 + precisao * .3);
  }

  // ── Escolha pendente (opções numeradas) ────────────────────────────
  function oferecerOpcoes(pergunta, opcoes, op = {}) {
    // opcoes: [{ rot, fn, extra }]
    st.escolha = { opcoes, expira: Date.now() + 120000 };
    const lista = opcoes.map((o, i) => `<li><b>${i + 1}</b> ${typeof esc === 'function' ? esc(o.rot) : o.rot}${o.extra ? ' <small>' + o.extra + '</small>' : ''}</li>`).join('');
    const html = `${pergunta}<ol class="as-opcoes">${lista}</ol><small class="as-prov">Diga ou digite o número · "cancelar" para sair</small>`;
    const box = document.getElementById('assist-msgs');
    if (box) { const d = document.createElement('div'); d.className = 'as-msg ia'; d.innerHTML = html; box.appendChild(d); box.scrollTop = box.scrollHeight;
      d.querySelectorAll('.as-opcoes li').forEach((li, i) => { li.onclick = () => escolher(i + 1); }); }
    if (!st.aberto) mostrarBolha(pergunta + ' ' + opcoes.slice(0, 4).map((o, i) => (i + 1) + ') ' + o.rot).join(' · ') + (opcoes.length > 4 ? ' …' : ''), opcoes.slice(0, 3).map((o, i) => [String(i + 1) + ' ' + o.rot.slice(0, 14), () => escolher(i + 1)]));
    // fala os primeiros itens com números
    const fala = pergunta + ' ' + opcoes.slice(0, op.falarAte || 8).map((o, i) => `${i + 1}: ${o.rot.replace(/[^\wÀ-ú\s&/+-]/g, '')}`).join('. ') + (opcoes.length > (op.falarAte || 8) ? `. E mais ${opcoes.length - (op.falarAte || 8)} opções na tela.` : '.') + ' Qual número?';
    if (cfg.voz && typeof falar === 'function') falar(fala, pergunta);
    chips(opcoes.slice(0, 8).map((o, i) => [`${i + 1} · ${o.rot}`, () => { escolher(i + 1); }]));
    if (st.ultimaFoiVoz) ouvirDepoisDeFalar();
  }
  function escolher(n) {
    const e = st.escolha; if (!e) return false;
    const o = e.opcoes[n - 1];
    if (!o) { dizer(`Não tem a opção ${n}. Escolha de 1 a ${e.opcoes.length}.`); return true; }
    st.escolha = null;
    rodar(() => o.fn());
    return true;
  }
  function tratarEscolha(txt) {
    const e = st.escolha; if (!e) return false;
    if (Date.now() > e.expira) { st.escolha = null; return false; }
    const t = nrm(txt);
    if (/^(cancela|cancelar|nenhum|nenhuma|deixa|esquece|sair|nao)\b/.test(t)) { st.escolha = null; dizer('Ok, cancelado.'); return true; }
    const n = lerNumero(t);
    if (n && t.split(' ').length <= 4) return escolher(n);
    // também aceita parte do nome da opção
    let melhor = -1, nota = 0;
    e.opcoes.forEach((o, i) => { const s = parecido(t, o.rot); if (s > nota) { nota = s; melhor = i; } });
    if (nota >= .55) return escolher(melhor + 1);
    return false;
  }

  // ── Contagem regressiva para executar algo ─────────────────────────
  function contagem(rotulo, segundos, fn) {
    cancelarContagem(true);
    let falta = Math.max(1, Math.min(600, segundos));
    const b = document.getElementById('assist-bolha');
    const desenhar = () => {
      if (!b) return;
      b.innerHTML = `<div class="ab-txt">⏳ ${rotulo} em <b class="ab-cont">${falta}s</b></div>
        <div class="ab-acoes"><button id="ab-agora">▶ AGORA</button><button id="ab-cancelar" class="ab-x">✕ CANCELAR</button></div>`;
      b.querySelector('#ab-agora').onclick = e => { e.stopPropagation(); finalizar(); };
      b.querySelector('#ab-cancelar').onclick = e => { e.stopPropagation(); cancelarContagem(); };
      b.classList.add('vis');
    };
    const finalizar = () => { cancelarContagem(true); esconderBolha(); try { fn(); } catch (e) {} };
    st.contagem = { finalizar, rotulo };
    desenhar(); clearTimeout(_bolhaT);
    if (cfg.voz && typeof falar === 'function') falar(`${rotulo} em ${falta} segundos. Diga "agora" ou "cancelar".`, `${falta} segundos`);
    st.contagem.timer = setInterval(() => {
      falta--;
      const el = b && b.querySelector('.ab-cont'); if (el) el.textContent = falta + 's';
      if (falta <= 3 && falta > 0 && typeof tocarBeepNormal === 'function') tocarBeepNormal(falta);
      if (falta <= 0) finalizar();
    }, 1000);
  }
  function cancelarContagem(silencioso) {
    if (!st.contagem) return false;
    clearInterval(st.contagem.timer); st.contagem = null;
    if (!silencioso) { esconderBolha(); dizer('Contagem cancelada.'); }
    return true;
  }

  // Só inicia o cronômetro quando o usuário pede explicitamente
  function querIniciar(t) {
    return /\b(e )?(ja )?(comeca|comecar|inicia|iniciar|start|play)\b.*\b(agora|ja|segundo|minuto)|\be (ja )?(comeca|comecar|inicia|iniciar)\b|\bja (comeca|inicia|comecando|iniciando)\b|\b(comeca|inicia)(r)? agora\b|\bem \d+ ?(s|seg|segundos?|minutos?)\b|\bdaqui (a )?\w+ (segundos?|minutos?)\b/.test(t);
  }
  function iniciarPedido(t) {
    const segs = lerSegundos(t);
    if (segs) contagem('Iniciando', segs, iniciarCronometro);
    else if (/\b(agora|ja)\b/.test(t)) iniciarCronometro();
    else contagem('Iniciando', 5, iniciarCronometro);
  }

  // ── CONTROLE DA TELA: clicar em qualquer botão, preencher campos, rolar ──
  function visivel(el) {
    if (!el || el.disabled) return false;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) return false;
    return !!(el.offsetParent || cs.position === 'fixed');
  }
  function raizAtual() {
    const modais = [...document.querySelectorAll('.modal-overlay.active')].filter(m => m.id !== 'modal-confirmar' || true);
    return modais[modais.length - 1] || document.querySelector('.screen.active') || document.body;
  }
  function rotuloDe(el) {
    let t = el.getAttribute('aria-label') || el.getAttribute('title') || '';
    if (!t && el.classList.contains('toggle-switch')) { const l = el.closest('.toggle-row'); t = l ? (l.querySelector('.toggle-label') || {}).textContent : ''; }
    if (!t) t = (el.innerText || el.value || '').replace(/\s+/g, ' ').trim();
    if (!t && el.tagName === 'SELECT') { const l = el.previousElementSibling; t = l ? l.textContent : ''; }
    return String(t || '').slice(0, 70);
  }
  const SEL_CLICK = 'button, [role=button], [role=switch], a[href], .chip, .tema-card, .agenda-dia, .copo-item, .radio-item, .muz-item, label.transfer-item, .ev-item, .tp-sub, .as-opcoes li, .hoje-stat';
  function clicaveis() {
    return [...raizAtual().querySelectorAll(SEL_CLICK)]
      .filter(el => visivel(el) && !el.closest('#assist-painel,#assist-bolha,#assist-fab'))
      .map(el => ({ el, txt: rotuloDe(el) })).filter(x => x.txt && x.txt.length > 0);
  }
  function destacarEClicar(el, rot) {
    // fecha o painel para o usuário ver o que está sendo clicado
    if (st.aberto) { fechar(); mostrarBolha('👆 ' + (rot || rotuloDe(el)), [['💬 Continuar', () => abrir()]]); }
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    el.classList.add('as-alvo');
    setTimeout(() => { el.classList.remove('as-alvo'); el.click(); if (el.tagName === 'INPUT' || el.tagName === 'SELECT') el.focus(); }, 450);
  }
  function clicarEm(alvo, auto) {
    const lista = clicaveis();
    if (!lista.length) return 'Não encontrei botões nesta tela.';
    const a = nrm(alvo);
    const notas = lista.map(x => { const tx = nrm(x.txt); let s = parecido(a, x.txt); if (tx === a) s = 1; else if (tx.includes(a) && a.length > 2) s = Math.max(s, .8);
      else { const pal = tx.split(/\s+/), qs = a.split(/\s+/).filter(w => w.length >= 4); if (qs.length && qs.every(q => pal.some(w => w.startsWith(q.slice(0, 4))))) s = Math.max(s, Math.min(.9, s + .25)); } const n = lerNumero(a); if (n && tx === String(n)) s = 1; return Object.assign({ s }, x); }).sort((p, q) => q.s - p.s);
    if (notas[0].s >= (auto ? .8 : .62) && (!notas[1] || notas[0].s - notas[1].s > .06 || notas[0].s === 1)) { destacarEClicar(notas[0].el, notas[0].txt); return ''; }
    if (auto) return null;
    const boas = notas.filter(x => x.s >= .3).slice(0, 7);
    if (boas.length) { oferecerOpcoes(`Qual destes botões?`, boas.map(x => ({ rot: x.txt, fn: () => { destacarEClicar(x.el); return ''; } }))); return ''; }
    return `Não achei "${alvo}" nesta tela. Diga "o que tem nesta tela" para ver as opções.`;
  }
  function listarTela() {
    const lista = clicaveis();
    const vistos = new Set();
    const unicos = lista.filter(x => { const k = nrm(x.txt); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 25);
    if (!unicos.length) return 'Não encontrei botões nesta tela.';
    oferecerOpcoes(`Nesta tela tem ${unicos.length} opções. Qual você quer?`, unicos.map(x => ({ rot: x.txt, fn: () => { destacarEClicar(x.el); return ''; } })), { falarAte: 6 });
    return '';
  }
  function rotuloCampo(el) {
    const partes = [el.getAttribute('aria-label'), el.placeholder, el.id && el.id.replace(/[-_]/g, ' '), el.name];
    if (el.labels && el.labels[0]) partes.push(el.labels[0].innerText);
    const ant = el.closest('label'); if (ant) partes.push(ant.innerText);
    let p = el.previousElementSibling; for (let i = 0; i < 2 && p; i++, p = p.previousElementSibling) partes.push(p.innerText);
    return partes.filter(Boolean).join(' ').slice(0, 120);
  }
  function preencher(valor, campo) {
    const campos = [...raizAtual().querySelectorAll('input:not([type=hidden]):not([type=file]):not([type=range]):not([type=color]), textarea, select')].filter(el => visivel(el) && !el.closest('#assist-painel'));
    if (!campos.length) return 'Não há campos para preencher nesta tela.';
    let el = null;
    if (campo) { const notas = campos.map(c => ({ c, s: parecido(campo, rotuloCampo(c)) })).sort((a, b) => b.s - a.s); if (notas[0].s >= .3) el = notas[0].c; }
    else el = document.activeElement && campos.includes(document.activeElement) ? document.activeElement : (campos.length === 1 ? campos[0] : null);
    if (!el) { oferecerOpcoes('Em qual campo?', campos.slice(0, 10).map(c => ({ rot: rotuloCampo(c).split(' ').slice(0, 5).join(' ') || 'campo', fn: () => preencher(valor, rotuloCampo(c)) }))); return ''; }
    if (el.tagName === 'SELECT') {
      const ops = [...el.options].map(o => ({ o, s: parecido(valor, o.text) })).sort((a, b) => b.s - a.s);
      if (!ops.length || ops[0].s < .3) return `Não encontrei "${valor}" nas opções.`;
      el.value = ops[0].o.value;
    } else el.value = el.type === 'number' ? String(valor).replace(',', '.').replace(/[^\d.]/g, '') : valor;
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    el.classList.add('as-alvo'); setTimeout(() => el.classList.remove('as-alvo'), 900);
    try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    return `✍ Preenchi ${(rotuloCampo(el).split(' ').slice(0, 3).join(' ') || 'o campo').toLowerCase()} com ${el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value}.`;
  }
  function rolar(dir) {
    const raiz = raizAtual();
    const alvo = raiz.querySelector('.config-scroll') || raiz;
    alvo.scrollBy({ top: (dir === 'cima' ? -1 : 1) * window.innerHeight * 0.6, behavior: 'smooth' });
    return '';
  }

  // Inicia o descanso/treino do cronômetro (se ainda não estiver rodando)
  const iniciarCronometro = () => { if (telaAtual() === 'screen-timer' && !timerRodando) togglePlayPause(); };

  // ── RÁDIO POR VOZ ──────────────────────────────────────────────────
  function listaRadios() { try { return RADIO_ESTACOES; } catch (e) { return []; } }
  function tocarRadio(idx) {
    const est = listaRadios()[idx]; if (!est) return 'Essa rádio não existe.';
    try { radioTocar(idx); } catch (e) { return 'Não consegui tocar a rádio.'; }
    return `Tocando ${est.nome.replace(/[^\wÀ-ú\s&/+-]/g, '').trim()}. Diga "próxima rádio" para trocar ou "parar rádio".`;
  }
  function pedirRadio(resto) {
    const radios = listaRadios();
    if (typeof carregarRadiosBrasil === 'function' && !radioBrasilCarregado) carregarRadiosBrasil();
    if (!radios.length) return 'Nenhuma rádio disponível agora.';
    const n = lerNumero(resto);
    if (n && n <= radios.length && tokens(resto).length <= 2) return tocarRadio(n - 1);
    const alvo = nrm(resto);
    if (alvo && alvo.length > 2) {
      const notas = radios.map((r, i) => ({ i, s: Math.max(parecido(alvo, r.nome), parecido(alvo, r.tag || '') * .9) })).sort((a, b) => b.s - a.s);
      if (notas[0].s >= .62 && (!notas[1] || notas[0].s - notas[1].s > .08)) return tocarRadio(notas[0].i);
      const boas = notas.filter(x => x.s >= .3).slice(0, 6);
      if (boas.length) { oferecerOpcoes(`Achei estas rádios parecidas com "${resto}":`, boas.map(x => ({ rot: radios[x.i].nome, extra: radios[x.i].tag, fn: () => tocarRadio(x.i) }))); return ''; }
    }
    oferecerOpcoes(`Tenho ${radios.length} rádios. Qual você quer ouvir?`, radios.map((r, i) => ({ rot: r.nome, extra: r.tag, fn: () => tocarRadio(i) })), { falarAte: 10 });
    return '';
  }

  // ── CATÁLOGO DE COMANDOS (entende nomes aproximados) ───────────────
  const DIAS = { segunda: 'segunda', terca: 'terca', quarta: 'quarta', quinta: 'quinta', sexta: 'sexta', sabado: 'sabado', domingo: 'domingo' };
  const SECOES = [['tema', 'sec-aparencia'], ['tempos', 'sec-tempos'], ['metas', 'sec-metas'], ['alertas', 'sec-alertas'], ['saude', 'sec-saude'], ['sistema', 'sec-sistema'], ['backup', 'sec-dados'], ['dados', 'sec-dados'], ['assistente', 'sec-ia']];
  const abrirSecao = id => { irParaConfig(); setTimeout(() => scrollToCfg(id), 120); };
  const CATALOGO = [
    // TREINO
    { g: 'Treino', rot: 'Iniciar treino de hoje', frases: ['iniciar treino de hoje', 'treino do dia', 'bora treinar', 'comecar treino', 'vamos treinar'], fn: () => { iniciarTreinoDeHoje(); return telaAtual() === 'screen-timer' ? 'Treino aberto. Quando estiver pronto, toque em ▶ ou diga "começar".' : ''; } },
    { g: 'Treino', rot: 'Treino livre de musculação', frases: ['treino livre musculacao', 'musculacao livre', 'modo musculacao'], fn: () => { selecionarModo('musculacao'); return 'Pronto. Toque em ▶ ou diga "começar" quando quiser.'; } },
    { g: 'Treino', rot: 'Treino livre de cardio', frases: ['treino livre cardio', 'cardio livre', 'modo cardio', 'fazer cardio'], fn: () => { selecionarModo('cardio'); return 'Pronto. Toque em ▶ ou diga "começar" quando quiser.'; } },
    { g: 'Treino', rot: 'Treino livre HIIT', frases: ['treino livre hiit', 'hiit livre', 'modo hiit', 'fazer hiit', 'treino intervalado'], fn: () => { selecionarModo('hiit'); return 'Pronto. Toque em ▶ ou diga "começar" quando quiser.'; } },
    { g: 'Treino', rot: 'Escolher tipo de treino livre', frases: ['treino livre', 'tipo de treino'], fn: () => { oferecerOpcoes('Qual treino livre?', [{ rot: 'Musculação', fn: () => CMD('Treino livre de musculação') }, { rot: 'Cardio', fn: () => CMD('Treino livre de cardio') }, { rot: 'HIIT', fn: () => CMD('Treino livre HIIT') }]); return ''; } },
    { g: 'Treino', rot: 'Rotina semanal', frases: ['rotina semanal', 'minha rotina', 'treinos da semana', 'semana'], fn: () => { abrirSemana(); return 'Abri sua rotina semanal.'; } },
    { g: 'Treino', rot: 'Personal IA (criar treino)', frases: ['personal ia', 'criar treino', 'montar treino', 'novo plano de treino', 'personal trainer'], fn: () => { abrirPersonalIA(); return 'Abri o Personal IA.'; } },
    { g: 'Treino', rot: 'Ver meu plano da IA', frases: ['meu plano', 'ver plano', 'plano da ia', 'plano atual'], fn: () => { if (!localStorage.getItem('pt_plano_v1')) return 'Você ainda não tem um plano da IA. Diga "criar treino".'; abrirPersonalIA(); verPlanoAtual(); return 'Aqui está seu plano.'; } },
    { g: 'Treino', rot: 'Agenda e estatísticas', frases: ['agenda', 'calendario', 'historico de treinos', 'estatisticas', 'meu progresso'], fn: () => { abrirAgenda(); return 'Abri sua agenda.'; } },
    { g: 'Treino', rot: 'Qual é meu próximo treino', frases: ['proximo treino', 'quando treino', 'qual o proximo treino'], fn: () => {
      const ordem = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'], hoje = new Date().getDay();
      for (let k = 0; k < 7; k++) { const d = ordem[(hoje + k) % 7], l = planejamentoSemanal[d] || []; if (l.length) return `${k === 0 ? 'Hoje' : k === 1 ? 'Amanhã' : 'Na ' + NOMES_DIAS_ROTINA[d].toLowerCase()} você tem ${l.length} exercício${l.length > 1 ? 's' : ''}: ${l.slice(0, 4).map(x => x.nome).join(', ')}${l.length > 4 ? ' e mais' : ''}.`; }
      return 'Sua rotina está vazia. Diga "criar treino" que eu monto um plano.'; } },
    { g: 'Treino', rot: 'Finalizar / sair do treino', frases: ['finalizar treino', 'encerrar treino', 'sair do treino', 'terminar treino'], fn: () => { if (telaAtual() === 'screen-timer') voltarDoTimer(); else if (telaAtual() === 'screen-pt-treino') voltarPlanoIA(); return 'Treino encerrado.'; } },
    // NUTRIÇÃO
    { g: 'Nutrição', rot: 'Montar marmitas', frases: ['marmitas', 'montar marmita', 'marmita da semana', 'comida da semana'], fn: () => { Nutri.abrir('marmitas'); return 'Vamos montar suas marmitas.'; } },
    { g: 'Nutrição', rot: 'Macros pela foto do prato', frases: ['foto do prato', 'analisar prato', 'macros', 'calorias do prato', 'quantas calorias'], fn: () => { Nutri.abrir('prato'); setTimeout(() => { const f = document.getElementById('np-foto'); if (f) f.click(); }, 400); return 'Tire uma foto do prato.'; } },
    { g: 'Nutrição', rot: 'Diário alimentar', frases: ['diario alimentar', 'o que comi', 'calorias de hoje', 'meu diario'], fn: () => { Nutri.abrir('diario'); return 'Seu diário de hoje.'; } },
    { g: 'Nutrição', rot: 'Dieta e hidratação (IMC)', frases: ['dieta', 'imc', 'calcular dieta', 'peso ideal'], fn: () => { abrirDieta(); return 'Abri dieta e hidratação.'; } },
    { g: 'Nutrição', rot: 'Registrar 1 copo de água', frases: ['bebi agua', 'bebi um copo', 'registrar agua', 'mais um copo', 'tomei agua'], fn: () => intencaoLocal('bebi agua')() },
    { g: 'Nutrição', rot: 'Quanto de água eu bebi', frases: ['quanto de agua', 'quantos copos', 'minha agua'], fn: () => intencaoLocal('quantos copos')() },
    // MÚSICA
    { g: 'Música', rot: 'Escolher uma rádio', frases: ['radio', 'tocar radio', 'ouvir radio', 'estacoes de radio', 'toca uma radio'], fn: () => pedirRadio('') },
    { g: 'Música', rot: 'Próxima rádio', frases: ['proxima radio', 'trocar radio', 'outra radio'], fn: () => { if (!radioTocando) return pedirRadio(''); radioProxima(); return 'Próxima rádio.'; } },
    { g: 'Música', rot: 'Rádio anterior', frases: ['radio anterior', 'voltar radio'], fn: () => { if (!radioTocando) return pedirRadio(''); radioAnterior(); return 'Rádio anterior.'; } },
    { g: 'Música', rot: 'Parar a rádio', frases: ['parar radio', 'desligar radio', 'para a radio'], fn: () => { radioParar(); return 'Rádio parada.'; } },
    { g: 'Música', rot: 'Tocar / pausar minhas músicas', frases: ['tocar musica', 'pausar musica', 'play musica', 'minhas musicas'], fn: () => { if (!muzPlaylist.length) { muzAbrirPlayer(); return 'Carregue suas músicas no player primeiro.'; } muzPlayPause(); return muzTocando ? 'Tocando suas músicas.' : 'Música pausada.'; } },
    { g: 'Música', rot: 'Próxima música', frases: ['proxima musica', 'pula musica', 'proxima faixa'], fn: () => { if (radioTocando) { radioProxima(); return 'Próxima rádio.'; } muzProxima(); return 'Próxima música.'; } },
    { g: 'Música', rot: 'Música anterior', frases: ['musica anterior', 'voltar musica'], fn: () => { muzAnterior(); return 'Música anterior.'; } },
    { g: 'Música', rot: 'Aumentar volume', frases: ['aumentar volume', 'mais alto', 'aumenta o som', 'volume mais'], fn: () => { if (radioTocando) radioSetVolume(Math.min(100, radioVolume + 15)); else muzSetVolume(Math.min(100, muzVolume + 15)); return 'Volume em ' + (radioTocando ? radioVolume : muzVolume) + '%.'; } },
    { g: 'Música', rot: 'Diminuir volume', frases: ['diminuir volume', 'mais baixo', 'abaixa o som', 'volume menos'], fn: () => { if (radioTocando) radioSetVolume(Math.max(0, radioVolume - 15)); else muzSetVolume(Math.max(0, muzVolume - 15)); return 'Volume em ' + (radioTocando ? radioVolume : muzVolume) + '%.'; } },
    { g: 'Música', rot: 'Abrir o player', frases: ['player', 'abrir player', 'tela de musica', 'equalizador'], fn: () => { muzAbrirPlayer(); return 'Abri o player.'; } },
    // APARÊNCIA E APP
    { g: 'App', rot: 'Trocar tema', frases: ['trocar tema', 'temas', 'mudar tema', 'aparencia'], fn: () => { oferecerOpcoes('Qual tema?', TEMA.PRESETS.map(p => ({ rot: p.nome, extra: p.emoji, fn: () => { temaEscolherPreset(p.id); return 'Tema ' + p.nome + ' aplicado!'; } })), { falarAte: 8 }); return ''; } },
    { g: 'App', rot: 'Tema aleatório', frases: ['tema aleatorio', 'surpreenda', 'outro tema', 'proximo tema'], fn: () => { const p = aleatorio(TEMA.PRESETS); temaEscolherPreset(p.id); return 'Tema ' + p.nome + '!'; } },
    { g: 'App', rot: 'Trocar efeito de fundo', frases: ['efeito de fundo', 'trocar efeito', 'animacao de fundo'], fn: () => { oferecerOpcoes('Qual efeito de fundo?', TEMA.EFEITOS.map(e => ({ rot: e.nome, fn: () => { temaSet('efeito', e.id); return 'Efeito ' + e.nome + ' ativado.'; } }))); return ''; } },
    { g: 'App', rot: 'Trocar aparência do assistente', frases: ['trocar avatar', 'aparencia do assistente', 'mudar assistente', 'virar robo', 'virar nuvem', 'outros bonecos', 'trocar boneco', 'personagem'], fn: () => { oferecerOpcoes('Como você quer que eu fique?', TIPOS.map(x => ({ rot: x.nome, fn: () => { set('tipo', x.id); return 'Pronto, agora sou ' + x.nome.toLowerCase() + '!'; } }))); return ''; } },
    { g: 'App', rot: 'Ajustes', frases: ['ajustes', 'configuracoes', 'config'], fn: () => { oferecerOpcoes('Qual parte dos ajustes?', SECOES.filter((s, i, a) => a.findIndex(x => x[1] === s[1]) === i).map(([n, id]) => ({ rot: n.charAt(0).toUpperCase() + n.slice(1), fn: () => { abrirSecao(id); return ''; } }))); return ''; } },
    { g: 'App', rot: 'Configurar voz', frases: ['configurar voz', 'voz do app', 'velocidade da voz'], fn: () => { irParaVozConfig(); return 'Abri a configuração de voz.'; } },
    { g: 'App', rot: 'Exportar backup', frases: ['exportar backup', 'fazer backup', 'salvar meus dados'], fn: () => { exportarBackup(); return 'Backup exportado para seus downloads.'; } },
    { g: 'App', rot: 'Tela cheia', frases: ['tela cheia', 'fullscreen', 'ampliar tela'], fn: () => { toggleFullscreen(); return ''; } },
    { g: 'App', rot: 'Tela inicial', frases: ['inicio', 'tela inicial', 'home', 'menu principal'], fn: () => { irPara('screen-home'); return ''; } },
    { g: 'App', rot: 'Conectar IA Turbo (fotos)', frases: ['conectar ia', 'ia turbo', 'puter'], fn: () => { iaConectarTurbo(); return 'Abrindo o login da IA Turbo.'; } },
    { g: 'Treino', rot: 'Evolução e recordes', frases: ['evolucao', 'meus recordes', 'minhas cargas', 'progresso das cargas', 'volume semanal'], fn: () => { TreinoPro.abrirEvolucao(); return ''; } },
    { g: 'Treino', rot: 'Check-in de prontidão', frases: ['check in', 'como estou hoje', 'prontidao', 'avaliar meu dia'], fn: () => { TreinoPro.abrirCheckin(); return ''; } },
    { g: 'Treino', rot: 'Aparelho ocupado (trocar exercício)', frases: ['aparelho ocupado', 'trocar exercicio', 'substituir exercicio', 'maquina ocupada'], fn: () => { TreinoPro.ocupado(); return ''; } },
    { g: 'Ferramentas', rot: 'Calculadora de anilhas', frases: ['calculadora de anilhas', 'anilhas', 'montar a barra', 'quantas anilhas'], fn: () => { TreinoPro.abrirFerramentas('anilhas'); return ''; } },
    { g: 'Ferramentas', rot: 'Calcular 1RM (carga máxima)', frases: ['1rm', 'uma repeticao maxima', 'carga maxima', 'calcular maximo'], fn: () => { TreinoPro.abrirFerramentas('1rm'); return ''; } },
    { g: 'Ferramentas', rot: 'Séries de aquecimento', frases: ['aquecimento', 'series de aquecimento', 'como aquecer'], fn: () => { TreinoPro.abrirFerramentas('aquecimento'); return ''; } },
    { g: 'Tela', rot: 'O que tem nesta tela', frases: ['o que tem nesta tela', 'quais botoes', 'ler a tela'], fn: () => listarTela() },
    { g: 'Tela', rot: 'Rolar para baixo', frases: ['rolar para baixo', 'descer a tela'], fn: () => rolar('baixo') },
    { g: 'Tela', rot: 'Rolar para cima', frases: ['rolar para cima', 'subir a tela'], fn: () => rolar('cima') },
    { g: 'Conta', rot: 'Conta e perfis', frases: ['conta', 'minha conta', 'perfis', 'perfil', 'usuarios'], fn: () => { irParaConfig(); setTimeout(() => scrollToCfg('sec-conta'), 250); return ''; } },
    { g: 'Conta', rot: 'Entrar com Google', frases: ['entrar com google', 'login google', 'fazer login', 'logar com google'], fn: () => { Conta.entrar(); return ''; } },
    { g: 'Conta', rot: 'Sincronizar meus dados', frases: ['sincronizar', 'salvar na nuvem', 'atualizar nuvem'], fn: () => { Conta.sincronizar(); return ''; } },
    { g: 'Conta', rot: 'Trocar de perfil', frases: ['trocar perfil', 'outro usuario', 'mudar de usuario', 'perfis'], fn: () => { const ps = Conta.perfis(); oferecerOpcoes('Qual perfil?', ps.map(p => ({ rot: p.nome + (p.email ? ' (' + p.email + ')' : ''), fn: () => { Conta.trocar(p.id); return ''; } }))); return ''; } },
    { g: 'Info', rot: 'Que horas são', frases: ['que horas sao', 'hora agora', 'horas'], fn: () => horaAgora() },
    { g: 'Info', rot: 'Que dia é hoje', frases: ['que dia e hoje', 'data de hoje', 'dia de hoje'], fn: () => dataHoje() },
    { g: 'Info', rot: 'Previsão do tempo', frases: ['previsao do tempo', 'previsao', 'clima', 'vai chover', 'temperatura', 'tempo hoje'], fn: () => { previsao(''); return ''; } },
    { g: 'Info', rot: 'Frase motivacional', frases: ['frase motivacional', 'me motiva', 'frase do dia', 'me inspira', 'motivacao'], fn: () => { dizer('💪 ' + fraseMotivacional()); return ''; } },
    { g: 'Info', rot: 'Meu resumo do dia', frases: ['meu resumo', 'resumo do dia', 'briefing', 'me atualiza', 'como esta meu dia'], fn: () => { resumoDia(); return ''; } },
    { g: 'Info', rot: 'Minha sequência de treinos', frases: ['minha sequencia', 'streak', 'quantos dias seguidos', 'quantos treinos'], fn: () => intencaoLocal('sequencia')() },
    { g: 'Info', rot: 'O que você sabe fazer', frases: ['o que voce faz', 'ajuda', 'comandos', 'o que posso falar', 'opcoes'], fn: () => { listarCategorias(); return ''; } }
  ];
  function CMD(rot) { const c = CATALOGO.find(x => x.rot === rot); return c ? rodar(c.fn) : ''; }
  function listarCategorias() {
    const grupos = [...new Set(CATALOGO.map(c => c.g))];
    oferecerOpcoes('Posso fazer muita coisa! Escolha uma categoria:', grupos.map(g => ({ rot: g, extra: CATALOGO.filter(c => c.g === g).length + ' comandos', fn: () => {
      oferecerOpcoes(`Comandos de ${g}:`, CATALOGO.filter(c => c.g === g).map(c => ({ rot: c.rot, fn: c.fn })), { falarAte: 6 }); return '';
    } })));
  }
  function buscarCatalogo(txt) {
    return CATALOGO.map(c => ({ c, s: Math.max(parecido(txt, c.rot), ...c.frases.map(f => parecido(txt, f))) })).sort((a, b) => b.s - a.s);
  }

  // ── Intenções avançadas (antes das básicas) ────────────────────────
  // ── HORA, DATA, FRASES E PREVISÃO DO TEMPO ─────────────────────────
  function horaAgora() { const d = new Date(); return `Agora são ${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}.`; }
  function dataHoje() { const d = new Date(); return `Hoje é ${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}.`; }

  const FRASES = [
    'Disciplina é escolher o que você quer mais em vez do que você quer agora.',
    'O treino de hoje é o corpo de amanhã.',
    'Não conte os dias. Faça os dias contarem.',
    'A dor que você sente hoje é a força que você sente amanhã.',
    'Ninguém nunca se arrependeu de ter treinado.',
    'Seu único adversário é quem você foi ontem.',
    'Resultado é a soma de pequenos esforços repetidos todo dia.',
    'O corpo alcança o que a mente acredita.',
    'Comece onde você está. Use o que você tem. Faça o que você pode.',
    'Força não vem do que você consegue fazer, vem de superar o que achava impossível.',
    'Um treino difícil não tem nada a ver com sorte. Tem a ver com presença.',
    'Cada repetição te aproxima da sua melhor versão.',
    'A motivação te faz começar. O hábito te faz continuar.',
    'Treine o corpo, forje a mente.',
    'O suor de hoje é o sorriso de amanhã.',
    'Não pare quando estiver cansado. Pare quando tiver terminado.',
    'Grandes resultados exigem grande ambição.',
    'A diferença entre o possível e o impossível está na sua determinação.',
    'Seja mais forte que a sua melhor desculpa.',
    'O progresso é progresso, não importa o tamanho.',
    'Você não precisa ser extremo. Só precisa ser constante.',
    'Foco no processo e o resultado vem.',
    'Cuide do seu corpo. É o único lugar onde você tem que viver.',
    'Treinar não é castigo pelo que você comeu. É celebração do que seu corpo faz.',
    'Levantar é ganhar. Começou, já venceu metade.',
    'A barra não se importa com o seu humor. Puxe mesmo assim.',
    'O melhor projeto em que você pode trabalhar é você mesmo.',
    'Vá devagar se precisar, mas nunca pare.',
    'Hoje você se orgulha do que começou ontem.',
    'Consistência vence intensidade quando a intensidade desiste.',
    'A única série ruim é a que você não fez.',
    'Transpire agora, brilhe depois.',
    'O difícil é o que te faz crescer.',
    'Energia que você não gasta no treino vira peso na mente.',
    'Seu futuro eu está te assistindo agora. Dê orgulho a ele.',
    'Metas se conquistam com ação, não com intenção.',
    'Respeite o descanso tanto quanto o esforço.',
    'Pequeno todo dia é maior que grande de vez em quando.',
    'Você é capaz de mais uma repetição do que acredita.',
    'Comprometa-se e o resto é consequência.',
    'Treino bom é aquele que você fez, não o perfeito que planejou.',
    'Quem sua hoje, sorri no espelho amanhã.',
    'A força de vontade também é um músculo: treine-a.',
    'Levante a carga e levante o seu dia junto.'
  ];
  function fraseMotivacional() {
    let hist = []; try { hist = JSON.parse(localStorage.getItem('gym_frase_hist') || '[]'); } catch (e) {}
    const livres = FRASES.map((_, i) => i).filter(i => !hist.includes(i));
    const pool = livres.length ? livres : FRASES.map((_, i) => i);
    const idx = pool[Math.floor(Math.random() * pool.length)];
    hist.push(idx);
    const lim = Math.min(12, FRASES.length - 1);
    if (hist.length > lim) hist = hist.slice(-lim);
    try { localStorage.setItem('gym_frase_hist', JSON.stringify(hist)); } catch (e) {}
    return FRASES[idx];
  }

  const WCODE = {
    0: ['céu limpo', '☀️'], 1: ['predomínio de sol', '🌤️'], 2: ['parcialmente nublado', '⛅'], 3: ['nublado', '☁️'],
    45: ['névoa', '🌫️'], 48: ['névoa com geada', '🌫️'], 51: ['garoa fraca', '🌦️'], 53: ['garoa', '🌦️'], 55: ['garoa forte', '🌧️'],
    61: ['chuva fraca', '🌦️'], 63: ['chuva', '🌧️'], 65: ['chuva forte', '🌧️'], 66: ['chuva congelante', '🌧️'], 67: ['chuva congelante', '🌧️'],
    71: ['neve fraca', '🌨️'], 73: ['neve', '🌨️'], 75: ['neve forte', '❄️'], 77: ['flocos de neve', '🌨️'],
    80: ['pancadas de chuva', '🌦️'], 81: ['pancadas de chuva', '🌧️'], 82: ['pancadas fortes', '⛈️'],
    85: ['pancadas de neve', '🌨️'], 86: ['pancadas de neve', '❄️'], 95: ['tempestade', '⛈️'], 96: ['tempestade com granizo', '⛈️'], 99: ['tempestade com granizo', '⛈️']
  };
  const descClima = c => WCODE[c] || ['tempo instável', '🌡️'];
  async function obterCoords(cidade) {
    if (cidade) {
      const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(cidade) + '&count=1&language=pt&format=json');
      const j = await r.json();
      if (j.results && j.results[0]) { const g = j.results[0]; return { lat: g.latitude, lon: g.longitude, nome: g.name + (g.admin1 ? ', ' + g.admin1 : '') }; }
      throw new Error('cidade-nao-encontrada');
    }
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('sem-geo'));
      navigator.geolocation.getCurrentPosition(
        p => res({ lat: p.coords.latitude, lon: p.coords.longitude, nome: 'sua região' }),
        () => rej(new Error('sem-permissao')), { timeout: 9000, maximumAge: 600000 });
    });
  }
  async function previsao(cidade) {
    const pensando = addMsg('...', 'ia pensando', '<span class="as-dots"><i></i><i></i><i></i></span> <small>consultando a previsão…</small>');
    try {
      const loc = await obterCoords(cidade);
      const u = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&forecast_days=1`;
      const j = await (await fetch(u)).json();
      pensando.remove();
      const c = j.current, d = j.daily;
      const [desc, em] = descClima(c.weather_code);
      const chuva = d.precipitation_probability_max ? d.precipitation_probability_max[0] : null;
      let txt = `${em} Em ${loc.nome}: ${Math.round(c.temperature_2m)}°C, ${desc} (sensação ${Math.round(c.apparent_temperature)}°C). Umidade ${c.relative_humidity_2m}%, vento ${Math.round(c.wind_speed_10m)} km/h. Máx ${Math.round(d.temperature_2m_max[0])}° / mín ${Math.round(d.temperature_2m_min[0])}°.`;
      if (chuva != null) txt += ` Chance de chuva hoje: ${chuva}%.`;
      const temChuva = (chuva || 0) >= 60 || [61, 63, 65, 80, 81, 82, 95, 96, 99].includes(c.weather_code);
      if (temChuva) txt += ' 💡 Pode chover — se o treino é ao ar livre, tenha um plano B indoor.';
      else if (c.apparent_temperature >= 30) txt += ' 💡 Calor: reforce a hidratação e leve água.';
      else if (c.apparent_temperature <= 12) txt += ' 💡 Frio: aqueça bem antes das cargas pesadas.';
      dizer(txt);
    } catch (e) {
      pensando.remove();
      if (e.message === 'cidade-nao-encontrada') dizer('Não encontrei essa cidade. Tente assim: "previsão em Recife".', { falar: false });
      else dizer('Não consegui ver a previsão agora. Permita a localização no navegador, ou me diga a cidade — por exemplo: "previsão em São Paulo".', { falar: false });
    }
  }
  function resumoDia() {
    const d = new Date(), h = d.getHours();
    const saud = h >= 5 && h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    const chave = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'][d.getDay()];
    const l = (planejamentoSemanal && planejamentoSemanal[chave]) || [];
    let streak = 0; try { streak = agendaCalcularStreak(agendaCarregarHistorico()); } catch (e) {}
    const linhas = [`${saud}, ${primeiroNome()}! ${d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}, ${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}.`];
    linhas.push(l.length ? `📋 Treino de hoje: ${l.length} exercício${l.length > 1 ? 's' : ''} — ${l.slice(0, 3).map(x => x.nome).join(', ')}${l.length > 3 ? '…' : ''}.` : '📋 Hoje não há treino planejado. Que tal um treino livre?');
    if (streak > 0) linhas.push(`🔥 Sequência: ${streak} dia${streak > 1 ? 's' : ''} seguidos. Mantenha o ritmo!`);
    linhas.push('💪 ' + fraseMotivacional());
    dizer(linhas.join('\n'), { chips: [['▶ Treino de hoje', () => CMD('Iniciar treino de hoje')]] });
  }

  function intencaoAvancada(txt) {
    const t = nrm(txt);
    // contagem em andamento: "agora" / "cancelar"
    if (st.contagem) {
      if (/^(agora|ja|vai|bora|inicia|comeca)\b/.test(t)) return () => { st.contagem.finalizar(); return ''; };
      if (/^(cancela|cancelar|para|espera|nao)\b/.test(t)) return () => { cancelarContagem(); return ''; };
    }
    // rádio: "toca a rádio", "rádio 3", "coloca rádio rock"
    let m = t.match(/^(?:(?:toca|tocar|toque|coloca|colocar|bota|liga|ligar|quero ouvir|ouvir|poe|põe)\s+(?:uma\s+|a\s+|na\s+)?)?(?:radio|estacao)\s*(.*)$/);
    if (m && !/^(anterior|proxima|parar|desliga)/.test(m[1])) return () => pedirRadio(m[1] || '');
    // treino livre com tipo + contagem
    m = t.match(/(?:treino )?livre (?:de )?(musculacao|cardio|hiit)|^(?:quero |vamos |bora )?(?:fazer |treinar )?(cardio|hiit|musculacao)$/);
    if (m) { const tipo = m[1] || m[2]; const iniciar = querIniciar(t); return () => { CMD(tipo === 'cardio' ? 'Treino livre de cardio' : tipo === 'hiit' ? 'Treino livre HIIT' : 'Treino livre de musculação'); if (iniciar) setTimeout(() => iniciarPedido(t), 900); return ''; }; }
    // "treino de hoje e já começa" / "treino de hoje em 10 segundos"
    if (/treino (de hoje|do dia)/.test(t) && querIniciar(t)) return () => { CMD('Iniciar treino de hoje'); setTimeout(() => iniciarPedido(t), 900); return ''; };
    // "começar/iniciar em 10 segundos", "daqui a 1 minuto inicia"
    const segs = lerSegundos(t);
    if (segs && /(comec|inici|start|play|descanso|treino|vai)/.test(t) && /(em|daqui|dentro)/.test(t)) return () => {
      if (telaAtual() !== 'screen-timer') { iniciarTreinoDeHoje(); }
      setTimeout(() => contagem('Iniciando', segs, iniciarCronometro), telaAtual() === 'screen-timer' ? 0 : 900); return '';
    };
    // "descanso de 90 segundos" / "descanso de 2 minutos"
    if (segs && /descanso/.test(t) && /(de|para|muda|coloca|ajusta|define)/.test(t)) return () => {
      if (modoPlanejadoAtivo) { tempoRotina = segs; persistirTempos(); atualizarDisplayTempoRotina(); }
      else { tempoPorModo[modoTreino] = segs; persistirTempos(); atualizarDisplayTempoModo(modoTreino); atualizarStatsModo(); }
      if (telaAtual() === 'screen-timer' && !timerRodando) { tempoAtual = segs; resetTimer(true); }
      return `Descanso ajustado para ${fmtSeg(segs)}.`;
    };
    // "meta de 8 séries"
    m = t.match(/(\d+|[a-z]+) series/);
    if (m && /(meta|quero|faz|fazer|coloca)/.test(t)) { const n = /^\d+$/.test(m[1]) ? +m[1] : NUMEROS[m[1]]; if (n) return () => {
      const modo = modoPlanejadoAtivo ? null : modoTreino;
      if (modo) { metaPorModo[modo] = Math.min(30, n); persistirTempos(); atualizarDisplayMetaModo(modo); atualizarStatsModo(); if (telaAtual() === 'screen-timer') { metaSeries = metaPorModo[modo]; setSeries(contador); } }
      else { metaSeries = n; setSeries(contador); }
      return `Meta de ${n} séries definida.`; }; }
    // abrir dia da rotina: "rotina de quarta", "treino de sexta"
    m = t.match(/(?:rotina|treino|exercicios)(?: de| da| do)? (segunda|terca|quarta|quinta|sexta|sabado|domingo)/);
    if (m) return () => { abrirDia(DIAS[m[1]]); return ''; };
    // ajustes por seção
    m = t.match(/(?:ajustes?|configurac\w*|config)(?: de| do| da)? ?(\w+)?/);
    if (m && m[1]) { const sec = SECOES.find(([n]) => m[1].startsWith(n.slice(0, 4))); if (sec) return () => { abrirSecao(sec[1]); return 'Abri ' + sec[0] + '.'; }; }

    // ── controle genérico da tela ──
    if (/^(o que tem (nesta|na|aqui|nessa)( tela)?|quais (sao os )?(botoes|opcoes)( daqui| desta tela)?|ler a tela|le a tela|mostra os botoes|o que eu posso clicar)/.test(t)) return () => listarTela();
    m = t.match(/^(?:clica|clicar|clique|aperta|apertar|aperte|toca em|tocar em|toque em|pressiona|pressione|seleciona|selecionar|selecione|marca|marcar|marque|escolhe|escolher|escolha|ativa|ativar|desativa|desativar|abre o botao|botao)\s+(?:no |na |em |o |a |os |as |botao |opcao |de )*(.+)$/);
    if (m) return () => clicarEm(m[1]);
    m = t.match(/^(?:digita|digite|escreve|escreva|preenche|preencha|coloca|coloque|poe|bota|insere|insira)\s+(.+?)\s+(?:no campo|na caixa|no|na|em)\s+(.+)$/);
    if (m) return () => preencher(m[1], m[2]);
    m = t.match(/^(?:meu |minha )?(peso|altura|idade|kcal|calorias|orcamento|carga|repeticoes|reps|nome do exercicio)\s+(?:e |eh |de |sao |igual a )?([\d.,]+|[a-z].*)$/);
    if (m && telaAtual() !== 'screen-home') return () => preencher(m[2], m[1]);
    m = t.match(/^(?:rola|rolar|role|desce|descer|desca|sobe|subir|suba)(?: a tela)?(?: para| pra)? ?(baixo|cima)?$/);
    if (m) return () => rolar(m[1] || (/^(sobe|subir|suba)/.test(t) ? 'cima' : 'baixo'));
    if (/^(voltar|volta|retornar|retorna|sair daqui|fechar|fecha)$/.test(t)) return () => {
      const modal = [...document.querySelectorAll('.modal-overlay.active')].pop();
      if (modal) { const b = [...modal.querySelectorAll('button')].find(x => /fechar|cancelar|voltar|✕|depois/i.test(rotuloDe(x))); if (b) b.click(); else modal.classList.remove('active'); return ''; }
      const b = document.querySelector('.screen.active .btn-back'); if (b) b.click(); return '';
    };
    // ── registro de carga por voz: "fiz 10 com 40 quilos" ──
    m = t.match(/(?:fiz|registra|registrar|anota|anotar|foram)\s+(\d+)\s*(?:reps?|repeticoes|vezes)?\s*(?:com|de|a)\s*([\d.,]+)\s*(?:kg|quilos?|kilos?)?/) || t.match(/([\d.,]+)\s*(?:kg|quilos?|kilos?)\s*(?:por|x|vezes|com)?\s*(\d+)\s*(?:reps?|repeticoes|vezes)/);
    if (m && window.TreinoPro) { const a = parseFloat(String(m[1]).replace(',', '.')), b = parseFloat(String(m[2]).replace(',', '.')); const reps = /fiz|registra|anota|foram/.test(t) ? a : b, kg = /fiz|registra|anota|foram/.test(t) ? b : a;
      return () => { if (!TreinoPro.registrar(kg, reps)) return ''; if (telaAtual() === 'screen-timer' && !timerRodando && contador < metaSeries) togglePlayPause(); return `Registrado: ${kg} quilos por ${reps} repetições.`; }; }
    // ── ferramentas ──
    m = t.match(/anilhas?(?: para| pra| de)? ([\d.,]+)/) || t.match(/montar (?:a )?barra (?:com |de )?([\d.,]+)/);
    if (m && window.TreinoPro) return () => { TreinoPro.abrirFerramentas('anilhas', parseFloat(m[1].replace(',', '.'))); return ''; };
    if (/(aparelho|maquina|banco|equipamento|barra)\b.*\b(ocupad)|trocar (de |o )?exercicio|substituir (o )?exercicio|esta ocupad/.test(t) && window.TreinoPro) return () => { TreinoPro.ocupado(); return ''; };
    // ── hora, data, previsão do tempo, frase motivacional, resumo do dia ──
    if (/\b(que horas|hora agora|me diz as horas|ver as horas)\b/.test(t)) return () => horaAgora();
    if (/\b(que dia (e|eh|e hoje|hoje)|que data|data de hoje|dia de hoje|dia do mes)\b/.test(t)) return () => dataHoje();
    if (/\b(previsao|clima|temperatura|vai chover|tem chuva|faz frio|faz calor|quantos graus|graus hoje|tempo la fora)\b/.test(t) || /\btempo\b.*\b(hoje|agora|amanha|rua|fora)\b/.test(t)) {
      const mc = t.match(/\b(?:em|na|no|de|pra|para)\s+([a-z][a-z\s]{1,28})$/);
      const cidade = mc ? mc[1].trim() : '';
      return () => { previsao(cidade); return ''; };
    }
    if (/\b(frase|me motiva|motiva ai|motivacao|motivaçao|inspira|inspiracao|me anima|incentivo|frase do dia|uma frase)\b/.test(t)) return () => { dizer('💪 ' + fraseMotivacional()); return ''; };
    if (/\b(meu resumo|resumo do dia|resumo de hoje|me atualiza|briefing|resumao|como esta meu dia|como ta meu dia)\b/.test(t) || /^bom dia\b/.test(t)) return () => { resumoDia(); return ''; };
    // nome do assistente: "seu nome agora é Luna"
    m = t.match(/(?:seu nome (?:agora )?e|te chamar de|mudar (?:seu )?nome para|se chama(?:r)?) ([a-z]{2,14})/);
    if (m) return () => { const nome = m[1].charAt(0).toUpperCase() + m[1].slice(1); set('nome', nome); return `Pode me chamar de ${nome}!`; };
    // tipo de avatar direto
    m = t.match(/(?:vira|virar|seja|fica|ficar|quero que voce seja|muda para|muda pra|troca para|troca pra)(?: o| a| um| uma)? (robo|robozinho|nuvem|onda|orbe|energia|halter|halterzinho|haltere|gato|gatinho|alien|et|extraterrestre|coracao|olho|fantasma|fantasminha)\b/);
    if (m) return () => { const w = m[1]; const id = /rob/.test(w) ? 'robo' : w === 'nuvem' ? 'nuvem' : /orbe|energia/.test(w) ? 'energia' : /halter/.test(w) ? 'halter' : /gat/.test(w) ? 'gato' : /alien|^et$|extra/.test(w) ? 'alien' : w === 'coracao' ? 'coracao' : w === 'olho' ? 'olho' : /fantasm/.test(w) ? 'fantasma' : 'onda'; set('tipo', id); const x = TIPOS.find(k => k.id === id); return 'Pronto, agora sou ' + x.nome.toLowerCase() + '! ' + x.emoji; };
    return null;
  }

  // Executa uma ação e decide se fecha o painel (quando abriu outra tela/modal)
  const estadoTela = () => telaAtual() + '|' + [...document.querySelectorAll('.modal-overlay.active')].map(m => m.id).join(',');
  function rodar(fn) {
    const antes = estadoTela();
    let r = '';
    try { r = fn(); } catch (e) { r = 'Não consegui fazer isso agora (' + e.message + ').'; }
    st.trocas = [];
    if (r === undefined || r === null) r = '';
    const abriuAlgo = estadoTela() !== antes || document.querySelector('#modal-demo.active');
    if (abriuAlgo && st.aberto && !st.escolha) {
      fechar();
      if (r) { addMsg(r, 'ia'); mostrarBolha(r, [['💬 Continuar', () => abrir()]]); if (cfg.voz && typeof falar === 'function') falar(r, ''); }
    } else if (r) dizer(r);
    if (!st.escolha) setTimeout(() => chips(chipsContexto()), 300);
    return r;
  }

  // Depois que o assistente termina de falar, volta a ouvir (conversa por voz)
  function ouvirDepoisDeFalar() {
    let tentativas = 0;
    clearInterval(st._autoOuvir);
    st._autoOuvir = setInterval(() => {
      tentativas++;
      const falandoAgora = st.falando || ('speechSynthesis' in window && speechSynthesis.speaking);
      if (!falandoAgora || tentativas > 80) { clearInterval(st._autoOuvir); if (st.escolha) setTimeout(() => ouvir({ rapido: !st.aberto }), 250); }
    }, 300);
  }

  // ── PROCESSAMENTO ──────────────────────────────────────────────────
  async function executarTexto(txt, fn) {
    if (fn) { rodar(fn); return; }
    // 1) resposta a uma lista numerada pendente
    if (tratarEscolha(txt)) return;
    st.escolha = null; // pediu outra coisa: descarta a lista anterior
    // 2) comandos avançados (rádio, contagens, ajustes por voz...)
    const av = intencaoAvancada(txt);
    if (av) { rodar(av); return; }
    // 3) comandos básicos
    const local = intencaoLocal(txt);
    if (local) { rodar(local); return; }
    // 4) catálogo com busca aproximada — se não lembrar o nome, mostra opções parecidas
    const res = buscarCatalogo(txt);
    if (res[0] && res[0].s >= .7 && (!res[1] || res[0].s - res[1].s > .05)) { rodar(res[0].c.fn); return; }
    // 5) se bater com um botão visível na tela, clica nele
    if (tokens(txt).length <= 5) { const r2 = clicarEm(txt, true); if (r2 !== null) { st.trocas = []; return; } }
    const sugestoes = res.filter(x => x.s >= .36).slice(0, 5);
    if (sugestoes.length && tokens(txt).length <= 5) {
      oferecerOpcoes(`Acho que você quer uma destas opções:`, sugestoes.map(x => ({ rot: x.c.rot, fn: x.c.fn })));
      return;
    }
    // Pergunta aberta → IA online (com contexto do app e ações permitidas)
    const pensando = addMsg('...', 'ia pensando', '<span class="as-dots"><i></i><i></i><i></i></span>');
    const ACOES = 'abrir_rotina, abrir_agenda, abrir_dieta, abrir_marmitas, abrir_prato, criar_treino, treino_hoje, treino_livre, abrir_temas, abrir_musica, abrir_evolucao, abrir_ferramentas, previsao, frase, resumo, demo:<nome do exercício>';
    const agente = /comer|aliment|caloria|proteina|carbo|dieta|marmita|nutri|suplement|whey|creatina/.test(nrm(txt)) ? 'nutri' : /treino|exercic|serie|repetic|musculo|dor|lesao|carga|hipertrofia|cardio/.test(nrm(txt)) ? 'treinador' : 'assistente';
    try {
      const r = await IA.texto(`Você é ${cfg.nome}, assistente profissional do app de academia Marcodom GYM. Fale em português do Brasil, com tom confiante, prático e motivador, como um personal trainer experiente. Pode responder QUALQUER pergunta (de treino, nutrição ou geral) e ajudar o usuário a usar o app.\n\nContexto do app: ${contextoApp()}\n\nMensagem do usuário: "${txt}"\n\nResponda de forma curta e útil (máx. 5 frases ou tópicos). Se fizer sentido levar o usuário a uma função do app, termine com uma linha "ACAO: <id>" usando um destes: ${ACOES}.`,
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
      if (sugestoes.length) oferecerOpcoes('A IA online não respondeu agora. Talvez você queira uma destas:', sugestoes.map(x => ({ rot: x.c.rot, fn: x.c.fn })));
      else dizer('Não consegui falar com a IA online agora, mas posso fazer muita coisa direto no app. Diga "o que posso falar" para ver todos os comandos.', { falar: false });
      return;
    }
    chips(chipsContexto());
  }
  function executarAcaoIA(a) {
    const mapa = {
      abrir_rotina: () => abrirSemana(), abrir_agenda: () => abrirAgenda(), abrir_dieta: () => abrirDieta(),
      abrir_marmitas: () => Nutri.abrir('marmitas'), abrir_prato: () => Nutri.abrir('prato'), criar_treino: () => abrirPersonalIA(),
      treino_hoje: () => iniciarTreinoDeHoje(), treino_livre: () => irParaSelecao(), abrir_temas: () => irParaTemas(), abrir_musica: () => muzAbrirPlayer(),
      abrir_evolucao: () => { if (window.TreinoPro) TreinoPro.abrirEvolucao(); }, abrir_ferramentas: () => { if (window.TreinoPro) TreinoPro.abrirFerramentas(); },
      previsao: () => previsao(''), frase: () => dizer('💪 ' + fraseMotivacional()), resumo: () => resumoDia()
    };
    const id = a.toLowerCase().replace(/[^a-z_:].*$/, '');
    if (/^demo:/i.test(a)) { const nome = a.split(':').slice(1).join(':').trim(); chipsAcao([['🎬 Ver como faz ' + nome, () => Demo.abrir(nome)]]); return; }
    if (['previsao', 'frase', 'resumo'].includes(id)) { mapa[id](); return; }
    if (mapa[id]) chipsAcao([['➡ ' + ({ abrir_rotina: 'Abrir rotina', abrir_agenda: 'Abrir agenda', abrir_dieta: 'Abrir dieta', abrir_marmitas: 'Montar marmitas', abrir_prato: 'Analisar prato', criar_treino: 'Criar treino', treino_hoje: 'Iniciar treino de hoje', treino_livre: 'Treino livre', abrir_temas: 'Trocar tema', abrir_musica: 'Abrir músicas', abrir_evolucao: 'Ver evolução', abrir_ferramentas: 'Abrir ferramentas' })[id], () => { mapa[id](); }]]);
  }
  function chipsAcao(lista) {
    const box = document.getElementById('assist-chips'); if (!box) return;
    lista.forEach(([rot, fn]) => { const b = document.createElement('button'); b.className = 'chip ativo'; b.textContent = rot; b.onclick = () => { fn(); }; box.prepend(b); });
  }

  function enviar() {
    const i = document.getElementById('assist-input'); const v = i.value.trim(); if (!v) return;
    i.value = ''; st.ultimaFoiVoz = false; addMsg(v, 'eu'); executarTexto(v);
  }

  // ── RECONHECIMENTO DE VOZ ──────────────────────────────────────────
  let rec = null;
  function ouvir(op = {}) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast('Seu navegador não suporta comando de voz. Use o Chrome.', 'aviso'); return; }
    if (st.ouvindo) { pararOuvir(); return; }
    try { speechSynthesis.cancel(); } catch (e) {}
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = !!op.segurando;
    const input = document.getElementById('assist-input');
    const fab = document.getElementById('assist-fab');
    let final = '', parcialAtual = '';
    const rapido = op.rapido && !st.aberto;
    const mostrar = txt => {
      input.value = txt;
      if (rapido) { const b = document.getElementById('assist-bolha'); if (b) { b.innerHTML = `<div class="ab-txt">🎙 ${txt ? esc(txt) : 'Ouvindo... ' + (op.segurando ? 'solte para enviar' : 'pode falar')}</div>`; b.classList.add('vis'); clearTimeout(_bolhaT); } }
    };
    rec.onresult = e => { parcialAtual = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) final += e.results[i][0].transcript + ' '; else parcialAtual += e.results[i][0].transcript; } mostrar((final + parcialAtual).trim()); };
    rec.onerror = e => { if (e.error === 'not-allowed') toast('Permita o uso do microfone para falar com o assistente.', 'aviso', 4000); else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Não entendi o áudio (' + e.error + ').', 'aviso'); };
    rec.onend = () => {
      st.ouvindo = false;
      document.getElementById('assist-mic').classList.remove('on'); if (fab) fab.classList.remove('ouvindo');
      const texto = (final + (final ? '' : parcialAtual)).trim();
      input.value = '';
      if (texto) { st.ultimaFoiVoz = true; addMsg(texto, 'eu'); executarTexto(texto); }
      else if (rapido) esconderBolha();
    };
    st.ouvindo = true; document.getElementById('assist-mic').classList.add('on'); if (fab) fab.classList.add('ouvindo');
    input.value = ''; input.placeholder = '🎙 Ouvindo... fale agora';
    mostrar('');
    if (navigator.vibrate) try { navigator.vibrate(40); } catch (e) {}
    try { rec.start(); } catch (e) { st.ouvindo = false; if (fab) fab.classList.remove('ouvindo'); }
    setTimeout(() => { input.placeholder = 'Digite ou toque no 🎤 e fale...'; }, 6000);
  }
  function pararOuvir() { if (rec) try { rec.stop(); } catch (e) {} }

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

  window.Assistente = { CATALOGO, buscarCatalogo, contagem, pedirRadio, listarCategorias, escolher, get escolha() { return st.escolha; }, abrir, fechar, dizer, enviar, ouvir, registrar, sugerir, set, config, renderConfig, cfg, TIPOS, desenharAvatar, executar: t => { abrir(); addMsg(t, 'eu'); executarTexto(t); } };

  function iniciar() { montarUI(); instalarGanchos(); renderConfig(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

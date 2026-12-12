/* ══════════════════════════════════════════════════════════════════
   Marcodom GYM — servidor estático para Railway (sem dependências)
   - Usa a porta da variável PORT (definida pelo Railway)
   - Compressão gzip/brotli, cache inteligente, cabeçalhos de segurança
   - /health para verificação de saúde do serviço
══════════════════════════════════════════════════════════════════ */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const RAIZ = __dirname;
const INICIO = Date.now();

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.woff2': 'font/woff2'
};
const COMPRIMIVEIS = /^(text\/|application\/(json|manifest)|image\/svg)/;
// Somente estes arquivos/pastas são servidos (nada de server.js, package.json, .git...)
const PERMITIDOS = new Set(['index.html', 'manifest.json', 'sw.js', 'icon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'robots.txt', 'v4.css', 'ia.js', 'demos.js', 'nutri.js', 'assistente.js', 'treino-pro.js', 'conta.js', 'config.js', 'privacidade.html']);

const SEGURANCA = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), geolocation=(), microphone=(), screen-wake-lock=(self), fullscreen=(self)'
};

const cache = new Map(); // arquivo → { buf, gz, br, etag, mtime }

function carregar(arquivo) {
  const stat = fs.statSync(arquivo);
  const atual = cache.get(arquivo);
  if (atual && atual.mtime === stat.mtimeMs) return atual;
  const buf = fs.readFileSync(arquivo);
  const ext = path.extname(arquivo).toLowerCase();
  const tipo = TIPOS[ext] || 'application/octet-stream';
  const item = { buf, tipo, mtime: stat.mtimeMs, etag: '"' + stat.size.toString(16) + '-' + Math.floor(stat.mtimeMs).toString(16) + '"' };
  if (COMPRIMIVEIS.test(tipo) && buf.length > 1024) {
    item.gz = zlib.gzipSync(buf, { level: 9 });
    item.br = zlib.brotliCompressSync(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
  }
  cache.set(arquivo, item);
  return item;
}

function politicaCache(nome) {
  // HTML, manifest e service worker sempre revalidam (para atualizações chegarem na hora)
  if (nome === 'index.html' || nome === 'sw.js' || nome === 'manifest.json') return 'no-cache';
  return 'public, max-age=604800, stale-while-revalidate=86400';
}

const servidor = http.createServer((req, res) => {
  const inicio = Date.now();
  let caminho;
  try { caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
  catch (e) { res.writeHead(400); return res.end('Requisição inválida'); }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end();
  }

  if (caminho === '/health' || caminho === '/healthz') {
    const corpo = JSON.stringify({ status: 'ok', app: 'Marcodom GYM', uptime: Math.round((Date.now() - INICIO) / 1000) });
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(corpo);
  }

  let nome = caminho.replace(/^\/+/, '');
  if (nome === '' || nome.endsWith('/')) nome += 'index.html';
  if (nome === 'manifest.webmanifest') nome = 'manifest.json';
  // Rotas desconhecidas sem extensão → app (SPA); arquivos desconhecidos → 404
  if (!PERMITIDOS.has(nome)) {
    if (!path.extname(nome)) nome = 'index.html';
    else { res.writeHead(404, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, SEGURANCA)); return res.end('404 — não encontrado'); }
  }

  let item;
  try { item = carregar(path.join(RAIZ, nome)); }
  catch (e) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 — não encontrado'); }

  const cab = Object.assign({
    'Content-Type': item.tipo,
    'Cache-Control': politicaCache(nome),
    'ETag': item.etag,
    'Vary': 'Accept-Encoding'
  }, SEGURANCA);
  if (nome === 'sw.js') cab['Service-Worker-Allowed'] = '/';

  if (req.headers['if-none-match'] === item.etag) { res.writeHead(304, cab); return res.end(); }

  const aceita = String(req.headers['accept-encoding'] || '');
  let corpo = item.buf;
  if (item.br && /\bbr\b/.test(aceita)) { corpo = item.br; cab['Content-Encoding'] = 'br'; }
  else if (item.gz && /\bgzip\b/.test(aceita)) { corpo = item.gz; cab['Content-Encoding'] = 'gzip'; }
  cab['Content-Length'] = corpo.length;

  res.writeHead(200, cab);
  res.end(req.method === 'HEAD' ? undefined : corpo);
  if (process.env.LOG_REQUISICOES === '1') console.log(`${req.method} ${caminho} 200 ${Date.now() - inicio}ms`);
});

servidor.listen(PORT, HOST, () => {
  console.log(`🏋️  Marcodom GYM no ar → http://${HOST === '0.0.0.0' ? 'localhost' : HOST}:${PORT}`);
});

function encerrar(sinal) {
  console.log(`[${sinal}] encerrando servidor...`);
  servidor.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', () => encerrar('SIGTERM'));
process.on('SIGINT', () => encerrar('SIGINT'));

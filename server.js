'use strict';
// Server lokal untuk tes:  npm run dev  ->  http://localhost:3000
// (Di Vercel file ini tidak dipakai; Vercel menjalankan folder api/ langsung.)
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chatHandler, modelsHandler, corsHeaders } = require('./lib/handlers');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.ico': 'image/x-icon' };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 1_000_000) { reject(new Error('Body terlalu besar')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function send(res, out) {
  res.writeHead(out.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...corsHeaders() });
  res.end(out.json ? JSON.stringify(out.json) : undefined);
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    if (p === '/api/chat' || p === '/.netlify/functions/chat') {
      return send(res, await chatHandler({ method: req.method, body: req.method === 'POST' ? await readBody(req) : '' }));
    }
    if (p === '/api/models') return send(res, await modelsHandler({ method: req.method }));

    const file = path.normalize(path.join(PUBLIC, p === '/' ? 'index.html' : p));
    if (!file.startsWith(PUBLIC) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Tidak ditemukan');
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  } catch (e) {
    send(res, { status: 500, json: { error: e.message, reply: '⚠️ ' + e.message } });
  }
}).listen(PORT, () => console.log(`GARPITX AI jalan di http://localhost:${PORT}`));

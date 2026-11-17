#!/usr/bin/env node
/* =========================================================
   Servidor local mínimo — sem dependência, só o Node.

     node server.js            → http://localhost:8080
     PORT=9000 node server.js

   Existe por um motivo só: uma página estática não consegue listar uma pasta
   nem gravar arquivo. Servindo daqui, a tela de abertura mostra os JSON que
   estão em ./file e guarda lá os que forem importados.

   São três pastas, e de propósito: ./file guarda o mapeamento (AS IS),
   ./file-to-be guarda o catálogo novo e ./file-to-create guarda o que a tela
   gera a partir dele. Cada uma tem sua rota — /api/files, /api/tobe e
   /api/tocreate — para não haver como abrir um arquivo na aba errada.

   Sem isto a página continua funcionando (duplo clique no index.html),
   apenas sem a lista — o seletor e o arrastar continuam de pé.
   ========================================================= */
const http = require('http');
const fs   = require('fs');
const path = require('path');

const ROOT = __dirname;
/* cada rota da API tem sua pasta; nada fora daqui é gravável */
const BUCKETS = {
  '/api/files': path.join(ROOT, 'file'),
  '/api/tobe':  path.join(ROOT, 'file-to-be'),
  /* saída do botão "Gerar arquivo para criar": o catálogo novo, pronto para ser criado */
  '/api/tocreate': path.join(ROOT, 'file-to-create')
};
const PORT = parseInt(process.env.PORT, 10) || 8080;
const MAX  = 200 * 1024 * 1024;   // teto do upload

const TYPES = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',   '.json':'application/json; charset=utf-8',
  '.svg':'image/svg+xml', '.ico':'image/x-icon', '.png':'image/png'
};

const send = (res, code, body, type) => {
  res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
};
const json = (res, code, obj) => send(res, code, JSON.stringify(obj), TYPES['.json']);

/* o nome vem do navegador: fica só o basename, e só .json entra na pasta */
function safeName(raw) {
  const base = path.basename(decodeURIComponent(raw || '')).replace(/[\/:*?"<>|]/g, '_').trim();
  if (!base || base.startsWith('.')) return null;
  return /\.json$/i.test(base) ? base : base + '.json';
}

/* não sobrescreve: "mapa.json" vira "mapa (2).json" — a pasta vai acumulando
   e quem limpa é a pessoa, à mão */
function freeName(dir, name) {
  const ext = path.extname(name), stem = name.slice(0, -ext.length);
  let out = name, n = 2;
  while (fs.existsSync(path.join(dir, out))) out = `${stem} (${n++})${ext}`;
  return out;
}

function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => /\.json$/i.test(f))
    .map(f => {
      const st = fs.statSync(path.join(dir, f));
      return { name: f, size: st.size, mtime: st.mtime.toISOString() };
    })
    .sort((a, b) => b.mtime.localeCompare(a.mtime));
}

function serveStatic(req, res, rel) {
  const file = path.join(ROOT, rel);
  if (!file.startsWith(ROOT)) return send(res, 403, 'fora da pasta');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'não encontrado');
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-store'
    });
    fs.createReadStream(file).pipe(res);
  });
}

const srv = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);

  const rota = Object.keys(BUCKETS).find(p => url === p || url.startsWith(p + '/'));
  const DIR  = rota ? BUCKETS[rota] : null;

  if (rota && url === rota && req.method === 'GET') {
    try { return json(res, 200, { files: listFiles(DIR) }); }
    catch (e) { return json(res, 500, { error: String(e.message) }); }
  }

  if (rota && url.startsWith(rota + '/') && req.method === 'PUT') {
    const name = safeName(url.slice(rota.length + 1));
    if (!name) return json(res, 400, { error: 'nome inválido' });
    const chunks = [];
    let size = 0, aborted = false;
    req.on('data', c => {
      size += c.length;
      if (size > MAX) { aborted = true; req.destroy(); return; }
      chunks.push(c);
    });
    req.on('close', () => { if (aborted) json(res, 413, { error: 'arquivo grande demais' }); });
    req.on('end', () => {
      if (aborted) return;
      const text = Buffer.concat(chunks).toString('utf8');
      try { JSON.parse(text); }
      catch (e) { return json(res, 400, { error: 'não é JSON válido' }); }
      try {
        fs.mkdirSync(DIR, { recursive: true });
        const final = freeName(DIR, name);
        fs.writeFileSync(path.join(DIR, final), text, 'utf8');
        json(res, 200, { name: final });
      } catch (e) { json(res, 500, { error: String(e.message) }); }
    });
    return;
  }

  if (req.method !== 'GET') return send(res, 405, 'método não suportado');
  serveStatic(req, res, url === '/' ? 'index.html' : url.replace(/^\/+/, ''));
})
.listen(PORT, () => {
  console.log(`Catalog Mapping em  http://localhost:${PORT}`);
  console.log(`pasta file/        ${listFiles(BUCKETS['/api/files']).length} arquivo(s) JSON  (mapeamento)`);
  console.log(`pasta file-to-be/  ${listFiles(BUCKETS['/api/tobe']).length} arquivo(s) JSON  (catálogo novo)`);
  console.log(`pasta file-to-create/ ${listFiles(BUCKETS['/api/tocreate']).length} arquivo(s) JSON  (gerado para criação)`);
  console.log('Ctrl+C para parar');
});

/* a causa mais comum de não subir é já haver uma instância de pé */
srv.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`A porta ${PORT} já está em uso — provavelmente já há um servidor de pé.`);
    console.error(`Use a instância que já está de pé, encerre-a, ou suba noutra porta:  PORT=8081 node server.js`);
  } else {
    console.error('Não consegui subir o servidor: ' + e.message);
  }
  process.exit(1);
});


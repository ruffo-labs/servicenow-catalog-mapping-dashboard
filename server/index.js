#!/usr/bin/env node
/* Backend: usuários, arquivos por dono, compartilhamento e o web/dist.
   Sem dependência além do Node (>= 22): SQLite embutido (node:sqlite), scrypt e
   sessão por cookie — tudo da stdlib.

     node server/index.js           → http://localhost:8080
     PORT, DATA_DIR, CONVITE (exige este código no cadastro), COOKIE_SECURE=1

   Os JSON (grandes, dado de cliente) ficam em DATA_DIR/arquivos/<id>.json; o banco
   só guarda quem é dono de quê e com quem foi compartilhado. */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const DATA = path.resolve(process.env.DATA_DIR || path.join(ROOT, 'data'));
const DIST = path.join(ROOT, 'web', 'dist');
const PORT = parseInt(process.env.PORT, 10) || 8080;
const MAX_UPLOAD = 200 * 1024 * 1024;
const SESSAO_DIAS = 30;

/* rota da API → balde. O balde vem da rota, nunca do corpo: um arquivo do TO BE
   não abre na aba do mapeamento. */
const BALDES = { files: 'file', tobe: 'tobe', tocreate: 'create' };
/* pastas do app legado, importadas para o primeiro usuário cadastrado */
const LEGADO = { file: 'file', tobe: 'file-to-be', create: 'file-to-create' };

fs.mkdirSync(path.join(DATA, 'arquivos'), { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'catalogo.db'));
db.exec(`
  PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, nome TEXT NOT NULL,
    hash TEXT NOT NULL, criado TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessoes (
    token TEXT PRIMARY KEY, usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    expira INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS arquivos (
    id TEXT PRIMARY KEY, dono INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    balde TEXT NOT NULL, nome TEXT NOT NULL, tamanho INTEGER NOT NULL, criado TEXT NOT NULL,
    UNIQUE (dono, balde, nome));
  CREATE TABLE IF NOT EXISTS compartilhos (
    arquivo TEXT NOT NULL REFERENCES arquivos(id) ON DELETE CASCADE,
    usuario INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    PRIMARY KEY (arquivo, usuario));
`);
const q = (sql) => db.prepare(sql);

/* ---------- utilidades ---------- */
class Erro extends Error { constructor(code, msg) { super(msg); this.code = code; } }

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.png': 'image/png', '.woff2': 'font/woff2'
};
const send = (res, code, body, type, extra) => {
  res.writeHead(code, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(body);
};
const json = (res, code, obj, extra) => send(res, code, JSON.stringify(obj), TYPES['.json'], extra);

function corpo(req, max) {
  return new Promise((ok, no) => {
    const partes = []; let n = 0;
    req.on('data', c => {
      n += c.length;
      if (n > max) { no(new Erro(413, 'arquivo grande demais')); req.destroy(); return; }
      partes.push(c);
    });
    req.on('end', () => ok(Buffer.concat(partes)));
    req.on('error', no);
  });
}
const corpoJson = async (req) => {
  try { return JSON.parse((await corpo(req, 64 * 1024)).toString('utf8') || '{}'); }
  catch (e) { throw e instanceof Erro ? e : new Erro(400, 'JSON inválido'); }
};

/* o nome vem do navegador: fica só o basename, e termina em .json */
function nomeSeguro(raw) {
  const base = path.basename(raw || '').replace(/[\/\\:*?"<>|]/g, '_').trim();
  if (!base || base.startsWith('.')) return null;
  return /\.json$/i.test(base) ? base : base + '.json';
}
/* não sobrescreve: "mapa.json" vira "mapa (2).json" */
function nomeLivre(dono, balde, nome) {
  const ext = path.extname(nome), stem = nome.slice(0, -ext.length);
  let out = nome, n = 2;
  while (q('SELECT 1 FROM arquivos WHERE dono=? AND balde=? AND nome=?').get(dono, balde, out)) out = `${stem} (${n++})${ext}`;
  return out;
}
const caminho = (id) => path.join(DATA, 'arquivos', id + '.json');

function novoArquivo(dono, balde, nome, buf) {
  const id = crypto.randomBytes(12).toString('hex');
  const final = nomeLivre(dono, balde, nome);
  fs.writeFileSync(caminho(id), buf);
  q('INSERT INTO arquivos (id,dono,balde,nome,tamanho,criado) VALUES (?,?,?,?,?,?)')
    .run(id, dono, balde, final, buf.length, new Date().toISOString());
  return { id, name: final };
}

/* ---------- senha e sessão ---------- */
const hashSenha = (s) => {
  const sal = crypto.randomBytes(16);
  return sal.toString('hex') + ':' + crypto.scryptSync(s, sal, 64).toString('hex');
};
const confere = (s, h) => {
  const [sal, esperado] = h.split(':');
  const got = crypto.scryptSync(s, Buffer.from(sal, 'hex'), 64);
  return crypto.timingSafeEqual(got, Buffer.from(esperado, 'hex'));
};
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');

function abrirSessao(req, usuario) {
  const token = crypto.randomBytes(32).toString('hex');
  q('INSERT INTO sessoes (token,usuario,expira) VALUES (?,?,?)')
    .run(sha(token), usuario, Date.now() + SESSAO_DIAS * 864e5);
  const seguro = process.env.COOKIE_SECURE === '1' || req.headers['x-forwarded-proto'] === 'https';
  return `sid=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSAO_DIAS * 86400}${seguro ? '; Secure' : ''}`;
}
const tokenDe = (req) => /(?:^|;\s*)sid=([0-9a-f]{64})/.exec(req.headers.cookie || '')?.[1];
function quem(req) {
  const t = tokenDe(req);
  if (!t) return null;
  const s = q('SELECT u.id, u.email, u.nome, s.expira FROM sessoes s JOIN usuarios u ON u.id=s.usuario WHERE s.token=?').get(sha(t));
  if (!s) return null;
  if (s.expira < Date.now()) { q('DELETE FROM sessoes WHERE token=?').run(sha(t)); return null; }
  return { id: s.id, email: s.email, nome: s.nome };
}
const exigir = (req) => quem(req) || (() => { throw new Erro(401, 'faça login'); })();

/* freio a tentativa de senha: 10 falhas / 15 min por e-mail+IP */
const falhas = new Map();
function freio(chave, falhou) {
  const agora = Date.now(), f = (falhas.get(chave) || []).filter(t => agora - t < 15 * 60e3);
  if (falhou) f.push(agora);
  falhas.set(chave, f);
  if (f.length >= 10) throw new Erro(429, 'muitas tentativas — aguarde alguns minutos');
}

/* o primeiro cadastro herda as pastas do app legado (file/, file-to-be/, file-to-create/) */
function importarLegado(dono) {
  let n = 0;
  for (const [balde, pasta] of Object.entries(LEGADO)) {
    const dir = path.join(ROOT, pasta);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).filter(f => /\.json$/i.test(f))) {
      novoArquivo(dono, balde, f, fs.readFileSync(path.join(dir, f))); n++;
    }
  }
  return n;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const normaliza = (e) => String(e || '').trim().toLowerCase();

/* ---------- rotas ---------- */
async function api(req, res, partes) {
  const [a, b, c, d, e] = partes;
  const m = req.method;

  if (a === 'auth') {
    if (b === 'registrar' && m === 'POST') {
      const { email, senha, nome, convite } = await corpoJson(req);
      const em = normaliza(email);
      if (process.env.CONVITE && convite !== process.env.CONVITE) throw new Erro(403, 'código de convite inválido');
      if (!EMAIL.test(em)) throw new Erro(400, 'e-mail inválido');
      if (typeof senha !== 'string' || senha.length < 8) throw new Erro(400, 'senha com no mínimo 8 caracteres');
      if (q('SELECT 1 FROM usuarios WHERE email=?').get(em)) throw new Erro(409, 'e-mail já cadastrado');
      const primeiro = !q('SELECT 1 FROM usuarios').get();
      const r = q('INSERT INTO usuarios (email,nome,hash,criado) VALUES (?,?,?,?)')
        .run(em, String(nome || em.split('@')[0]).trim().slice(0, 80), hashSenha(senha), new Date().toISOString());
      const id = Number(r.lastInsertRowid);
      const importados = primeiro ? importarLegado(id) : 0;
      return json(res, 200, { id, email: em, importados }, { 'Set-Cookie': abrirSessao(req, id) });
    }
    if (b === 'entrar' && m === 'POST') {
      const { email, senha } = await corpoJson(req);
      const em = normaliza(email), chave = em + '|' + req.socket.remoteAddress;
      freio(chave, false);
      const u = q('SELECT * FROM usuarios WHERE email=?').get(em);
      /* gasta o mesmo tempo com e sem usuário, para não revelar quem existe */
      const ok = u ? confere(String(senha), u.hash) : (confere('x', hashSenha('y')), false);
      if (!ok) { freio(chave, true); throw new Erro(401, 'e-mail ou senha incorretos'); }
      falhas.delete(chave);
      return json(res, 200, { id: u.id, email: u.email, nome: u.nome }, { 'Set-Cookie': abrirSessao(req, u.id) });
    }
    if (b === 'sair' && m === 'POST') {
      const t = tokenDe(req);
      if (t) q('DELETE FROM sessoes WHERE token=?').run(sha(t));
      return json(res, 200, {}, { 'Set-Cookie': 'sid=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' });
    }
    throw new Erro(404, 'não encontrado');
  }

  const eu = exigir(req);

  if (a === 'eu' && m === 'GET') return json(res, 200, eu);

  /* GET /api/files|tobe|tocreate  e  PUT /api/files/<nome> */
  if (BALDES[a]) {
    const balde = BALDES[a];
    if (!b && m === 'GET') {
      const rows = q(`
        SELECT a.id, a.nome AS name, a.tamanho AS size, a.criado AS mtime, a.dono, u.email AS donoEmail
        FROM arquivos a JOIN usuarios u ON u.id=a.dono
        WHERE a.balde=? AND (a.dono=? OR EXISTS (SELECT 1 FROM compartilhos c WHERE c.arquivo=a.id AND c.usuario=?))
        ORDER BY a.criado DESC`).all(balde, eu.id, eu.id);
      return json(res, 200, { files: rows.map(r => ({
        id: r.id, name: r.name, size: r.size, mtime: r.mtime,
        meu: r.dono === eu.id, dono: r.dono === eu.id ? null : r.donoEmail })) });
    }
    if (b && m === 'PUT') {
      const nome = nomeSeguro(b);
      if (!nome) throw new Erro(400, 'nome inválido');
      const buf = await corpo(req, MAX_UPLOAD);
      try { JSON.parse(buf.toString('utf8')); } catch { throw new Erro(400, 'não é JSON válido'); }
      return json(res, 200, novoArquivo(eu.id, balde, nome, buf));
    }
    throw new Erro(405, 'método não suportado');
  }

  if (a === 'arquivos' && b) {
    const f = q('SELECT * FROM arquivos WHERE id=?').get(b);
    const compartilhado = f && q('SELECT 1 FROM compartilhos WHERE arquivo=? AND usuario=?').get(b, eu.id);
    /* quem não tem acesso recebe o mesmo 404 de quem pede id inexistente */
    if (!f || (f.dono !== eu.id && !compartilhado)) throw new Erro(404, 'arquivo não encontrado');

    if (!c && m === 'GET') {
      return send(res, 200, fs.readFileSync(caminho(b)), TYPES['.json']);
    }
    /* o resto é só do dono */
    if (f.dono !== eu.id) throw new Erro(403, 'só o dono pode alterar');

    if (!c && m === 'DELETE') {
      q('DELETE FROM arquivos WHERE id=?').run(b);
      fs.rmSync(caminho(b), { force: true });
      return json(res, 200, {});
    }
    if (c === 'compartilhos') {
      if (!d && m === 'GET') {
        return json(res, 200, { com: q('SELECT u.email, u.nome FROM compartilhos c JOIN usuarios u ON u.id=c.usuario WHERE c.arquivo=? ORDER BY u.email').all(b) });
      }
      if (!d && m === 'POST') {
        const u = q('SELECT id, email FROM usuarios WHERE email=?').get(normaliza((await corpoJson(req)).email));
        if (!u) throw new Erro(404, 'não há usuário com esse e-mail');
        if (u.id === eu.id) throw new Erro(400, 'o arquivo já é seu');
        q('INSERT OR IGNORE INTO compartilhos (arquivo,usuario) VALUES (?,?)').run(b, u.id);
        return json(res, 200, { email: u.email });
      }
      if (d && m === 'DELETE') {
        q('DELETE FROM compartilhos WHERE arquivo=? AND usuario=(SELECT id FROM usuarios WHERE email=?)').run(b, normaliza(d));
        return json(res, 200, {});
      }
    }
  }
  throw new Erro(404, 'não encontrado');
}

function estatico(res, url) {
  if (!fs.existsSync(path.join(DIST, 'index.html')))
    return send(res, 503, 'web/dist não existe — rode "npm run build" em web/ (ou use o Vite em dev).');
  let file = path.join(DIST, url);
  if (!file.startsWith(DIST)) return send(res, 403, 'fora da pasta');
  /* rota do React (sem extensão) → index.html */
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) file = path.join(DIST, 'index.html');
  const st = fs.statSync(file);
  /* os arquivos do Vite têm hash no nome: podem ficar em cache */
  const imutavel = file.includes(path.sep + 'assets' + path.sep);
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': st.size,
    'Cache-Control': imutavel ? 'public, max-age=31536000, immutable' : 'no-store'
  });
  fs.createReadStream(file).pipe(res);
}

const srv = http.createServer(async (req, res) => {
  try {
    const bruta = (req.url || '/').split('?')[0];
    const url = decodeURIComponent(bruta);
    if (url === '/api' || url.startsWith('/api/')) {
      /* separa antes de decodificar: um "%2F" no nome não vira barra de rota */
      return await api(req, res, bruta.split('/').slice(2).filter(Boolean).map(decodeURIComponent));
    }
    if (req.method !== 'GET') return send(res, 405, 'método não suportado');
    estatico(res, url);
  } catch (e) {
    if (e instanceof Erro) return json(res, e.code, { error: e.message });
    console.error(e);
    json(res, 500, { error: 'erro interno' });
  }
}).listen(PORT, () => {
  console.log(`Catalog Mapping em http://localhost:${PORT}  (dados em ${DATA})`);
});

srv.on('error', e => {
  console.error(e.code === 'EADDRINUSE'
    ? `A porta ${PORT} já está em uso. Encerre a outra instância ou use PORT=8081.`
    : 'Não consegui subir o servidor: ' + e.message);
  process.exit(1);
});

/* limpeza de sessões vencidas, de hora em hora */
setInterval(() => q('DELETE FROM sessoes WHERE expira<?').run(Date.now()), 3600e3).unref();

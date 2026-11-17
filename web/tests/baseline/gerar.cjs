/* Gera o baseline: roda o app.js ATUAL (legado, na raiz do repositório) dentro
   de um jsdom com o index.html de verdade e grava hashes e contagens do que
   ele produz para cada cliente. Os módulos novos têm de reproduzir isto.

     node tests/baseline/gerar.cjs            -> tests/baseline/baseline.json
*/
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { JSDOM } = require('jsdom');

const RAIZ = path.resolve(__dirname, '../../..');
const PARES = [
  { id: 'natura', asis: 'file/natura-2026-09-23.json', tobe: 'file-to-be/Natura - Nova Estrutura.json' },
  { id: 'afya',   asis: 'file/afya-2026-10-22_17-14-34.json', tobe: 'file-to-be/afya-2026-10-22_17-14-34-TOBE-2026-10-22_17-19-09.json' },
  { id: 'assai',  asis: 'file/assai_2026-10-27_19-35-33.json', tobe: 'file-to-be/assai_2026-10-27_19-35-33-TOBE-2026-10-27_20-22-19.json' }
];

const sha = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);

/* o cache "_" e os Map/Set não serializam: saem do hash, como saem do arquivo gravado */
const limpo = o => JSON.parse(JSON.stringify(o, (k, v) => (k === '_' || k === 'gerado_em' ? undefined : v)));

function carregarLegado() {
  const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true });
  let code = fs.readFileSync(path.join(RAIZ, 'app.js'), 'utf8');
  const fim = code.lastIndexOf('boot();');
  if (fim < 0) throw new Error('não achei o boot() final do app.js');
  code = code.slice(0, fim) +
    'window.__L = { S, ingest, ingestToBe, xlAbas, fonteAsIs, fonteCriar, fonteComparar, paraCriar, workbook };' +
    code.slice(fim + 'boot();'.length);
  dom.window.eval(code);
  return dom.window.__L;
}

function resumoAbas(abas) {
  return abas.map(a => ({ nome: a.nome, linhas: a.rows.length, hash: sha(a) }));
}

(async () => {
  const saida = {};
  for (const p of PARES) {
    const L = carregarLegado();           // um legado limpo por cliente: nada vaza entre os pares
    const t0 = Date.now();
    const texto = fs.readFileSync(path.join(RAIZ, p.asis), 'utf8');
    if (!L.ingest(texto, path.basename(p.asis))) throw new Error('ingest falhou: ' + p.id);
    const S = L.S;
    const r = {
      itens: S.items.length, vsets: S.vsets.length, flows: S.flows.length,
      totals: sha(S.totals),
      complexidade: S.items.map(i => [i.sys_id, i._.cx && i._.cx.level, i._.cx && i._.cx.score, i._.cxp && i._.cxp.level]),
      xlAsIs: resumoAbas(L.xlAbas(L.fonteAsIs()))
    };
    r.complexidade = sha(r.complexidade);
    r.complexidadeAmostra = S.items.slice(0, 3).map(i => Object.keys(i._.cx || {}));

    const tobe = fs.readFileSync(path.join(RAIZ, p.tobe), 'utf8');
    if (!L.ingestToBe(tobe, path.basename(p.tobe))) throw new Error('ingestToBe falhou: ' + p.id);
    r.tobe = { itens: S.tobe.itens.length, novos: S.tobe.novos.length };
    const _c = limpo(L.paraCriar()); if (process.env.DUMP) fs.writeFileSync(process.env.DUMP + '/' + p.id + '.legado.json', JSON.stringify(_c)); r.criar = sha(_c);
    r.xlCriar = resumoAbas(L.xlAbas(L.fonteCriar()));
    r.xlComparar = resumoAbas(L.xlAbas(L.fonteComparar()));
    r.xlAsIsComTobe = resumoAbas(L.xlAbas(L.fonteAsIs()));
    const xlsx = await L.workbook(L.xlAbas(L.fonteAsIs()));
    r.xlsxBytes = xlsx.size;
    saida[p.id] = r;
    console.log(p.id, 'ok em', Date.now() - t0, 'ms');
  }
  fs.writeFileSync(path.join(__dirname, 'baseline.json'), JSON.stringify(saida, null, 1));
  console.log('gravado baseline.json');
})().catch(e => { console.error(e); process.exit(1); });

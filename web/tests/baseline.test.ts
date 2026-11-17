/* Os módulos novos de src/core têm de reproduzir, para os três clientes reais,
   o que o app.js legado produzia: gerado por `npm run baseline`. */
import { createHash } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import baseline from './baseline/baseline.json';

const RAIZ = resolve(__dirname, '../..');
const PARES: Record<string, { asis: string; tobe: string }> = {
  natura: { asis: 'file/natura-2026-09-23.json', tobe: 'file-to-be/Natura - Nova Estrutura.json' },
  afya:   { asis: 'file/afya-2026-10-22_17-14-34.json', tobe: 'file-to-be/afya-2026-10-22_17-14-34-TOBE-2026-10-22_17-19-09.json' },
  assai:  { asis: 'file/assai_2026-10-27_19-35-33.json', tobe: 'file-to-be/assai_2026-10-27_19-35-33-TOBE-2026-10-27_20-22-19.json' }
};

const sha = (o: unknown) => createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o)).digest('hex').slice(0, 16);
const limpo = (o: unknown) => JSON.parse(JSON.stringify(o, (k, v) => (k === '_' || k === 'gerado_em' ? undefined : v)));
const resumo = (abas: any[]) => abas.map(a => ({ nome: a.nome, linhas: a.rows.length, hash: sha(a) }));

describe.each(Object.keys(PARES))('baseline %s', id => {
  const p = PARES[id];
  const esperado = (baseline as any)[id];
  const temArquivos = existsSync(resolve(RAIZ, p.asis)) && existsSync(resolve(RAIZ, p.tobe));

  let C: any;
  beforeEach(async () => {
    vi.resetModules();            // S é um singleton: um módulo limpo por cliente
    C = {
      ...(await import('../src/core/state')),
      ...(await import('../src/core/ingest')),
      ...(await import('../src/core/tobe')),
      ...(await import('../src/core/planilhas')),
      ...(await import('../src/core/criar')),
      ...(await import('../src/core/comparar')),
      ...(await import('../src/core/xlsx'))
    };
  });

  it.skipIf(!temArquivos)('AS IS, TO BE, planilhas e arquivo para criar batem com o legado', async () => {
    const { S, ingest, ingestToBe, xlAbas, fonteAsIs, fonteCriar, fonteComparar, paraCriar, workbook } = C;
    ingest(readFileSync(resolve(RAIZ, p.asis), 'utf8'), basename(p.asis));

    expect(S.items.length).toBe(esperado.itens);
    expect(S.vsets.length).toBe(esperado.vsets);
    expect(S.flows.length).toBe(esperado.flows);
    expect(sha(S.totals)).toBe(esperado.totals);
    expect(sha(S.items.map((i: any) => [i.sys_id, i._.cx?.level, i._.cx?.score, i._.cxp?.level]))).toBe(esperado.complexidade);
    expect(resumo(xlAbas(fonteAsIs()))).toEqual(esperado.xlAsIs);

    ingestToBe(readFileSync(resolve(RAIZ, p.tobe), 'utf8'), basename(p.tobe));
    expect({ itens: S.tobe.itens.length, novos: S.tobe.novos.length }).toEqual(esperado.tobe);
    const _c = limpo(paraCriar()); if (process.env.DUMP) (await import('node:fs')).writeFileSync(process.env.DUMP + '/' + id + '.novo.json', JSON.stringify(_c)); expect(sha(_c)).toBe(esperado.criar);
    expect(resumo(xlAbas(fonteCriar()))).toEqual(esperado.xlCriar);
    expect(resumo(xlAbas(fonteComparar()))).toEqual(esperado.xlComparar);
    expect(resumo(xlAbas(fonteAsIs()))).toEqual(esperado.xlAsIsComTobe);

    const blob = await workbook(xlAbas(fonteAsIs()));
    expect(blob.size).toBeGreaterThan(1000);
  });
});

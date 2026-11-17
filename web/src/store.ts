/* Ponte entre o estado do core (o objeto `S`, mutável) e o React.
   O core continua mutando `S` como no legado; depois de cada mutação chamamos
   `avisar()`, e quem usa `useCatalogo()` renderiza de novo. Quando as abas
   forem portadas, este é o único ponto a trocar por um estado de verdade. */
import { useSyncExternalStore } from 'react';
import { S as S0 } from './core/state';
import { ingest } from './core/ingest';
import { ingestToBe } from './core/tobe';
import type { Balde } from './api';

/* o core ainda é ts-nocheck: S sai tipado pelo literal (raw: null…). Até tipar, any. */
export const S = S0 as any;

let versao = 0;
const ouvintes = new Set<() => void>();
const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
const avisar = () => { versao++; ouvintes.forEach(f => f()); };

/** lança ErroDeArquivo se o arquivo não presta; nesse caso nada foi trocado */
export function abrir(balde: Balde, texto: string, nome: string) {
  if (balde === 'tobe') ingestToBe(texto, nome); else ingest(texto, nome);
  avisar();
}

export const carregado = () => S.raw != null;
export const temTobe = () => S.tobe != null;

export function useCatalogo() {
  useSyncExternalStore(assinar, () => versao);
  return S;
}

/** como mostrar as variáveis em todos os cards: 'form' (o formulário) ou 'tabela' */
export function setVarView(v: 'form' | 'tabela') { S.varView = v; avisar(); }

/** "Trocar arquivo" do TO BE: descarta o TO BE (e o que ele gerou); o AS IS fica */
export function limparTobe() { S.tobe = null; S.tbLib = undefined; S.tbStatus = ''; S.tbAcao = ''; avisar(); }

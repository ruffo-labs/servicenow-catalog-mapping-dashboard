import { guardar, rotulo } from '../api';
import { paraCriar } from '../core/criar';
import { workbook } from '../core/xlsx';
import { S } from '../store';
import { xlAbas } from '../core/planilhas';
import { fmt } from '../core/utils';
import { toast } from './toast';

/** entregar um arquivo ao navegador — serve ao .xlsx e ao JSON para criar */
export function baixar(nome: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

let exportando = false;
/** F é uma "fonte" de planilha: fonteAsIs(), fonteCriar() ou fonteComparar() */
export async function exportarExcel(F: any) {
  if (exportando) return;
  exportando = true;
  toast('Montando a planilha…');
  try {
    const abas = xlAbas(F);
    const blob = await workbook(abas);
    const base = String(F.nome).replace(/[^\w.-]+/g, '-');
    baixar('catalogo-' + base + '-' + new Date().toISOString().slice(0, 10) + '.xlsx', blob);
    toast(fmt(abas.reduce((s: number, x: any) => s + x.rows.length, 0)) + ' linhas em ' + abas.length + ' abas');
  } catch (e: any) {
    toast('Não consegui gerar o arquivo: ' + e.message);
  } finally {
    exportando = false;
  }
}

let gerando = false;
/** "Gerar arquivo para criar": com servidor o arquivo fica na conta do usuário; sem
    servidor (ou se a gravação falhar) cai para o download — ninguém fica sem. */
export async function gerarParaCriar(op: Record<string, boolean>) {
  if (!S.tobe || gerando) return;
  gerando = true;
  toast('Montando o arquivo…');
  try {
    const obj = paraCriar(op);
    const text = JSON.stringify(obj, null, 2);
    const base = S.tobe.srcName.replace(/\.json$/i, '').replace(/[^\w.\- ]+/g, '-');
    const nome = 'criar-' + base + '-' + new Date().toISOString().slice(0, 10) + '.json';
    const quanto = fmt(obj.itens.length) + ' itens';
    try {
      const final = await guardar('create', nome, text);
      toast(quanto + ' guardados em ' + rotulo('create') + ': ' + final);
      return;
    } catch (e: any) {
      toast('Não guardei na conta: ' + (e?.message || 'erro') + ' — vou baixar.');
    }
    baixar(nome, new Blob([text], { type: 'application/json' }));
    toast(quanto + ' — baixado como ' + nome);
  } catch (e: any) {
    toast('Não consegui gerar: ' + e.message);
  } finally {
    gerando = false;
  }
}

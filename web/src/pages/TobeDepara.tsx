/* TO BE — Informações do Catálogo: o de-para. Um card por item mapeado, com a
   mesma barra de filtros das outras abas. Ordena por volume de hoje: a aba existe
   para responder "por onde começar", e a resposta começa pelo que mais chega. */
import { tbAc, tbSt } from '../core/tobe';
import { S, useCatalogo } from '../store';
import { ListaCards } from '../ui/ListaCards';
import { Sel, useFiltros } from '../ui/lista';
import { TbCard } from './tobe/pecas';

const pt = (x: any, y: any) => String(x.name).localeCompare(String(y.name), 'pt-BR');

export function TobeDepara() {
  useCatalogo();
  const f = useFiltros({ tbSort: 'vol' });
  const [status, acao, cx] = ['tbStatus', 'tbAcao', 'tbCx'].map(f.get);

  const vol = (o: any) => (o._.vol && o._.vol.medido ? o._.vol.m12 : -1);
  const lista = S.tobe.itens.filter((o: any) => {
    if (status && o.status !== status) return false;
    if (acao && !o._.acoes.includes(acao)) return false;
    if (cx && !(o._.base && o._.base._.cx.level === cx)) return false;
    if (f.q && !o._.blob.includes(f.q)) return false;
    return true;
  }).slice().sort(({
    vol: (x: any, y: any) => vol(y) - vol(x) || pt(x, y),
    cx: (x: any, y: any) => (y._.base ? y._.base._.cx.score : -1) - (x._.base ? x._.base._.cx.score : -1) || pt(x, y),
    cxNew: (x: any, y: any) => y._.cxMax - x._.cxMax || pt(x, y),
    novos: (x: any, y: any) => y._.n - x._.n || pt(x, y),
    vars: (x: any, y: any) => y._.varsDepois - x._.varsDepois || pt(x, y),
    name: pt
  } as Record<string, any>)[f.get('tbSort')] || pt);

  return (
    <ListaCards f={f} lista={lista} total={S.tobe.itens.length} unit="itens" expandir
      barra={<>
        <Sel valor={status} onChange={v => f.set('tbStatus', v)}>
          <option value="">Todos os desfechos</option>
          {['conversacional', 'dividido', 'analise_humana'].map(k => <option key={k} value={k}>Só {tbSt(k).lbl.toLowerCase()}</option>)}
        </Sel>
        <Sel valor={acao} onChange={v => f.set('tbAcao', v)}>
          <option value="">Qualquer ação no registro</option>
          {['alterar', 'criar', 'manter'].map(k => <option key={k} value={k}>Tem item que {tbAc(k).lbl}</option>)}
        </Sel>
        <Sel valor={cx} onChange={v => f.set('tbCx', v)}>
          <option value="">Todas as complexidades de hoje</option>
          {['Alta', 'Média', 'Baixa'].map(l => <option key={l} value={l}>Hoje é complexidade {l}</option>)}
        </Sel>
        <Sel valor={f.get('tbSort')} onChange={v => f.set('tbSort', v)}>
          <option value="vol">Maior volume hoje (12 meses)</option>
          <option value="cx">Mais complexos hoje</option>
          <option value="cxNew">Mais complexos no TO BE</option>
          <option value="novos">Mais itens novos</option>
          <option value="vars">Mais variáveis no TO BE</option>
          <option value="name">Nome (A→Z)</option>
        </Sel>
      </>}
      card={(o: any, aberto, alternar) => <TbCard key={o.sys_id} o={o} aberto={aberto} alternar={alternar} />} />);
}

/* Volume e conversacional dentro do card do item. O detalhe completo mora na aba Conversacional. */
import { codeLabel, convMeta } from '../core/volconv';
import { fmt } from '../core/utils';
import { S } from '../store';
import { EmptySec, Flag, Kv } from './blocks';

export function VolConvSection({ item }: { item: any }) {
  const v = item._.vol, c = item._.conv, m = convMeta(c.veredito);
  if (!v.presente && !c.avaliado) {
    return <EmptySec msg="Este export não traz volume nem avaliação de conversacional para os itens." />;
  }
  return (
    <>
      <Kv pairs={[
        ['Posição por volume', v.medido ? <><b>{fmt(v.rank)}º</b> de {fmt(S.items.length)}</> : <span className="ign">não medido</span>],
        ['Share do catálogo', v.medido ? v.share.toFixed(2) + '%' : <span className="ign">—</span>],
        v.campo ? ['Contado pelo campo', <><code>{v.campo}</code> em <code>{v.tabela}</code></>] : null,
        v.em ? ['Medido em', v.em, true] : null,
        ['Conversacional', c.avaliado
          ? <><span className={'stat ' + m.cls}>{m.lbl}</span>{c.vazio && <> <Flag k="off">formulário vazio</Flag></>}</>
          : <span className="ign">não avaliado neste export</span>],
        c.avaliado ? ['Bloqueadores / avisos', fmt(c.bloq.length) + ' / ' + fmt(c.avisos.length)] : null
      ]} />
      {v.medido ? (
        <div className="tbl-scroll"><table className="tbl">
          <thead><tr><th>Janela</th><th>Chamados</th></tr></thead>
          <tbody>
            <tr><td>Últimos 90 dias</td><td className="num">{fmt(v.d90)}</td></tr>
            <tr><td>Últimos 12 meses</td><td className="num">{fmt(v.m12)}</td></tr>
            <tr><td>Desde sempre</td><td className="num"><b>{fmt(v.total)}</b></td></tr>
          </tbody></table></div>
      ) : <EmptySec msg="O export não encontrou por qual campo contar os chamados deste item, então não houve medição — o que é diferente de não ter demanda." />}
      {c.bloq.length > 0 && (
        <div className="cond-wrap" style={{ marginTop: 11 }}><div className="cl">O que bloqueia na Virtual Agent</div>
          {c.bloq.map((b: any, n: number) => (
            <span key={n}><span className="pill excl" title={(b.detail || '') + (b.onde ? ' — em ' + b.onde : '')}>{codeLabel(b.code)}</span>{' '}</span>))}
        </div>)}
      <p className="env-note" style={{ marginTop: 12 }}>O detalhe completo, com o que cada
        bloqueador afeta, está na aba <b>Conversacional</b>.</p>
    </>);
}

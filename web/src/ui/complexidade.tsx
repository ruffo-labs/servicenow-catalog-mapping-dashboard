/* As duas notas de complexidade: a do item (com a justificativa) e a do processo. */
import type { ReactNode } from 'react';
import { CX } from '../core/complexidade';
import { fmt } from '../core/utils';
import { CX_CLASS } from './cores';
import { Play } from './icons';

export const CxBadge = ({ cx }: { cx: any }) => (
  <span className={'stat ' + CX_CLASS[cx.level]} title={`Complexidade do item: ${cx.level} — ${cx.score} pontos`}>{cx.level}</span>
);

/* a segunda nota: quantos flows o item aciona por nome. Mesma escala de cor,
   rótulo diferente — são duas perguntas, não duas medidas da mesma coisa. */
export function ProcBadge({ p }: { p: any }) {
  const t = `Complexidade do processo: ${p.proprios} flow(s) acionado(s) por nome`
    + (p.tabela ? ` · ${p.tabela} de gatilho na tabela, fora da nota` : '');
  return <span className={'stat ' + CX_CLASS[p.level] + ' proc'} title={t}><Play />processo {p.level.toLowerCase()}</span>;
}

/* o cabeçalho do bloco de flows: a nota de processo e de que ela é feita */
export function ProcResumo({ p }: { p: any }) {
  return (
    <div className="proc-head">
      <ProcBadge p={p} />
      <span className="m"><b>{fmt(p.proprios)}</b> flow(s) acionado(s) por nome
        {p.tabela ? <> · <b>{fmt(p.tabela)}</b> com gatilho na tabela, que alcança{p.tabela === 1 ? '' : 'm'} este item sem ser dele</> : null}</span>
    </div>);
}

/* a justificativa da nota, para quando alguém perguntar "por que Alta?" */
export function CxSection({ item }: { item: any }) {
  const cx = item._.cx;
  const pct = Math.min(100, Math.round((cx.score / CX.faixas.alta) * 100));
  const linhas: ReactNode[] = cx.parts.filter((p: any) => p.pts > 0 || p.ef > 0).map((p: any) => (
    <tr key={p.key}>
      <td>{p.label}<br /><small style={{ color: 'var(--ink-3)' }}>{p.note}</small></td>
      <td className="num">{fmt(p.own)}</td>
      <td className="num">{p.inh ? fmt(Math.round(p.inh)) : '—'}</td>
      <td className="num">{fmt(p.ef)}</td>
      <td className="num"><b style={{ color: 'var(--ink)' }}>{p.pts ? fmt(p.pts) : '—'}</b></td>
    </tr>));

  return (
    <>
      <div className="cx-head">
        <div className="cx-meter">
          <div className="cx-track"><div className={'cx-fill ' + CX_CLASS[cx.level]} style={{ width: pct + '%' }} /></div>
          <div className="cx-scale">
            <span className={cx.level === 'Baixa' ? 'on' : ''}>Baixa · até {CX.faixas.media - 1}</span>
            <span className={cx.level === 'Média' ? 'on' : ''}>Média · {CX.faixas.media}–{CX.faixas.alta - 1}</span>
            <span className={cx.level === 'Alta' ? 'on' : ''}>Alta · {CX.faixas.alta}+</span>
          </div>
        </div>
        <div className="cx-num"><b>{fmt(cx.score)}</b><small>pontos · {cx.level}</small></div>
      </div>
      {cx.triggers.length > 0 && (
        <div className="note" style={{ background: '#2a1a1a', borderColor: '#5a2b2b', borderLeftColor: '#d03b3b', marginBottom: 11 }}>
          <div className="t" style={{ color: '#e66767' }}>Classificado como Alta por regra direta</div>
          {cx.triggers.join(' · ')}
        </div>)}
      <div className="tbl-scroll"><table className="tbl">
        <thead><tr><th>Sinal</th><th>Do item</th><th>De var. sets</th><th>Efetivo</th><th>Pontos</th></tr></thead>
        <tbody>{linhas}</tbody>
      </table></div>
      <p style={{ fontSize: '11.5px', color: 'var(--ink-3)', margin: '10px 0 0', lineHeight: 1.6 }}>
        O que vem de variable set entra com peso reduzido quanto mais compartilhado ele for —
        um conjunto presente em quase todos os itens é infraestrutura, não complexidade deste item.
        Macros contam por inteiro venham de onde vierem.
        Os flows não entram nesta nota: viraram a <b>complexidade do processo</b>, no bloco de flows.
      </p>
    </>);
}

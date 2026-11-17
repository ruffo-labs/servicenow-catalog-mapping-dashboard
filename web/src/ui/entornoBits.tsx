/* Peças dos cards do entorno (SLA/OLA, notificações, reports). */
import { Link } from 'react-router-dom';
import { arr, fmt, isTrue, itens } from '../core/utils';
import { S } from '../store';
import { rotaItem, rotaReg } from '../views';
import { Check, Warn } from './icons';

/* Os itens nomeados na condição. A marca de exclusão não é decoração: sem ela
   a lista afirmaria o contrário do que a condição faz. */
function CitePills({ cites }: { cites: any[] }) {
  if (!cites.length) return <span className="ign">nenhum item de catálogo nomeado na condição</span>;
  return <>{cites.map((c, n) => {
    const exc = c.mode === 'exc';
    const cls = 'pill' + (exc ? ' excl' : '');
    const tip = exc ? 'A condição nomeia este item para EXCLUÍ-LO' : 'A condição nomeia este item para incluí-lo';
    const txt = (exc ? '≠ ' : '') + c.label;
    return (
      <span key={n}>{c.item
        ? <Link className={cls} to={rotaItem(c.item.sys_id)} title={tip + ' — clique para abrir o item'}>{txt}</Link>
        : <span className={cls} title={tip + ' — item fora deste export'}>{txt}</span>}{' '}</span>);
  })}</>;
}

export function CiteBlock({ rec }: { rec: any }) {
  const c = rec._.cites;
  if (!c.length) return null;
  const label = rec._.nExc
    ? `Itens nomeados na condição — ${fmt(rec._.nInc)} incluído(s), ${fmt(rec._.nExc)} excluído(s)`
    : `Itens nomeados na condição (${fmt(c.length)})`;
  return <div className="cond-wrap"><div className="cl">{label}</div><CitePills cites={c} /></div>;
}

/* As ofertas que este registro do entorno alcança. Dois caminhos, e a tela
   separa: a condição nomear a oferta é vínculo do registro; a oferta apontar
   este SLA pelo nome é o contrário — quem aponta é ela. */
export function OffBlock({ rec }: { rec: any }) {
  const dir = arr(rec._.offs), inv = arr(rec._.offSla);
  if (!dir.length && !inv.length) return null;
  const pills = (l: any[]) => l.map(o => (
    <span key={o.sys_id}><Link className="pill" to={rotaReg('offer', o.sys_id)} title="Abrir na aba Service Offering">{o.name}</Link>{' '}</span>));
  return (
    <>
      {dir.length > 0 && <div className="cond-wrap"><div className="cl">Service offerings nomeadas na condição ({fmt(dir.length)})</div>{pills(dir)}</div>}
      {inv.length > 0 && <div className="cond-wrap"><div className="cl">Service offerings que apontam este SLA pelo nome ({fmt(inv.length)})</div>{pills(inv)}</div>}
    </>);
}

/* a tabela de caso é o vínculo implícito: vale para todos os itens dela */
export function TablePill({ t }: { t?: string }) {
  if (!t) return <span className="pill">sem tabela</span>;
  const n = (S.tableItems.get(t) || []).length;
  const tip = n ? 'Vale para os ' + fmt(n) + ' itens que gravam nesta tabela' : 'Nenhum item analisado grava nesta tabela';
  return <span className="pill" title={tip}><code>{t}</code>{n ? ' · ' + itens(n) : ''}</span>;
}

export const OnOff = ({ v }: { v: unknown }) => isTrue(v)
  ? <span className="stat good"><Check />ativo</span>
  : <span className="stat warn"><Warn />inativo</span>;

/* marca de citação no cabeçalho do card */
export function CiteTag({ rec }: { rec: any }) {
  if (!rec._.cites.length) return null;
  const soExc = rec._.nExc && !rec._.nInc;
  return <span className={'pill ' + (soExc ? 'excl' : 'cite')}>{soExc ? 'exclui' : 'cita'} {itens(rec._.cites.length)}</span>;
}

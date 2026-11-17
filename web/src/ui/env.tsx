/* O entorno do item: a seção que cruza o item com SLA/OLA, notificações e reports.
   O cuidado central é não misturar os dois níveis de vínculo: o que nomeia o item
   na condição e o que vale para a tabela de caso inteira são coisas diferentes, e
   um total somando os dois não significaria nada. */
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fmt } from '../core/utils';
import { S } from '../store';
import { rotaReg } from '../views';
import { EmptySec, SimNao, SubCard } from './blocks';
import { C } from './cores';
import { Bell, Chart, Clock } from './icons';

interface Tipo {
  lbl: string; aba: string; ico: ReactNode; cols: string[];
  row: (x: any) => ReactNode[]; nome: (x: any) => string;
}

const KIND: Record<string, Tipo> = {
  sla: {
    lbl: 'SLA e OLA', aba: 'sla', ico: <Clock />,
    cols: ['Nome', 'Tipo', 'Alvo', 'Duração', 'Ativo'],
    row: s => [s._.kind, s._.alvo, s._.dur || '—', <SimNao v={s.active} />],
    nome: s => s.name
  },
  notif: {
    lbl: 'Notificações', aba: 'notif', ico: <Bell />,
    cols: ['Nome', 'Dispara', 'Como é gerada', 'Ativa'],
    row: n => [n._.quando, n._.gen, <SimNao v={n.active} />],
    nome: n => n.name
  },
  rep: {
    lbl: 'Reports', aba: 'rep', ico: <Chart />,
    cols: ['Título', 'Tipo', 'Dono'],
    row: r => [r.type || '—', r._.dono || '—'],
    nome: r => r.title
  }
};

/* o balde da tabela pode ter centenas de registros; a aba dedicada mostra todos */
const ENV_CAP = 40;

function EnvTable({ kind, list }: { kind: string; list: any[] }) {
  const M = KIND[kind];
  const mais = list.length - ENV_CAP;
  return (
    <>
      <div className="tbl-scroll env-scroll"><table className="tbl">
        <thead><tr>{M.cols.map(c => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>
          {list.slice(0, ENV_CAP).map(x => (
            <tr key={x.sys_id}>
              <td><Link className="pill" to={rotaReg(M.aba, x.sys_id)} title={'Abrir na aba ' + M.lbl}>{M.nome(x) || '(sem nome)'}</Link></td>
              {M.row(x).map((c, n) => <td key={n}>{c}</td>)}
            </tr>))}
        </tbody></table></div>
      {mais > 0 && <p className="env-more">e mais {fmt(mais)} — a lista completa está na aba {M.lbl}.</p>}
    </>);
}

function Bloco({ titulo, kind, list }: { titulo: string; kind: string; list: any[] }) {
  if (!list.length) return null;
  return (
    <>
      <div className="cond-wrap"><div className="cl">{titulo} — {fmt(list.length)}</div></div>
      <EnvTable kind={kind} list={list} />
    </>);
}

function Grupo({ i, kind }: { i: any; kind: string }) {
  const e = S.env.get(i.sys_id)[kind];
  const M = KIND[kind];
  const t = i.table_name || '';
  const total = e.cita.length + e.exclui.length + e.tabela.length;

  const partes: ReactNode[] = [];
  if (e.cita.length) partes.push(<><b>{fmt(e.cita.length)}</b> nomeia(m) este item</>);
  if (e.exclui.length) partes.push(<><b>{fmt(e.exclui.length)}</b> exclui(em) este item</>);
  if (e.tabela.length) partes.push(<><b>{fmt(e.tabela.length)}</b> pela tabela</>);
  const small = partes.length
    ? partes.map((p, n) => <span key={n}>{n > 0 && ' · '}{p}</span>)
    : 'nada encontrado para este item';

  return (
    <SubCard head={<>{M.ico} {M.lbl}</>} small={small}
      right={<span className={'badge' + (total ? '' : ' zero')} style={{ ['--bc' as string]: C.env } as any}><span className="dot" /><b>{fmt(total)}</b></span>}>
      {() => total ? (
        <>
          <Bloco titulo="Nomeiam este item na condição" kind={kind} list={e.cita} />
          <Bloco titulo="Excluem este item explicitamente" kind={kind} list={e.exclui} />
          <Bloco titulo={'Valem para a tabela ' + (t || '—') + ', sem nomear o item'} kind={kind} list={e.tabela} />
        </>
      ) : <EmptySec msg={t ? 'Nada nesta categoria alcança a tabela ' + t + '.'
                           : 'Este item não declara tabela destino, então não dá para ligar nada a ele.'} />}
    </SubCard>);
}

export function EnvSection({ item }: { item: any }) {
  if (!S.env.has(item.sys_id)) return <EmptySec msg="Entorno não calculado para este item." />;
  const t = item.table_name || '';
  return (
    <>
      <p className="env-note">Notificações, SLAs e reports não pertencem ao item: pertencem à
        tabela de caso em que ele grava{t ? <> (<code>{t}</code>)</> : null}. Por isso a lista separa
        {' '}<b>o que nomeia este item na condição</b> do <b>que vale para a tabela inteira</b> —
        somar os dois daria um número que não quer dizer nada.</p>
      {['sla', 'notif', 'rep'].map(k => <Grupo key={k} i={item} kind={k} />)}
    </>);
}

export function envTotal(i: any): number {
  const e = S.env.get(i.sys_id);
  if (!e) return 0;
  return ['sla', 'notif', 'rep'].reduce((a, k) => a + e[k].cita.length + e[k].exclui.length + e[k].tabela.length, 0);
}


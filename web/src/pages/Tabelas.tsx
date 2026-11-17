/* Aba Tabelas: para onde os itens gravam e quais são. Uma linha por tabela
   destino, com a contagem e a barra de proporção; abrindo, os itens e as tabelas
   de task do mesmo escopo. O que roda nessas tabelas (SLA, notificação, report)
   continua nas abas do entorno: aqui é o mapa, não o comportamento. */
import { useState } from 'react';
import { fmt } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Chev } from '../ui/icons';
import { ItemPills } from '../ui/pills';

function TaskRows({ list }: { list: any[] }) {
  return (
    <div className="tbl-scroll"><table className="tbl ttbl">
      <thead><tr><th>Tabela de task</th><th>Nome na instância</th><th>Herda de</th></tr></thead>
      <tbody>
        {list.map(t => (
          <tr key={t.name}>
            <td className="mono">{t.name}{t.direta && <> <span className="flag map">herda do caso</span></>}</td>
            <td>{t.label || '—'}</td>
            <td className="mono">{t.extends || '—'}</td>
          </tr>))}
      </tbody>
    </table></div>);
}

export function Tabelas() {
  useCatalogo();
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const alternar = (k: string) => setAbertas(s => { const n = new Set(s); n.has(k) ? n.delete(k) : n.add(k); return n; });

  const linhas: { t: string; items: any[] }[] = [...S.tableItems.entries()]
    .map(([t, items]: [string, any[]]) => ({ t, items }))
    .sort((a, b) => b.items.length - a.items.length);
  const semTabela = S.items.filter((i: any) => !i.table_name);
  if (semTabela.length) linhas.push({ t: '', items: semTabela });

  const max = Math.max(1, ...linhas.map(l => l.items.length));
  const tot = S.items.length;
  const tasksDe = (t: string): any[] => S.taskTables.get(t) || [];

  const comTask = linhas.filter(l => tasksDe(l.t).length);
  const nTasks = ([...S.taskTables.values()] as any[][]).reduce((s, v) => s + v.length, 0) + S.taskOrfas.length;

  return (
    <div className="page">
      <div className="page-head">
        <h2>Tabelas de destino</h2>
        <p>Para onde os {fmt(tot)} itens gravam. {fmt(linhas.length)} tabela(s) no total —
          clique numa linha para ver os itens e as tabelas de task ligadas a ela.</p>
      </div>

      <div className="tmaps">
        {linhas.map(l => {
          const key = l.t || '(sem tabela)';
          const aberta = abertas.has(key);
          const pct = (l.items.length / max) * 100;
          const share = tot ? ((l.items.length / tot) * 100).toFixed(1) : '0';
          const tasks = tasksDe(l.t);
          return (
            <div key={key} className={'tmap-row' + (aberta ? ' open' : '')}>
              <button className="tmap-head" aria-expanded={aberta} onClick={() => alternar(key)}>
                <Chev />
                <span className="nm">{l.t ? <code>{l.t}</code> : <span className="ign">sem tabela destino</span>}</span>
                <span className="bar-track">
                  <span className="bar-fill" style={{ width: pct.toFixed(1) + '%' }} />
                  <span className="bar-val">{fmt(l.items.length)}</span>
                </span>
                <span className="pc">{share}%</span>
                <span className="tk">{tasks.length ? fmt(tasks.length) + ' task' : ''}</span>
              </button>
              {aberta && (
                <div className="tmap-items">
                  <div className="tmap-grp">Itens que gravam aqui<span className="n">{fmt(l.items.length)}</span></div>
                  <ItemPills items={l.items} />
                  {tasks.length > 0 && (
                    <>
                      <div className="tmap-grp">Tabelas de task do mesmo escopo<span className="n">{fmt(tasks.length)}</span></div>
                      <TaskRows list={tasks} />
                    </>)}
                </div>)}
            </div>);
        })}
      </div>

      {nTasks > 0 && (
        <>
          <div className="page-head" style={{ marginTop: 26 }}>
            <h2>Tabelas relacionadas</h2>
            <p>As {fmt(nTasks)} tabelas de task do export, agrupadas pela tabela de caso do mesmo
              escopo da aplicação. É o nome que liga as duas — a coluna <i>herda de</i> está aí
              para conferir.</p>
          </div>
          <div className="tmaps">
            {comTask.map(l => (
              <div key={l.t} className="tmap-rel">
                <div className="tmap-rel-h"><code>{l.t}</code>
                  <span className="n">{fmt(tasksDe(l.t).length)} tabela(s) de task</span></div>
                <TaskRows list={tasksDe(l.t)} />
              </div>))}
            {S.taskOrfas.length > 0 && (
              <div className="tmap-rel">
                <div className="tmap-rel-h"><span className="ign">sem tabela de caso correspondente</span>
                  <span className="n">{fmt(S.taskOrfas.length)}</span></div>
                <TaskRows list={S.taskOrfas} />
              </div>)}
          </div>
        </>)}
    </div>);
}

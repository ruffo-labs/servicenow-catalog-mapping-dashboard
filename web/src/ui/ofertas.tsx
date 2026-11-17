/* Service offerings: a tabela de um bloco e a seção dentro do card do item. */
import { Link } from 'react-router-dom';
import { arr, disp, fmt, has, num } from '../core/utils';
import { S } from '../store';
import { rotaReg } from '../views';
import { EmptySec, Kv, SubCard } from './blocks';
import { C } from './cores';

const pt = (a: any, b: any) => String(a).localeCompare(String(b), 'pt-BR');

/* a tabela de ofertas de um bloco, usada no card do item e no card da oferta */
export function OffTable({ lista }: { lista: any[] }) {
  if (!lista.length) return <EmptySec msg="Nenhuma oferta nesta lista." />;
  return (
    <div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Oferta</th><th>Número</th><th>Status</th><th>Grupo de suporte</th><th>SLA</th><th>Aprovação</th></tr></thead>
      <tbody>
        {lista.slice().sort((a, b) => pt(a.name, b.name)).map((o, n) => (
          <tr key={(o.sys_id || '') + n}>
            <td>{S.offerById.has(o.sys_id)
              ? <Link className="pill" to={rotaReg('offer', o.sys_id)} title="Abrir na aba Service Offering">{o.name || '(sem nome)'}</Link>
              : <span className="pill" title="Esta oferta não está no arquivo do mapeamento carregado">{o.name || '(sem nome)'}</span>}</td>
            <td className="mono">{o.number || '—'}</td>
            <td>{o._.semStatus ? <span className="ign">—</span>
              : o._.ativa ? <span className="yes">Operacional</span>
              : <span className="no">{o.operational_status_label || '—'}</span>}</td>
            <td>{o._.grupo || '—'}</td>
            <td>{o._.sla || '—'}</td>
            <td>{o._.aprova ? <span className="yes">Sim</span> : <span className="ign">—</span>}</td>
          </tr>))}
      </tbody></table></div>);
}

/* ---------- a seção dentro do card do item ---------- */
export function OffSection({ item }: { item: any }) {
  const blocos = arr(item.reference_choices);
  if (!blocos.length) return <EmptySec msg="Este item não apresenta nenhuma lista de ofertas." />;

  return <>{blocos.map((b: any, k: number) => {
    const vars = arr(b.variables);
    const ops = arr(b.options).map((o: any) => S.offOf.get(o)).filter(Boolean);
    const titulo = vars.length === 1 ? vars[0].name : (b.reference_table || 'lista de referência');
    const n = arr(b.options).length;
    return (
      <SubCard key={k} head={titulo}
        small={<><code>{b.reference_table}</code> · {fmt(n)} oferta(s)</>}
        right={<span className="badge" style={{ ['--bc' as string]: C.offer } as any}><span className="dot" /><b>{ops.filter((o: any) => o._.ativa).length}</b> operacionais</span>}>
        {() => (
          <>
            <Kv pairs={[
              ['Tabela de referência', b.reference_table || '—', true],
              ['Campo que liga ao item', b.link || '—', true],
              ['Tipo de filtro', b.qualifier_mode === 'advanced' ? 'script (advanced)' : 'condição (simple)'],
              has(b.filter) ? ['Filtro', <code className="clamp" title={b.filter}>{b.filter}</code>] : null,
              ['Ofertas devolvidas', <>{fmt(n)}{n !== num(b.total) && <> <span className="ign">(o export declara {b.total})</span></>}</>]
            ]} />
            {vars.length > 0 && (
              <div className="tbl-scroll"><table className="tbl">
                <thead><tr><th>Variável que apresenta</th><th>Origem</th><th>Reference qualifier</th></tr></thead>
                <tbody>
                  {vars.map((v: any, i: number) => (
                    <tr key={i}>
                      <td className="mono">{v.name || '—'}</td>
                      <td>{v.origin === 'variable_set' ? <>variable set: <b>{disp(v.variable_set)}</b></> : <span className="ign">própria do item</span>}</td>
                      <td>{has(v.reference_qual) ? <code className="clamp" title={v.reference_qual}>{v.reference_qual}</code> : <span className="ign">sem qualifier</span>}</td>
                    </tr>))}
                </tbody></table></div>)}
            <OffTable lista={ops} />
          </>)}
      </SubCard>);
  })}</>;
}

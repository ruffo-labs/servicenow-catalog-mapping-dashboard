/* Aba Flows: os flows vistos de fora do item. O export lista o mesmo flow uma
   vez por item que o dispara; aqui cada um aparece uma vez só. */
import { Link } from 'react-router-dom';
import { fmt, isTrue, itens, has } from '../core/utils';
import { S, useCatalogo } from '../store';
import { rotaItem } from '../views';
import { Kv, Note, SimNao, SysId } from '../ui/blocks';
import { CondBlock } from '../ui/Cond';
import { Chev, Play, Warn } from '../ui/icons';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { Opcoes, Sel, useFiltros } from '../ui/lista';

const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

export function Flows() {
  useCatalogo();
  const f = useFiltros({ flowSort: 'items' });
  const [tabela, exec, vinculo] = ['flowTable', 'flowExec', 'flowLink'].map(f.get);

  const lista = S.flows.filter((x: any) => {
    if (f.q && !x._.blob.includes(f.q)) return false;
    if (tabela && x.trigger_table !== tabela) return false;
    if (exec === 'com' && !x._.execs) return false;
    if (exec === 'sem' && x._.execs) return false;
    if (vinculo === 'item' && !x._.cita) return false;
    if (vinculo === 'tabela' && x._.cita) return false;
    return true;
  }).slice().sort(({
    items: (a: any, b: any) => b._.items.length - a._.items.length || pt(a.name, b.name),
    execs: (a: any, b: any) => b._.execs - a._.execs,
    name: (a: any, b: any) => pt(a.name, b.name)
  } as Record<string, any>)[f.get('flowSort')]);

  const tabelas = [...new Set<string>(S.flows.map((x: any) => x.trigger_table).filter(Boolean))].sort(pt);

  return (
    <ListaCards f={f} lista={lista} total={S.flows.length} unit="flows"
      barra={<>
        <Sel valor={tabela} onChange={v => f.set('flowTable', v)}><Opcoes lista={tabelas} qualquer="Todas as tabelas de gatilho" /></Sel>
        <Sel valor={exec} onChange={v => f.set('flowExec', v)}>
          <option value="">Com e sem execução</option>
          <option value="com">Só com execução</option>
          <option value="sem">Só sem execução</option>
        </Sel>
        <Sel valor={vinculo} onChange={v => f.set('flowLink', v)}>
          <option value="">Qualquer gatilho</option>
          <option value="item">Só os que nomeiam o item</option>
          <option value="tabela">Só os de gatilho na tabela</option>
        </Sel>
        <Sel valor={f.get('flowSort')} onChange={v => f.set('flowSort', v)}>
          <option value="items">Mais itens atendidos</option>
          <option value="execs">Mais execuções</option>
          <option value="name">Nome (A→Z)</option>
        </Sel>
      </>}
      card={(fl: any, aberto, alternar) => {
        const n = fl._.items.length;
        return (
          <CardSimples key={fl.sys_id} id={fl.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{fl.name || '(sem nome)'}</p>
                <div className="en">{fl.trigger_type || ''} {fl.trigger_table || ''}</div></div>
              {fl._.execs > 0
                ? <span className="stat good"><Play />{fmt(fl._.execs)} execuções</span>
                : <span className="stat warn"><Warn />sem execução</span>}
            </>}
            meta={<>
              <span className="pill">{fl.status || '—'}</span>
              {!isTrue(fl.active) && <span className="pill">inativo</span>}
              <span className="pill">disparado por {itens(n)}</span>
              {fl._.cita
                ? <span className="pill cite" title={`A condição do gatilho nomeia ${itens(fl._.citados.length)}`}>nomeia o item</span>
                : <span className="pill excl" title="A condição não cita item nenhum: o gatilho vale para a tabela inteira, e os itens abaixo aparecem por gravarem nela">gatilho na tabela</span>}
              {fl._.scopeMix && <span className="pill multi">medições de escopos diferentes</span>}
            </>}>
            {() => (
              <>
                <Kv pairs={[
                  ['Tabela do gatilho', fl.trigger_table || '—', true],
                  ['Tipo de gatilho', fl.trigger_type || '—'],
                  ['Status', fl.status || '—'],
                  ['Ativo', <SimNao v={fl.active} />],
                  has(fl.run_trigger) ? ['Reexecução', fl.run_trigger] : null,
                  ['sys_id', <SysId id={fl.sys_id} />, true]
                ]} />
                <CondBlock title="Condição do gatilho" raw={fl.trigger_condition} label={fl.trigger_condition} />
                {fl._.scopeMix && <Note title="Por que as contagens divergem"
                  body="Este flow foi medido com escopos diferentes conforme o item: umas linhas contam só as execuções daquele item, outras contam todas as execuções da tabela. Os números abaixo não são comparáveis entre si." />}
                <div style={{ marginTop: 11 }}>
                  <div className="tbl-scroll"><table className="tbl">
                    <thead><tr><th>Item que dispara</th><th>Execuções</th><th>Escopo da medição</th><th>Última</th></tr></thead>
                    <tbody>
                      {fl._.rows.slice().sort((a: any, b: any) => b.count - a.count).map((r: any, k: number) => (
                        <tr key={k}>
                          <td><Link className="pill" to={rotaItem(r.item.sys_id)} title="Abrir este item na aba Itens">{r.item.name}</Link></td>
                          <td className="num">{fmt(r.count)}</td>
                          <td>{r.scope === 'table' ? 'tabela inteira' : r.scope === 'item' ? 'apenas deste item' : '—'}
                            {r.sample ? <> <span className="ign">(amostra de {r.sample})</span></> : null}</td>
                          <td className="mono">{r.last || '—'}</td>
                        </tr>))}
                    </tbody></table></div>
                </div>
              </>)}
          </CardSimples>);
      }} />);
}

/* Aba Variable Sets: os conjuntos vistos de fora do item — onde cada um é usado e o que contém. */
import { itens, stripHtml } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Badge, Kv, Note, SysId } from '../ui/blocks';
import { C } from '../ui/cores';
import { MultiRowPill, isMultiRow } from '../ui/form';
import { Check, Chev } from '../ui/icons';
import { VsetInner } from '../ui/listas';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { Sel, useFiltros } from '../ui/lista';

const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

export function VariableSets() {
  useCatalogo();
  const f = useFiltros({ vsSort: 'usage' });
  const tipo = f.get('vsType');

  const lista = S.vsets.filter((v: any) => {
    if (f.q && !v._.blob.includes(f.q)) return false;
    if (tipo === 'multi' && !isMultiRow(v)) return false;
    if (tipo === 'single' && isMultiRow(v)) return false;
    return true;
  }).slice().sort(({
    usage: (a: any, b: any) => b._.users.length - a._.users.length || pt(a.title, b.title),
    name: (a: any, b: any) => pt(a.title, b.title),
    vars: (a: any, b: any) => b._.n.vars - a._.n.vars
  } as Record<string, any>)[f.get('vsSort')]);

  return (
    <ListaCards f={f} lista={lista} total={S.vsets.length} unit="variable sets"
      barra={<>
        <Sel valor={tipo} onChange={v => f.set('vsType', v)}>
          <option value="">Multi-linha e linha única</option>
          <option value="multi">Só multi-linha</option>
          <option value="single">Só linha única</option>
        </Sel>
        <Sel valor={f.get('vsSort')} onChange={v => f.set('vsSort', v)}>
          <option value="usage">Mais reaproveitados</option>
          <option value="name">Nome (A→Z)</option>
          <option value="vars">Mais variáveis</option>
        </Sel>
      </>}
      card={(vs: any, aberto, alternar) => {
        const n = vs._.users.length;
        return (
          <CardSimples key={vs.sys_id} id={vs.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{vs.title || vs.internal_name}</p><div className="en">{vs.internal_name}</div></div>
              {n > 1 ? <span className="stat good"><Check />reaproveitado</span> : <span className="stat mute">exclusivo</span>}
            </>}
            meta={<>{isMultiRow(vs) && <MultiRowPill />}<span className="pill">usado em {itens(n)}</span></>}
            extra={<div className="badges">
              <Badge color={C.vars} label={['variável', 'variáveis']} n={vs._.n.vars} />
              <Badge color={C.uip} label={['policy', 'policies']} n={vs._.n.uip} />
              <Badge color={C.cs} label={['script', 'scripts']} n={vs._.n.cs} />
            </div>}
            depois={() => <VsetInner vs={vs} />}>
            {() => (
              <>
                {vs.description ? <Note title="Descrição" body={stripHtml(vs.description)} /> : null}
                <div className="cond-wrap"><div className="cl">Usado nos itens</div>
                  {n ? vs._.users.map((o: any) => <span key={o.sys_id}><span className="pill">{o.name}</span>{' '}</span>)
                     : <span className="ign">nenhum</span>}</div>
                <Kv pairs={[['sys_id', <SysId id={vs.sys_id} />, true], ['Ordem', vs.order], ['Layout', vs.layout]]} />
              </>)}
          </CardSimples>);
      }} />);
}

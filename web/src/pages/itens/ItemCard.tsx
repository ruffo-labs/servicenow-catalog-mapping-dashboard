import { arr, disp, has, stripHtml, understanding } from '../../core/utils';
import { flowsOf } from '../../core/complexidade';
import { Badge, CodeBox, Kv, Note, Section, SysId, srcOf } from '../../ui/blocks';
import { CxBadge, CxSection, ProcBadge, ProcResumo } from '../../ui/complexidade';
import { C, CX_COLOR } from '../../ui/cores';
import { EnvSection, envTotal } from '../../ui/env';
import { VarsBlock } from '../../ui/form';
import { Chev, Svc, Tag } from '../../ui/icons';
import { CritsList, FlowsList, PoliciesList, ScriptsList, VsetsList } from '../../ui/listas';
import { OffSection } from '../../ui/ofertas';
import { VolConvSection } from '../../ui/volconv';

function matchHint(i: any, q: string) {
  if (!q) return null;
  const onde = Object.keys(i._.fields).filter(k => i._.fields[k].includes(q));
  if (!onde.length || (onde.length === 1 && onde[0] === 'nome')) return null;
  return <div className="match-hint">encontrado em: {onde.join(', ')}</div>;
}

function Mapeamento({ i }: { i: any }) {
  const u = understanding(i.script);
  return (
    <>
      <Kv pairs={[
        ['Tabela destino', i.table_name || '—', true],
        ['Classe', i.sys_class_name === 'sc_cat_item_producer' ? 'Record Producer' : i.sys_class_name, true],
        ['Redirecionamento', i.redirect_url || '—', true],
        ['Ordem', i.order || '—'],
        ['Estado', i.state || 'rascunho'],
        ['Service catalog', i._.catalog || '—'],
        ['Categoria', i._.cat || '—'],
        has(i.workflow) ? ['Workflow', disp(i.workflow)] : null,
        has(i.flow_designer_flow) ? ['Flow (direto)', disp(i.flow_designer_flow)] : null,
        ['sys_id', <SysId id={i.sys_id} />, true]
      ]} />
      {i._.desc ? <Note title="Descrição ao usuário" body={i._.desc} /> : null}
      {u ? <Note title="Script de mapeamento (record producer)" body={u} /> : null}
      <CodeBox titulo="Script de mapeamento (record producer)" src={srcOf(i.script)} />
      {has(i.post_insert_script) ? <Note title="Script pós-inserção" body={stripHtml(i.post_insert_script)} /> : null}
      {has(i.save_script) ? <Note title="Script ao salvar" body={stripHtml(i.save_script)} /> : null}
    </>);
}

function ItemBody({ i }: { i: any }) {
  const n = i._.n;
  return (
    <div className="card-body">
      <Section color={CX_COLOR[i._.cx.level]} label={'Complexidade ' + i._.cx.level} count={i._.cx.score}>{() => <CxSection item={i} />}</Section>
      <Section color={C.vars} label="Mapeamento e identificação">{() => <Mapeamento i={i} />}</Section>
      <Section color={C.vars} label="Variáveis do formulário" count={n.vars}>
        {() => <VarsBlock vars={arr(i.catalog_variables)} sets={i.catalog_variable_sets} />}
      </Section>
      <Section color={C.vsets} label="Variable Sets" count={n.vsets}>{() => <VsetsList item={i} />}</Section>
      <Section color={C.uip} label="UI Policies" count={n.uip}>{() => <PoliciesList list={arr(i.catalog_ui_policies)} />}</Section>
      <Section color={C.cs} label="Client Scripts" count={n.cs}>{() => <ScriptsList list={arr(i.catalog_client_script)} />}</Section>
      <Section color={C.offer} label="Service Offerings" count={n.offer}>{() => <OffSection item={i} />}</Section>
      <Section color={C.flow} label="Flows acionados" count={n.flow}>
        {() => <><ProcResumo p={i._.cxp} /><FlowsList list={flowsOf(i)} item={i} /></>}
      </Section>
      <Section color={C.crit} label="Restrições de acesso" count={n.crit}>{() => <CritsList links={arr(i.catalog_not_available_for)} />}</Section>
      <Section color={C.env} label="Volume e conversacional" count={i._.vol.medido ? i._.vol.total : null}>{() => <VolConvSection item={i} />}</Section>
      <Section color={C.env} label="Entorno do item" count={envTotal(i)}>{() => <EnvSection item={i} />}</Section>
    </div>);
}

export function ItemCard({ item: i, open, onToggle, q }: { item: any; open: boolean; onToggle: () => void; q: string }) {
  const n = i._.n;
  return (
    <article className={'card' + (open ? ' open' : '')} data-id={i.sys_id}>
      <button className="card-head" aria-expanded={open} onClick={onToggle}>
        <div className="ch-top">
          <Chev />
          <div className="ch-title">
            <p className="nm">{i.name}</p>
            <div className="en">{i.sys_name || ''}</div>
          </div>
          <div className="cx-par"><CxBadge cx={i._.cx} /><ProcBadge p={i._.cxp} /></div>
        </div>
        <div className="ch-meta">
          {(i._.catalogs.length ? i._.catalogs : ['—']).map((c: string) => (
            <span key={c} className="pill svc" title="Service catalog"><Svc />{c}</span>))}
          <span className="pill" title="Categoria"><Tag />{i._.cat || 'sem categoria'}</span>
        </div>
        <div className="badges">
          <Badge color={C.vars} label={['variável', 'variáveis']} n={n.vars} />
          <Badge color={C.vsets} label={['var. set', 'var. sets']} n={n.vsets} />
          <Badge color={C.uip} label={['policy', 'policies']} n={n.uip} />
          <Badge color={C.cs} label={['script', 'scripts']} n={n.cs} />
          <Badge color={C.flow} label={['flow', 'flows']} n={n.flow} />
          <Badge color={C.crit} label={['restrição', 'restrições']} n={n.crit} />
        </div>
        {matchHint(i, q)}
      </button>
      {open && <ItemBody i={i} />}
    </article>);
}

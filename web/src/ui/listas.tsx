/* Listas de sub-cards que aparecem dentro do card do item (e do variable set):
   UI policies, client scripts, flows, restrições de acesso e variable sets. */
import { Link } from 'react-router-dom';
import { fieldLabel } from '../core/condicoes';
import { arr, disp, fmt, has, isRef, isTrue, itens, num, rid, stripHtml, understanding } from '../core/utils';
import { policyScopes } from '../core/utils';
import { S } from '../store';
import { rotaItem } from '../views';
import { Badge, CodeBox, EmptySec, Flag, Kv, Nao, Note, Section, Sim, SimNao, SubCard, SysId, srcOf } from './blocks';
import { CondBlock } from './Cond';
import { C } from './cores';
import { Lock, Play, Warn } from './icons';
import { MultiRowPill, VarsBlock, isMultiRow, vsetDoLink } from './form';

const byOrder = (a: any, b: any) => num(a.order) - num(b.order);

/* ---------- ui policies ---------- */
function triState(v: unknown) {
  if (isTrue(v)) return <Sim />;
  if (v === 'false') return <Nao />;
  return <span className="ign">—</span>;
}

function PolicyActions({ list }: { list: any[] }) {
  if (!list.length) return <EmptySec msg="Sem ações configuradas." />;
  return (
    <div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>Variável</th><th>Visível</th><th>Obrigatório</th><th>Read-only</th><th>Limpar</th><th>Valor</th></tr></thead>
      <tbody>
        {list.slice().sort(byOrder).map((a, n) => (
          <tr key={a.sys_id || n}>
            <td className="mono">{a.variable || a.sys_name || '—'}</td>
            <td>{triState(a.visible)}</td>
            <td>{triState(a.mandatory)}</td>
            <td>{triState(a.disabled)}</td>
            <td>{isTrue(a.cleared) ? <Sim /> : <span className="ign">—</span>}</td>
            <td>{has(a.value) ? String(a.value) : <span className="ign">—</span>}</td>
          </tr>))}
      </tbody></table></div>);
}

export function PoliciesList({ list }: { list: any[] }) {
  if (!list.length) return <EmptySec msg="Nenhuma UI Policy." />;
  return <>{list.slice().sort(byOrder).map((p, n) => {
    const acts = arr(p.ui_policy_actions);
    const small = (
      <>ordem {p.order} · {isTrue(p.on_load) ? 'roda no carregamento' : 'roda na mudança'} · aplica em: {policyScopes(p)}
        {!isTrue(p.active) && <> · <Flag k="off">inativa</Flag></>}</>);
    const right = <span className="badge" style={{ ['--bc' as string]: C.uip } as any}><span className="dot" /><b>{acts.length}</b> ações</span>;
    return (
      <SubCard key={p.sys_id || p.order || n} head={p.short_description || '(sem descrição)'} small={small} right={right}>
        {() => (
          <>
            {p.catalog_conditions || p.catalog_conditions_label
              ? <CondBlock title="Condição" raw={p.catalog_conditions} label={p.catalog_conditions_label} />
              : <EmptySec msg="Sem condição — a policy vale sempre." />}
            <PolicyActions list={acts} />
            {([['Script se verdadeiro', p.script_true], ['Script se falso', p.script_false]] as [string, any][]).map(([t, s]) => (
              <span key={t}>{understanding(s) ? <Note title={t + ' — o que faz'} body={understanding(s)} /> : null}
                <CodeBox titulo={t} src={srcOf(s)} /></span>))}
            <Kv pairs={[['sys_id', <SysId id={p.sys_id} />, true]]} />
          </>)}
      </SubCard>);
  })}</>;
}

/* ---------- client scripts ---------- */
export function ScriptsList({ list }: { list: any[] }) {
  if (!list.length) return <EmptySec msg="Nenhum Catalog Client Script." />;
  return <>{list.map((c, n) => {
    const small = (
      <>{c.type || '—'}{has(c.cat_variable) && <> · variável: <code>{fieldLabel(c.cat_variable)}</code></>}
        {!isTrue(c.active) && <> · <Flag k="off">inativo</Flag></>}</>);
    const u = understanding(c.script);
    return (
      <SubCard key={c.sys_id || n} head={c.name || '(sem nome)'} small={small}>
        {() => (
          <>
            {u ? <Note title="O que o script faz" body={u} /> : <EmptySec msg="Sem descrição de comportamento no export." />}
            <CodeBox titulo="Código" src={srcOf(c.script)} />
            <Kv pairs={[['sys_id', <SysId id={c.sys_id} />, true]]} />
          </>)}
      </SubCard>);
  })}</>;
}

/* ---------- flows ---------- */
const ExecStat = ({ f }: { f: any }) => {
  const n = num(f.executions && f.executions.count);
  return n > 0
    ? <span className="stat good"><Play />{fmt(n)} execuções</span>
    : <span className="stat warn"><Warn />sem execução</span>;
};

export function FlowsList({ list, item }: { list: any[]; item: any }) {
  if (!list.length) return <EmptySec msg="Nenhum flow acionado por este item." />;
  return <>{list.map((f, n) => {
    const ex = f.executions || {};
    const outros = [...new Set((String(f.trigger_condition || '').match(/[0-9a-f]{32}/gi) || []))]
      .map(id => S.itemById.get(id)).filter((o: any) => o && o.sys_id !== item.sys_id);
    const small = (
      <>{f.trigger_type || '—'} <code>{f.trigger_table || '—'}</code>{!isTrue(f.active) && <> · <Flag k="off">inativo</Flag></>}</>);
    return (
      <SubCard key={f.sys_id || n} head={f.name || '(sem nome)'} small={small} right={<ExecStat f={f} />}>
        {() => (
          <>
            <Kv pairs={[
              ['Status', f.status || '—'],
              ['Ativo', <SimNao v={f.active} />],
              ['Tabela do gatilho', f.trigger_table, true],
              ['Tipo de gatilho', f.trigger_type],
              has(f.run_trigger) ? ['Reexecução', f.run_trigger] : null,
              ['Execuções', <>{fmt(num(ex.count))}{ex.sample_size ? <> <span className="ign">(amostra de {ex.sample_size})</span></> : null}</>],
              has(ex.last) ? ['Última execução', ex.last, true] : null,
              has(ex.scope) ? ['Escopo da contagem', ex.scope === 'item' ? 'apenas deste item' : 'tabela inteira'] : null,
              ['sys_id', <SysId id={f.sys_id} />, true]
            ]} />
            <CondBlock title="Condição do gatilho" raw={f.trigger_condition} label={f.trigger_condition} />
            {outros.length > 0 && (
              <div className="cond-wrap"><div className="cl">Mesmo gatilho atende também</div>
                {outros.map((o: any) => <span key={o.sys_id}><span className="pill">{o.name}</span>{' '}</span>)}</div>)}
          </>)}
      </SubCard>);
  })}</>;
}

/* ---------- user criteria ---------- */
export function CritBody({ uc, showItems }: { uc: any; showItems?: boolean }) {
  const u = understanding(uc.script);
  const users: any[] = S.critUsage.get(uc.sys_id) || [];
  return (
    <>
      <Kv pairs={[
        ['Ativo', <SimNao v={uc.active} />],
        ['Tipo', isTrue(uc.advanced) ? 'Script avançado' : 'Condições estruturadas'],
        ['Exige todos os critérios', isTrue(uc.match_all) ? 'Sim' : 'Não'],
        isRef(uc.role) ? ['Role', disp(uc.role)] : null,
        isRef(uc.group) ? ['Grupo', disp(uc.group)] : null,
        isRef(uc.company) ? ['Empresa', disp(uc.company)] : null,
        isRef(uc.department) ? ['Departamento', disp(uc.department)] : null,
        isRef(uc.location) ? ['Local', disp(uc.location)] : null,
        isRef(uc.user) ? ['Usuário', disp(uc.user)] : null,
        ['sys_id', <SysId id={uc.sys_id} />, true]
      ]} />
      {u ? <Note title="O que o critério faz" body={u} /> : null}
      {showItems && users.length > 0 && (
        <div className="cond-wrap"><div className="cl">Restringe {itens(users.length)}</div>
          {users.map(o => <span key={o.sys_id}><Link className="pill" to={rotaItem(o.sys_id)}>{o.name}</Link>{' '}</span>)}</div>)}
    </>);
}

export function CritsList({ links }: { links: any[] }) {
  if (!links.length) return <EmptySec msg="Sem restrição de acesso — o item é visível para todos." />;

  // agrupa por critério: o mesmo pode aparecer em mais de um registro de vínculo
  const grupos = new Map<string, { id: string; link: any; n: number }>();
  links.forEach(l => {
    const id = rid(l.user_criteria) || l.sys_id;
    if (!grupos.has(id)) grupos.set(id, { id, link: l, n: 0 });
    grupos.get(id)!.n++;
  });

  return <>{[...grupos.values()].map(g => {
    const uc = S.critById.get(g.id);
    const nm = uc ? uc.name : disp(g.link.user_criteria);
    const small = (
      <>{uc ? <>{isTrue(uc.advanced) ? 'script avançado' : 'condições'} · {isTrue(uc.active) ? 'ativo' : <Flag k="off">inativo</Flag>}</>
              : 'detalhe não incluído no export'}
        {g.n > 1 && <> · <Flag k="ro">vinculado {g.n}× — registro duplicado</Flag></>}</>);
    return (
      <SubCard key={g.id} head={nm || '(sem nome)'} small={small} right={<span className="stat mute"><Lock />bloqueia</span>}>
        {() => uc ? <CritBody uc={uc} /> : <EmptySec msg="Este user criteria não veio detalhado no arquivo." />}
      </SubCard>);
  })}</>;
}

/* ---------- variable sets ---------- */
export function VsetInner({ vs }: { vs: any }) {
  return (
    <>
      <Section color={C.vars} label="Variáveis" count={vs._.n.vars}>
        {() => <VarsBlock vars={arr(vs.vs_variables)} layout={vs.layout} />}
      </Section>
      <Section color={C.uip} label="UI Policies" count={vs._.n.uip}>{() => <PoliciesList list={arr(vs.vs_ui_policies)} />}</Section>
      <Section color={C.cs} label="Client Scripts" count={vs._.n.cs}>{() => <ScriptsList list={arr(vs.vs_catalog_client_scripts)} />}</Section>
    </>);
}

export function VsetsList({ item, porTitulo }: { item: any; porTitulo?: boolean }) {
  const links = arr(item.catalog_variable_sets).slice().sort(byOrder);
  if (!links.length) return <EmptySec msg="Nenhum variable set associado." />;
  return <>{links.map((l, n) => {
    const vs = vsetDoLink(l, porTitulo);
    if (!vs) {
      return (
        <SubCard key={l.sys_id || n} head={disp(l.variable_set)} small="detalhe não incluído no export">
          {() => <EmptySec msg="Este variable set não veio detalhado no arquivo." />}
        </SubCard>);
    }
    const u = vs._.users.length;
    const small = (
      <><code>{vs.internal_name}</code> · ordem {l.order}
        {isMultiRow(vs) && <> · <MultiRowPill /></>}
        {u > 1 ? <> · <b style={{ color: '#d95926' }}>compartilhado com {u - 1} {u > 2 ? 'outros itens' : 'outro item'}</b></> : ' · exclusivo deste item'}</>);
    const right = <Badge color={C.vars} label="vars" n={vs._.n.vars} />;
    return (
      <SubCard key={vs.sys_id + ':' + n} head={vs.title || vs.internal_name} small={small} right={right}>
        {() => (
          <>
            {vs.description ? <Note title="Descrição" body={stripHtml(vs.description)} /> : null}
            <div style={{ marginTop: 10, border: '1px solid var(--line)', borderRadius: 9, overflow: 'hidden' }}>
              <VsetInner vs={vs} />
            </div>
          </>)}
      </SubCard>);
  })}</>;
}

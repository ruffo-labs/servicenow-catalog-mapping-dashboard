/* O card do de-para do TO BE e as peças dele. Cada item mapeado vira um card:
   à esquerda o que é hoje, à direita o que vira. Abrindo, o porquê, uma seção por
   item novo (formulário, policies, scripts, ofertas, flows) e o que sai. */
import { Link } from 'react-router-dom';
import { tbAc, tbSt } from '../../core/tobe';
import { arr, disp, fmt, has, isTrue, num, stripHtml, understanding } from '../../core/utils';
import { Badge, CodeBox, EmptySec, Flag, Kv, Note, Section, SysId, srcOf } from '../../ui/blocks';
import { CxBadge, CxSection, ProcBadge } from '../../ui/complexidade';
import { C, CX_CLASS } from '../../ui/cores';
import { VarsBlock } from '../../ui/form';
import { Chart, Chev, Tag } from '../../ui/icons';
import { PoliciesList, ScriptsList, VsetsList } from '../../ui/listas';
import { OffTable } from '../../ui/ofertas';
import { TextPills } from '../../ui/pills';
import { rotaItem } from '../../views';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Hoje → Vira ---------- */
function FlowStrip({ o }: { o: any }) {
  const b = o._.base;
  return (
    <div className="tb-flow">
      <div className="tb-side">
        <div className="l">Hoje</div>
        {b ? (
          <>
            <Link className="pill" to={rotaItem(b.sys_id)} title="Abrir este item na aba Itens de catálogo">{b.name}</Link>
            <div className="cxl"><CxBadge cx={b._.cx} /></div>
            <div className="m"><code>{b.table_name || '—'}</code> · {fmt(b._.n.vars)} variáveis próprias
              · {fmt(b._.n.vsets)} variable sets
              · {b._.vol.medido ? fmt(b._.vol.m12) + ' chamados em 12 meses' : 'volume não medido'}</div>
          </>
        ) : (
          <>
            <span className="pill">{o.name}</span>
            <div className="m"><span className="ign">este sys_id não está no arquivo AS IS carregado</span></div>
          </>)}
      </div>
      <div className="tb-arrow" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></svg>
        <b>{fmt(o._.n)}</b>
      </div>
      <div className="tb-side">
        <div className="l">Vira</div>
        {o._.novos.map((n: any, k: number) => {
          const a = tbAc(n.acao_item);
          return (
            <div key={k} className="tb-nv">
              <span className={'stat ' + a.cls}>{a.lbl}</span>{' '}
              <CxBadge cx={n._.cx} />{' '}
              <span className="nm">{n.name || '(sem nome)'}</span>{' '}
              <span className="m"><code>{n.table_name || '—'}</code>
                {' · '}{fmt(n._.vars.length)} variáveis próprias{n._.vsets ? ' + ' + fmt(n._.vsVars) + ' em ' + (n._.vsets === 1 ? '1 variable set' : fmt(n._.vsets) + ' variable sets') : ''}
                {' · '}{fmt(n._.comLabel)} com rótulo conversacional</span>
            </div>);
        })}
      </div>
    </div>);
}

/* a tabela de variáveis do TO BE tem uma coluna que a do AS IS não tem: o
   rótulo conversacional, que é o que a Virtual Agent vai perguntar */
function TbVarsTable(vars: any[]) {
  if (!vars.length) return <EmptySec msg="Este item não tem variáveis próprias." />;
  return (
    <div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>#</th><th>Variável</th><th>Pergunta (formulário)</th><th>Rótulo conversacional</th><th>Tipo</th><th>Marcas</th></tr></thead>
      <tbody>
        {vars.slice().sort((a, b) => num(a.order) - num(b.order)).map((v, n) => {
          const marcas = [
            !v.origem_sys_id && <Flag key="n" k="new">nova</Flag>,
            isTrue(v.mandatory) && <Flag key="r" k="req">obrigatório</Flag>,
            isTrue(v.not_available_conversation) && <Flag key="f" k="off">fora da VA</Flag>,
            has(v.valor_fixo) && <Flag key="v" k="map">valor fixo</Flag>,
            has(v.validation_regex) && <Flag key="x" k="ro">regex</Flag>,
            !isTrue(v.active) && <Flag key="i" k="off">inativo</Flag>
          ].filter(Boolean);
          const ch = arr(v.question_choices).filter((c: any) => !isTrue(c.inactive));
          return (
            <tr key={v.sys_id || n}>
              <td className="num">{v.order}</td>
              <td className="mono">{v.name}</td>
              <td>{v.question_text || '—'}</td>
              <td>{has(v.conversational_label) ? v.conversational_label : <span className="ign">sem rótulo</span>}</td>
              <td>{v.type_label || v.type}{ch.length > 0 && <><br /><small style={{ color: 'var(--ink-3)' }}>{fmt(ch.length)} opções</small></>}</td>
              <td>{marcas.length ? marcas : <span className="ign">—</span>}</td>
            </tr>);
        })}
      </tbody></table></div>);
}

const ConvTable = ({ list }: { list: any[] }) => (
  <div className="tbl-scroll"><table className="tbl">
    <thead><tr><th>O que existia</th><th>Tipo</th><th>Virou</th></tr></thead>
    <tbody>{list.map((c, n) => (
      <tr key={n}><td>{c.origem || '—'}</td><td className="mono">{c.tipo || '—'}</td><td>{c.como || '—'}</td></tr>))}</tbody>
  </table></div>);

const FlowsTable = ({ list }: { list: any[] }) => (
  <div className="tbl-scroll"><table className="tbl">
    <thead><tr><th>Flow</th><th>Condição do gatilho</th><th>O que fazer</th></tr></thead>
    <tbody>{list.map((f, n) => (
      <tr key={n}>
        <td>{f.name || '—'}<br />{f.sys_id ? <SysId id={f.sys_id} /> : null}</td>
        <td><code className="clamp" title={f.trigger_condition || ''}>{f.trigger_condition || '—'}</code></td>
        <td>{has(f.ajuste) ? <><Flag k="req">ajustar</Flag> {f.ajuste}</> : <span className="ign">segue como está</span>}</td>
      </tr>))}</tbody>
  </table></div>);

const NaoUsadas = ({ list }: { list: any[] }) => (
  <div className="tbl-scroll"><table className="tbl">
    <thead><tr><th>Variável</th><th>Por que saiu</th></tr></thead>
    <tbody>{list.map((v, n) => <tr key={n}><td className="mono">{v.name || '—'}</td><td>{v.motivo || '—'}</td></tr>)}</tbody>
  </table></div>);

function Bloco({ titulo, n, children }: { titulo: string; n: number; children: React.ReactNode }) {
  return <div className="tb-blk"><div className="tb-blk-h">{titulo}<span className="n">{fmt(n)}</span></div>{children}</div>;
}

/* As ofertas do item novo. O que interessa aqui é outra coisa do que no
   mapeamento: lá a pergunta é "o que esta lista oferece?"; aqui é "esta lista
   ainda existe?". Um item com oferta cravada não pergunta mais nada. */
function OfertaBloco({ n }: { n: any }) {
  if (!n._.rc.length && !n._.fixa) return null;
  const fixa = n._.fixa, lista: any[] = n._.ofertas, b = n._.rc[0] || {};
  return (
    <>
      {fixa ? (
        <Kv pairs={[
          ['Oferta cravada no item', <>{fixa.name}{fixa.number ? <> <span className="ign">{fixa.number}</span></> : null}</>],
          ['Status', fixa._.semStatus ? <span className="ign">não informado</span>
            : fixa._.ativa ? <span className="yes">Operacional</span>
            : <span className="no">{fixa.operational_status_label || '—'}</span>],
          ['Grupo de suporte', fixa._.grupo || '—'],
          fixa._.sla ? ['SLA', fixa._.sla] : null,
          ['Exige aprovação', fixa._.aprova ? 'Sim' : <span className="ign">não</span>],
          fixa._.crit ? ['Critério de acesso', fixa._.crit] : null
        ]} />
      ) : <EmptySec msg={lista.length > 1
        ? 'Nenhuma oferta cravada: o item novo continua perguntando qual é, entre as ' + fmt(lista.length) + ' da lista.'
        : 'Nenhuma oferta cravada neste item.'} />}
      {n._.varOferta && (
        <div className="cond-wrap"><div className="cl">A pergunta que escolhia a oferta</div>
          <span className="pill">{n._.varOferta.sys_id ? (n._.varOferta.set || 'variável do item') : '—'}</span>{' '}
          {n._.perguntaSai
            ? <Flag k="new">saiu do formulário novo</Flag>
            : <Flag k="ro">continua no formulário novo</Flag>}</div>)}
      {n._.rc.length > 0 && (
        <Kv pairs={[
          ['Tabela de referência', b.reference_table || '—', true],
          ['Tipo de filtro', b.qualifier_mode === 'advanced' ? 'script (advanced)' : 'condição (simple)'],
          ['Ofertas na lista', fmt(lista.length)]
        ]} />)}
      {(lista.length > 1 || !fixa) && <OffTable lista={lista} />}
    </>);
}

/* corpo de um item novo. Para "manter" não há o que detalhar: o item segue
   sendo o de hoje, e repetir aqui o formulário inteiro seria só ruído. */
function NovoBody({ n }: { n: any }) {
  const a = tbAc(n.acao_item);
  const u = understanding(n.script);
  const ident = (
    <Kv pairs={[
      ['O que acontece', <span className={'stat ' + a.cls}>{a.lbl}</span>],
      ['Tabela destino', n.table_name || '—', true],
      ['Classe', n.sys_class_name === 'sc_cat_item_producer' ? 'Record Producer' : n.sys_class_name, true],
      ['Redirecionamento', n.redirect_url || '—', true],
      has(n.category) ? ['Categoria', disp(n.category)] : null,
      has(n.sc_catalogs) ? ['Service catalog', disp(n.sc_catalogs)] : null,
      isTrue(n.make_item_non_conversational) ? ['Conversacional', <span className="no">desligado no item</span>] : null,
      isTrue(n.turn_off_nowassist_conversation) ? ['Now Assist', <span className="no">desligado no item</span>] : null,
      ['Complexidade', <><CxBadge cx={n._.cx} /> <span className="ign">{fmt(n._.cx.score)} pontos, pela mesma régua do AS IS</span></>],
      ['Processo', <><ProcBadge p={n._.cxp} /> <span className="ign">{fmt(n._.cxp.proprios)} flow(s) por nome{n._.cxp.tabela ? ', ' + fmt(n._.cxp.tabela) + ' de tabela' : ''}</span></>],
      n.sys_id ? ['sys_id', <SysId id={n.sys_id} />, true] : ['sys_id', <span className="ign">ainda não existe — será criado</span>],
      n.origem_sys_id ? ['Veio de', <SysId id={n.origem_sys_id} />, true] : null
    ]} />);

  if (n.acao_item === 'manter') {
    return <>{ident}<EmptySec msg="Nada muda neste item: ele continua o de hoje. O formulário completo está na aba Itens de catálogo." /></>;
  }

  return (
    <>
      {ident}
      {has(n.short_description) ? <Note title="Resumo ao usuário" body={n.short_description} /> : null}
      {has(n.description) ? <Note title="Descrição" body={stripHtml(n.description)} /> : null}
      {n._.frases.length > 0 && <div className="cond-wrap"><div className="cl">Frases de exemplo para a Virtual Agent</div><TextPills list={n._.frases} /></div>}
      {u ? <Note title="Script de mapeamento (record producer)" body={u} /> : null}
      <CodeBox titulo="Script de mapeamento (record producer)" src={srcOf(n.script)} />
      <Bloco titulo={'Complexidade ' + n._.cx.level} n={n._.cx.score}><CxSection item={n} /></Bloco>
      <Bloco titulo="Variáveis do formulário" n={n._.vars.length}>
        <VarsBlock vars={n._.vars} sets={n.catalog_variable_sets} tabela={TbVarsTable} tb />
      </Bloco>
      {n._.vsets > 0 && <Bloco titulo="Variable Sets" n={n._.vsets}><VsetsList item={{ catalog_variable_sets: n.catalog_variable_sets }} porTitulo /></Bloco>}
      {n._.uip > 0 && <Bloco titulo="UI Policies" n={n._.uip}><PoliciesList list={arr(n.catalog_ui_policies)} /></Bloco>}
      {n._.cs > 0 && <Bloco titulo="Client Scripts" n={n._.cs}><ScriptsList list={arr(n.catalog_client_script)} /></Bloco>}
      {n._.conv.length > 0 && <Bloco titulo="Client scripts convertidos" n={n._.conv.length}><ConvTable list={n._.conv} /></Bloco>}
      {(n._.rc.length > 0 || n._.fixa) && (
        <Bloco titulo="Service Offering" n={n._.fixa ? 1 : n._.ofertas.length}><OfertaBloco n={n} /></Bloco>)}
      {n._.flows.length > 0 && <Bloco titulo="Flows relacionados" n={n._.flows.length}><FlowsTable list={n._.flows} /></Bloco>}
    </>);
}

export function TbCard({ o, aberto, alternar }: { o: any; aberto: boolean; alternar: () => void }) {
  const st = tbSt(o.status);
  const b = o._.base;
  return (
    <article className={'card tb' + (aberto ? ' open' : '')} data-id={'tb:' + o.sys_id}>
      <button className="card-head" aria-expanded={aberto} onClick={alternar}>
        <div className="ch-top">
          <Chev />
          <div className="ch-title"><p className="nm">{o.name}</p><div className="en">{st.cap}</div></div>
          <span className={'stat ' + st.cls}>{st.lbl}</span>
        </div>
        <div className="ch-meta">
          <span className="pill" title="Categoria de hoje"><Tag />{b ? (b._.cat || 'sem categoria') : '—'}</span>
          {b && b._.vol.medido
            ? <span className="pill" title="Chamados nos últimos 12 meses"><Chart />{fmt(b._.vol.m12)} em 12 meses</span>
            : <span className="pill">volume não medido</span>}
          <span className="cx-flow" title="Complexidade hoje → no TO BE, pela mesma régua">
            {b ? <CxBadge cx={b._.cx} /> : <span className="ign">sem item de hoje</span>}
            <span className="ar">→</span>
            {o._.cxMix.map((x: any) => (
              <span key={x.l} className={'stat ' + CX_CLASS[x.l]} title={`${x.n} item(ns) ${x.l} no TO BE`}>{x.n > 1 ? x.n + '× ' : ''}{x.l}</span>))}
          </span>
        </div>
        <div className="badges">
          <Badge color={C.uip} label={['item no TO BE', 'itens no TO BE']} n={o._.n} />
          <Badge color={C.vars} label={['variável própria', 'variáveis próprias']} n={o._.varsDepois} />
          <Badge color={C.vsets} label={['variable set', 'variable sets']} n={o._.vsetsDepois} />
          <Badge color={C.crit} label={['variável descartada', 'variáveis descartadas']} n={o._.naoUsadas.length} />
          <Badge color={C.flow} label={['flow a ajustar', 'flows a ajustar']} n={o._.ajustes} />
        </div>
      </button>
      {aberto && (
        <div className="card-body">
          <FlowStrip o={o} />
          {o.motivo ? <Note title="Por que" body={o.motivo} /> : null}
          {o._.novos.map((n: any, k: number) => (
            <Section key={k}
              color={n.acao_item === 'criar' ? C.uip : (n.acao_item === 'alterar' ? C.vsets : C.env)}
              label={`${cap(tbAc(n.acao_item).lbl)} — ${n.name || '(sem nome)'}`}
              count={n.acao_item === 'manter' ? null : n._.vars.length}>
              {() => <NovoBody n={n} />}
            </Section>))}
          {o._.naoUsadas.length > 0 && (
            <Section color={C.crit} label="Variáveis de hoje que não entram" count={o._.naoUsadas.length}>
              {() => <NaoUsadas list={o._.naoUsadas} />}
            </Section>)}
        </div>)}
    </article>);
}

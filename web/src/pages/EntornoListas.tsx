/* As três listas do entorno: SLA/OLA, notificações e reports. Ficam juntas
   porque têm o mesmo desenho — filtro, vínculo com item/oferta, tabela de caso —
   e só mudam os campos. Um registro pertence à tabela de caso; o item só é
   "nomeado" quando a condição o cita (e citar pode ser excluir). */
import { arr, disp, fmt, has, isRef, isTrue, stripHtml } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Kv, Note, SimNao, SysId } from '../ui/blocks';
import { CondBlock } from '../ui/Cond';
import { Bell, Chart, Chev, Clock } from '../ui/icons';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { CiteBlock, CiteTag, OffBlock, OnOff, TablePill } from '../ui/entornoBits';
import { Opcoes, Sel, useFiltros } from '../ui/lista';

const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');
const unicos = (xs: any[]) => [...new Set<string>(xs.filter(Boolean))];

/* o filtro de service offering só existe quando o arquivo traz ofertas */
const FiltroOferta = ({ f, campo }: { f: ReturnType<typeof useFiltros>; campo: string }) => S.offers.length ? (
  <Sel valor={f.get(campo)} onChange={v => f.set(campo, v)}>
    <option value="">Com e sem service offering</option>
    <option value="com">Só os que usam service offering</option>
    <option value="sem">Só os que não usam</option>
  </Sel>) : null;

const Vinculo = ({ f, campo, rotuloItem, rotuloTabela, exclui }: {
  f: ReturnType<typeof useFiltros>; campo: string; rotuloItem: string; rotuloTabela: string; exclui?: [string]
}) => (
  <Sel valor={f.get(campo)} onChange={v => f.set(campo, v)}>
    <option value="">Qualquer vínculo</option>
    <option value="item">{rotuloItem}</option>
    {exclui && <option value="exclui">{exclui[0]}</option>}
    <option value="tabela">{rotuloTabela}</option>
  </Sel>);

/* ---------- SLA / OLA ---------- */
export function Sla() {
  useCatalogo();
  const f = useFiltros({ slaSort: 'table' });
  const [kind, tabela, ativo, vinculo, oferta] = ['slaKind', 'slaTable', 'slaActive', 'slaLink', 'slaOff'].map(f.get);

  const lista = S.slas.filter((x: any) => {
    if (f.q && !x._.blob.includes(f.q)) return false;
    if (kind && x._.kind !== kind) return false;
    if (tabela && x._.table !== tabela) return false;
    if (ativo === 'on' && !isTrue(x.active)) return false;
    if (ativo === 'off' && isTrue(x.active)) return false;
    if (oferta === 'com' && !x._.usaOff) return false;
    if (oferta === 'sem' && x._.usaOff) return false;
    if (vinculo === 'item' && !x._.cites.length) return false;
    if (vinculo === 'tabela' && x._.cites.length) return false;
    return true;
  }).slice().sort(({
    table: (a: any, b: any) => pt(a._.table, b._.table) || pt(a.name, b.name),
    name: (a: any, b: any) => pt(a.name, b.name),
    /* a duração é um datetime a partir de 1970-01-01, então ordena como texto */
    dur: (a: any, b: any) => String(b.duration || '').localeCompare(String(a.duration || '')),
    items: (a: any, b: any) => b._.cites.length - a._.cites.length || pt(a.name, b.name)
  } as Record<string, any>)[f.get('slaSort')]);

  const tabelas = unicos(S.slas.map((x: any) => x._.table)).sort((a, b) => a.localeCompare(b));

  return (
    <ListaCards f={f} lista={lista} total={S.slas.length} unit="SLA/OLA"
      barra={<>
        <Sel valor={kind} onChange={v => f.set('slaKind', v)}>
          <option value="">SLA e OLA</option>
          <option value="SLA">Só SLA (com o solicitante)</option>
          <option value="OLA">Só OLA (entre times)</option>
        </Sel>
        <Sel valor={tabela} onChange={v => f.set('slaTable', v)}><Opcoes lista={tabelas} qualquer={`Todas as tabelas (${tabelas.length})`} /></Sel>
        <Sel valor={ativo} onChange={v => f.set('slaActive', v)}>
          <option value="">Ativos e inativos</option>
          <option value="on">Só ativos</option>
          <option value="off">Só inativos</option>
        </Sel>
        <Vinculo f={f} campo="slaLink" rotuloItem="Só os que nomeiam item" rotuloTabela="Só os que valem pela tabela" />
        <Sel valor={f.get('slaSort')} onChange={v => f.set('slaSort', v)}>
          <option value="table">Tabela e nome</option>
          <option value="name">Nome (A→Z)</option>
          <option value="dur">Maior duração</option>
          <option value="items">Mais itens nomeados</option>
        </Sel>
        <FiltroOferta f={f} campo="slaOff" />
      </>}
      card={(s: any, aberto, alternar) => {
        const tip = s._.kind === 'OLA' ? 'Acordo operacional interno entre times (OLA)' : 'Acordo com quem abriu o chamado (SLA)';
        return (
          <CardSimples key={s.sys_id} id={s.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{s.name || '(sem nome)'}</p><div className="en">{s._.table || ''}</div></div>
              <OnOff v={s.active} />
            </>}
            meta={<>
              <span className={'pill kind ' + (s._.kind === 'OLA' ? 'ola' : 'sla')} title={tip}><Clock />{s._.kind}</span>
              {s._.dur && <span className="pill">{s._.dur} · {s._.alvo}</span>}
              <TablePill t={s._.table} />
              <CiteTag rec={s} />
            </>}>
            {() => (
              <>
                <Kv pairs={[
                  ['Tipo', <b>{s._.kind}</b>],
                  ['Tabela', s._.table || '—', true],
                  ['Alvo', s._.alvo],
                  ['Duração', s._.dur ? <b>{s._.dur}</b> : '—'],
                  ['Calendário', s._.sched || '—'],
                  has(s.timezone_source) ? ['Fuso vem de', s.timezone_source, true] : null,
                  has(s.relative_duration_works_on) ? ['Duração relativa a', s.relative_duration_works_on] : null,
                  ['Quando cancela', s.when_to_cancel || '—'],
                  ['Quando retoma', s.when_to_resume || '—'],
                  ['Retroativo', <SimNao v={s.retroactive} />],
                  isRef(s.flow) ? ['Flow', disp(s.flow)] : null,
                  has(s.sys_updated_on) ? ['Atualizado em', s.sys_updated_on, true] : null,
                  ['sys_id', <SysId id={s.sys_id} />, true]
                ]} />
                <CondBlock title="Inicia quando" raw={s.start_condition} label={s.start_condition_label} />
                <CondBlock title="Pausa quando" raw={s.pause_condition} label={s.pause_condition_label} />
                <CondBlock title="Retoma quando" raw={s.resume_condition} label={s.resume_condition} />
                <CondBlock title="Para quando" raw={s.stop_condition} label={s.stop_condition_label} />
                <CondBlock title="Cancela quando" raw={s.cancel_condition} label={s.cancel_condition_label} />
                <CondBlock title="Reinicia quando" raw={s.reset_condition} label={s.reset_condition} />
                <CiteBlock rec={s} /><OffBlock rec={s} />
              </>)}
          </CardSimples>);
      }} />);
}

/* ---------- notificações ---------- */
export function Notificacoes() {
  useCatalogo();
  const f = useFiltros({ nSort: 'table' });
  const [tabela, gen, ativo, vinculo, oferta] = ['nTable', 'nGen', 'nActive', 'nLink', 'nOff'].map(f.get);

  const lista = S.notifs.filter((x: any) => {
    if (f.q && !x._.blob.includes(f.q)) return false;
    if (tabela && x._.table !== tabela) return false;
    if (gen && x._.gen !== gen) return false;
    if (ativo === 'on' && !isTrue(x.active)) return false;
    if (ativo === 'off' && isTrue(x.active)) return false;
    if (oferta === 'com' && !x._.usaOff) return false;
    if (oferta === 'sem' && x._.usaOff) return false;
    if (vinculo === 'item' && !x._.nInc) return false;
    if (vinculo === 'exclui' && !x._.nExc) return false;
    if (vinculo === 'tabela' && x._.cites.length) return false;
    return true;
  }).slice().sort(({
    table: (a: any, b: any) => pt(a._.table, b._.table) || pt(a.name, b.name),
    name: (a: any, b: any) => pt(a.name, b.name),
    items: (a: any, b: any) => b._.cites.length - a._.cites.length || pt(a.name, b.name)
  } as Record<string, any>)[f.get('nSort')]);

  const tabelas = unicos(S.notifs.map((x: any) => x._.table)).sort((a, b) => a.localeCompare(b));
  const gers = unicos(S.notifs.map((x: any) => x._.gen)).sort(pt);

  return (
    <ListaCards f={f} lista={lista} total={S.notifs.length} unit="notificações"
      barra={<>
        <Sel valor={tabela} onChange={v => f.set('nTable', v)}><Opcoes lista={tabelas} qualquer={`Todas as tabelas (${tabelas.length})`} /></Sel>
        <Sel valor={gen} onChange={v => f.set('nGen', v)}><Opcoes lista={gers} qualquer="Qualquer forma de geração" /></Sel>
        <Sel valor={ativo} onChange={v => f.set('nActive', v)}>
          <option value="">Ativas e inativas</option>
          <option value="on">Só ativas</option>
          <option value="off">Só inativas</option>
        </Sel>
        <Vinculo f={f} campo="nLink" rotuloItem="Só as que incluem item" exclui={['Só as que excluem item']} rotuloTabela="Só as que valem pela tabela" />
        <Sel valor={f.get('nSort')} onChange={v => f.set('nSort', v)}>
          <option value="table">Tabela e nome</option>
          <option value="name">Nome (A→Z)</option>
          <option value="items">Mais itens nomeados</option>
        </Sel>
        <FiltroOferta f={f} campo="nOff" />
      </>}
      card={(n: any, aberto, alternar) => (
        <CardSimples key={n.sys_id} id={n.sys_id} aberto={aberto} alternar={alternar}
          topo={<>
            <Chev />
            <div className="ch-title"><p className="nm">{n.name || '(sem nome)'}</p><div className="en">{n.subject || ''}</div></div>
            <OnOff v={n.active} />
          </>}
          meta={<>
            <span className="pill" title="Como a notificação é gerada"><Bell />{n._.gen}</span>
            <span className="pill">{n._.quando}</span>
            <TablePill t={n._.table} />
            <CiteTag rec={n} />
            {n._.adv && <span className="pill">condição avançada</span>}
          </>}>
          {() => (
            <>
              <Kv pairs={[
                ['Assunto', n.subject || '—'],
                ['Tabela', n._.table || '—', true],
                ['Como é gerada', n._.gen],
                ['Dispara', n._.quando],
                has(n.event_name) ? ['Evento', n.event_name, true] : null,
                ['Destinatários', n._.dest],
                n._.campos.length ? ['Campos do registro', n._.campos.map((c: string) => <span key={c}><code>{c}</code>{' '}</span>)] : null,
                isRef(n.category) ? ['Categoria', disp(n.category)] : null,
                isRef(n.template) ? ['Template', disp(n.template)] : null,
                ['Manda para quem gerou', isTrue(n.send_self) ? 'Sim' : 'Não'],
                ['Ordem / peso', (n.order || '—') + ' / ' + (n.weight || '0')],
                has(n.sys_updated_by) ? ['Atualizado por', n.sys_updated_by] : null,
                has(n.sys_updated_on) ? ['Atualizado em', n.sys_updated_on, true] : null,
                ['sys_id', <SysId id={n.sys_id} />, true]
              ]} />
              {n._.adv ? <Note title="Condição avançada (script)" body={n._.adv} /> : null}
              <CondBlock title="Condição" raw={n.condition} label={n.condition_label} />
              <CiteBlock rec={n} /><OffBlock rec={n} />
            </>)}
        </CardSimples>)} />);
}

/* ---------- reports ---------- */
export function Reports() {
  useCatalogo();
  const f = useFiltros({ rSort: 'table' });
  const [tabela, tipo, vinculo, oferta] = ['rTable', 'rType', 'rLink', 'rOff'].map(f.get);

  const lista = S.reports.filter((x: any) => {
    if (f.q && !x._.blob.includes(f.q)) return false;
    if (tabela && x._.table !== tabela) return false;
    if (tipo && x.type !== tipo) return false;
    if (oferta === 'com' && !x._.usaOff) return false;
    if (oferta === 'sem' && x._.usaOff) return false;
    if (vinculo === 'item' && !x._.nInc) return false;
    if (vinculo === 'exclui' && !x._.nExc) return false;
    if (vinculo === 'tabela' && x._.cites.length) return false;
    return true;
  }).slice().sort(({
    table: (a: any, b: any) => pt(a._.table, b._.table) || pt(a.title, b.title),
    name: (a: any, b: any) => pt(a.title, b.title),
    items: (a: any, b: any) => b._.cites.length - a._.cites.length || pt(a.title, b.title),
    updated: (a: any, b: any) => String(b.sys_updated_on || '').localeCompare(String(a.sys_updated_on || ''))
  } as Record<string, any>)[f.get('rSort')]);

  const tabelas = unicos(S.reports.map((x: any) => x._.table)).sort((a, b) => a.localeCompare(b));
  const tipos = unicos(S.reports.map((x: any) => x.type)).sort((a, b) => a.localeCompare(b));

  return (
    <ListaCards f={f} lista={lista} total={S.reports.length} unit="reports"
      barra={<>
        <Sel valor={tabela} onChange={v => f.set('rTable', v)}><Opcoes lista={tabelas} qualquer={`Todas as tabelas (${tabelas.length})`} /></Sel>
        <Sel valor={tipo} onChange={v => f.set('rType', v)}><Opcoes lista={tipos} qualquer={`Todos os tipos (${tipos.length})`} /></Sel>
        <Vinculo f={f} campo="rLink" rotuloItem="Só os que incluem item" exclui={['Só os que excluem item']} rotuloTabela="Só os que valem pela tabela" />
        <Sel valor={f.get('rSort')} onChange={v => f.set('rSort', v)}>
          <option value="table">Tabela e título</option>
          <option value="name">Título (A→Z)</option>
          <option value="items">Mais itens nomeados</option>
          <option value="updated">Atualizados por último</option>
        </Sel>
        <FiltroOferta f={f} campo="rOff" />
      </>}
      card={(r: any, aberto, alternar) => {
        const comp: any[] = r._.shared;
        return (
          <CardSimples key={r.sys_id} id={r.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{r.title || '(sem título)'}</p><div className="en">{r._.dono || ''}</div></div>
              <span className="stat mute"><Chart />{r.type || '—'}</span>
            </>}
            meta={<>
              <TablePill t={r._.table} />
              <CiteTag rec={r} />
              {comp.length ? <span className="pill">compartilhado com {fmt(comp.length)}</span> : <span className="pill">não compartilhado</span>}
              {isTrue(r.is_scheduled) && <span className="pill">agendado</span>}
            </>}>
            {() => (
              <>
                <Kv pairs={[
                  ['Tabela', r._.table || '—', true],
                  ['Tipo', r.type || '—'],
                  ['Agregação', r.aggregate || '—'],
                  has(r.column) ? ['Agrupa por', r.column, true] : null,
                  ['Dono', r._.dono || '—'],
                  has(r.roles) ? ['Roles', r.roles] : null,
                  ['Publicado', isTrue(r.is_published) ? <span className="yes">Sim</span> : 'Não'],
                  ['Agendado', isTrue(r.is_scheduled) ? <span className="yes">Sim</span> : 'Não'],
                  has(r.sys_created_on) ? ['Criado em', r.sys_created_on, true] : null,
                  has(r.sys_updated_on) ? ['Atualizado em', r.sys_updated_on, true] : null,
                  ['sys_id', <SysId id={r.sys_id} />, true]
                ]} />
                {r.description ? <Note title="Descrição" body={stripHtml(r.description)} /> : null}
                <CondBlock title="Filtro" raw={r.filter} label={r.filter_label} />
                <CiteBlock rec={r} /><OffBlock rec={r} />
                {arr(r._.cols).length > 0 && (
                  <div className="cond-wrap"><div className="cl">Colunas ({fmt(r._.cols.length)})</div>
                    {r._.cols.map((c: string) => <span key={c}><span className="pill"><code>{c}</code></span>{' '}</span>)}</div>)}
                {comp.length > 0 && (
                  <div className="cond-wrap"><div className="cl">Compartilhado com ({fmt(comp.length)})</div>
                    {comp.map((x, k) => <span key={k}><span className="pill">{x.type === 'group' ? 'grupo' : 'usuário'}: {disp(x)}</span>{' '}</span>)}</div>)}
              </>)}
          </CardSimples>);
      }} />);
}

/* Aba Conversacional: o veredito de cada item para a Virtual Agent, com os
   bloqueadores e avisos que o export traz. No topo, a distribuição por veredito
   cruzada com a fatia de volume de cada faixa. A aba só mostra a análise —
   sem caixas explicando o dado, por decisão do usuário. */
import { codeLabel, convMeta } from '../core/volconv';
import { fmt, isTrue } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Badge, EmptySec, Flag, Kv, Note, SysId } from '../ui/blocks';
import { Check, Chev, Warn } from '../ui/icons';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { Sel, SemDados, useFiltros } from '../ui/lista';

const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

function Banner() {
  const T = S.totals;
  return (
    <div className="conv-banner">
      <div className="cb-dist">
        {['apto', 'com_ressalvas', 'bloqueado'].map(v => {
          const m = convMeta(v);
          const n = S.items.filter((i: any) => i._.conv.veredito === v).length;
          const pct = S.items.length ? Math.round((n / S.items.length) * 100) : 0;
          return (
            <div key={v} className={'cbi ' + m.cls}>
              <div className="n">{fmt(n)}</div>
              <div className="l">{m.lbl}</div>
              <div className="p">{pct}% dos itens · {T.volPorVeredito[v]}% do volume</div>
            </div>);
        })}
      </div>
    </div>);
}

function Lista({ itens, tipo }: { itens: any[]; tipo: 'bloq' | 'aviso' }) {
  if (!itens.length) return <EmptySec msg={tipo === 'bloq' ? 'Nenhum bloqueador.' : 'Nenhum aviso.'} />;
  return (
    <div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>O quê</th><th>Detalhe</th><th>Onde</th></tr></thead>
      <tbody>
        {itens.map((b, n) => (
          <tr key={n}>
            <td><Flag k={tipo === 'bloq' ? 'req' : 'ro'}>{codeLabel(b.code)}</Flag></td>
            <td>{b.detail || '—'}</td>
            <td>{b.onde ? <code>{b.onde}</code> : <span className="ign">o item todo</span>}</td>
          </tr>))}
      </tbody></table></div>);
}

export function Conversacional() {
  useCatalogo();
  const f = useFiltros({ convSort: 'vol' });
  const [ver, code, form] = ['convVer', 'convCode', 'convForm'].map(f.get);

  const lista = S.items.filter((i: any) => {
    const c = i._.conv;
    if (f.q && !i._.blob.includes(f.q)) return false;
    if (ver && c.veredito !== ver) return false;
    if (code && !c.codes.includes(code)) return false;
    if (form === 'com' && c.vazio) return false;
    if (form === 'sem' && !c.vazio) return false;
    return true;
  }).slice().sort(({
    vol: (a: any, b: any) => b._.vol.m12 - a._.vol.m12 || pt(a.name, b.name),
    bloq: (a: any, b: any) => b._.conv.bloq.length - a._.conv.bloq.length || b._.vol.m12 - a._.vol.m12,
    avisos: (a: any, b: any) => b._.conv.avisos.length - a._.conv.avisos.length || b._.vol.m12 - a._.vol.m12,
    name: (a: any, b: any) => pt(a.name, b.name)
  } as Record<string, any>)[f.get('convSort')]);

  const codigos = [...new Set<string>(S.items.flatMap((i: any) => i._.conv.codes))].sort((a, b) => pt(codeLabel(a), codeLabel(b)));

  return (
    <ListaCards f={f} lista={lista} total={S.items.length} unit="itens"
      barra={<>
        <Sel valor={ver} onChange={v => f.set('convVer', v)}>
          <option value="">Todos os vereditos</option>
          {['bloqueado', 'com_ressalvas', 'apto'].map(v => <option key={v} value={v}>Só {convMeta(v).lbl.toLowerCase()}</option>)}
        </Sel>
        <Sel valor={code} onChange={v => f.set('convCode', v)}>
          <option value="">Qualquer bloqueador ou aviso</option>
          {codigos.map(c => <option key={c} value={c}>{codeLabel(c)}</option>)}
        </Sel>
        <Sel valor={form} onChange={v => f.set('convForm', v)}>
          <option value="">Com e sem formulário</option>
          <option value="com">Só os que têm formulário</option>
          <option value="sem">Só os de formulário vazio</option>
        </Sel>
        <Sel valor={f.get('convSort')} onChange={v => f.set('convSort', v)}>
          <option value="vol">Maior volume (12 meses)</option>
          <option value="bloq">Mais bloqueadores</option>
          <option value="avisos">Mais avisos</option>
          <option value="name">Nome (A→Z)</option>
        </Sel>
      </>}
      semDados={!S.totals.convAvaliados ? (
        <SemDados titulo="Conversacional">
          Este export não traz o bloco <code>conversational</code> nos itens. Gere uma exportação
          mais recente para esta aba ter o que mostrar.
        </SemDados>) : undefined}
      antes={<Banner />}
      card={(i: any, aberto, alternar) => {
        const c = i._.conv, v = i._.vol, m = convMeta(c.veredito);
        return (
          <CardSimples key={i.sys_id} id={i.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{i.name}</p><div className="en">{i._.cat || ''}</div></div>
              <span className={'stat ' + m.cls}>{m.ico === 'check' ? <Check /> : m.ico === 'warn' ? <Warn /> : null}{m.lbl}</span>
            </>}
            meta={<>
              {c.vazio && <span className="pill excl" title="Zero perguntas e zero variáveis ativas — não há formulário para avaliar">formulário vazio</span>}
              <span className="pill">{fmt(c.perguntas)} pergunta(s)</span>
              <span className="pill" title="Volume nos últimos 12 meses">{v.medido ? fmt(v.m12) + ' em 12m' : 'volume não medido'}</span>
            </>}
            extra={<div className="badges">
              <Badge color="var(--critical)" label={['bloqueador', 'bloqueadores']} n={c.bloq.length} />
              <Badge color="var(--warning)" label={['aviso', 'avisos']} n={c.avisos.length} />
            </div>}>
            {() => (
              <>
                <Kv pairs={[
                  ['Veredito', <span className={'stat ' + m.cls}>{m.lbl}</span>],
                  ['Perguntas', <>{fmt(c.perguntas)}{c.vazio && <> <Flag k="off">formulário vazio</Flag></>}</>],
                  ['Variáveis ativas', fmt(c.vars)],
                  ['Sem conversational label', fmt(c.semLabel) + ' de ' + fmt(c.perguntas)],
                  ['Volume (12 meses)', v.medido ? fmt(v.m12) : <span className="ign">não medido</span>],
                  ['Desligado na instância',
                    isTrue(c.declarado.make_item_non_conversational) || isTrue(c.declarado.turn_off_nowassist_conversation)
                      ? <span className="no">Sim</span> : 'Não'],
                  ['sys_id', <SysId id={i.sys_id} />, true]
                ]} />
                <div className="cond-wrap"><div className="cl">Bloqueadores ({fmt(c.bloq.length)})</div></div>
                <Lista itens={c.bloq} tipo="bloq" />
                <div className="cond-wrap" style={{ marginTop: 11 }}><div className="cl">Avisos ({fmt(c.avisos.length)})</div></div>
                <Lista itens={c.avisos} tipo="aviso" />
                {c.criterios ? <Note title="Critério da avaliação" body={c.criterios} /> : null}
              </>)}
          </CardSimples>);
      }} />);
}

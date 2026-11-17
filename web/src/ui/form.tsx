/* O formulário, como a pessoa o vê. As variáveis de um item não são uma lista: são
   um formulário, e o `order` controla tudo. Três tipos só existem para dar forma a ele:

     · Início do Contêiner (19) … Divisão (24) … Final do contêiner (20)
       o que vem antes da divisão fica à esquerda, o que vem depois, à direita
     · Pausa (12) — a linha que separa uma estrutura da outra

   Contêiner sem divisão segue o próprio `layout`. O variable set também tem o
   seu: `normal` empilha, `2across` alterna esquerda e direita pela ordem, e
   `2down` põe a primeira metade à esquerda e a segunda à direita. */
import type { CSSProperties, ReactNode } from 'react';
import { arr, disp, has, isRef, isTrue, num, rid, stripHtml } from '../core/utils';
import { S, setVarView, useCatalogo } from '../store';
import { EmptySec, Flag } from './blocks';
import { Rows } from './icons';

const FM_LAYOUT: Record<string, string> = {
  normal: 'normal',
  '2across': '2 colunas, alternando',
  '2down': '2 colunas, metade e metade'
};
const fmLayout = (l: string) => FM_LAYOUT[l] || FM_LAYOUT.normal;

/* o controle que a pessoa veria, por tipo de variável */
const FM_TIPO: Record<string, string> = {
  '1': 'check', '7': 'check', '2': 'area', '3': 'radio', '5': 'select', '8': 'ref', '31': 'ref',
  '9': 'date', '10': 'date', '33': 'attach', '11': 'label', '32': 'label'
};

/* multi-linha (one_to_many) é o conjunto que o usuário repete N vezes no
   formulário — vale destacar. Linha única é o caso comum e fica sem marca. */
export const isMultiRow = (vs: any) => vs.type === 'one_to_many';
export const MultiRowPill = () => (
  <span className="pill multi" title="O usuário pode repetir este bloco várias vezes no formulário"><Rows />multi-linha</span>
);

/* A lista plana, na ordem do formulário, vira uma árvore: campos, quebras,
   contêineres (com as colunas já separadas) e variable sets. Um contêiner que
   ficou aberto simplesmente engole o resto — é assim que o formulário se
   comportaria. */
function fmParse(vars: any[]) {
  const raiz: any = { cols: [[]] };
  const pilha = [raiz];
  vars.slice().sort((a, b) => num(a.order) - num(b.order)).forEach(v => {
    const topo = pilha[pilha.length - 1];
    const col = topo.cols[topo.cols.length - 1];
    const t = String(v.type);
    if (t === '19') {
      const c = { v, cols: [[]], split: false };
      col.push({ k: 'cont', c });
      pilha.push(c);
    } else if (t === '24') {
      if (pilha.length > 1) { topo.cols.push([]); topo.split = true; }
    } else if (t === '20') {
      if (pilha.length > 1) pilha.pop();
    } else if (t === 'set') {
      col.push({ k: 'set', l: v.l });
    } else if (t === '12') {
      col.push({ k: 'quebra', v });
    } else {
      col.push({ k: 'campo', v });
    }
  });
  return raiz.cols[0];
}

/* O variable set de um link. No mapeamento só o id vale — um título repetido
   ligaria o set errado. No TO BE o id nem sempre bate, e o título é o que sobra. */
export function vsetDoLink(l: any, porTitulo?: boolean) {
  const porId = S.vsetById.get(rid(l.variable_set));
  if (porId || !porTitulo) return porId || null;
  const t = String(disp(l.variable_set)).trim().toLowerCase();
  return t ? S.vsets.filter((v: any) => String(v.title || v.internal_name).trim().toLowerCase() === t)[0] || null : null;
}

/* `tb` liga as marcas do TO BE: variável nova, fora da Virtual Agent, valor
   fixo, regex — e o rótulo conversacional, que é o que a VA pergunta. */
function Campo({ v, tb }: { v: any; tb?: boolean }) {
  const kind = FM_TIPO[String(v.type)] || 'input';
  const q = stripHtml(v.question_text || '') || v.name || '';
  const cls = 'fm-f' + (isTrue(v.hidden) || !isTrue(v.active) ? ' dim' : '');
  const meta = (
    <>
      <div className="fm-m"><code>{v.name || ''}</code><span>{v.type_label || v.type || ''}</span>
        {isTrue(v.hidden) && <Flag k="hid">oculto</Flag>}
        {isTrue(v.read_only) && <Flag k="ro">read-only</Flag>}
        {!isTrue(v.active) && <Flag k="off">inativo</Flag>}
        {tb && !v.origem_sys_id && <Flag k="new">nova</Flag>}
        {tb && isTrue(v.not_available_conversation) && <Flag k="off">fora da VA</Flag>}
        {tb && has(v.valor_fixo) && <Flag k="map">valor fixo</Flag>}
        {tb && has(v.validation_regex) && <Flag k="ro">regex</Flag>}
      </div>
      {tb && has(v.conversational_label) && <div className="fm-va"><span>VA</span>{v.conversational_label}</div>}
    </>);

  if (kind === 'label') return <div className={cls + ' fm-lbl'}><div className="fm-q">{q}</div>{meta}</div>;

  const star = isTrue(v.mandatory) ? <b className="fm-req" title="obrigatório">*</b> : null;
  if (kind === 'check') {
    return <div className={cls}><div className="fm-q fm-row"><i className="fm-box" />{star}{q}</div>{meta}</div>;
  }

  const ch = arr(v.question_choices).filter((c: any) => !isTrue(c.inactive))
    .sort((a: any, b: any) => num(a.order) - num(b.order));
  const ctl: Record<string, ReactNode> = {
    input: <div className="fm-in" />,
    area: <div className="fm-in fm-ta" />,
    select: <div className="fm-in fm-sel"><i /></div>,
    ref: <div className="fm-in fm-ref"><i /></div>,
    date: <div className="fm-in fm-date">dd/mm/aaaa</div>,
    attach: <div className="fm-in fm-att">Anexar arquivo</div>,
    radio: (
      <div className="fm-rad">
        {ch.length ? ch.slice(0, 5).map((c: any, n: number) => <span key={n}><i />{c.text}</span>)
          : <span><i />opções</span>}
      </div>)
  };
  return <div className={cls}><div className="fm-q">{star}{q}</div>{ctl[kind]}{meta}</div>;
}

/* O layout do link manda sobre o do set: o TO BE pode trocá-lo item a item. */
function SetNo({ l, tb }: { l: any; tb?: boolean }) {
  const vs = vsetDoLink(l, tb);
  const nome = vs ? (vs.title || vs.internal_name) : disp(l.variable_set);
  const lay = l.layout || (vs && vs.layout);
  return (
    <div className="fm-set">
      <div className="fm-sh"><b>{nome}</b>
        <span>variable set</span>
        <span className="pill">{fmLayout(lay)}</span>
        {vs && isMultiRow(vs) && <MultiRowPill />}
        <span className="o">ordem {l.order}</span></div>
      {vs ? <Dispor nos={fmParse(arr(vs.vs_variables))} layout={lay} tb={false} />
          : <div className="empty-sec">Este variable set não veio detalhado no arquivo.</div>}
    </div>);
}

function Container({ c, tb }: { c: any; tb?: boolean }) {
  const v = c.v;
  const info = c.split ? c.cols.length + ' colunas (divisão)' : fmLayout(v.layout);
  return (
    <div className="fm-cont">
      <div className="fm-ch"><span>contêiner</span><code>{v.name || ''}</code><em>{info}</em></div>
      {c.split
        ? <div className="fm-split" style={{ ['--n' as string]: c.cols.length } as CSSProperties}>
            {c.cols.map((col: any[], n: number) => <div key={n} className="fm-col">{col.map((x, k) => <No key={k} n={x} tb={tb} />)}</div>)}
          </div>
        : <Dispor nos={c.cols[0]} layout={v.layout} tb={tb} />}
    </div>);
}

function No({ n, tb }: { n: any; tb?: boolean }) {
  if (n.k === 'campo') return <Campo v={n.v} tb={tb} />;
  if (n.k === 'quebra') return <div className="fm-break"><span>quebra</span></div>;
  if (n.k === 'set') return <SetNo l={n.l} tb={tb} />;
  return <Container c={n.c} tb={tb} />;
}

/* a disposição de uma lista de nós segundo um layout */
function Dispor({ nos, layout, tb }: { nos: any[]; layout?: string; tb?: boolean }) {
  if (!nos.length) return <div className="empty-sec">Vazio.</div>;
  if (layout === '2down') {
    const m = Math.ceil(nos.length / 2);
    return (
      <div className="fm-split" style={{ ['--n' as string]: 2 } as CSSProperties}>
        <div className="fm-col">{nos.slice(0, m).map((n, k) => <No key={k} n={n} tb={tb} />)}</div>
        <div className="fm-col">{nos.slice(m).map((n, k) => <No key={k} n={n} tb={tb} />)}</div>
      </div>);
  }
  return (
    <div className={layout === '2across' ? 'fm-across' : 'fm-stack'}>
      {nos.map((n, k) => <div key={k} className={n.k === 'campo' ? 'fm-cell' : 'fm-wide'}><No n={n} tb={tb} /></div>)}
    </div>);
}

/* ---------- a tabela, a um clique ---------- */
function varFlags(v: any) {
  const f = [
    isTrue(v.mandatory) && <Flag key="r" k="req">obrigatório</Flag>,
    isTrue(v.hidden) && <Flag key="h" k="hid">oculto</Flag>,
    isTrue(v.read_only) && <Flag key="o" k="ro">read-only</Flag>,
    isTrue(v.map_to_field) && <Flag key="m" k="map">map to field</Flag>,
    !isTrue(v.active) && <Flag key="i" k="off">inativo</Flag>
  ].filter(Boolean);
  return f.length ? <>{f}</> : <span className="ign">—</span>;
}

function varDetail(v: any) {
  const d: ReactNode[] = [];
  if (has(v.reference)) d.push(<>tabela: <b>{v.reference}</b></>);
  if (has(v.reference_qual)) d.push(<>filtro: <code className="clamp" title={v.reference_qual}>{v.reference_qual}</code></>);
  if (has(v.default_value)) d.push(<>padrão: <b>{v.default_value}</b></>);
  if (has(v.lookup_table)) d.push(<>lookup: <b>{v.lookup_table}</b></>);
  if (isRef(v.macro)) d.push(<>macro: <b>{disp(v.macro)}</b></>);
  if (isRef(v.sp_widget)) d.push(<>widget: <b>{disp(v.sp_widget)}</b></>);
  const ch = arr(v.question_choices).filter((c: any) => !isTrue(c.inactive))
    .sort((a: any, b: any) => num(a.order) - num(b.order));
  if (ch.length) d.push(<>opções: {ch.map((c: any, n: number) => <Flag key={n} k="off">{c.text}</Flag>)}</>);
  if (!d.length) return <span className="ign">—</span>;
  return <>{d.map((x, n) => <span key={n}>{n > 0 && <br />}{x}</span>)}</>;
}

export function VarsTable({ vars }: { vars: any[] }) {
  if (!vars.length) return <EmptySec msg="Nenhuma variável própria — este item usa apenas variable sets." />;
  return (
    <div className="tbl-scroll"><table className="tbl">
      <thead><tr><th>#</th><th>Variável</th><th>Pergunta</th><th>Tipo</th><th>Atributos</th><th>Detalhes</th></tr></thead>
      <tbody>
        {vars.slice().sort((a, b) => num(a.order) - num(b.order)).map((v, n) => (
          <tr key={v.sys_id || n}>
            <td className="num">{v.order}</td>
            <td className="mono">{v.name}</td>
            <td>{v.question_text || '—'}</td>
            <td>{v.type_label || v.type}</td>
            <td>{varFlags(v)}</td>
            <td>{varDetail(v)}</td>
          </tr>))}
      </tbody></table></div>);
}

/* a seção de variáveis: o formulário por padrão e a tabela a um clique.
   `sets` são os links de variable set do item, que entram na posição do `order`;
   `layout` é o do variable set quando é ele que está sendo mostrado; `tabela` é
   a tabela a usar (o TO BE tem a sua) e `tb` liga as marcas do TO BE. */
export function VarsBlock({ vars, sets, layout, tabela, tb }: {
  vars: any[]; sets?: any[]; layout?: string; tabela?: (vars: any[]) => ReactNode; tb?: boolean;
}) {
  useCatalogo();
  const modo = S.varView === 'tabela' ? 'tabela' : 'form';
  const toggle = (
    <div className="seg" role="group" aria-label="Como mostrar as variáveis">
      <button className={modo === 'form' ? 'on' : ''} onClick={() => setVarView('form')}>Formulário</button>
      <button className={modo === 'tabela' ? 'on' : ''} onClick={() => setVarView('tabela')}>Tabela</button>
    </div>);

  if (modo === 'tabela') return <>{toggle}{tabela ? tabela(vars) : <VarsTable vars={vars} />}</>;

  const itens = vars.concat(arr(sets).map((l: any) => ({ type: 'set', order: l.order, l })));
  if (!itens.length) return <>{toggle}<EmptySec msg="Nenhuma variável própria — este item usa apenas variable sets." /></>;
  return <>{toggle}<div className="fm"><Dispor nos={fmParse(itens)} layout={layout} tb={tb} /></div></>;
}

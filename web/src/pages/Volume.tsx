/* Aba Volume: quantos chamados cada item gerou. É tabela e não card porque o
   produto é comparar. As colunas de complexidade e conversacional estão aqui de
   propósito: "qual atacar" não se responde só com volume. */
import { Link } from 'react-router-dom';
import { CONV_ORD as CONV_ORD0, VOL_WIN, convMeta } from '../core/volconv';
import { fmt } from '../core/utils';
import { S, useCatalogo } from '../store';
import { rotaItem } from '../views';
import { Flag } from '../ui/blocks';
import { CX_CLASS } from '../ui/cores';
import { Sel, SemDados, useFiltros } from '../ui/lista';

const CONV_ORD = CONV_ORD0 as Record<string, number>;
const WIN = VOL_WIN as Record<string, { lbl: string; k: string }>;
const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');
const Traco = () => <span className="ign">—</span>;

export function Volume() {
  useCatalogo();
  /* a janela padrão é 12 meses: o acumulado histórico premia item antigo e os 90 dias oscilam demais */
  const f = useFiltros({ volWin: 'last_12m', volSort: 'vol' });
  const win = WIN[f.get('volWin')] || WIN.last_12m;
  const k = win.k;
  const med = f.get('volMed');
  const T = S.totals;

  const lista = S.items.filter((i: any) => {
    if (f.q && !i._.blob.includes(f.q)) return false;
    if (med === 'sim' && !i._.vol.medido) return false;
    if (med === 'nao' && i._.vol.medido) return false;
    return true;
  }).slice().sort(({
    /* o não medido vai sempre para o fim: ele não é um zero, é uma lacuna */
    vol: (a: any, b: any) => (b._.vol.medido - a._.vol.medido) || b._.vol[k] - a._.vol[k],
    total: (a: any, b: any) => (b._.vol.medido - a._.vol.medido) || b._.vol.total - a._.vol.total,
    cx: (a: any, b: any) => b._.cx.score - a._.cx.score,
    conv: (a: any, b: any) => (CONV_ORD[a._.conv.veredito] - CONV_ORD[b._.conv.veredito]) || b._.vol[k] - a._.vol[k],
    name: (a: any, b: any) => pt(a.name, b.name)
  } as Record<string, any>)[f.get('volSort')]);

  const naoMedidos = S.items.filter((i: any) => !i._.vol.medido).length;

  return (
    <>
      <div className="filters">
        <Sel valor={f.get('volWin')} onChange={v => f.set('volWin', v)}>
          {Object.entries(WIN).map(([key, w]) => <option key={key} value={key}>{w.lbl}</option>)}
        </Sel>
        <Sel valor={f.get('volSort')} onChange={v => f.set('volSort', v)}>
          <option value="vol">Maior volume na janela</option>
          <option value="total">Maior volume desde sempre</option>
          <option value="cx">Mais complexos</option>
          <option value="conv">Bloqueados na VA primeiro</option>
          <option value="name">Nome (A→Z)</option>
        </Sel>
        <Sel valor={med} onChange={v => f.set('volMed', v)}>
          <option value="">Medidos e não medidos</option>
          <option value="sim">Só os medidos</option>
          <option value="nao">Só os sem medição</option>
        </Sel>
        <div className="f-spacer" />
        <span className="count">{fmt(lista.length)} de {fmt(S.items.length)} itens</span>
      </div>

      <div id="list">
        {!T.volPresentes ? (
          <SemDados titulo="Volume">
            Este export não traz o bloco <code>volume</code> nos itens. Gere uma exportação mais
            recente para esta aba ter o que mostrar.
          </SemDados>
        ) : (
          <div className="page">
            <div className="page-head">
              <h2>Volume por item</h2>
              <p>Quantos chamados cada item gerou, para decidir o que atacar primeiro.
                As colunas de complexidade e conversacional estão aqui porque volume
                sozinho não decide: muito volume com muita complexidade é o que dói,
                muito volume com pouca é ganho rápido.</p>
            </div>

            <div className="vol-strip">
              <div className="vs"><div className="l">{win.lbl}</div><div className="v">{fmt(S.items.reduce((a: number, i: any) => a + i._.vol[k], 0))}</div><div className="s">chamados somados</div></div>
              <div className="vs"><div className="l">Concentração</div><div className="v">{T.volTop10}%</div><div className="s">do volume nos 10 maiores</div></div>
              <div className="vs"><div className="l">Bloqueados na VA</div><div className="v">{T.volBloqPct}%</div><div className="s">do volume em {fmt(T.convBloq)} itens bloqueados</div></div>
              <div className="vs"><div className="l">Sem medição</div><div className="v">{fmt(naoMedidos)}</div><div className="s">itens sem campo de origem</div></div>
            </div>

            <div className="tbl-scroll"><table className="tbl vol-tbl">
              <thead><tr>
                <th>#</th><th>Item</th><th>{win.lbl}</th><th>Desde sempre</th>
                <th>Share</th><th>Complexidade</th><th>Conversacional</th><th>Perguntas</th>
              </tr></thead>
              <tbody>
                {lista.length ? lista.map((i: any, n: number) => {
                  const v = i._.vol, c = i._.conv, m = convMeta(c.veredito);
                  return (
                    <tr key={i.sys_id}>
                      <td className="num rk">{fmt(n + 1)}</td>
                      <td><Link className="pill" to={rotaItem(i.sys_id)} title="Abrir este item na aba Itens">{i.name}</Link></td>
                      <td className="num"><b>{v.medido ? fmt(v[k]) : <Traco />}</b></td>
                      <td className="num">{v.medido ? fmt(v.total) : <Traco />}</td>
                      <td className="num">{v.medido ? v.share.toFixed(2) + '%' : <Traco />}</td>
                      <td><span className={'stat ' + CX_CLASS[i._.cx.level]}>{i._.cx.level}</span></td>
                      <td>{c.avaliado
                        ? <><span className={'stat ' + m.cls}>{m.lbl}</span>{c.vazio && <> <Flag k="off">form. vazio</Flag></>}</>
                        : <Traco />}</td>
                      <td className="num">{fmt(c.perguntas)}</td>
                    </tr>);
                }) : <tr><td colSpan={8}><span className="ign">Nada encontrado.</span></td></tr>}
              </tbody>
            </table></div>
          </div>)}
      </div>
    </>);
}

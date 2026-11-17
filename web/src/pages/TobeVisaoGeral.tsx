/* TO BE — Visão geral: o que cada item mapeado virou e o tamanho do trabalho.
   Os contadores dos dois primeiros grupos levam ao de-para já filtrado. */
import { useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { exportarExcel } from '../ui/download';
import { fonteComparar } from '../core/comparar';
import { tbSt } from '../core/tobe';
import { fmt, itens } from '../core/utils';
import { S, limparTobe, useCatalogo } from '../store';
import { BarChart } from '../ui/BarChart';
import { DialogCriar, type DialogCriarRef } from '../ui/DialogCriar';
import { quando } from '../ui/formatos';
import { Caret, Download } from '../ui/icons';
import { TextPills } from '../ui/pills';
import { ABAS } from '../views';

const cor = (v: string) => ({ ['--tc' as string]: v } as React.CSSProperties);

function Tile({ lbl, val, sub, c, to }: { lbl: string; val: number; sub: string; c: string; to?: string }) {
  const corpo = (
    <>
      {to && <Caret />}
      <div className="lbl"><span className="dot" />{lbl}</div>
      <div className="val">{fmt(val)}</div>
      <div className="sub">{sub}</div>
    </>);
  return to
    ? <Link className="tile tb" style={cor(c)} to={to} title="Ver estes itens no de-para">{corpo}</Link>
    : <div className="tile tb" style={cor(c)}>{corpo}</div>;
}

/* Qual arquivo está aberto e o botão de trocar. Vive só na visão geral. */
function Barra({ onCriar }: { onCriar: () => void }) {
  const T = S.tobe.T;
  return (
    <div className="tb-bar">
      <span className="l">TO BE</span>
      <code>{S.tobe.srcName}</code>
      <span className="m">{itens(T.orig)} mapeado{T.orig === 1 ? '' : 's'} → {fmt(T.novos)} no TO BE · sobre <b>{S.srcName}</b></span>
      <button className="btn sm" onClick={onCriar}
        title="Gerar o catálogo novo em file-to-create/, sem id próprio e com os ids citados trocados por {nome}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M12 18v-6" /><path d="M9 15h6" /></svg>
        Gerar arquivo para criar
      </button>
      <button className="btn sm" onClick={() => exportarExcel(fonteComparar())}
        title="Baixar a planilha do comparativo: qual item e qual service offering era, e no que virou">
        <Download />Exportar comparativo (.xlsx)
      </button>
      <button className="btn sm" onClick={limparTobe}>Trocar arquivo</button>
    </div>);
}

export function TobeVisaoGeral() {
  useCatalogo();
  const dlg = useRef<DialogCriarRef>(null);
  const T = S.tobe.T, M = S.tobe.meta;
  const aEntrar = (f: string, k: string) => ABAS.tobeCat.rota + '?' + f + '=' + encodeURIComponent(k);

  const grupo = (titulo: string, tiles: ReactNode) => (
    <>
      <div className="ov-sub">{titulo}</div>
      <div className="tiles">{tiles}</div>
    </>);

  const porTabela = new Map<string, any[]>();
  S.tobe.novos.forEach((n: any) => {
    const k = n.table_name || '(sem tabela)';
    if (!porTabela.has(k)) porTabela.set(k, []);
    porTabela.get(k)!.push(n);
  });

  /* por grupo de suporte: é o que diz quem vai atender o catálogo novo */
  const porGrupo = new Map<string, any[]>();
  S.tobe.novos.filter((n: any) => n.acao_item !== 'manter').forEach((n: any) => (n._.fixa ? [n._.fixa] : n._.ofertas)
    .forEach((o: any) => {
      const k = o._.grupo || '(sem grupo)';
      if (!porGrupo.has(k)) porGrupo.set(k, []);
      porGrupo.get(k)!.push(n);
    }));

  const porCat = new Map<string, any[]>();
  S.tobe.itens.filter((o: any) => o._.base).forEach((o: any) => {
    const k = o._.base._.cat || '(sem categoria)';
    if (!porCat.has(k)) porCat.set(k, []);
    porCat.get(k)!.push(o._.base);
  });

  const trabalho = [
    { lbl: 'Variáveis a montar', val: T.vars, sub: fmt(T.varsNovas) + ' criadas do zero, nos ' + fmt(T.mudam) + ' itens que mudam' },
    { lbl: 'Variable Sets reusados', val: T.vsets, sub: 'trazem mais ' + fmt(T.vsVars) + ' perguntas' },
    { lbl: 'Rótulos conversacionais', val: T.comLabel, sub: 'de ' + fmt(T.vars) + ' variáveis próprias' },
    { lbl: 'Variáveis descartadas', val: T.descartadas, sub: 'saem do formulário de hoje' },
    { lbl: 'Flows a ajustar', val: T.ajustes, sub: 'gatilho aponta para o item antigo' }
  ];

  /* Service Offering no TO BE: aqui se quer saber se a lista ainda existe — item
     com oferta cravada não pergunta mais nada ao usuário. */
  const ofertas = T.ofertas ? [
    { lbl: 'Ofertas cobertas', val: T.ofertas,
      sub: T.ofertasAsIs ? 'de ' + fmt(T.ofertasAsIs) + ' no mapeamento · ' + fmt(T.ofertasFora) + ' ficam de fora'
                         : 'o mapeamento carregado não traz ofertas' },
    { lbl: 'Itens com oferta cravada', val: T.comFixa, sub: 'de ' + fmt(T.mudam) + ' itens que mudam — o item passa a ser a oferta' },
    { lbl: 'Perguntas de oferta eliminadas', val: T.perguntasFora, sub: 'a variável que escolhia a oferta sai do formulário' },
    { lbl: 'Ainda escolhem na lista', val: T.comLista, sub: 'item novo com mais de uma oferta para o usuário decidir' },
    { lbl: 'Ofertas não operacionais', val: T.ofertasNaoOp, sub: 'entre as cobertas, seguem fora de operação' }
  ] : [];

  return (
    <>
      <Barra onCriar={() => dlg.current?.abrir()} />
      <DialogCriar ref={dlg} />
      <div className="page">
        <div className="ov-head"><h2>Visão geral do TO BE</h2></div>
        <div className="ov-grid">
          <div className="hero tb">
            <div className="lbl">Itens mapeados neste arquivo</div>
            <div className="val">{fmt(T.orig)} <span className="to">→ {fmt(T.novos)}</span></div>
            <div className="meta">
              {T.volMedido
                ? <><b>{fmt(T.loteM12)}</b> chamados em 12 meses, <b>{T.volPct}%</b> da base<br />
                    <b>{fmt(T.noTop20)}</b> dos 20 itens de maior volume estão aqui<br /></>
                : <><span className="ign">o arquivo do mapeamento carregado não traz volume</span><br /></>}
              <b>{fmt(T.cxAlta)}</b> deles são de complexidade Alta hoje
              {T.semBase ? <><br /><span className="ign">{fmt(T.semBase)} sem correspondência no AS IS carregado</span></> : null}
            </div>
          </div>
          <BarChart title="Itens do TO BE por tabela de destino"
            cap={'Para onde os ' + fmt(T.novos) + ' itens novos gravam. Clique numa barra para ver quais são.'}
            rows={[...porTabela].map(([label, ns]) => ({ label, value: ns.length, items: ns, unit: 'itens' }))} topN={8}
            pills={ns => <TextPills list={ns.map(n => n.name)} />} />
        </div>

        {grupo('O que aconteceu com cada item mapeado', ['conversacional', 'dividido', 'analise_humana'].map(k => (
          <Tile key={k} lbl={tbSt(k).lbl} val={T.st[k] || 0} sub={tbSt(k).cap} to={aEntrar('tbStatus', k)}
            c={k === 'conversacional' ? 'var(--good)' : (k === 'dividido' ? 'var(--warning)' : 'var(--critical)')} />)))}

        {grupo('O que acontece com o registro no ServiceNow', ['alterar', 'criar', 'manter'].map(k => (
          <Tile key={k} c="var(--c-tobe)" val={T.ac[k] || 0} to={aEntrar('tbAcao', k)}
            lbl={({ alterar: 'Alterar o item de hoje', criar: 'Criar item novo', manter: 'Manter como está' } as any)[k]}
            sub={({ alterar: 'mesmo sys_id, formulário refeito', criar: 'nasce do desmembramento', manter: 'nenhuma mudança' } as any)[k]} />)))}

        {grupo('Tamanho do trabalho', trabalho.map(t => <Tile key={t.lbl} c="var(--c-tobe)" {...t} />))}

        {ofertas.length > 0 && grupo('Service Offering — o que o item passa a atender',
          ofertas.map(t => <Tile key={t.lbl} c="var(--c-offer)" {...t} />))}

        {porGrupo.size > 0 && (
          <div style={{ marginTop: 14 }}>
            <BarChart title="Itens do TO BE por grupo de suporte da oferta"
              cap="Quem atende o que o catálogo novo gera. Clique numa barra para ver os itens."
              rows={[...porGrupo].map(([label, ns]) => ({ label, value: ns.length, items: ns, unit: 'itens' }))} topN={8}
              pills={ns => <TextPills list={[...new Set(ns.map(n => n.name))] as string[]} />} />
          </div>)}

        <div style={{ marginTop: 14 }}>
          <BarChart title="Itens do lote por categoria de hoje"
            cap={'De onde saíram os ' + fmt(T.orig) + ' itens mapeados. Clique numa barra para ver quais são.'}
            rows={[...porCat].map(([label, items]) => ({ label, value: items.length, items, unit: 'itens' }))} topN={8} />
        </div>

        {T.pendentes.length > 0 && (
          <>
            <div className="ov-sub">Ficaram de fora deste arquivo</div>
            <div className="tb-pend">{T.pendentes.map((p: any, n: number) => (
              <div key={n} className="tb-pend-row">
                <span className="nm">{p.name || '—'}</span>
                <span className="m">lote {p.lote || '—'} · {p.motivo || ''}</span>
              </div>))}</div>
          </>)}

        {M.descricao ? <p className="tb-src">{M.descricao}{M.gerado_em ? ' · gerado em ' + quando(M.gerado_em) : ''}</p> : null}
      </div>
    </>);
}

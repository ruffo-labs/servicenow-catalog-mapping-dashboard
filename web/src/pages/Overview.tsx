/* Visão geral: hero, contadores por componente, entorno e estrutural, gráficos. */
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fmt } from '../core/utils';
import { S, useCatalogo } from '../store';
import { BarChart } from '../ui/BarChart';
import { Bell, Caret, Chart, Clock, Download, Globe, Svc } from '../ui/icons';
import { TextPills } from '../ui/pills';
import { exportarExcel } from '../ui/download';
import { fonteAsIs } from '../core/criar';
import { ABAS } from '../views';
import { TileDetail } from './overview/TileDetail';

/* a escala categórica (validada para daltonismo) não é reordenada nem estendida */
const C = {
  vars: 'var(--c-var)', vsets: 'var(--c-vset)', uip: 'var(--c-uip)',
  cs: 'var(--c-cs)', flow: 'var(--c-flow)', crit: 'var(--c-crit)',
  /* a oferta é o sétimo componente e ficou fora da escala: descreve o atendimento, não o formulário */
  offer: 'var(--c-offer)',
  /* o entorno é um grupo à parte e usa uma cor só */
  env: 'var(--c-env)'
};

type T = Record<string, any>;
const TILES = [
  { k: 'vars',  c: C.vars,  lbl: 'Variáveis do item',  val: (T: T) => T.vars,  sub: (T: T) => '+' + fmt(T.vsVars) + ' em variable sets' },
  { k: 'vsets', c: C.vsets, lbl: 'Variable Sets',      val: (T: T) => T.vsets, sub: (T: T) => fmt(T.vsetsShared) + ' reaproveitados' },
  { k: 'uip',   c: C.uip,   lbl: 'UI Policies',        val: (T: T) => T.uip,   sub: (T: T) => '+' + fmt(T.vsUip) + ' em variable sets' },
  { k: 'cs',    c: C.cs,    lbl: 'Client Scripts',     val: (T: T) => T.cs,    sub: (T: T) => '+' + fmt(T.vsCs) + ' em variable sets' },
  { k: 'flow',  c: C.flow,  lbl: 'Flows acionados',    val: (T: T) => T.flows, sub: (T: T) => fmt(T.flowsLive) + ' com execução' },
  { k: 'offer', c: C.offer, lbl: 'Service Offerings',  val: (T: T) => T.offers,
    sub: (T: T) => T.offers
      ? fmt(T.offerOps) + ' operacionais · ' + fmt(T.offerGrupos) + ' grupos de suporte'
      : 'o export não traz reference_choices' },
  { k: 'crit',  c: C.crit,  lbl: 'Restrições de acesso', val: (T: T) => T.critLinks,
    sub: (T: T) => fmt(T.itemsRestr) + ' itens restritos' + (T.critDupes ? ' · ' + fmt(T.critDupes) + ' vínculos duplicados' : '') }
];

/* Clicar leva para a aba, que já é o detalhamento. */
const ENV_TILES = [
  { aba: 'sla',    ico: <Clock />, lbl: 'SLA e OLA',    val: (T: T) => T.slas,
    sub: (T: T) => fmt(T.sla) + ' SLA · ' + fmt(T.ola) + ' OLA · ' + fmt(T.slasOn) + ' ativos' },
  { aba: 'notif',  ico: <Bell />,  lbl: 'Notificações', val: (T: T) => T.notifs,
    sub: (T: T) => fmt(T.notifsOn) + ' ativas · ' + fmt(T.notifsCite) + ' citam item' },
  { aba: 'rep',    ico: <Chart />, lbl: 'Reports',      val: (T: T) => T.reports,
    sub: (T: T) => fmt(T.reportsCite) + ' citam item' },
  { aba: 'portal', ico: <Globe />, lbl: 'Portais',      val: (T: T) => T.portals,
    sub: (T: T) => T.semPortal ? fmt(T.semPortal) + ' catálogo(s) sem portal' : 'todos os catálogos cobertos' }
];

const ESTR_TILES = [
  { aba: 'tables', ico: <Svc />,   lbl: 'Tabelas de destino', val: (T: T) => T.tabelas, sub: () => 'para onde os itens gravam' },
  { aba: 'vol',    ico: <Chart />, lbl: 'Volume',             val: (T: T) => T.volPresentes ? T.volTotal : 0,
    sub: (T: T) => T.volPresentes ? 'chamados · ' + T.volTop10 + '% nos 10 maiores' : 'o export não traz volume' },
  { aba: 'conv',   ico: <Bell />,  lbl: 'Bloqueados na VA',   val: (T: T) => T.convAvaliados ? T.convBloq : 0,
    sub: (T: T) => T.convAvaliados ? 'itens · ' + T.volBloqPct + '% do volume' : 'o export não traz conversacional' }
];

function TileLink({ aba, ico, lbl, val, sub }: { aba: string; ico: ReactNode; lbl: string; val: number; sub: string }) {
  return (
    <Link className="tile env" style={{ ['--tc' as string]: C.env }} to={ABAS[aba].rota} title={'Abrir a aba ' + lbl}>
      <Caret />
      <div className="lbl">{ico}{lbl}</div>
      <div className="val">{fmt(val)}</div>
      <div className="sub">{sub}</div>
    </Link>);
}

export function Overview() {
  useCatalogo();
  const [tile, setTile] = useState<string | null>(null);
  const T = S.totals;

  const porCategoria = new Map<string, any[]>();
  S.items.forEach((i: any) => {
    const k = i._.cat || '(sem categoria)';
    if (!porCategoria.has(k)) porCategoria.set(k, []);
    porCategoria.get(k)!.push(i);
  });

  const comOferta = S.items.filter((i: any) => i._.n.offer);
  const compartilhados = S.vsets.filter((v: any) => v._.users.length > 1)
    .map((v: any) => ({ label: v.title || v.internal_name, value: v._.users.length, items: v._.users, unit: 'itens' }));

  return (
    <section className="overview">
      <div className="ov-head">
        <h2>Visão geral</h2>
        <div className="ov-head-sp" />
        <button className="btn sm xls" title="Baixar .xlsx com item, variáveis, variable sets, UI policies, ações, client scripts e flows"
          onClick={() => exportarExcel(fonteAsIs())}>
          <Download />Exportar catálogo (.xlsx)
        </button>
      </div>

      <div className="ov-grid">
        <div className="hero">
          <div className="lbl">Itens de catálogo analisados</div>
          <div className="val">{fmt(T.items)}</div>
          <div className="meta">
            <b>{fmt(T.cats)}</b> categorias · <b>{fmt(T.catalogs)}</b> catálogo(s)<br />
            <b>{fmt(T.execs)}</b> execuções de flow observadas<br />
            em <b>{fmt(T.tabelas)}</b> tabela(s) de caso
            {T.offers ? (<><br /><b>{fmt(T.offerItens)}</b> itens apresentam service offering
              {T.volTotal ? <>, com <b>{Math.round(T.offerVol / T.volTotal * 100)}%</b> dos chamados</> : null}</>) : null}
          </div>
        </div>
        <BarChart title="Itens por categoria"
          cap={`Distribuição dos ${fmt(T.items)} itens analisados. Clique numa barra para ver quais são.`}
          rows={[...porCategoria].map(([label, items]) => ({ label, value: items.length, items, unit: 'itens' }))} topN={8} />
      </div>

      <div className="tiles">
        {TILES.map(t => (
          <button key={t.k} className="tile" style={{ ['--tc' as string]: t.c }} aria-pressed={tile === t.k}
            title="Ver onde isso aparece" onClick={() => setTile(tile === t.k ? null : t.k)}>
            <Caret />
            <div className="lbl"><span className="dot" />{t.lbl}</div>
            <div className="val">{fmt(t.val(T))}</div>
            <div className="sub">{t.sub(T)}</div>
          </button>))}
      </div>
      {tile && <TileDetail kind={tile} onClose={() => setTile(null)} />}

      <div className="ov-sub">Entorno — o que existe em volta dos itens, nas tabelas de caso</div>
      <div className="tiles">
        {ENV_TILES.map(t => <TileLink key={t.aba} aba={t.aba} ico={t.ico} lbl={t.lbl} val={t.val(T)} sub={t.sub(T)} />)}
      </div>

      <div className="ov-sub">Estrutural — destino, demanda e prontidão para a Virtual Agent</div>
      <div className="tiles">
        {ESTR_TILES.map(t => <TileLink key={t.aba} aba={t.aba} ico={t.ico} lbl={t.lbl} val={t.val(T)} sub={t.sub(T)} />)}
      </div>

      {comOferta.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <BarChart title="Service offerings por item"
            cap={`${fmt(T.offers)} ofertas em ${fmt(T.offerItens)} itens. Clique numa barra para ver quais são.`}
            rows={comOferta.slice().sort((a: any, b: any) => b._.n.offer - a._.n.offer)
              .map((i: any) => ({ label: i.name, value: i._.n.offer, items: i._.offers, unit: 'ofertas' }))}
            topN={8} pills={ofs => <TextPills list={ofs.map(o => o.name)} />} />
        </div>)}

      {compartilhados.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <BarChart title="Variable Sets mais reaproveitados"
            cap="Em quantos itens cada conjunto de variáveis aparece. Clique numa barra para ver em quais."
            rows={compartilhados} topN={8} />
        </div>)}
    </section>);
}

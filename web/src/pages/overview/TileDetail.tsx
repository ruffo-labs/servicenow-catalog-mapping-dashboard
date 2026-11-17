/* O que compõe cada contador da visão geral. Informativo: só lista. */
import type { ReactNode } from 'react';
import { flowsOf } from '../../core/complexidade';
import { arr, fmt, isTrue, num } from '../../core/utils';
import { S } from '../../store';
import { Close } from '../../ui/icons';
import { ItemPills, TextPills } from '../../ui/pills';

const byOrder = (a: any, b: any) => num(a.order) - num(b.order);
const pt = (a: string, b: string) => String(a).localeCompare(String(b), 'pt-BR');

function Drow({ label, n, children, sub }: { label: string; n: number; children: ReactNode; sub?: string }) {
  return (
    <div className="drow">
      <div className="dlabel">{label}<span className="dn">{fmt(n)}</span>{sub && <small>{sub}</small>}</div>
      <div className="dpills">{children}</div>
    </div>);
}

export function TileDetail({ kind, onClose }: { kind: string; onClose: () => void }) {
  const T = S.totals;
  let title = '', hint = '';
  let rows: ReactNode[] = [];

  if (kind === 'vars') {
    title = 'Variáveis criadas direto no item';
    hint = `${fmt(T.vars)} variáveis próprias. As outras ${fmt(T.vsVars)} vêm de variable sets — veja no bloco ao lado.`;
    rows = S.items.filter((i: any) => i._.n.vars).map((i: any) => (
      <Drow key={i.sys_id} label={i.name} n={i._.n.vars} sub={i._.cat}>
        <TextPills list={arr(i.catalog_variables).slice().sort(byOrder).map((v: any) => v.name)} />
      </Drow>));
  }

  else if (kind === 'vsets') {
    title = 'Variable Sets e em quais itens aparecem';
    hint = `${fmt(T.vsets)} conjuntos, ${fmt(T.vsetsShared)} deles usados por mais de um item.`;
    rows = S.vsets.slice()
      .sort((a: any, b: any) => b._.users.length - a._.users.length || pt(a.title || '', b.title || ''))
      .map((vs: any) => (
        <Drow key={vs.sys_id} label={vs.title || vs.internal_name} n={vs._.users.length}
          sub={`${vs._.n.vars} variáveis · ${vs._.n.uip} policies · ${vs._.n.cs} scripts`}>
          <ItemPills items={vs._.users} />
        </Drow>));
  }

  else if (kind === 'uip' || kind === 'cs') {
    const isP = kind === 'uip';
    title = isP ? 'UI Policies por item' : 'Client Scripts por item';
    hint = isP
      ? `${fmt(T.uip)} policies definidas no item. Outras ${fmt(T.vsUip)} vêm dos variable sets.`
      : `${fmt(T.cs)} scripts definidos no item. Outros ${fmt(T.vsCs)} vêm dos variable sets.`;
    const key = isP ? 'catalog_ui_policies' : 'catalog_client_script';
    rows = S.items.filter((i: any) => arr(i[key]).length).map((i: any) => (
      <Drow key={i.sys_id} label={i.name} n={arr(i[key]).length} sub={i._.cat}>
        <TextPills list={arr(i[key]).map((x: any) =>
          (isP ? (x.short_description || '(sem descrição)') : (x.name || '(sem nome)')) + (isTrue(x.active) ? '' : ' — inativo'))} />
      </Drow>));
  }

  else if (kind === 'offer') {
    title = 'Service offerings por item';
    const naoOp = S.offers.filter((o: any) => !o._.ativa && !o._.semStatus).length;
    const semSt = S.offers.filter((o: any) => o._.semStatus).length;
    hint = `${fmt(T.offers)} ofertas, apresentadas por ${fmt(T.offerItens)} itens. ${fmt(T.offerOps)} estão operacionais e ${fmt(naoOp)} não`
      + (semSt ? `; ${fmt(semSt)} sem status informado.` : '.');
    rows = S.items.filter((i: any) => i._.n.offer)
      .slice().sort((a: any, b: any) => b._.n.offer - a._.n.offer)
      .map((i: any) => (
        <Drow key={i.sys_id} label={i.name} n={i._.n.offer}
          sub={i._.vol.medido ? fmt(i._.vol.m12) + ' chamados em 12 meses' : i._.cat}>
          <TextPills list={i._.offers.slice().sort((a: any, b: any) => pt(a.name, b.name))
            .map((o: any) => o.name + (o._.ativa || o._.semStatus ? '' : ' — não operacional'))} />
        </Drow>));
  }

  else if (kind === 'flow') {
    title = 'Flows e os itens que os disparam';
    const map = new Map<string, { f: any; items: any[] }>();
    S.items.forEach((i: any) => flowsOf(i).forEach((f: any) => {
      if (!map.has(f.sys_id)) map.set(f.sys_id, { f, items: [] });
      map.get(f.sys_id)!.items.push(i);
    }));
    hint = `${fmt(T.flows)} vínculos item↔flow, ${fmt(map.size)} flows distintos. ${fmt(T.flowsLive)} com execução na amostra.`;
    rows = [...map.values()]
      .sort((a, b) => b.items.length - a.items.length || pt(a.f.name, b.f.name))
      .map(({ f, items }) => (
        <Drow key={f.sys_id} label={f.name || '(sem nome)'} n={items.length}
          sub={`${f.trigger_type || '—'} ${f.trigger_table || ''} · ${fmt(num(f.executions && f.executions.count))} execuções`}>
          <ItemPills items={items} />
        </Drow>));
  }

  else if (kind === 'crit') {
    title = 'User Criteria e os itens que eles bloqueiam';
    hint = `${fmt(T.critLinks)} bloqueios efetivos sobre ${fmt(T.itemsRestr)} itens.`
      + (T.critDupes ? ` Atenção: há ${fmt(T.critDupes)} registro(s) de vínculo repetindo um critério que o item já tem — contados uma vez só aqui.` : '');
    rows = S.crits.filter((c: any) => (S.critUsage.get(c.sys_id) || []).length).map((uc: any) => {
      const users = S.critUsage.get(uc.sys_id) || [];
      return (
        <Drow key={uc.sys_id} label={uc.name} n={users.length}
          sub={`${isTrue(uc.advanced) ? 'script avançado' : 'condições'} · ${isTrue(uc.active) ? 'ativo' : 'inativo'}`}>
          <ItemPills items={users} />
        </Drow>);
    });
  }

  return (
    <div className="detail">
      <div className="detail-head">
        <div className="t">{title}<small>{hint}</small></div>
        <button className="x" title="Fechar" onClick={onClose}><Close /></button>
      </div>
      <div className="detail-body">
        {rows.length ? rows
          : <div className="drow"><div className="dlabel"><span className="ign">Nada para listar.</span></div><div /></div>}
      </div>
    </div>);
}

/* Aba Service Offering: um card por oferta. A oferta é escolha do formulário —
   decide o grupo que atende, o SLA que corre e se há aprovação —, por isso mora
   em Informações do Catálogo, não no entorno. */
import { Link } from 'react-router-dom';
import { has, isTrue, disp } from '../core/utils';
import { stripHtml } from '../core/utils';
import { S, useCatalogo } from '../store';
import { rotaItem } from '../views';
import { Kv, Note, SysId } from '../ui/blocks';
import { C } from '../ui/cores';
import { Check, Chev, Lock, Warn } from '../ui/icons';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { Sel, SemDados, useFiltros } from '../ui/lista';

const pt = (a: any, b: any) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

const OffStat = ({ o }: { o: any }) => o._.semStatus
  ? <span className="ign">status não informado</span>
  : o._.ativa
    ? <span className="stat good"><Check />operacional</span>
    : <span className="stat warn"><Warn />{o.operational_status_label || o.install_status_label || 'não operacional'}</span>;

function OffPills({ o }: { o: any }) {
  const p = [
    o._.grupo && <span key="g" className="pill">{o._.grupo}</span>,
    o._.sla && <span key="s" className="pill kind sla">{o._.sla}</span>,
    o._.aprova && <span key="a" className="flag ro"><Lock />aprovação</span>,
    o._.crit && <span key="c" className="flag req">acesso restrito</span>
  ].filter(Boolean);
  return p.length ? <>{p}</> : <span className="ign">—</span>;
}

export function Ofertas() {
  useCatalogo();
  const f = useFiltros({ offSort: 'item' });
  const [stat, sla, aprov] = ['offStat', 'offSla', 'offAprov'].map(f.get);

  if (!S.offers.length) {
    return (
      <SemDados titulo="Service Offering">
        Nenhum item deste export traz o bloco <code>reference_choices</code> — a lista de ofertas que
        um campo de referência devolve, com o registro de cada uma. Só aparece em exportações que o incluem;
        o formato antigo, que trazia só o rótulo da opção dentro da variável, não é mais lido.
      </SemDados>);
  }

  const nomeDoItem = (o: any) => (o._.itens[0] || {}).name || '';
  const lista = S.offers.filter((o: any) => {
    if (f.q && !o._.blob.includes(f.q)) return false;
    if (stat === 'on' && !o._.ativa) return false;
    if (stat === 'off' && (o._.ativa || o._.semStatus)) return false;
    if (sla === 'com' && !o._.sla) return false;
    if (sla === 'sem' && o._.sla) return false;
    if (aprov === 'com' && !o._.aprova) return false;
    if (aprov === 'sem' && o._.aprova) return false;
    return true;
  }).slice().sort(({
    item: (a: any, b: any) => pt(nomeDoItem(a), nomeDoItem(b)) || pt(a.name, b.name),
    name: (a: any, b: any) => pt(a.name, b.name),
    grupo: (a: any, b: any) => pt(a._.grupo, b._.grupo) || pt(a.name, b.name)
  } as Record<string, any>)[f.get('offSort')]);

  return (
    <ListaCards f={f} lista={lista} total={S.offers.length} unit="ofertas" expandir
      barra={<>
        <Sel valor={stat} onChange={v => f.set('offStat', v)}>
          <option value="">Operacionais e não operacionais</option>
          <option value="on">Só as operacionais</option>
          <option value="off">Só as que não estão operacionais</option>
        </Sel>
        <Sel valor={sla} onChange={v => f.set('offSla', v)}>
          <option value="">Com e sem SLA</option>
          <option value="com">Só as que apontam um SLA</option>
          <option value="sem">Só as sem SLA</option>
        </Sel>
        <Sel valor={aprov} onChange={v => f.set('offAprov', v)}>
          <option value="">Com e sem aprovação</option>
          <option value="com">Só as que exigem aprovação</option>
          <option value="sem">Só as sem aprovação</option>
        </Sel>
        <Sel valor={f.get('offSort')} onChange={v => f.set('offSort', v)}>
          <option value="item">Item que apresenta</option>
          <option value="name">Nome (A→Z)</option>
          <option value="grupo">Grupo de suporte</option>
        </Sel>
      </>}
      card={(o: any, aberto, alternar) => (
        <CardSimples key={o.sys_id} id={o.sys_id} aberto={aberto} alternar={alternar}
          topo={<>
            <Chev />
            <div className="ch-title"><p className="nm">{o.name || '(sem nome)'}</p><div className="en">{o._.pai || o._.tabela}</div></div>
            <OffStat o={o} />
          </>}
          meta={<>
            <span className="badge" style={{ ['--bc' as string]: C.offer } as any}><span className="dot" />{o.number || '—'}</span>
            <OffPills o={o} />
          </>}>
          {() => (
            <>
              <Kv pairs={[
                ['Número', o.number || '—', true],
                ['Serviço pai', o._.pai || '—'],
                ['Status operacional', o.operational_status_label || '—'],
                ['Ciclo de vida', o.install_status_label || '—'],
                ['Ambiente', o.used_for || '—'],
                ['Área', o.u_area || '—'],
                ['Grupo de suporte', o._.grupo || '—'],
                o._.sla ? ['SLA', o._.sla] : null,
                ['Exige aprovação', o._.aprova
                  ? 'Sim' + (isTrue(o.u_has_approver_group) ? ' (grupo)' : '')
                    + (has(o.u_approval_sequence) ? ' · sequência: ' + o.u_approval_sequence : '')
                  : <span className="ign">não</span>],
                o._.crit ? ['Critério de acesso', o._.crit] : null,
                has(o.u_locations) ? ['Locais', disp(o.u_locations)] : null,
                has(o.u_flow_task) ? ['Flow de task', disp(o.u_flow_task)] : null,
                o._.canais.length ? ['Canais', o._.canais.map((c: string) => <span key={c} className="pill">{c}</span>)] : null,
                ['Atualizada em', o.sys_updated_on || '—', true],
                o._.semId ? ['sys_id', <span className="ign">o arquivo não traz — a oferta foi lida da lista do item</span>]
                          : ['sys_id', <SysId id={o.sys_id} />, true]
              ]} />
              {has(o.short_description) && o.short_description !== o.name ? <Note title="Descrição" body={stripHtml(o.short_description)} /> : null}
              {has(o.description) ? <Note title="Detalhe" body={stripHtml(o.description)} /> : null}
              <div className="cond-wrap"><div className="cl">Apresentada por</div>
                {o._.usos.map((u: any, n: number) => (
                  <span key={n}><Link className="pill" to={rotaItem(u.item.sys_id)} title="Abrir este item na aba Itens">{u.item.name}</Link>{' '}</span>))}</div>
            </>)}
        </CardSimples>)} />);
}


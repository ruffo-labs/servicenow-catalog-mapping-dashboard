// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { offsCitadas } from './ofertas';
import { S } from './state';
import { arr, disp, durHuman, has, isTrue, rid, understanding } from './utils';

/* Nomear não é o mesmo que incluir: boa parte das notificações cita o item
   justamente para tirá-lo do disparo (`item!=<sys_id>`). O modo é lido da
   própria condição — 95 das 335 citações de notificação são exclusões, e
   escrever "atende este item" nelas seria dizer o contrário do que acontece. */
export function citeList(rec, fields) {
  const txt = fields.map(f => typeof rec[f] === 'string' ? rec[f] : '').join('^');
  return arr(rec.cited_items).map(ci => {
    const id = rid(ci);
    let inc = 0, exc = 0;
    if (id) {
      const re = new RegExp('(!=|=)' + id, 'g');
      let m;
      while ((m = re.exec(txt))) (m[1] === '!=' ? exc++ : inc++);
    }
    return { id, label: disp(ci), item: S.itemById.get(id) || null, mode: (exc && !inc) ? 'exc' : 'inc' };
  });
}

export const SLA_CONDS = ['start_condition', 'pause_condition', 'resume_condition',
                   'stop_condition', 'cancel_condition', 'reset_condition'];

export const SLA_TARGET = { resolution: 'resolução', response: 'resposta' };

export function prepSla(s) {
  const cites = citeList(s, SLA_CONDS);
  /* dois vínculos diferentes com a oferta: a condição do SLA nomeia a oferta,
     ou a oferta nomeia este SLA pelo nome. O segundo é por nome porque o id
     que a oferta guarda não é o do registro que veio no export. */
  const offs = offsCitadas(s, SLA_CONDS);
  const porNome = S.offBySla.get(String(s.name || '').trim().toLowerCase()) || [];
  s._ = {
    offs, offSla: porNome,
    usaOff: offs.length + porNome.length,
    table: s.collection || '',
    kind: String(s.type || '').toUpperCase() === 'OLA' ? 'OLA' : 'SLA',
    dur: durHuman(s.duration),
    alvo: SLA_TARGET[s.target] || s.target || '—',
    sched: disp(s.schedule),
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [s.name, s.collection, s.type, s.target, disp(s.schedule), disp(s.flow), s.sys_id]
      .concat(cites.map(c => c.label)).filter(Boolean).join(' ').toLowerCase()
  };
}

export const NOTIF_GEN = { engine: 'condição na tabela', event: 'evento', triggered: 'disparo por flow' };

export const NOTIF_CONDS = ['condition', 'advanced_condition', 'subject', 'event_parm_1', 'event_parm_2'];

export function prepNotif(n) {
  const cites = citeList(n, ['condition']);
  const offs = offsCitadas(n, NOTIF_CONDS);
  const quando = [];
  if (isTrue(n.action_insert)) quando.push('ao criar');
  if (isTrue(n.action_update)) quando.push('ao atualizar');
  if (has(n.event_name)) quando.push('evento ' + n.event_name);
  const dest = [];
  if (has(n.recipient_fields)) dest.push(String(n.recipient_fields).split(',').length + ' campo(s) do registro');
  if (has(n.recipient_users))  dest.push('usuários fixos');
  if (has(n.recipient_groups)) dest.push('grupos');
  n._ = {
    offs, usaOff: offs.length,
    table: n.collection || '',
    quando: quando.join(' · ') || '—',
    gen: NOTIF_GEN[n.generation_type] || (n.generation_type || '—'),
    dest: dest.join(' · ') || 'sem destinatário definido',
    campos: String(n.recipient_fields || '').split(',').map(x => x.trim()).filter(Boolean),
    adv: understanding(n.advanced_condition),
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [n.name, n.subject, n.collection, n.description, n.event_name, n.generation_type, n.sys_id]
      .concat(cites.map(c => c.label)).filter(Boolean).join(' ').toLowerCase()
  };
}

export function prepReport(r) {
  const cites = citeList(r, ['filter']);
  const offs = offsCitadas(r, ['filter']);
  const shared = arr(r.shared_with);
  r._ = {
    offs, usaOff: offs.length,
    table: r.table || '',
    cols: String(r.field_list || '').split(',').map(x => x.trim()).filter(Boolean),
    shared,
    dono: r.sys_created_by || r.user || '',
    cites,
    nInc: cites.filter(c => c.mode === 'inc').length,
    nExc: cites.filter(c => c.mode === 'exc').length,
    blob: [r.title, r.table, r.type, r.description, r.sys_created_by, r.sys_id]
      .concat(shared.map(x => disp(x))).concat(cites.map(c => c.label))
      .filter(Boolean).join(' ').toLowerCase()
  };
}

export function prepPortal(p) {
  const cats = arr(p.mapped_catalogs);
  p._ = {
    cats,
    ativos: cats.filter(c => isTrue(c.active)).length,
    blob: [p.title, p.url_suffix, disp(p.theme), disp(p.homepage)]
      .concat(cats.map(c => disp(c))).filter(Boolean).join(' ').toLowerCase()
  };
}

/* As tabelas de task não declaram a qual caso pertencem; o que o export dá é o
   nome e a cadeia de herança (`extends`). O elo confiável é o escopo da
   aplicação, que está no prefixo: x_nasm_hr_case ⇢ x_nasm_hr_*. No export de
   setembro isso cobre as 17 tabelas de task, sem sobra. A cadeia de herança vai
   junto para a tela, para ninguém ter de acreditar na regra sem conferir. */
export function buildTaskTables() {
  S.taskTables = new Map();
  S.taskOrfas = [];
  const cases = [...S.tableItems.keys()];
  arr(S.scope.task_tables).forEach(t => {
    const nome = typeof t === 'string' ? t : (t && t.name) || '';
    if (!nome) return;
    const reg = {
      name: nome,
      label: (t && t.label) || '',
      extends: (t && t.extends) || '',
      // herda direto da tabela de caso, e não de uma task intermediária
      direta: cases.some(c => String((t && t.extends) || '').split('>').map(s => s.trim()).includes(c))
    };
    const dono = cases.find(c => nome.startsWith(c.replace(/_case$/, '') + '_'));
    if (!dono) { S.taskOrfas.push(reg); return; }
    if (!S.taskTables.has(dono)) S.taskTables.set(dono, []);
    S.taskTables.get(dono).push(reg);
  });
  S.taskTables.forEach(list => list.sort((x, y) => x.name.localeCompare(y.name)));
}

export function buildRelated() {
  S.tableItems = new Map();
  S.items.forEach(i => {
    const t = i.table_name || '';
    if (!t) return;
    if (!S.tableItems.has(t)) S.tableItems.set(t, []);
    S.tableItems.get(t).push(i);
  });

  buildTaskTables();

  S.slas.forEach(prepSla);
  S.notifs.forEach(prepNotif);
  S.reports.forEach(prepReport);
  S.portals.forEach(prepPortal);

  S.env = new Map();
  S.items.forEach(i => S.env.set(i.sys_id, {
    sla:   { cita: [], exclui: [], tabela: [] },
    notif: { cita: [], exclui: [], tabela: [] },
    rep:   { cita: [], exclui: [], tabela: [] }
  }));

  /* um registro que cita o item entra como citação e não é repetido no balde
     da tabela — senão o mesmo SLA apareceria duas vezes no mesmo card */
  const liga = (kind, rec) => {
    const citados = new Set();
    rec._.cites.forEach(c => {
      const e = c.item && S.env.get(c.item.sys_id);
      if (!e) return;
      citados.add(c.item.sys_id);
      e[kind][c.mode === 'exc' ? 'exclui' : 'cita'].push(rec);
    });
    (S.tableItems.get(rec._.table) || []).forEach(i => {
      if (!citados.has(i.sys_id)) S.env.get(i.sys_id)[kind].tabela.push(rec);
    });
  };
  S.slas.forEach(r => liga('sla', r));
  S.notifs.forEach(r => liga('notif', r));
  S.reports.forEach(r => liga('rep', r));
}

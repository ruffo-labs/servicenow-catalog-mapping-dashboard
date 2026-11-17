// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { flowsOf, processo } from './complexidade';
import { HEX32 } from './condicoes';
import { S } from './state';
import { arr, disp, has, isRef, itens, num, rid } from './utils';

/* um id solto no meio do texto. Sem trava depois dele: a condição codificada gruda o
   operador no id (`IO:<id>ANYTHING`, `<id>CHANGES`) e A, C, E são hex. */
export const HEX_SOLTO = /(?<![0-9a-f])[0-9a-f]{32}/gi;

export const TEM_HEX = /(?<![0-9a-f])[0-9a-f]{32}/i;

/* id -> rótulo, de tudo no mapeamento que o catálogo novo vai recriar: itens,
   variáveis, variable sets e as variáveis deles, UI policies, client scripts,
   flows. O bloco `reference_choices` fica de fora de propósito: as service
   offerings não são recriadas, então o id delas nunca vira nome — a menos que
   a chave Manter Service Offerings esteja desligada, e então entram aqui.
   Com Manter Variable Set ligado, os sets e as variáveis deles ficam de fora. */
export function nomesDoMapeamento(op) {
  const m = new Map();
  const visita = v => {
    if (Array.isArray(v)) { v.forEach(visita); return; }
    if (!v || typeof v !== 'object') return;
    const id = String(v.sys_id || '').toLowerCase();
    const rotulo = v.internal_name || v.name || v.short_description;
    if (HEX32.test(id) && typeof rotulo === 'string' && rotulo.trim() && !m.has(id)) m.set(id, rotulo.trim());
    Object.keys(v).forEach(k => { if (k !== '_' && k !== 'reference_choices' && k !== 'volume') visita(v[k]); });
  };
  visita(S.items);
  if (!op.manterVset) visita(S.vsets);
  if (!op.manterOfertas) S.offers.forEach(o => {
    const id = String(o.sys_id || '').toLowerCase();
    if (!o._.semId && HEX32.test(id) && has(o.name) && !m.has(id)) m.set(id, String(o.name).trim());
  });
  return m;
}

/* o que a chave Manter Variable Set deixa como está: o id de cada set e de cada
   variável dele */
export function idsDosSets() {
  const s = new Set();
  S.vsets.forEach(vs => {
    s.add(String(vs.sys_id || '').toLowerCase());
    arr(vs.vs_variables).forEach(v => s.add(String(v.sys_id || '').toLowerCase()));
  });
  s.delete('');
  return s;
}

/* troca, no texto, cada id que `nome` conhece por `{rótulo}`; os outros ficam */
export const trocaIds = (s, nome) => String(s).replace(HEX_SOLTO, h => {
  const r = nome(h.toLowerCase());
  return r ? '{' + r + '}' : h;
});

/* Um campo que guarda só o ponteiro para outra coisa: `catalog_variable` ("IO:<id>"),
   `cat_variable`. Vira `IO:{nome}` / `{nome}`. Sem nome para o id,
   a ação de UI policy ainda tem o da variável ao lado (`variable`); sem isso, vazio. */
export function ligacao(val, dono, nome, fica) {
  if (typeof val !== 'string' || !val) return '';
  const r = trocaIds(val, nome);
  if (!TEM_HEX.test(r)) return r;
  if (fica && !(r.match(HEX_SOLTO) || []).some(h => !fica(h.toLowerCase()))) return r;
  if (dono && typeof dono.variable === 'string' && dono.variable)
    return val.replace(HEX_SOLTO, () => '{' + dono.variable + '}');
  const sobra = r.replace(HEX_SOLTO, '');
  return /^(IO:)?$/.test(sobra) ? '' : sobra;
}

/* Copia o bloco `reference_choices` sem mexer nas ofertas — nem no sys_id delas,
   nem nos ids que elas guardam —, e trata só o que é do formulário novo: a
   variável que apresenta a lista (o id dela vira nome), o set dela (some o
   __text) e o qualifier, que é uma condição. */
export function ofertasDoItem(rc, ctx) {
  /* ofertas mantidas: copia como veio; desligada a chave, limpa como o resto */
  const copia = x => ctx.manterOfertas ? comIds(x) : semIds(x, ctx);
  return arr(rc).map(b => {
    const c = copia(b);
    if (Array.isArray(b.variables)) c.variables = b.variables.map(x => Object.assign(copia(x), {
      sys_id: ligacao(x.sys_id, x, ctx.nome, ctx.fica),
      variable_set: isRef(x.variable_set)
        ? { _display_value: x.variable_set._display_value || '', __text: ctx.manterVset ? x.variable_set.__text || '' : '' }
        : x.variable_set,
      reference_qual: typeof x.reference_qual === 'string' ? trocaIds(x.reference_qual, ctx.nome) : x.reference_qual
    }));
    return c;
  });
}

/* Como semIds, mas preservando os identificadores. Serve ao bloco das ofertas,
   onde todo id aponta para um registro que **já existe**. */
export function comIds(v) {
  if (Array.isArray(v)) return v.map(comIds);
  if (!v || typeof v !== 'object') return v;
  const out = {};
  Object.keys(v).forEach(k => { if (k !== '_') out[k] = comIds(v[k]); });
  return out;
}

/* ctx = { nome, fica, manterVset, manterOfertas, manterDisponivel,
   manterNaoDisponivel }: `nome` resolve para o nome que a coisa terá no catálogo
   novo; `fica` diz se um id é de coisa mantida (set e variável de set, com Manter
   Variable Set) e portanto não vira nome. */
export function semIds(v, ctx) {
  if (Array.isArray(v)) return v.map(x => semIds(x, ctx));
  if (typeof v === 'string') return trocaIds(v, ctx.nome);
  if (!v || typeof v !== 'object') return v;
  if (isRef(v)) return { _display_value: v._display_value || '', __text: '' };

  const out = {};
  Object.keys(v).forEach(k => {
    const x = v[k];
    if (k === '_') return;                       // cache da tela, não é dado do arquivo
    if (k === 'reference_choices') { out[k] = ofertasDoItem(x, ctx); return; }
    /* o flow já existe e não é mexido: sys_id e gatilho seguem como vieram */
    if (k === 'flows_relacionados') { out[k] = comIds(x); return; }
    if (k === 'oferta_fixa' && ctx.manterOfertas) { out[k] = comIds(x); return; }
    if (k === 'sys_id') { out[k] = ''; return; }
    if (k === 'origem_sys_id') { out[k] = x; return; }
    if (k === 'catalog_available_for' && ctx.manterDisponivel) { out[k] = comIds(x); return; }
    if (k === 'catalog_not_available_for' && ctx.manterNaoDisponivel) { out[k] = comIds(x); return; }
    if (k === 'catalog_variable' || k === 'cat_variable') { out[k] = ligacao(x, v, ctx.nome, ctx.fica); return; }
    if (k === 'variavel_oferta' && x && typeof x === 'object')
      { out[k] = Object.assign(semIds(x, ctx), { sys_id: ligacao(x.sys_id, x, ctx.nome, ctx.fica) }); return; }
    out[k] = semIds(x, ctx);
  });
  return out;
}

/* As chaves do modal; todas ligadas por padrão. */
export const CRIAR_PADRAO = { manterVset: true, manterOfertas: true, manterDisponivel: true, manterNaoDisponivel: true };

export function paraCriar(op) {
  op = Object.assign({}, CRIAR_PADRAO, op);
  const T = S.tobe;
  const itens = [], fora = [];
  const entra = o => o.status !== 'analise_humana';
  const vira = n => n.acao_item !== 'manter';

  /* O link para o variable set só é resolvível **enquanto o sys_id existe**, e
     ele está prestes a ir a zero. Então resolvemos aqui e deixamos no lugar o
     título do set que existe de verdade no mapeamento: o TO BE costuma propor
     outro nome ("Informações pessoais" para o que está lá como "My personal
     information"), e quem for criar o item precisa achar o set, não a proposta.
     O nome proposto continua no arquivo do TO BE. */
  const porTitulo = new Map(S.vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const resolve = l => S.vsetById.get(rid(l.variable_set))
    || porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase())
    || null;
  const sets = new Map();
  const velho = (g => id => g.get(id) || '')(nomesDoMapeamento(op));
  const setIds = op.manterVset ? idsDosSets() : new Set();
  const fica = id => setIds.has(id);
  const chaves = { fica, manterVset: op.manterVset, manterOfertas: op.manterOfertas,
    manterDisponivel: op.manterDisponivel, manterNaoDisponivel: op.manterNaoDisponivel };

  T.itens.forEach(o => {
    if (!entra(o)) {
      fora.push({ name: o.name, status: o.status, motivo: o.motivo || 'em análise humana' });
      return;
    }
    arr(o.novos_itens).forEach(n => {
      if (!vira(n)) {
        fora.push({ name: n.name, status: o.status, motivo: 'acao_item "manter" — o item de hoje segue como está' });
        return;
      }
      /* o `origem_sys_id` do item é o sys_id do item de origem, sempre — o do
         TO BE que o originou, e não o que o arquivo trouxer. O nome fica ao lado. */
      /* quem o item novo é, para o que ele cita: o item de origem passa a ser
         ele mesmo, e as variáveis dele, as de hoje com o nome de agora */
      const local = new Map();
      if (has(o.sys_id)) local.set(String(o.sys_id).toLowerCase(), n.name || o.name);
      arr(n.catalog_variables).forEach(v => [v.sys_id, v.origem_sys_id].forEach(id => {
        if (has(id) && v.name) local.set(String(id).toLowerCase(), v.name);
      }));
      const ctx = Object.assign({ nome: id => local.get(id) || velho(id) }, chaves);

      const limpo = semIds(Object.assign({}, n, { origem_name: o.name },
        has(o.sys_id) ? { origem_sys_id: o.sys_id } : {}), ctx);

      /* O que a oferta cravada determina — quem atende e em que prazo — sobe
         para o topo do item. Está dentro de `reference_choices`, mas quem vai
         criar o registro não deveria ter de cavar o bloco para achar. Os ids
         ficam pela mesma razão do bloco: apontam para registros que já existem. */
      const fx = n._.fixa;
      if (fx) {
        const id = x => op.manterOfertas ? x : '';
        limpo.service_offering = { _display_value: fx.name || '', __text: id(fx.sys_id || '') };
        limpo.sla = isRef(fx.sla)
          ? { _display_value: disp(fx.sla), __text: id(rid(fx.sla)) } : '';
        limpo.support_group = isRef(fx.support_group)
          ? { _display_value: disp(fx.support_group), __text: id(rid(fx.support_group)) } : '';
      }

      /* semIds preserva a ordem dos arrays, então o k-ésimo link limpo é o
         k-ésimo link original — é por aí que o set resolvido volta */
      const orig = arr(n.catalog_variable_sets);
      arr(limpo.catalog_variable_sets).forEach((l, k) => {
        const vs = resolve(orig[k] || {});
        if (!vs) {
          if (op.manterVset && isRef(orig[k] && orig[k].variable_set)) l.variable_set = comIds(orig[k].variable_set);
          return;
        }
        if (isRef(l.variable_set)) {
          l.variable_set._display_value = vs.title || vs.internal_name;
          if (op.manterVset) l.variable_set.__text = vs.sys_id;
        }
        if (!sets.has(vs.sys_id)) sets.set(vs.sys_id, vs);
      });

      itens.push(limpo);
    });
  });

  return {
    metadata: {
      gerado_em: new Date().toISOString(),
      gerado_por: 'Catalog Mapping',
      fonte_to_be: T.srcName,
      fonte_mapeamento: S.srcName,
      descricao: 'Catálogo novo separado para criação, no formato de entrada do mapeamento. '
        + 'O que vai ser criado não leva id de ninguém; os flows, que já existem, levam'
        + (op.manterOfertas ? ', e as service offerings também' : '')
        + (op.manterVset ? ', e os variable sets também' : '')
        + (op.manterDisponivel ? ', e o catalog_available_for também' : '')
        + (op.manterNaoDisponivel ? ', e o catalog_not_available_for também' : '') + '.',
      opcoes: {
        manter_variable_set: op.manterVset, manter_service_offerings: op.manterOfertas,
        manter_catalog_available_for: op.manterDisponivel,
        manter_catalog_not_available_for: op.manterNaoDisponivel
      },
      regras: [
        'Fora os itens em analise_humana — vão para revisão antes de virar item.',
        'Fora os novos_itens com acao_item "manter" — o item de hoje segue como está.',
        'O sys_id do item, das variáveis, das UI policies e suas ações, dos client scripts e dos '
          + 'links de variable set sai em branco, e o __text das referências também; o _display_value fica.',
        'Onde havia o id de outra coisa que também vai ser recriada — numa condição, num gatilho, '
          + 'em catalog_variable, cat_variable —, o id é trocado pelo nome entre '
          + 'chaves: IO:{nome_da_variavel}, item={Nome do item}. Quem cria resolve o nome para o id novo.',
        'O nome do variable set em cada link é o do set que existe no mapeamento, '
          + 'não o nome proposto pelo TO BE — é por ele que o set é achado.',
        'A troca vale para catalog_conditions, catalog_conditions_label, reference_qual, '
          + 'pendencia_humana, conversoes e qualquer texto que cite o id.',
        'origem_sys_id vem sempre com o sys_id de verdade: no item, o do item de origem; em cada '
          + 'variável, o da variável de hoje. Nunca é limpo nem trocado por nome.',
        'Id que o mapeamento não reconhece como coisa a recriar (service offering, grupo, usuário, '
          + 'tabela) fica como está dentro das condições.',
        op.manterOfertas
          ? 'Manter Service Offerings LIGADO: o bloco reference_choices — ofertas, SLA, grupos — e oferta_fixa '
            + 'não são recriados e mantêm todo sys_id. Dentro do bloco só a lista de variáveis que apresentam '
            + 'a oferta é do formulário novo: o sys_id dela vira {nome} e o __text do variable set sai.'
          : 'Manter Service Offerings DESLIGADO: o bloco reference_choices, oferta_fixa e o service_offering, '
            + 'sla e support_group do topo são limpos como o resto — sai o sys_id e o __text das referências, '
            + 'e o id da oferta citado numa condição vira {nome da oferta}.',
        ...[['catalog_available_for', 'Manter Catalog Available For', op.manterDisponivel],
            ['catalog_not_available_for', 'Manter Catalog Not Available For', op.manterNaoDisponivel]]
          .map(([k, nome, on]) => on
            ? nome + ' LIGADO: ' + k + ' sai como veio, com todo sys_id e todas as referências.'
            : nome + ' DESLIGADO: ' + k + ' sai limpo — sem sys_id e sem o __text das referências.'),
        op.manterVset
          ? 'Manter Variable Set LIGADO: o bloco variable_sets sai intacto, com todo sys_id; o link do item '
            + 'aponta para o sys_id do set (o sys_id do próprio link segue em branco) e o id do set ou de uma '
            + 'variável dele, citado numa condição ou numa ação, fica como id em vez de virar {nome}.'
          : 'Manter Variable Set DESLIGADO: os variable sets, as variáveis deles e as referências a eles '
            + 'são limpos como o resto.',
        'Os flows de flows_relacionados já existem e são copiados sem alteração: sys_id e trigger_condition ficam como vieram.',
        'A configuração do formulário vai como veio, sem alteração: o order de cada variável, os tipos '
          + 'que dão forma (Início do Contêiner 19, Divisão 24, Final 20, Pausa 12), o layout de contêineres '
          + 'e de variable sets (normal, 2across, 2down) e o layout e a ordem de cada link de variable set.',
        'service_offering, sla e support_group no topo do item são derivados de oferta_fixa, '
          + 'para não ser preciso cavar o bloco reference_choices.'
      ],
      totais: {
        itens: itens.length,
        itens_mapeados: T.itens.length,
        ignorados: fora.length,
        variable_sets: sets.size
      },
      ignorados: fora
    },
    itens,
    variable_sets: [...sets.values()].map(vs =>
      op.manterVset ? comIds(vs) : semIds(vs, Object.assign({ nome: velho }, chaves))),
    user_criteria: [],
    notifications: [], slas: [], reports: [], portals: [],
    related_scope: {}
  };
}

/* =========================================================
   TO CREATE

   A mesma planilha da visão geral, mas lendo o catálogo a criar em vez do
   mapeamento. O arquivo não existe em disco aqui: é o mesmo objeto que o botão
   "Gerar arquivo para criar" grava, montado uma vez e guardado no TO BE
   carregado — trocar o arquivo do TO BE joga fora o cache junto.
   ========================================================= */
export function toCreate() {
  if (!S.tobe) return null;
  if (!S.tobe.criar) S.tobe.criar = paraCriar();
  return S.tobe.criar;
}

/* Os itens que ficaram de fora. É a aba que alguém precisa ler antes de rodar
   a criação: são os que seguem para revisão, com o motivo que o TO BE deu e o
   tamanho que eles têm hoje. */
export function abaAnaliseHumana() {
  const rows = S.tobe.itens.filter(o => o.status === 'analise_humana').map(o => {
    const b = o._.base;
    return [
      o.name || '', o.sys_id || '', o.motivo || '',
      [...new Set(arr(o.novos_itens).map(n => n.acao_item))].join(', '),
      b ? b._.n.vars : '', b ? b._.n.uip : '', b ? b._.n.cs : '',
      b ? b._.cx.level : '', b ? b._.cx.score : '', b ? b._.cxp.level : '',
      b && b._.vol.medido ? b._.vol.m12 : '',
      b ? 'Sim' : 'Não'
    ];
  });
  return {
    nome: 'Análise Humana', rows,
    cols: ['Item de hoje', 'sys_id do item de hoje', 'Motivo da revisão',
      'Ação prevista no TO BE', 'Variáveis hoje', 'UI policies hoje',
      'Client scripts hoje', 'Complexidade do item', 'Pontuação',
      'Complexidade do processo', 'Chamados em 12 meses', 'Está no mapeamento']
  };
}

/* A fonte do TO CREATE.

   Dois ajustes que o arquivo gerado obriga: o link do item para o variable set
   só resolve **pelo título**, porque os ids foram a zero de propósito; e o
   reaproveitamento é contado aqui mesmo, entre os itens a criar, já que o
   `_.users` do mapeamento fala de outro catálogo. */
export function fonteCriar() {
  const c = toCreate();
  const itens = arr(c.itens);
  const vsets = arr(c.variable_sets);
  const porTitulo = new Map(vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const vsetDe = l => porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase()) || null;

  const usos = new Map();
  itens.forEach(i => new Set(arr(i.catalog_variable_sets).map(l => {
    const vs = vsetDe(l); return vs ? vs.internal_name : null;
  }).filter(Boolean)).forEach(k => usos.set(k, (usos.get(k) || 0) + 1)));

  return {
    nome: 'criar-' + S.tobe.srcName.replace(/\.json$/i, ''),
    itens, vsets,
    vset: vsetDe,
    usos: vs => usos.get(vs.internal_name) || 0,
    flows: i => arr(i.flows_relacionados),
    motor: () => '',
    itemById: new Map(),
    abas: [abaAnaliseHumana()]
  };
}

export function fonteAsIs() {
  return {
    nome: S.srcName.replace(/\.json$/i, ''),
    itens: S.items,
    vsets: S.vsets,
    vset: l => S.vsetById.get(rid(l.variable_set)) || null,
    usos: vs => (vs._ ? vs._.users.length : 0),
    flows: i => flowsOf(i),
    motor: (i, f) => arr(i.triggered_workflows).indexOf(f) >= 0 ? 'Workflow' : 'Flow Designer',
    itemById: S.itemById,
    abas: []
  };
}

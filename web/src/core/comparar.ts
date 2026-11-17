// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { xlAcoes, xlFlags, xlOfertas, xlVarCols } from './planilhas';
import { S } from './state';
import { tbAc, tbSt } from './tobe';
import { arr, disp, has, isRef, itens, num, rid, stripHtml } from './utils';

/* =========================================================
   COMPARATIVO

   A planilha de quem precisa explicar o de-para: para cada item de hoje, no
   que ele virou — e o mesmo para cada service offering. Não é a de quem vai
   criar (essa é a do TO CREATE), e por isso entram também os itens que ficam
   como estão e os que esperam análise humana: o de-para só está completo se
   todo item de hoje aparece nele.

   O vínculo de uma oferta com a sua origem é o `sys_id`; quando o levantamento
   veio sem id, é o nome, dentro do mesmo item de origem. Oferta de hoje sem par
   no TO BE saiu do catálogo novo; oferta do TO BE sem par é nova.
   ========================================================= */
export const cmpOpcoes = r => arr(r && r.reference_choices).flatMap(b => arr(b.options));

export const cmpNome = x => String(x.name || '').trim().toLowerCase();

export const cmpId = x => has(x.sys_id) ? String(x.sys_id).toLowerCase() : '';

/* o texto de uma coluna `custom`: lista vira vírgula, objeto vira JSON */
export const cmpVal = v => Array.isArray(v) ? v.join(', ')
  : (v && typeof v === 'object' ? JSON.stringify(v) : (v == null ? '' : String(v)));

/* A categoria acima desta, de cima para baixo: "Sistemas e Aplicações > Pedido".
   Serve a uma referência com `parent` aninhado e à entrada de `categorias_novas`,
   que tem o mesmo formato. */
export function cmpPai(ref) {
  const nomes = [];
  for (let p = ref && ref.parent; isRef(p); p = p.parent) nomes.unshift(disp(p));
  return nomes.join(' > ');
}

/* as ofertas de um item de hoje contra as dos itens em que ele virou */
export function cmpPares(o) {
  const asis = cmpOpcoes(o._.base);
  const usada = new Set(), pares = [], resto = [];

  o._.novos.forEach(n => cmpOpcoes(n).forEach(b => {
    const a = cmpId(b) ? asis.filter(x => cmpId(x) === cmpId(b))[0] : null;
    if (a) { usada.add(a); pares.push({ a, b, n }); } else resto.push({ b, n });
  }));
  resto.forEach(({ b, n }) => {
    const a = asis.filter(x => !usada.has(x) && cmpNome(x) === cmpNome(b))[0] || null;
    if (a) usada.add(a);
    pares.push({ a, b, n });
  });
  asis.filter(x => !usada.has(x)).forEach(a => pares.push({ a, b: null, n: null }));
  return pares;
}

export const cmpMudou = (a, b) => [
  cmpNome(a) !== cmpNome(b) ? 'nome' : '',
  disp(a.sla) !== disp(b.sla) ? 'SLA' : '',
  disp(a.support_group) !== disp(b.support_group) ? 'grupo de atribuição' : '',
  disp(a.parent) !== disp(b.parent) ? 'service' : '',
  JSON.stringify(a.custom || {}) !== JSON.stringify(b.custom || {}) ? 'custom' : ''
].filter(Boolean);

/* Monta uma vez por TO BE carregado e pendura em `S.tobe.cmp` e em `n._.cmp`.
   `chaves` são as colunas de `custom` na ordem em que aparecem. */
export function cmpPrep() {
  const T = S.tobe;
  if (T.cmp) return T.cmp;

  const cats = new Map();
  arr(T.raw && T.raw.categorias_novas).forEach(c =>
    cats.set(String((c.origem_item || {}).sys_id || '') + '|' + String(c.name || '').trim().toLowerCase(), c));

  const chaves = [], vistas = new Set(), pares = [];
  const origens = T.itens.slice().sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));

  origens.forEach(o => {
    const hum = o.status === 'analise_humana';
    const ps = cmpPares(o);
    ps.forEach(p => {
      p.o = o;
      p.mudou = p.a && p.b ? cmpMudou(p.a, p.b) : [];
      p.sit = hum ? 'Em análise humana' : !p.b ? 'Fora do TO BE' : !p.a ? 'Nova'
        : (p.mudou.length ? 'Alterada' : 'Mantida');
      if (p.b && p.b.custom && typeof p.b.custom === 'object')
        Object.keys(p.b.custom).forEach(k => { if (!vistas.has(k)) { vistas.add(k); chaves.push(k); } });
    });
    pares.push.apply(pares, ps);

    o._.novos.forEach(n => {
      const nome = disp(n.category).trim().toLowerCase();
      const nova = cats.get(String(o.sys_id || '') + '|' + nome);
      n._.cmp = {
        era: o.name || '',
        acao: tbAc(n.acao_item).lbl + ' · ' + tbSt(o.status).lbl,
        pai: (isRef(n.category) && n.category.parent) ? cmpPai(n.category) : cmpPai(nova),
        cat: disp(n.category),
        par: new Map(ps.filter(p => p.n === n && p.b).map(p => [p.b, p]))
      };
    });
  });

  return (T.cmp = { chaves, pares, origens });
}

/* uma linha por item que vai ser: o de-para dos itens */
export function abaDeParaItens(C) {
  const rows = [];
  C.origens.forEach(o => {
    const b = o._.base;
    const era = [o.name || '', tbSt(o.status).lbl, o.motivo || '',
      b ? cmpPai(b.category) : '', b ? disp(b.category) : ''];
    const antes = [b ? b._.n.vars : '', b ? b._.n.offer : '', b ? b._.cx.level : ''];

    if (!arr(o._.novos).length) { rows.push(era.concat(['', '', '', ''], antes, ['', '', ''])); return; }
    o._.novos.forEach(n => rows.push(era.concat(
      [n.name || '', n._.cmp.acao, n._.cmp.pai, n._.cmp.cat], antes,
      [n._.vars.length, n._.ofertas.length, n._.cx.level])));
  });
  return {
    nome: 'De-Para Itens', rows,
    cols: ['Item que era', 'Situação no TO BE', 'Motivo', 'Subcategoria que era', 'Categoria que era',
      'Item que vai ser', 'O que acontece', 'Subcategoria que vai ser', 'Categoria que vai ser',
      'Variáveis que era', 'Service Offerings que era', 'Complexidade que era',
      'Variáveis que vai ser', 'Service Offerings que vai ser', 'Complexidade que vai ser'],
    faixa: {
      bandas: [
        { lbl:'Item que era',     ini:0,  fim:4,  s:5 },
        { lbl:'Item que vai ser', ini:5,  fim:8,  s:10 },
        { lbl:'Antes',            ini:9,  fim:11, s:6 },
        { lbl:'Depois',           ini:12, fim:14, s:12 }
      ],
      s: [2,2,2,2,2, 9,9,9,9, 3,3,3, 11,11,11]
    }
  };
}

/* uma linha por par: a service offering de hoje e a que ela virou */
export function abaDeParaOfertas(C) {
  const rows = C.pares.map(p => {
    const a = p.a || {}, b = p.b || {};
    return [
      p.o.name || '', disp(a.parent), a.name || '', disp(a.sla), disp(a.support_group),
      p.n ? p.n.name || '' : '', disp(b.parent), b.name || '', disp(b.sla), disp(b.support_group),
      p.sit, p.mudou.join(', ')
    ];
  });
  return {
    nome: 'De-Para Service Offering', rows,
    cols: ['Item que era', 'Service que era', 'Service Offering que era', 'SLA que era', 'Grupo que era',
      'Item que vai ser', 'Service que vai ser', 'Service Offering que vai ser', 'SLA que vai ser', 'Grupo que vai ser',
      'Situação', 'O que mudou'],
    faixa: {
      bandas: [
        { lbl:'Que era',     ini:0, fim:4, s:5 },
        { lbl:'Que vai ser', ini:5, fim:9, s:10 },
        { lbl:'Resultado',   ini:10, fim:11, s:8 }
      ],
      s: [2,2,2,2,2, 9,9,9,9,9, 7,7]
    }
  };
}

/* O formulário do item que vai ser, no layout da planilha da visão geral com
   o que o comparativo acrescenta: de onde veio, a subcategoria, a service
   offering de hoje ao lado da nova, e as colunas `custom` depois dos flows. */
export function xlFormComp(n, out, F) {
  const c = n._.cmp;
  const acoes = xlAcoes(n.catalog_ui_policies);
  const elem = arr(n.catalog_variables).map(v => ({ ord: num(v.order), v }))
    .concat(arr(n.catalog_variable_sets).map(l => ({ ord: num(l.order), set: l })))
    .sort((x, y) => x.ord - y.ord);

  const dono = [c.era, c.acao, n.name || '', n.table_name || '', stripHtml(n.short_description),
    stripHtml(n.description), disp(n.sc_catalogs), c.pai, c.cat, disp(n.taxonomy_topic)];
  const nada = new Array(dono.length).fill('');
  const flows = F.flows(n).map(f => f.name).filter(Boolean).join(', ');
  const ofs = xlOfertas(n);
  const K = F.customKeys;
  const vazios = q => new Array(q).fill('');
  const ofertas = cmpOpcoes(n).slice().sort((x, y) => String(x.name).localeCompare(String(y.name), 'pt-BR'));

  let k = 0;
  const linha = (meio, custom) =>
    out.push((k ? nada : dono).concat(meio, [k++ ? '' : flows], custom || vazios(K.length)));

  ofertas.forEach(b => {
    const p = c.par.get(b) || {};
    linha([disp(b.parent), p.a ? p.a.name || '' : '', b.name || '', p.sit || '', disp(b.sla), disp(b.support_group)]
      .concat(vazios(12)), K.map(key => cmpVal(b.custom && b.custom[key])));
  });

  if (!elem.length && !ofertas.length) { linha(vazios(18)); return; }

  elem.forEach(e => {
    if (e.set) {
      const vs = F.vset(e.set);
      linha(vazios(6).concat(['Variable Set', vs ? vs.internal_name : disp(e.set.variable_set)], vazios(10)));
    } else {
      const v = xlVarCols(e.v, ofs);
      linha(vazios(6).concat([v[0], ''], v.slice(1),
        xlFlags(e.v, acoes.get(e.v.sys_id) || acoes.get(e.v.name))));
    }
  });
}

export function fonteComparar() {
  const C = cmpPrep();
  const itens = C.origens.flatMap(o => o._.novos);

  /* o set do novo item se acha pelo id e, quando o TO BE o rebatizou, pelo título */
  const porTitulo = new Map(S.vsets.map(v =>
    [String(v.title || v.internal_name).trim().toLowerCase(), v]));
  const vset = l => S.vsetById.get(rid(l.variable_set))
    || porTitulo.get(String(disp(l.variable_set)).trim().toLowerCase()) || null;

  const usos = new Map(), vsets = new Map();
  itens.forEach(n => new Set(arr(n.catalog_variable_sets).map(vset).filter(Boolean)).forEach(vs => {
    vsets.set(vs.sys_id, vs);
    usos.set(vs.internal_name, (usos.get(vs.internal_name) || 0) + 1);
  }));

  const K = C.chaves;
  const nd = 10;                      // colunas de identidade, antes da oferta
  return {
    nome: 'comparativo-' + S.tobe.srcName.replace(/\.json$/i, ''),
    itens, vsets: [...vsets.values()],
    vset,
    usos: vs => usos.get(vs.internal_name) || 0,
    flows: n => arr(n.flows_relacionados),
    motor: () => '',
    itemById: new Map(),
    semOrdem: true, semRegras: true,
    formItem: xlFormComp, customKeys: K,
    itensCols: ['Item que era', 'O que acontece', 'Item que vai ser', 'Tabela', 'Descrição Resumida',
      'Descrição', 'Catálogo', 'Subcategoria', 'Categoria', 'Taxonomia',
      'Service', 'Service Offering que era', 'Service Offering que vai ser', 'Situação', 'SLA', 'Grupo de Atribuição',
      'Tipo', 'Variable Set', 'Questão', 'Tabela de Ref.', 'Valor Padrão', 'Query',
      'Texto de Exemplo', 'Opções', 'Opções da Referência', 'Obrigatório', 'Visível', 'Apenas Leitura',
      'Flows acionados'].concat(K),
    itensFaixa: {
      bandas: [
        { lbl:'De → Para',         ini:0,  fim:2,  s:10 },
        { lbl:'Estrutura do Item', ini:3,  fim:nd - 1, s:5 },
        { lbl:'Service Offering',  ini:nd, fim:nd + 5, s:8 },
        { lbl:'Variáveis',         ini:nd + 6, fim:nd + 17, s:6 },
        { lbl:'Flows',             ini:nd + 18, fim:nd + 18, s:1 }
      ].concat(K.length ? [{ lbl:'Custom', ini:nd + 19, fim:nd + 18 + K.length, s:12 }] : []),
      s: [9,9,9, 2,2,2,2,2,2,2, 7,7,7,7,7,7, 3,3,3,3,3,3,3,3,3, 4,4,4, 1].concat(K.map(() => 11))
    },
    antes: [abaDeParaItens(C), abaDeParaOfertas(C)],
    abas: []
  };
}

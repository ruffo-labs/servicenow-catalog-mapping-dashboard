// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { complexity, processo } from './complexidade';
import { normRc, offChave, prepOffer } from './ofertas';
import { S } from './state';
import { ErroDeArquivo, arr, disp, has, isRef, isTrue, itens, rid } from './utils';

/* =========================================================
   TO BE — o catálogo que vamos construir

   Esta seção lê um SEGUNDO arquivo, gerado depois do mapeamento: para cada
   item mapeado, o que ele vira. Um item pode virar ele mesmo alterado, ser
   dividido em N itens novos, ou ficar como está à espera de análise humana.

   Mora em `file-to-be/`, separado do AS IS de propósito — são dois assuntos, e
   uma lista só faria escolher o arquivo errado.

   O vínculo entre os dois arquivos é o `sys_id` do item original (repetido em
   `novos_itens[].origem_sys_id`). Por isso a seção só existe depois que o
   primeiro arquivo está carregado: sem o AS IS não há de-para, só metade.
   ========================================================= */
export const TB_ST = {
  conversacional: { lbl: 'Conversacional', cls: 'good', cap: 'intenção única — vira um item conversacional' },
  dividido:       { lbl: 'Dividido',       cls: 'warn', cap: 'tinha mais de uma intenção e virou mais de um item' },
  analise_humana: { lbl: 'Análise humana', cls: 'crit', cap: 'fica como está até alguém decidir' }
};

export const tbSt = s => TB_ST[s] || { lbl: s || '—', cls: 'mute', cap: '' };

export const TB_AC = {
  alterar: { lbl: 'altera o item de hoje', cls: 'warn' },
  criar:   { lbl: 'item novo',             cls: 'good' },
  manter:  { lbl: 'fica como está',        cls: 'mute' }
};

export const tbAc = a => TB_AC[a] || { lbl: a || '—', cls: 'mute' };

/* ---------- indexação ---------- */
export function prepTobe(o, oi) {
  const novos = arr(o.novos_itens);
  const base = S.itemById.get(o.sys_id) || null;

  novos.forEach((n, ni) => {
    const vars = arr(n.catalog_variables);
    const flows = arr(n.flows_relacionados);
    /* UI policies e client scripts novos ainda não têm sys_id — a chave de
       expansão precisa de uma, senão dois blocos novos colidem no mesmo card */
    arr(n.catalog_ui_policies).forEach((p, k) => { if (!p.sys_id) p._k = `nv${oi}.${ni}.p${k}`; });
    arr(n.catalog_client_script).forEach((c, k) => { if (!c.sys_id) c._k = `nv${oi}.${ni}.c${k}`; });

    n._ = {
      origem: o,
      vars,
      novas:    vars.filter(v => !v.origem_sys_id).length,
      comLabel: vars.filter(v => has(v.conversational_label)).length,
      foraVA:   vars.filter(v => isTrue(v.not_available_conversation)).length,
      regex:    vars.filter(v => has(v.validation_regex)).length,
      vsets: arr(n.catalog_variable_sets).length,
      /* perguntas que vêm dos variable sets, resolvidas no arquivo AS IS */
      vsVars: arr(n.catalog_variable_sets).reduce((s, l) => {
        const vs = S.vsetById.get(rid(l.variable_set));
        return s + (vs ? vs._.n.vars : 0);
      }, 0),
      uip:   arr(n.catalog_ui_policies).length,
      cs:    arr(n.catalog_client_script).length,
      conv:  arr(n.conversoes),
      flows,
      ajustes: flows.filter(f => has(f.ajuste)).length,
      frases:  arr(n.frases_exemplo),
      /* O TO BE traz o mesmo bloco `reference_choices` do mapeamento, e mais
         duas decisões: `oferta_fixa` crava uma oferta no item novo (é o que o
         desmembramento faz — o item passa a ser a oferta) e `variavel_oferta`
         diz qual pergunta fazia essa escolha. Quando ela não está mais entre as
         variáveis do formulário novo, a pergunta sumiu — que é o ganho. */
      rc: (normRc(n), arr(n.reference_choices)),
      ofertas: arr(n.reference_choices).flatMap(b => arr(b.options).map(prepOffer)),
      /* "alterar" reaproveita o registro de hoje; "criar" nasce sem sys_id */
      mesmoReg: !!n.sys_id && n.sys_id === o.sys_id,
      renomeia: !!base && has(n.name) && n.name !== base.name
    };
    /* mesma régua do AS IS, inclusive o peso reduzido do que vem de variable set
       compartilhado — é o que permite comparar o antes e o depois */
    /* a oferta cravada: pelo id quando o arquivo o traz, pelo nome quando a
       lista foi montada sem id — o objeto da lista é quem manda */
    const fx = n.oferta_fixa;
    const fxNome = (isRef(fx) ? disp(fx) : (typeof fx === 'string' ? fx : '')).trim().toLowerCase();
    n._.fixaId = isRef(fx) ? rid(fx) : (typeof fx === 'string' ? fx : '');
    n._.fixa = n._.ofertas.filter(o => has(o.sys_id) && n._.fixaId && o.sys_id === n._.fixaId)[0]
      || n._.ofertas.filter(o => fxNome && String(o.name || '').trim().toLowerCase() === fxNome)[0]
      || null;
    n._.varOferta = (n.variavel_oferta && n.variavel_oferta.sys_id) ? n.variavel_oferta : null;
    n._.perguntaSai = !!n._.varOferta && !vars.some(v =>
      v.sys_id === n._.varOferta.sys_id || v.origem_sys_id === n._.varOferta.sys_id);
    n._.cx = complexity(n);
    n._.cxp = processo(flows);
  });

  const vd = novos.reduce((a, n) => a + n._.vars.length, 0);
  const vsd = novos.reduce((a, n) => a + n._.vsets, 0);
  /* para ordenar a lista pelo que fica mais pesado depois */
  const cxMax = novos.reduce((m, n) => Math.max(m, n._.cx.score), 0);
  o._ = {
    base, novos,
    n: novos.length,
    acoes: [...new Set(novos.map(n => n.acao_item))],
    naoUsadas: arr(o.variaveis_nao_utilizadas),
    varsAntes: base ? base._.n.vars : 0,
    varsDepois: vd,
    vsetsDepois: vsd,
    cxMax,
    /* níveis dos itens novos agrupados, para o resumo no cabeçalho do card */
    cxMix: ['Alta', 'Média', 'Baixa']
      .map(l => ({ l, n: novos.filter(n => n._.cx.level === l).length }))
      .filter(x => x.n),
    ajustes: novos.reduce((a, n) => a + n._.ajustes, 0),
    vol: base ? base._.vol : null,
    blob: [o.name, tbSt(o.status).lbl, o.motivo,
      novos.map(n => `${n.name} ${n.short_description} ${n.table_name} ${arr(n.frases_exemplo).join(' ')} ${
        n._.ofertas.map(x => x.name + ' ' + (x.number || '')).join(' ')}`).join(' ')
    ].join(' ').toLowerCase()
  };
}

export function ingestToBe(text, name) {
  let data;
  try { data = JSON.parse(text); }
  catch (e) { throw new ErroDeArquivo('JSON inválido: ' + e.message); }

  const lista = arr(data && (data.itens ?? data.items));
  if (!lista.length || !lista.some(o => Array.isArray(o.novos_itens))) {
    throw new ErroDeArquivo('Este não parece o arquivo do TO BE: falta "itens[].novos_itens".');
  }

  lista.forEach(prepTobe);

  const novos = lista.flatMap(o => o._.novos);
  const cont = (xs, f) => xs.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
  const comBase = lista.filter(o => o._.base);
  /* os itens "manter" trazem o formulário de hoje copiado tal e qual. Contá-los
     como trabalho a fazer inflaria tudo — o trabalho está no que muda. */
  const mudam = novos.filter(n => n.acao_item !== 'manter');
  const vars = mudam.flatMap(n => n._.vars);
  const baseM12 = S.items.reduce((a, i) => a + i._.vol.m12, 0);
  const loteM12 = comBase.reduce((a, o) => a + (o._.base._.vol.medido ? o._.base._.vol.m12 : 0), 0);
  const top20 = S.items.filter(i => i._.vol.medido).slice()
    .sort((a, b) => b._.vol.m12 - a._.vol.m12).slice(0, 20);
  const idsLote = new Set(lista.map(o => o.sys_id));

  S.tobe = {
    raw: data,
    srcName: name || 'to-be.json',
    meta: (data.metadata && typeof data.metadata === 'object') ? data.metadata : {},
    itens: lista,
    novos,
    T: {
      orig: lista.length,
      novos: novos.length,
      st: cont(lista, o => o.status),
      ac: cont(novos, n => n.acao_item),
      semBase: lista.length - comBase.length,
      pendentes: arr((data.metadata || {}).pendentes_sem_spec_valida),
      mudam: mudam.length,
      vars: vars.length,
      varsNovas: vars.filter(v => !v.origem_sys_id).length,
      vsVars: mudam.reduce((s, n) => s + n._.vsVars, 0),
      vsets: new Set(mudam.flatMap(n => arr(n.catalog_variable_sets).map(l => rid(l.variable_set)))).size,
      comLabel: vars.filter(v => has(v.conversational_label)).length,
      descartadas: lista.reduce((a, o) => a + o._.naoUsadas.length, 0),
      ajustes: lista.reduce((a, o) => a + o._.ajustes, 0),
      varsAntes: comBase.reduce((a, o) => a + o._.varsAntes, 0),
      varsDepois: lista.reduce((a, o) => a + o._.varsDepois, 0),
      /* o arquivo do mapeamento pode não trazer volume; zero aqui seria mentira */
      volMedido: !!S.totals.volPresentes && comBase.some(o => o._.base._.vol.medido),
      loteM12, baseM12,
      volPct: baseM12 ? Math.round((loteM12 / baseM12) * 100) : 0,
      /* ofertas: o TO BE cobre um subconjunto do que o mapeamento apresenta —
         o que fica de fora é decisão, não esquecimento, e por isso é contado */
      ofertas: new Set(mudam.flatMap(n => n._.ofertas.map(offChave))).size,
      ofertasAsIs: new Set(S.offers.map(offChave)).size,
      ofertasFora: S.offers.length
        ? new Set(S.offers.filter(o => !new Set(mudam.flatMap(n => n._.ofertas.map(offChave))).has(offChave(o)))
            .map(offChave)).size
        : 0,
      ofertasNaoOp: [...new Map(mudam.flatMap(n => n._.ofertas.map(o => [offChave(o), o]))).values()]
        .filter(o => !o._.ativa && !o._.semStatus).length,
      comFixa: mudam.filter(n => n._.fixa).length,
      semFixa: mudam.filter(n => !n._.fixa && n._.ofertas.length).length,
      comLista: mudam.filter(n => n._.ofertas.length > 1).length,
      perguntasFora: mudam.filter(n => n._.perguntaSai).length,
      cxAlta: comBase.filter(o => o._.base._.cx.level === 'Alta').length,
      noTop20: top20.filter(i => idsLote.has(i.sys_id)).length
    }
  };
  S.tbStatus = ''; S.tbAcao = '';
  S.open.clear(); S.openSec.clear(); S.openSub.clear();
  return true;
}

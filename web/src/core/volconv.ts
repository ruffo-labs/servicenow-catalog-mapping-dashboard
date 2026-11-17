// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { S } from './state';
import { arr, num } from './utils';

export const CONV_ORD = { bloqueado: 0, com_ressalvas: 1, apto: 2 };

export const CONV = {
  apto:          { lbl: 'Apto',          cls: 'good', ico: 'check' },
  com_ressalvas: { lbl: 'Com ressalvas', cls: 'warn', ico: 'warn' },
  bloqueado:     { lbl: 'Bloqueado',     cls: 'crit', ico: 'warn' }
};

export const convMeta = v => CONV[v] || { lbl: v || '—', cls: 'mute', ico: () => '' };

/* os códigos do export em português corrido */
export const CONV_CODE = {
  tipo_nao_suportado:       'tipo de variável não suportado',
  widget:                   'widget de portal',
  client_script_sem_va:     'client script que não roda na VA',
  macro:                    'macro no formulário',
  tipo_com_limitacao:       'tipo com limitação',
  reference_qualifier:      'reference qualifier dinâmico',
  sem_conversational_label: 'pergunta sem conversational label',
  ui_policy_on_load:        'UI policy com on load',
  muitas_perguntas:         'muitas perguntas',
  sim_nao_sem_include_none: 'sim/não sem "include none"'
};

export const codeLabel = c => CONV_CODE[c] || c;

/* as três janelas de medição. A de 12 meses é o padrão: o acumulado histórico
   premia item antigo e os 90 dias oscilam demais para decidir prioridade. */
export const VOL_WIN = {
  total:    { lbl: 'Desde sempre',      k: 'total' },
  last_12m: { lbl: 'Últimos 12 meses',  k: 'm12' },
  last_90d: { lbl: 'Últimos 90 dias',   k: 'd90' }
};

export const volK = () => (VOL_WIN[S.volWin] || VOL_WIN.last_12m).k;

export const volOf = i => i._.vol[volK()];

export function prepVolConv(i) {
  const V = i.volume || {};
  const C = i.conversational || {};
  const R = C.resumo || {};
  const bloq = arr(C.bloqueadores), avisos = arr(C.avisos);

  i._.vol = {
    // o export traz o campo? (diferente de trazer e estar zerado)
    presente: !!(i.volume && typeof i.volume === 'object'),
    total: num(V.total), m12: num(V.last_12m), d90: num(V.last_90d),
    rank: num(V.rank), share: parseFloat(V.share_pct) || 0,
    campo: V.source_field || '', tabela: V.source_table || '',
    em: V.measured_at || '',
    // sem campo de origem o export não teve como contar: é "não medido", não "zero"
    medido: !!(i.volume && V.source_field)
  };

  i._.conv = {
    // idem: sem veredito, o item não foi avaliado — não é "sem problema"
    avaliado: !!C.veredito,
    veredito: C.veredito || '',
    bloq, avisos,
    perguntas: num(R.perguntas),
    vars: num(R.variaveis_ativas),
    semLabel: num(R.perguntas_sem_conversational_label),
    vazio: !!C.veredito && !num(R.perguntas) && !num(R.variaveis_ativas),
    codes: [...new Set(bloq.concat(avisos).map(b => b.code).filter(Boolean))],
    criterios: C.criterios || '',
    declarado: C.declarado_na_instancia || {}
  };
}

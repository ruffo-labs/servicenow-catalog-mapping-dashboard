/* Cores por tipo de componente. A escala categórica (validada para daltonismo)
   é azul → laranja → verde-água → amarelo → magenta → violeta: não se reordena
   nem se insere cor no meio sem revalidar. */
export const C = {
  vars: 'var(--c-var)', vsets: 'var(--c-vset)', uip: 'var(--c-uip)',
  cs: 'var(--c-cs)', flow: 'var(--c-flow)', crit: 'var(--c-crit)',
  /* a oferta é o sétimo componente e ficou fora da escala: descreve o atendimento, não o formulário */
  offer: 'var(--c-offer)',
  /* o entorno é um grupo à parte e usa uma cor só */
  env: 'var(--c-env)'
};

export const CX_CLASS: Record<string, string> = { Alta: 'crit', 'Média': 'warn', Baixa: 'good' };
export const CX_COLOR: Record<string, string> = { Alta: '#d03b3b', 'Média': '#fab219', Baixa: '#0ca30c' };

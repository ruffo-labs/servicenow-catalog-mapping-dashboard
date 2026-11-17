/* As abas e as seções. Equivale a VIEWS/GRUPOS do legado, só que cada aba agora
   tem uma rota. Para acrescentar uma aba: uma entrada em ABAS e o id dela no
   grupo certo; botão, contador e rota saem daqui. */
import { S } from './store';

export interface Aba { rota: string; lbl: string; n: () => number | null }
export interface Grupo { k: string; lbl: string; abas: string[]; cls?: string }

export const ABAS: Record<string, Aba> = {
  overview: { rota: '/visao-geral',             lbl: 'Visão geral',             n: () => null },
  itens:    { rota: '/catalogo/itens',          lbl: 'Itens de catálogo',       n: () => S.items.length },
  vsets:    { rota: '/catalogo/variable-sets',  lbl: 'Variable Sets',           n: () => S.vsets.length },
  offer:    { rota: '/catalogo/service-offering', lbl: 'Service Offering',      n: () => S.offers.length },
  flows:    { rota: '/catalogo/flows',          lbl: 'Flows',                   n: () => S.flows.length },
  crit:     { rota: '/catalogo/user-criteria',  lbl: 'User Criteria',           n: () => S.crits.length },
  sla:      { rota: '/entorno/sla',             lbl: 'SLA / OLA',               n: () => S.slas.length },
  notif:    { rota: '/entorno/notificacoes',    lbl: 'Notificações',            n: () => S.notifs.length },
  rep:      { rota: '/entorno/reports',         lbl: 'Reports',                 n: () => S.reports.length },
  portal:   { rota: '/entorno/portais',         lbl: 'Portais',                 n: () => S.portals.length },
  tables:   { rota: '/estrutural/tabelas',      lbl: 'Tabelas',                 n: () => S.tableItems.size },
  vol:      { rota: '/estrutural/volume',       lbl: 'Volume',                  n: () => S.items.length },
  conv:     { rota: '/estrutural/conversacional', lbl: 'Conversacional',        n: () => S.totals.convBloq || 0 },
  tobeOv:   { rota: '/tobe/visao-geral',        lbl: 'Visão geral',             n: () => null },
  tobeCat:  { rota: '/tobe/catalogo',           lbl: 'Informações do Catálogo', n: () => (S.tobe ? S.tobe.T.novos : null) },
  tcOv:     { rota: '/tocreate',                lbl: 'Visão geral',             n: () => null }
};

export const GRUPOS: Grupo[] = [
  { k: 'overview',   lbl: 'Visão geral',             abas: ['overview'] },
  { k: 'catalogo',   lbl: 'Informações do Catálogo', abas: ['itens', 'vsets', 'offer', 'flows', 'crit'] },
  { k: 'entorno',    lbl: 'Entorno',                 abas: ['sla', 'notif', 'rep', 'portal'] },
  { k: 'estrutural', lbl: 'Estrutural',              abas: ['tables', 'vol', 'conv'] },
  /* o TO BE lê outro arquivo e por isso tem cor própria na barra */
  { k: 'tobe',       lbl: 'TO BE',                   abas: ['tobeOv', 'tobeCat'], cls: 'tobe' },
  /* o TO CREATE não lê arquivo nenhum: é o TO BE já filtrado e sem ids */
  { k: 'tocreate',   lbl: 'TO CREATE',               abas: ['tcOv'], cls: 'tocreate' }
];

/** a rota de um item (/catalogo/itens/:id) pertence à aba Itens */
export const daAba = (pathname: string, rota: string) => pathname === rota || pathname.startsWith(rota + '/');

export const grupoDaRota = (pathname: string) =>
  GRUPOS.find(g => g.abas.some(a => daAba(pathname, ABAS[a].rota))) ?? null;

/** o card de um item, já aberto, na aba Itens */
export const rotaItem = (id: string) => '/catalogo/itens/' + encodeURIComponent(id);

/** um registro de outra aba (SLA, oferta…), já aberto */
export const rotaReg = (aba: string, id: string) => ABAS[aba].rota + '/' + encodeURIComponent(id);

/** abas que têm lista e, por isso, a caixa de busca do cabeçalho */
export const COM_BUSCA = new Set(['itens', 'vsets', 'offer', 'flows', 'crit', 'sla', 'notif', 'rep', 'portal', 'tables', 'vol', 'conv', 'tobeCat']);
export const abaDaRota = (pathname: string) =>
  Object.keys(ABAS).find(id => daAba(pathname, ABAS[id].rota)) ?? null;

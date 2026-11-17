// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { itens } from './utils';

/* =========================================================
   estado
   ========================================================= */
export const S = {
  raw:null, srcName:'',
  items:[], vsets:[], crits:[], flows:[], offers:[],
  itemById:new Map(), vsetById:new Map(), critById:new Map(), varById:new Map(),
  offerById:new Map(), offBySla:new Map(), offOf:new WeakMap(),
  /* entorno: o que existe em volta dos itens, nas tabelas de caso */
  notifs:[], slas:[], reports:[], portals:[], scope:{},
  tableItems:new Map(),       // nome da tabela -> itens que gravam nela
  taskTables:new Map(),       // tabela de caso -> tabelas de task do mesmo escopo
  taskOrfas:[],               // tabelas de task sem tabela de caso correspondente
  env:new Map(),              // sys_id do item -> { sla, notif, rep } em dois níveis
  vsetUsage:new Map(),        // sys_id do vset -> [itens]
  critUsage:new Map(),        // sys_id do criteria -> [itens]
  totals:{},
  varView:'form',             // variáveis: 'form' (o formulário) ou 'tabela'
  view:'overview', tile:null, barOpen:new Set(), cx:'',
  // última aba aberta em cada seção, para voltar nela ao clicar na seção
  lastView:{ catalogo:'itens', entorno:'sla', estrutural:'tables', tobe:'tobeOv', tocreate:'tcOv' },
  /* TO BE: o segundo arquivo. null enquanto não for carregado — a seção existe
     desde o primeiro arquivo, mas o de-para só depois deste. */
  tobe:null, tbLib:undefined, tbStatus:'', tbAcao:'', tbCx:'', tbSort:'vol',
  q:'', cat:'', catalog:'', sort:'name',
  restr:'',
  vsSort:'usage', vsType:'',
  flowTable:'', flowExec:'', flowLink:'', flowSort:'items',
  volWin:'last_12m', volSort:'vol', volMed:'',
  convVer:'', convCode:'', convForm:'', convSort:'vol',
  slaKind:'', slaTable:'', slaActive:'', slaLink:'', slaSort:'table',
  nTable:'', nActive:'', nGen:'', nLink:'', nSort:'table',
  rTable:'', rType:'', rLink:'', rSort:'table',
  offStat:'', offSla:'', offAprov:'', offSort:'item',
  slaOff:'', nOff:'', rOff:'',
  page:1, per:12,
  open:new Set(), openSec:new Set(), openSub:new Set()
};

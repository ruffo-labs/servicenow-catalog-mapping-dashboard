// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.
import { S } from './state';
import { arr, disp, has, isTrue, itens } from './utils';

/* =========================================================
   SERVICE OFFERING

   Cada item traz um bloco `reference_choices`: a variável de referência que o
   formulário apresenta, o qualifier que a filtra e **a lista de ofertas que ela
   devolve** — cada uma com o registro inteiro: grupo de suporte, SLA, regra de
   aprovação, critério de acesso, status operacional.

   É a parte do catálogo que diz o que acontece *depois* do envio, e é por isso
   que ela mora em Informações do Catálogo e não no entorno: a oferta é escolha
   do formulário, não vizinhança da tabela.

   Um formato anterior trazia `reference_choices` dentro da variável, só com o
   texto de cada opção. Ele **não é mais lido**: o formato novo traz o registro,
   o antigo trazia o rótulo, e manter os dois faria a aba significar duas coisas
   diferentes conforme o arquivo. Um export no formato antigo cai no aviso de
   "sem dado nesta aba".
   ========================================================= */
export function buildOffers() {
  const m = new Map();

  /* A oferta é amarrada ao item **pelo objeto**: cada opção do bloco do item
     aponta para o seu registro (`S.offOf`), sem passar por sys_id. Há
     levantamentos montados à mão em que a lista vem sem ids nem querys, e
     procurar a oferta pelo id devolvia vazio — o item tinha as ofertas no
     arquivo e a seção aparecia sem nenhuma. O id só serve para reconhecer a
     *mesma* oferta apresentada por itens diferentes; sem id, a oferta é do item
     que a lista e não se funde com a homônima de outro. */
  S.offOf = new WeakMap();
  S.items.forEach((i, ix) => {
    normRc(i);
    arr(i.reference_choices).forEach(b => arr(b.options).forEach(o => {
      const semId = !has(o.sys_id);
      const id = semId
        ? 'semid:' + ix + ':' + b.reference_table + ':' + String(o.name || '').trim().toLowerCase()
        : String(o.sys_id).toLowerCase();
      if (!m.has(id)) m.set(id, Object.assign({}, o, { sys_id: id, _: { usos: [], semId } }));
      m.get(id)._.usos.push({ item: i, bloco: b });
      S.offOf.set(o, m.get(id));
    }));
  });

  S.offers = [...m.values()];
  S.offerById = new Map();
  S.offBySla = new Map();      // nome do SLA (minúsculo) -> ofertas que o apontam

  S.offers.forEach(o => prepOffer(o));
  S.offers.forEach(o => {
    S.offerById.set(o.sys_id, o);
    if (o._.sla) {
      const k = o._.sla.trim().toLowerCase();
      if (!S.offBySla.has(k)) S.offBySla.set(k, []);
      S.offBySla.get(k).push(o);
    }
  });

  S.items.forEach(i => {
    i._.offers = [...new Set(arr(i.reference_choices).flatMap(b => arr(b.options))
      .map(o => S.offOf.get(o)).filter(Boolean))];
    i._.n.offer = i._.offers.length;
  });
}

/* O bloco `reference_choices` na forma que o resto do código lê: uma lista de
   blocos, cada um com `options` (objetos). Quem monta o levantamento à mão às
   vezes escreve só a lista de ofertas — ou ofertas só com o nome, como texto.
   A normalização é feita uma vez, no lugar, e só quando o formato foge. */
export function normRc(rec) {
  const l = rec.reference_choices;
  if (!Array.isArray(l) || !l.length) return;
  const objeto = x => x && typeof x === 'object' && !Array.isArray(x);
  const bloco = x => objeto(x) && Array.isArray(x.options);
  const opcao = x => objeto(x) ? x : { name: String(x == null ? '' : x) };

  if (l.every(bloco) && l.every(b => b.options.every(objeto))) return;

  rec.reference_choices = l.some(bloco)
    ? l.filter(bloco).map(b => Object.assign({}, b, { options: b.options.map(opcao) }))
    : [{ reference_table: 'service_offering', link: '', qualifier_mode: '', filter: '',
         variables: [], total: l.length, options: l.map(opcao) }];
}

/* A chave com que uma oferta é reconhecida entre os dois arquivos: o id quando
   há, o nome quando o levantamento veio sem. */
export function offChave(o) {
  const semId = (o._ && o._.semId) || !has(o.sys_id);
  return semId ? 'nome:' + String(o.name || '').trim().toLowerCase()
               : String(o.sys_id).toLowerCase();
}

/* O valor (1 = Operational / Installed, OOB) vale em qualquer idioma; o label
   muda com o idioma da instância (Assaí em pt-BR, ABI em inglês). O label só
   decide quando o arquivo não traz o valor (levantamento montado à mão). */
const OPERACIONAL = new Set(['Operacional', 'Operational']);
const INSTALADO = new Set(['Instalado', 'Installed']);

/* Os campos derivados de uma oferta. Fica à parte porque o arquivo do TO BE
   traz o mesmo registro, e as duas telas precisam lê-lo igual. */
export function prepOffer(o) {
  if (!o._) o._ = { usos: [] };
  const u = o._.usos;
  o._.itens = [...new Set(u.map(x => x.item))];
  o._.tabela = u[0] ? (u[0].bloco.reference_table || '') : (o._.tabela || '');
  {
    o._.pai = disp(o.parent);
    o._.grupo = disp(o.support_group);
    o._.sla = disp(o.sla);
    o._.crit = disp(o.u_user_criteria);
    /* "operacional" exige as duas coisas: o ServiceNow separa o ciclo de vida
       do registro (install_status) do estado de operação (operational_status) */
    o._.ativa = (o.operational_status === '1' || OPERACIONAL.has(o.operational_status_label))
             && (o.install_status === '1' || INSTALADO.has(o.install_status_label));
    /* levantamento montado à mão traz só o nome: status em branco é "não
       informado", não "fora de operação" — contar como parada inflaria o alerta */
    o._.semStatus = !has(o.operational_status_label) && !has(o.install_status_label);
    o._.aprova = isTrue(o.u_has_approver) || isTrue(o.u_has_approver_group);
    o._.canais = ['u_request', 'u_incident', 'u_manager', 'u_pdv', 'u_casino']
      .filter(k => isTrue(o[k])).map(k => k.replace(/^u_/, ''));
    o._.blob = [o.name, o.number, o.short_description, o._.pai, o._.grupo, o._.sla, o._.tabela]
      .concat(o._.itens.map(x => x.name)).filter(Boolean).join(' ').toLowerCase();
  }
  return o;
}

/* As ofertas que um registro do entorno cita na condição. É o mesmo tipo de
   vínculo que `citeList()` faz com o item: a condição nomeia o sys_id. */
export function offsCitadas(rec, campos) {
  if (!S.offerById || !S.offerById.size) return [];
  const txt = campos.map(f => String(rec[f] || '')).join(' ');
  return [...new Set((txt.match(/[0-9a-f]{32}/gi) || []).map(x => x.toLowerCase()))]
    .map(id => S.offerById.get(id)).filter(Boolean);
}

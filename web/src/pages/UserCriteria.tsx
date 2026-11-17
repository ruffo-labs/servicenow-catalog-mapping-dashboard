/* Aba User Criteria: cada critério e quais itens ele restringe. Sem filtros nem
   paginação — é uma lista curta, numa página só. */
import { isTrue, itens, understanding } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Check, Chev, Warn } from '../ui/icons';
import { CritBody } from '../ui/listas';
import { CardSimples, ListaCards } from '../ui/ListaCards';
import { useFiltros } from '../ui/lista';

export function UserCriteria() {
  useCatalogo();
  const f = useFiltros();
  const lista = S.crits.filter((c: any) => !f.q
    || (c.name || '').toLowerCase().includes(f.q)
    || understanding(c.script).toLowerCase().includes(f.q));

  return (
    <ListaCards f={f} lista={lista} total={S.crits.length} unit="user criteria" semFiltros
      card={(uc: any, aberto, alternar) => {
        const users = S.critUsage.get(uc.sys_id) || [];
        return (
          <CardSimples key={uc.sys_id} id={uc.sys_id} aberto={aberto} alternar={alternar}
            topo={<>
              <Chev />
              <div className="ch-title"><p className="nm">{uc.name}</p><div className="en">{uc.sys_name || ''}</div></div>
              {isTrue(uc.active) ? <span className="stat good"><Check />ativo</span> : <span className="stat crit"><Warn />inativo</span>}
            </>}
            meta={<>
              <span className="pill">{isTrue(uc.advanced) ? 'script avançado' : 'condições'}</span>
              <span className="pill">restringe {itens(users.length)}</span>
            </>}>
            {() => <CritBody uc={uc} showItems />}
          </CardSimples>);
      }} />);
}

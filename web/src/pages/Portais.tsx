/* Aba Portais. São dois registros, então não é lista paginada: é uma página. O
   que ela tem de útil é a cobertura — qual catálogo está em qual portal e qual
   não está em nenhum. Um catálogo fora de portal não é alcançável pelo usuário. */
import { arr, disp, fmt, has, isTrue, num, rid } from '../core/utils';
import { S, useCatalogo } from '../store';
import { EmptySec, Flag, Kv, SimNao, SysId } from '../ui/blocks';
import { Check, Warn } from '../ui/icons';

const sn = (v: unknown) => (isTrue(v) ? 'Sim' : 'Não');

function PortalCard({ p, cats }: { p: any; cats: any[] }) {
  const mapeados: any[] = p._.cats.slice().sort((a: any, b: any) => num(a.order) - num(b.order));
  return (
    <div className="portal">
      <div className="portal-head">
        <div className="pt">
          <div className="t">{p.title || '(sem título)'}</div>
          <div className="u"><code>/{p.url_suffix || ''}</code></div>
        </div>
        {isTrue(p.inactive)
          ? <span className="stat crit"><Warn />inativo</span>
          : <span className="stat good"><Check />ativo</span>}
      </div>
      <div className="sec-body" style={{ paddingTop: 12 }}>
        <Kv pairs={[
          ['Catálogos mapeados', <><b>{fmt(p._.cats.length)}</b>{p._.ativos < p._.cats.length && <> <span className="ign">({fmt(p._.ativos)} com mapeamento ativo)</span></>}</>],
          ['Tema', disp(p.theme) || '—'],
          ['Página inicial', disp(p.homepage) || '—', true],
          ['Página de login', disp(p.login_page) || '—', true],
          ['Exige autenticação', <SimNao v={p.enable_portal_authentication} />],
          ['Login local', sn(p.enable_local_login)],
          ['Busca com IA', sn(p.enable_ais)],
          ['Favoritos', sn(p.enable_favorites)],
          ['Portal padrão', isTrue(p.default) ? <span className="yes">Sim</span> : 'Não'],
          has(p.sys_updated_on) ? ['Atualizado em', p.sys_updated_on, true] : null,
          ['sys_id', <SysId id={p.sys_id} />, true]
        ]} />
        {mapeados.length ? (
          <div className="tbl-scroll"><table className="tbl">
            <thead><tr><th>Catálogo</th><th>Itens</th><th>Mapeamento ativo</th><th>Ordem</th></tr></thead>
            <tbody>
              {mapeados.map((c, n) => {
                const cat = cats.find(x => x.sys_id === rid(c));
                return (
                  <tr key={n}>
                    <td>{disp(c)}</td>
                    <td className="num">{cat ? fmt(cat.items) : '—'}</td>
                    <td><SimNao v={c.active} /></td>
                    <td className="num">{c.order || '—'}</td>
                  </tr>);
              })}
            </tbody></table></div>
        ) : <EmptySec msg="Nenhum catálogo mapeado neste portal." />}
      </div>
    </div>);
}

export function Portais() {
  useCatalogo();
  const cats: any[] = arr(S.scope.catalogs);
  const semPortal: any[] = arr(S.scope.catalogs_without_portal);

  return (
    <div id="list" className="no-filters">
      <div className="page">
        <div className="page-head">
          <h2>Portais</h2>
          <p>{fmt(S.portals.length)} portal(is) no export. Um catálogo só é alcançável pelo usuário se estiver mapeado em algum portal.</p>
        </div>
        {semPortal.length > 0 && (
          <div className="note alert">
            <div className="t">{fmt(semPortal.length)} catálogo(s) fora de qualquer portal</div>
            {semPortal.map(c => c.title + ' (' + fmt(c.items) + ' itens)').join(' · ')}
          </div>)}
        <div className="portals">
          {S.portals.length ? S.portals.map((p: any) => <PortalCard key={p.sys_id} p={p} cats={cats} />)
            : <EmptySec msg="Nenhum portal no export." />}
        </div>
        <div className="page-head" style={{ marginTop: 22 }}>
          <h2>Cobertura por catálogo</h2>
          <p>Onde cada catálogo aparece.{semPortal.length ? ' ' + fmt(semPortal.length) + ' não aparece(m) em portal nenhum.' : ''}</p>
        </div>
        {cats.length ? (
          <div className="tbl-scroll"><table className="tbl">
            <thead><tr><th>Catálogo</th><th>Itens</th><th>Em qual portal</th></tr></thead>
            <tbody>
              {cats.slice().sort((a, b) => b.items - a.items).map(c => {
                const onde = S.portals.filter((p: any) => p._.cats.some((m: any) => rid(m) === c.sys_id));
                return (
                  <tr key={c.sys_id}>
                    <td>{c.title}</td>
                    <td className="num">{fmt(c.items)}</td>
                    <td>{onde.length
                      ? onde.map((p: any) => {
                          const m = p._.cats.find((x: any) => rid(x) === c.sys_id);
                          return <span key={p.sys_id}><span className="pill">{p.title}{isTrue(m.active) ? '' : ' — mapeamento inativo'}</span>{' '}</span>;
                        })
                      : <Flag k="req">nenhum</Flag>}</td>
                  </tr>);
              })}
            </tbody></table></div>
        ) : <EmptySec msg="O export não trouxe a lista de catálogos (related_scope.catalogs)." />}
      </div>
    </div>);
}

/* Cabeçalho + navegação em dois níveis. A aba corrente é a rota: não há estado
   de "view" separado que pudesse dessincronizar. */
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { carregado, useCatalogo } from './store';
import { useUsuario } from './Sessao';
import { ABAS, COM_BUSCA, GRUPOS, abaDaRota, daAba, grupoDaRota } from './views';

/* A busca vale para a aba em que você está e mora na URL (?q=). Atalhos: / foca, Esc limpa. */
function Busca() {
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '';
  const [txt, setTxt] = useState(q);
  const campo = useRef<HTMLInputElement>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setTxt(q), [q]);

  const aplicar = (v: string) => setSp(prev => {
    const n = new URLSearchParams(prev);
    if (v) n.set('q', v); else n.delete('q');
    n.delete('p');
    return n;
  }, { replace: true });
  const digitar = (v: string) => { setTxt(v); clearTimeout(espera.current); espera.current = setTimeout(() => aplicar(v), 160); };
  const limpar = () => { clearTimeout(espera.current); setTxt(''); aplicar(''); };

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const emCampo = ['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement?.tagName ?? ''));
      if (e.key === '/' && !emCampo) { e.preventDefault(); campo.current?.focus(); }
      if (e.key === 'Escape' && document.activeElement === campo.current) { limpar(); campo.current?.blur(); }
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });

  return (
    <div className="search">
      <span className="ico"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg></span>
      <input ref={campo} type="search" value={txt} onChange={e => digitar(e.target.value)} autoComplete="off"
        placeholder="Buscar item, variável, flow, SLA, notificação, report…" />
      {txt && <button className="clr" title="Limpar busca" onClick={limpar}><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M18 6L6 18M6 6l12 12" /></svg></button>}
    </div>);
}

export function Layout() {
  const S = useCatalogo();
  const { usuario, sair } = useUsuario();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const grupo = grupoDaRota(pathname);
  /* clicar na seção volta para a última aba que estava aberta nela */
  const ultima = useRef<Record<string, string>>({});
  useEffect(() => { if (grupo) ultima.current[grupo.k] = pathname; }, [grupo, pathname]);

  /* os filtros grudam logo abaixo do cabeçalho, seja qual for a altura dele */
  const topo = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = topo.current;
    if (!el) return;
    const ajustar = () => document.documentElement.style.setProperty('--top-h', el.offsetHeight + 'px');
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aba = abaDaRota(pathname);

  if (!carregado()) return <Navigate to="/" replace />;

  return (
    <div id="app">
      <header className="top" id="top" ref={topo}>
        <div className="wrap">
          <div className="top-in">
            <div className="brand">
              <div className="mark">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6da7ec" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
              </div>
              <div style={{ minWidth: 0 }}>
                <h1>Catalog Mapping</h1>
                <div className="sub">{S.srcName} · {S.items.length.toLocaleString('pt-BR')} itens</div>
              </div>
            </div>
            <div className="top-spacer" />
            {aba && COM_BUSCA.has(aba) && <Busca />}
            <button className="btn sm" title="Carregar outro arquivo" onClick={() => nav('/')}>Trocar</button>
            <button className="btn sm" title={'Sair (' + usuario.email + ')'} onClick={sair}>Sair</button>
          </div>

          <nav className="tabs" role="tablist" aria-label="Seções">
            {GRUPOS.map(g => (
              <Link key={g.k} role="tab" className={'tab' + (g.cls ? ' ' + g.cls : '')}
                aria-selected={g === grupo}
                to={ultima.current[g.k] ?? ABAS[g.abas[0]].rota}>
                {g.lbl}
                {g.abas.length > 1 && g.k !== 'tobe' && <span className="gn">{g.abas.length}</span>}
              </Link>))}
          </nav>

          {grupo && grupo.abas.length > 1 && (
            <nav className="subtabs" role="tablist" aria-label="Abas da seção">
              <div className={'subrow' + (grupo.cls ? ' ' + grupo.cls : '')}>
                {grupo.abas.map(id => {
                  const a = ABAS[id];
                  const n = a.n();
                  return (
                    <Link key={id} role="tab" className="subtab" aria-selected={daAba(pathname, a.rota)} to={a.rota}>
                      {a.lbl}{n == null ? '' : <span className="n">{n.toLocaleString('pt-BR')}</span>}
                    </Link>);
                })}
              </div>
            </nav>)}
        </div>
      </header>

      <main className="wrap"><Outlet /></main>
    </div>);
}

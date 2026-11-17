/* O esqueleto das abas em lista de cards: barra de filtros, grade, paginação, o
   registro da URL (…/:id) aberto na página em que cai, e "expandir tudo".
   Cada aba entrega a lista já filtrada e ordenada, a barra de seletores e o card. */
import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { fmt } from '../core/utils';
import { PorPagina, Pager, SemResultado, porPagina, type Filtros } from './lista';

export function ListaCards<T extends { sys_id: string }>({ f, lista, total, unit, barra, card, expandir = false, semFiltros = false, antes, semDados }: {
  f: Filtros; lista: T[]; total: number; unit: string;
  barra?: ReactNode;
  card: (item: T, aberto: boolean, alternar: () => void) => ReactNode;
  expandir?: boolean;
  /** sem a barra e sem paginação: tudo numa página (User Criteria) */
  semFiltros?: boolean;
  antes?: ReactNode;
  /** o arquivo não traz o bloco da aba: aparece no lugar da lista (a barra de filtros fica) */
  semDados?: ReactNode;
}) {
  const { id } = useParams();
  const [abertos, setAbertos] = useState<Set<string>>(new Set());

  const per = semFiltros ? 9999 : porPagina(f);
  const paginas = Math.max(1, Math.ceil(lista.length / per));
  /* indo para um registro: a página dele; senão, a pedida na URL */
  const pos = id ? lista.findIndex(x => x.sys_id === id) : -1;
  const pagina = Math.min(paginas, f.get('p') ? f.pagina : pos >= 0 ? Math.floor(pos / per) + 1 : 1);
  const fatia = lista.slice((pagina - 1) * per, pagina * per);

  /* abrir o registro da URL e levá-lo à vista, descontando o cabeçalho e a barra que grudam no topo */
  useEffect(() => {
    if (!id) return;
    setAbertos(s => new Set(s).add(id));
    const t = setTimeout(() => {
      const el = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
      if (!el) return;
      el.scrollIntoView({ block: 'start' });
      const topo = (document.getElementById('top')?.offsetHeight ?? 0)
        + ((document.querySelector('.filters') as HTMLElement | null)?.offsetHeight ?? 0);
      window.scrollBy(0, -(topo + 12));
    }, 30);
    return () => clearTimeout(t);
  }, [id]);

  const alternar = (sid: string) => setAbertos(s => {
    const n = new Set(s);
    n.has(sid) ? n.delete(sid) : n.add(sid);
    return n;
  });

  return (
    <>
      {!semFiltros && (
        <div className="filters">
          {barra}
          <div className="f-spacer" />
          <span className="count">{fmt(lista.length)} de {fmt(total)} {unit}</span>
          {expandir && (
            <button className="btn sm" onClick={() => setAbertos(abertos.size ? new Set() : new Set(lista.map(x => x.sys_id)))}>
              {abertos.size ? 'Recolher tudo' : 'Expandir tudo'}
            </button>)}
          <PorPagina f={f} />
        </div>)}

      <div id="list" className={semFiltros ? 'no-filters' : undefined}>
        {semDados ?? <>{antes}
        {fatia.length
          ? <div className="grid">{fatia.map(x => card(x, abertos.has(x.sys_id), () => alternar(x.sys_id)))}</div>
          : <SemResultado />}</>}
      </div>

      {!semFiltros && !semDados && (
        <Pager total={lista.length} page={pagina} per={per}
          onPage={p => { f.set('p', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />)}
    </>);
}

/* o corpo de um card das abas simples: a mesma moldura, só muda o miolo */
export function CardSimples({ id, aberto, alternar, topo, meta, extra, depois, children }: {
  id: string; aberto: boolean; alternar: () => void;
  topo: ReactNode; meta?: ReactNode; extra?: ReactNode;
  /** seções que vêm depois do miolo, ainda dentro do corpo do card */
  depois?: () => ReactNode;
  children: () => ReactNode;
}) {
  return (
    <article className={'card' + (aberto ? ' open' : '')} data-id={id}>
      <button className="card-head" aria-expanded={aberto} onClick={alternar}>
        <div className="ch-top">{topo}</div>
        {meta && <div className="ch-meta">{meta}</div>}
        {extra}
      </button>
      {aberto && <div className="card-body"><div className="sec-body" style={{ paddingTop: 14 }}>{children()}</div>{depois?.()}</div>}
    </article>);
}

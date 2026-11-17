/* Aba Itens de catálogo: filtros, busca, ordenação, paginação e o card do item.
   /catalogo/itens/:id leva a um item já aberto, na página em que ele cai. */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { CONV_ORD as CONV_ORD0 } from '../core/volconv';
const CONV_ORD = CONV_ORD0 as Record<string, number>;
import { fmt } from '../core/utils';
import { S, useCatalogo } from '../store';
import { Opcoes, PorPagina, Pager, Sel, SemResultado, porPagina, useFiltros, type Filtros } from '../ui/lista';
import { ItemCard } from './itens/ItemCard';

const pt = (a: string, b: string) => String(a || '').localeCompare(String(b || ''), 'pt-BR');

/* as categorias dependem do service catalog escolhido */
function categoriasDisponiveis(catalog: string): string[] {
  const base = catalog ? S.items.filter((i: any) => i._.catalogs.includes(catalog)) : S.items;
  return [...new Set<string>(base.map((i: any) => i._.cat).filter(Boolean))].sort(pt);
}

function filtrar(f: Filtros) {
  const [cat, cx, catalog, restr] = ['cat', 'cx', 'catalog', 'restr'].map(f.get);
  return S.items.filter((i: any) => {
    if (cat && i._.cat !== cat) return false;
    if (cx && i._.cx.level !== cx) return false;
    if (catalog && !i._.catalogs.includes(catalog)) return false;
    if (restr === 'com' && !i._.n.crit) return false;
    if (restr === 'sem' && i._.n.crit) return false;
    if (f.q && !i._.blob.includes(f.q)) return false;
    return true;
  });
}

function ordenar(list: any[], sort: string) {
  const by: Record<string, (a: any, b: any) => number> = {
    name: (a, b) => pt(a.name, b.name),
    cat: (a, b) => pt(a._.cat, b._.cat) || pt(a.name, b.name),
    cx: (a, b) => b._.cx.score - a._.cx.score,
    complex: (a, b) => b._.total - a._.total,
    flows: (a, b) => b._.n.flow - a._.n.flow,
    execs: (a, b) => b._.execs - a._.execs,
    vol: (a, b) => (b._.vol.medido - a._.vol.medido) || b._.vol.m12 - a._.vol.m12,
    conv: (a, b) => (CONV_ORD[a._.conv.veredito] - CONV_ORD[b._.conv.veredito]) || b._.vol.m12 - a._.vol.m12
  };
  return list.slice().sort(by[sort] || by.name);
}

export function Itens() {
  useCatalogo();
  const f = useFiltros({ sort: 'name' });
  const { id } = useParams();
  const [abertos, setAbertos] = useState<Set<string>>(new Set());

  const lista = ordenar(filtrar(f), f.get('sort'));
  const per = porPagina(f);
  const paginas = Math.max(1, Math.ceil(lista.length / per));
  /* indo para um item: a página dele; senão, a pedida na URL */
  const pos = id ? lista.findIndex((i: any) => i.sys_id === id) : -1;
  const pagina = Math.min(paginas, f.get('p') ? f.pagina : pos >= 0 ? Math.floor(pos / per) + 1 : 1);
  const fatia = lista.slice((pagina - 1) * per, pagina * per);

  /* abrir o item da URL e levá-lo à vista, descontando o cabeçalho e a barra de filtros que grudam no topo */
  useEffect(() => {
    if (!id) return;
    setAbertos(s => new Set(s).add(id));
    const t = setTimeout(() => {
      const el = document.querySelector(`.card[data-id="${CSS.escape(id)}"]`);
      if (!el) return;
      el.scrollIntoView({ block: 'start' });
      const topo = (document.getElementById('top')?.offsetHeight ?? 0) + (document.querySelector('.filters') as HTMLElement | null)?.offsetHeight!;
      window.scrollBy(0, -(topo + 12));
    }, 30);
    return () => clearTimeout(t);
  }, [id]);

  const alternar = (sid: string) => setAbertos(s => {
    const n = new Set(s);
    n.has(sid) ? n.delete(sid) : n.add(sid);
    return n;
  });
  const expandir = () => setAbertos(abertos.size ? new Set() : new Set(S.items.map((i: any) => i.sys_id)));

  const catalogos = [...new Set<string>(S.items.flatMap((i: any) => i._.catalogs))].sort(pt);
  const cats = categoriasDisponiveis(f.get('catalog'));
  const trocarCatalogo = (v: string) => {
    f.set('catalog', v);
    /* a categoria atual pode não existir no catálogo novo: descartar, senão o seletor
       mostraria "Todas" enquanto ainda filtra por algo invisível */
    if (f.get('cat') && !categoriasDisponiveis(v).includes(f.get('cat'))) f.set('cat', '');
  };

  return (
    <>
      <div className="filters">
        <Sel valor={f.get('catalog')} onChange={trocarCatalogo}><Opcoes lista={catalogos} qualquer="Todos os service catalogs" /></Sel>
        <Sel valor={f.get('cat')} onChange={v => f.set('cat', v)}><Opcoes lista={cats} qualquer={`Todas as categorias (${cats.length})`} /></Sel>
        <Sel valor={f.get('cx')} onChange={v => f.set('cx', v)}>
          <option value="">Todas as complexidades</option>
          {['Alta', 'Média', 'Baixa'].map(l => <option key={l} value={l}>Complexidade {l}</option>)}
        </Sel>
        <Sel valor={f.get('restr')} onChange={v => f.set('restr', v)}>
          <option value="">Com e sem restrição</option>
          <option value="com">Só com restrição de acesso</option>
          <option value="sem">Só sem restrição de acesso</option>
        </Sel>
        <Sel valor={f.get('sort')} onChange={v => f.set('sort', v)}>
          <option value="name">Nome (A→Z)</option>
          <option value="cx">Mais complexos</option>
          <option value="cat">Categoria</option>
          <option value="complex">Mais componentes</option>
          <option value="flows">Mais flows</option>
          <option value="execs">Mais execuções</option>
          <option value="vol">Maior volume (12 meses)</option>
          <option value="conv">Bloqueados na VA primeiro</option>
        </Sel>
        <div className="f-spacer" />
        <span className="count">{fmt(lista.length)} de {fmt(S.items.length)} itens</span>
        <button className="btn sm" onClick={expandir}>{abertos.size ? 'Recolher tudo' : 'Expandir tudo'}</button>
        <PorPagina f={f} />
      </div>

      {fatia.length
        ? <div className="grid">{fatia.map((i: any) => (
            <ItemCard key={i.sys_id} item={i} open={abertos.has(i.sys_id)} q={f.q}
              onToggle={() => alternar(i.sys_id)} />))}</div>
        : <SemResultado />}

      <Pager total={lista.length} page={pagina} per={per}
        onPage={p => { f.set('p', String(p)); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </>);
}

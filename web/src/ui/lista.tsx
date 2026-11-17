/* O que toda aba em lista compartilha: filtros na URL (?cat=…&cx=Alta&p=2), a
   barra de filtros e o paginador. Estar na URL é o que deixa uma visão
   filtrada ser mandada por link. Os nomes batem com os campos do `S` legado. */
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { num } from '../core/utils';

export function useFiltros(padrao: Record<string, string> = {}) {
  const [sp, setSp] = useSearchParams();
  const get = (k: string) => sp.get(k) ?? padrao[k] ?? '';
  /* mudar um filtro volta para a página 1; `p` é a única exceção */
  const set = (k: string, v: string) => setSp(prev => {
    const n = new URLSearchParams(prev);
    if (v === '' || v === (padrao[k] ?? '')) n.delete(k); else n.set(k, v);
    if (k !== 'p') n.delete('p');
    return n;
  }, { replace: true });
  const limpar = () => setSp(new URLSearchParams(), { replace: true });
  return { get, set, limpar, q: (sp.get('q') ?? '').trim().toLowerCase(), pagina: Math.max(1, num(sp.get('p')) || 1) };
}

export type Filtros = ReturnType<typeof useFiltros>;

export function Sel({ valor, onChange, children }: { valor: string; onChange: (v: string) => void; children: ReactNode }) {
  return <select className="sel" value={valor} onChange={e => onChange(e.target.value)}>{children}</select>;
}

export const Opcoes = ({ lista, qualquer }: { lista: string[]; qualquer: string }) => (
  <>
    <option value="">{qualquer}</option>
    {lista.map(v => <option key={v} value={v}>{v}</option>)}
  </>);

export const POR_PAGINA = [12, 24, 48, 96];

export function PorPagina({ f }: { f: Filtros }) {
  return (
    <Sel valor={f.get('per') || '12'} onChange={v => f.set('per', v)}>
      {POR_PAGINA.map(n => <option key={n} value={n}>{n} por página</option>)}
      <option value="9999">Todos</option>
    </Sel>);
}

export const porPagina = (f: Filtros) => num(f.get('per')) || 12;

export function Pager({ total, page, per, onPage }: { total: number; page: number; per: number; onPage: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / per));
  if (pages <= 1) return null;
  const btn = (p: number, label: string, cur?: boolean, dis?: boolean) => (
    <button key={label + p} className="pg" aria-current={cur ? 'page' : undefined} disabled={dis} onClick={() => onPage(p)}>{label}</button>);
  const nums: ReactNode[] = [];
  const push = (p: number) => nums.push(btn(p, String(p), p === page));
  const gap = (k: string) => nums.push(<span key={k} className="pg gap">…</span>);
  if (pages <= 9) { for (let p = 1; p <= pages; p++) push(p); }
  else {
    push(1);
    if (page > 4) gap('a');
    for (let p = Math.max(2, page - 2); p <= Math.min(pages - 1, page + 2); p++) push(p);
    if (page < pages - 3) gap('b');
    push(pages);
  }
  return <div className="pager">{btn(page - 1, '‹ Anterior', false, page === 1)}{nums}{btn(page + 1, 'Próxima ›', false, page === pages)}</div>;
}

export const SemResultado = () => (
  <div className="no-res"><div className="big">Nada encontrado</div>Ajuste a busca ou limpe os filtros.</div>
);

/* o arquivo carregado não traz o bloco que a aba mostra: dizer, em vez de desenhar zeros */
export const SemDados = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className="page">
    <div className="page-head"><h2>{titulo}</h2></div>
    <div className="note"><div className="t">Sem dado neste arquivo</div>{children}</div>
  </div>
);

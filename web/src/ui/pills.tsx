import { Link } from 'react-router-dom';
import { rotaItem } from '../views';

/** os nomes de item são links: levam ao card do item na aba Itens */
export function ItemPills({ items }: { items?: any[] }) {
  if (!items || !items.length) return <span className="ign">—</span>;
  const ordem = items.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  return <>{ordem.map(o => (
    <Link key={o.sys_id} className="pill" to={rotaItem(o.sys_id)} title="Abrir este item na aba Itens">{o.name}</Link>
  ))}</>;
}

export function TextPills({ list }: { list?: string[] }) {
  if (!list || !list.length) return <span className="ign">—</span>;
  return <>{list.map((t, i) => <span key={i} className="pill">{t}</span>)}</>;
}

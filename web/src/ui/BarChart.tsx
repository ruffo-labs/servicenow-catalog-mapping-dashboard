import { Fragment, useState, type ReactNode } from 'react';
import { fmt } from '../core/utils';
import { Chev } from './icons';
import { ItemPills } from './pills';

export interface Barra { label: string; value: number; items?: any[]; unit?: string; muted?: boolean }

/* Cada barra é clicável: abre a lista do que compõe aquele valor. O que sobra
   além de `topN` vira "Outras" (o agregado). */
export function BarChart({ title, cap, rows, topN, pills }: {
  title: string; cap: string; rows: Barra[]; topN?: number;
  pills?: (items: any[]) => ReactNode;
}) {
  const [aberta, setAberta] = useState<Set<number>>(new Set());
  if (!rows.length) return null;

  let r = rows.slice().sort((a, b) => b.value - a.value);
  if (topN && r.length > topN) {
    const resto = r.slice(topN);
    r = r.slice(0, topN);
    r.push({
      label: 'Outras (' + resto.length + ')',
      value: resto.reduce((a, x) => a + x.value, 0),
      items: resto.flatMap(x => x.items || []),
      muted: true
    });
  }
  const max = Math.max(1, ...r.map(x => x.value));
  const total = r.reduce((a, x) => a + x.value, 0);
  const alternar = (n: number) => setAberta(s => { const t = new Set(s); t.has(n) ? t.delete(n) : t.add(n); return t; });

  return (
    <div className="chart">
      <h3>{title}</h3>
      <p className="cap">{cap}</p>
      <div className="bars">
        {r.map((x, n) => {
          const pct = (x.value / max) * 100;
          const share = total ? Math.round((x.value / total) * 100) : 0;
          const un = x.unit === 'itens' && x.value === 1 ? 'item' : (x.unit || '');
          return (
            <Fragment key={n}>
              <button className="bar-row" aria-expanded={aberta.has(n)} onClick={() => alternar(n)}>
                <Chev />
                <div className="cat" title={x.label}>{x.label}</div>
                <div className="bar-track">
                  <div className="bar-fill" style={{ width: pct.toFixed(1) + '%', ...(x.muted ? { background: '#1c5cab' } : {}) }} />
                  <span className="bar-val">{fmt(x.value)}</span>
                </div>
                <div className="tip">{x.label} — <b>{fmt(x.value)}</b> {un} ({share}%)</div>
              </button>
              {aberta.has(n) && <div className="bar-detail">{pills ? pills(x.items || []) : <ItemPills items={x.items} />}</div>}
            </Fragment>);
        })}
      </div>
    </div>);
}

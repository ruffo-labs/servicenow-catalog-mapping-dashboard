/* Condição codificada do ServiceNow (encoded query) em chips legíveis: nomes de
   variável no lugar dos sys_ids. */
import { Fragment } from 'react';
import { fieldLabel, parseCond, valueLabel } from '../core/condicoes';

export function CondBlock({ title, raw, label }: { title: string; raw?: string; label?: string }) {
  const parts = parseCond(label || raw);
  if (!parts.length) return null;
  return (
    <div className="cond-wrap">
      <div className="cl">{title}</div>
      <div className="cond">
        {parts.map((p: any, n: number) => (
          <Fragment key={n}>
            {n > 0 && <span className={'j ' + (p.join === 'or' ? 'or' : '')}>{p.join === 'or' ? 'OU' : 'E'}</span>}
            <span className="f">{fieldLabel(p.field)}</span>
            <span className="o">{p.op}</span>
            {p.arity ? <span className="v">{valueLabel(p.value) || <span className="ign">(vazio)</span>}</span> : null}
          </Fragment>))}
      </div>
    </div>);
}

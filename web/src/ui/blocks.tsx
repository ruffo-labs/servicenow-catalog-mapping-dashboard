/* Blocos reutilizáveis dos cards. O estado de expansão (seção, sub-card) é local
   do componente: fechar o card desmonta tudo e, ao reabrir, volta tudo fechado
   — o "começa sempre fechado" do legado sai de graça. O corpo é uma função, só
   chamada quando aberto: abrir um card não monta o que está fechado dentro dele. */
import { useState, type CSSProperties, type ReactNode } from 'react';
import { fmt, has } from '../core/utils';
import { copiar } from './copiar';
import { Chev } from './icons';
import { toast } from './toast';

type Par = [string, ReactNode, boolean?] | null | undefined;

export function Kv({ pairs }: { pairs: Par[] }) {
  const cells = pairs.filter((p): p is [string, ReactNode, boolean?] => !!p && p[1] !== '' && p[1] != null);
  if (!cells.length) return null;
  return (
    <div className="kv">
      {cells.map(([k, v, mono], n) => (
        <div key={n}><div className="k">{k}</div><div className={'v' + (mono ? ' mono' : '')}>{v}</div></div>))}
    </div>);
}

export function Note({ title, body }: { title: string; body?: string }) {
  if (!body) return null;
  return <div className="note"><div className="t">{title}</div>{body}</div>;
}

export function SysId({ id }: { id: string }) {
  return (
    <span className="sysid" title="Clique para copiar"
      onClick={e => { e.stopPropagation(); copiar(id).then(() => toast('sys_id copiado'), () => toast('Não consegui copiar')); }}>
      {id}
    </span>);
}

export const EmptySec = ({ msg }: { msg: string }) => <div className="empty-sec">{msg}</div>;

export const Sim = () => <span className="yes">Sim</span>;
export const Nao = () => <span className="no">Não</span>;
export const SimNao = ({ v }: { v: unknown }) => (v === true || v === 'true' ? <Sim /> : <Nao />);

export function SubCard({ head, small, right, children }: {
  head: ReactNode; small?: ReactNode; right?: ReactNode; children: () => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={'sub-card' + (open ? ' open' : '')}>
      <button className="sub-head" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Chev />
        <span className="t">{head}{small ? <small>{small}</small> : null}</span>
        {right}
      </button>
      {open && <div className="sub-body">{children()}</div>}
    </div>);
}

export function Section({ color, label, count, children }: {
  color: string; label: string; count?: number | null; children: () => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className={'sec' + (open ? ' open' : '')}>
      <button className="sec-head" aria-expanded={open} onClick={() => setOpen(o => !o)}>
        <Chev /><span className="dot" style={{ ['--sc' as string]: color } as CSSProperties} />{label}
        <span className="sp" />{count == null ? null : <span className="n">{fmt(count)}</span>}
      </button>
      {open && <div className="sec-body">{children()}</div>}
    </div>);
}

/* label pode ser "texto" ou ["singular", "plural"] */
export function Badge({ color, label, n }: { color: string; label: string | [string, string]; n: number }) {
  const txt = Array.isArray(label) ? label[n === 1 ? 0 : 1] : label;
  return (
    <span className={'badge' + (n ? '' : ' zero')} style={{ ['--bc' as string]: color } as CSSProperties}>
      <span className="dot" /><b>{fmt(n)}</b> {txt}
    </span>);
}

/* O export traz o código em `script.source`, ao lado do `script_understanding`. */
export const srcOf = (o: any): string => (o && typeof o === 'object' && typeof o.source === 'string') ? o.source : '';

export function CodeBox({ titulo, src }: { titulo: string; src: string }) {
  if (!has(src)) return null;
  return (
    <div className="codebox">
      <div className="cb-h"><span>{titulo}</span>
        <button className="btn sm" title="Copiar o código"
          onClick={e => { e.stopPropagation(); copiar(src).then(() => toast('Código copiado'), () => toast('Não consegui copiar')); }}>
          Copiar
        </button></div>
      <pre><code>{src}</code></pre>
    </div>);
}

export const Flag = ({ k, children }: { k: string; children: ReactNode }) => <span className={'flag ' + k}>{children}</span>;

/* toast("…") de qualquer lugar; <Toast /> uma vez no App. */
import { useEffect, useState } from 'react';

let mostrar: ((msg: string) => void) | null = null;
export const toast = (msg: string) => mostrar?.(msg);

export function Toast() {
  const [msg, setMsg] = useState('');
  const [on, setOn] = useState(false);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    mostrar = m => { setMsg(m); setOn(true); clearTimeout(t); t = setTimeout(() => setOn(false), 1900); };
    return () => { mostrar = null; clearTimeout(t); };
  }, []);
  return <div id="toast" className={on ? 'on' : ''} role="status">{msg}</div>;
}

/* O modal de "Gerar arquivo para criar": <dialog> nativo (o Esc fecha). Cada chave
   decide se uma família de registros é tratada como "já existe" (mantém o sys_id e
   as referências) ou como o resto (limpa). Todas voltam ligadas toda vez que abre. */
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { gerarParaCriar } from './download';

export interface DialogCriarRef { abrir: () => void }

const OPCOES: [string, string, string][] = [
  ['manterVset', 'Manter Variable Set', 'Os sets saem intactos e o link do item aponta para o sys_id do set.'],
  ['manterOfertas', 'Manter Service Offerings', 'As ofertas, o SLA e o grupo saem com os sys_ids de hoje.'],
  ['manterDisponivel', 'Manter Catalog Available For', 'A lista de quem pode ver o item sai com todas as referências.'],
  ['manterNaoDisponivel', 'Manter Catalog Not Available For', 'A lista de quem não pode ver o item sai com todas as referências.']
];
const TODAS = Object.fromEntries(OPCOES.map(([k]) => [k, true]));

export const DialogCriar = forwardRef<DialogCriarRef>(function DialogCriar(_, ref) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [op, setOp] = useState<Record<string, boolean>>(TODAS);
  useImperativeHandle(ref, () => ({ abrir: () => { setOp(TODAS); dlg.current?.showModal(); } }));

  return (
    <dialog ref={dlg} className="dlg" aria-labelledby="dlgCriarT">
      <h2 id="dlgCriarT">Gerar arquivo para criar</h2>
      <p className="dlg-p">Marcado, o registro é mantido com o sys_id e as referências. Desmarcado, é limpo
        como o resto: sem sys_id, com {'{nome}'} no lugar do id citado.</p>
      {OPCOES.map(([k, titulo, nota]) => (
        <label key={k} className="dlg-op">
          <input type="checkbox" checked={op[k]} onChange={e => setOp(o => ({ ...o, [k]: e.target.checked }))} />
          <span><b>{titulo}</b><small>{nota}</small></span>
        </label>))}
      <div className="dlg-bt">
        <button className="btn" onClick={() => dlg.current?.close()}>Cancelar</button>
        <button className="btn primary" onClick={() => { dlg.current?.close(); gerarParaCriar(op); }}>Confirmar</button>
      </div>
    </dialog>);
});

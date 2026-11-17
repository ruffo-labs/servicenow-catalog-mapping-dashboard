/* O clipboard moderno exige contexto seguro, e mesmo em contexto seguro a API
   pode recusar. Nos dois casos cai para o textarea escondido + execCommand. */
export function copiar(txt: string): Promise<void> {
  const velho = () => new Promise<void>((ok, no) => {
    const ta = document.createElement('textarea');
    ta.value = txt; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0';
    document.body.appendChild(ta); ta.select();
    let r = false;
    try { r = document.execCommand('copy'); } catch { /* cai no no() */ }
    ta.remove();
    r ? ok() : no();
  });
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(txt).catch(velho);
  return velho();
}

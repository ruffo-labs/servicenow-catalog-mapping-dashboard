// @ts-nocheck — portado do app.js legado sem mudar comportamento; tipar módulo a módulo.

export const ESC = { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' };

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ESC[c]);

export const isTrue = v => v === 'true' || v === true;

export const num = v => { const n = parseInt(v, 10); return isNaN(n) ? 0 : n; };

export const fmt = n => Number(n).toLocaleString('pt-BR');

export const itens = n => fmt(n) + (n === 1 ? ' item' : ' itens');

/** arquivo recusado: a mensagem é para mostrar à pessoa */
export class ErroDeArquivo extends Error {}

export const arr = v => Array.isArray(v) ? v : [];

/* um "REF" do export é {_display_value, __text} */
export const isRef = v => !!v && typeof v === 'object' && ('_display_value' in v || '__text' in v);

export const disp  = v => isRef(v) ? (v._display_value || v.__text || '') : (v == null ? '' : String(v));

export const rid   = v => isRef(v) ? (v.__text || '') : '';

export const has   = v => { if (v == null || v === '') return false; if (typeof v === 'object') return Object.keys(v).length > 0; return true; };

export const stripHtml = s => {
  if (!s) return '';
  const d = document.createElement('div');
  d.innerHTML = String(s);
  return (d.textContent || '').replace(/\s+/g, ' ').trim();
};

/* A duração do ServiceNow é um datetime contado a partir de 1970-01-01:
   "1970-01-02 16:00:00" são 1 dia e 16 horas, não uma data. */
export function durHuman(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(v || ''));
  if (!m) return '';
  const days = Math.round((Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1970, 0, 1)) / 86400000);
  const p = [];
  if (days) p.push(days + 'd');
  if (+m[4]) p.push(+m[4] + 'h');
  if (+m[5]) p.push(+m[5] + 'min');
  return p.join(' ');
}

export const understanding = o => (o && typeof o === 'object' && o.script_understanding) ? String(o.script_understanding) : '';

export function policyScopes(p) {
  const s = [];
  if (isTrue(p.applies_catalog))       s.push('catálogo');
  if (isTrue(p.applies_req_item))      s.push('RITM');
  if (isTrue(p.applies_sc_task))       s.push('task');
  if (isTrue(p.applies_target_record)) s.push('registro destino');
  return s.join(' / ') || '—';
}

/* Os SVG do legado (ICON em app.js), como componentes. Mesmos traçados. */
import type { ReactNode } from 'react';

const base = (w: number, sw: number, children: ReactNode, cls?: string) => (
  <svg className={cls} width={w} height={w} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export const Chev = () => base(13, 2.4, <path d="M9 6l6 6-6 6" />, 'chev');
export const Caret = () => base(12, 2.4, <path d="M6 9l6 6 6-6" />, 'caret');
export const Check = () => base(11, 3, <path d="M20 6L9 17l-5-5" />);
export const Warn = () => base(11, 2.4, <><path d="M12 9v4" /><path d="M12 17h.01" /><path d="M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></>);
export const Lock = () => base(11, 2.2, <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></>);
export const Play = () => base(11, 2.2, <path d="M6 4l14 8-14 8z" />);
/* grade = service catalog · etiqueta = categoria */
export const Svc = () => base(10, 2.4, <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
export const Tag = () => base(10, 2.2, <><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1-.6-1.4V4a1 1 0 0 1 1-1h8a2 2 0 0 1 1.4.6l7.4 7.4a2 2 0 0 1 0 2.8z" /><path d="M7.5 7.5h.01" /></>);
/* entorno: sino = notificação · relógio = SLA/OLA · barras = report · globo = portal */
export const Bell = () => base(10, 2.2, <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></>);
export const Clock = () => base(10, 2.2, <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>);
export const Chart = () => base(10, 2.2, <><path d="M3 3v18h18" /><path d="M7 16v-4" /><path d="M12 16V7" /><path d="M17 16v-6" /></>);
export const Globe = () => base(10, 2.2, <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18" /></>);
/* etiquetas empilhadas = as ofertas que um campo de referência lista */
export const Offer = () => base(10, 2.2, <><path d="M3 6h13" /><path d="M3 12h13" /><path d="M3 18h13" /><path d="M20 6h.01" /><path d="M20 12h.01" /><path d="M20 18h.01" /></>);
/* linhas empilhadas = variable set que o usuário repete no formulário */
export const Rows = () => base(10, 2.4, <><rect x="3" y="4" width="18" height="5" rx="1.5" /><rect x="3" y="13" width="18" height="5" rx="1.5" /><path d="M7 21h10" /></>);
export const Download = ({ size = 13 }: { size?: number }) => base(size, 2, <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M7 10l5 5 5-5" /><path d="M12 15V3" /></>);
export const Close = () => base(14, 2.2, <path d="M18 6L6 18M6 6l12 12" />);

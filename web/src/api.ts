/* Cliente do backend (server/index.js). Os arquivos são de quem os guardou; quem
   recebe um compartilhamento vê o arquivo na lista, marcado com o dono. Cada balde
   tem a sua rota, de propósito: não há como abrir um arquivo do TO BE na aba do
   mapeamento. */
export type Balde = 'file' | 'tobe' | 'create';

const ROTA: Record<Balde, string> = { file: '/api/files', tobe: '/api/tobe', create: '/api/tocreate' };

export interface Arquivo {
  id: string; name: string; size: number; mtime: string;
  meu: boolean;
  /** e-mail do dono, quando o arquivo foi compartilhado comigo */
  dono: string | null;
}
export interface Usuario { id: number; email: string; nome: string }

export const rotulo = (b: Balde) => (b === 'create' ? 'seus arquivos para criar' : 'seus arquivos');

async function chamar<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { cache: 'no-store', ...init });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'erro ' + r.status), { status: r.status });
  return j as T;
}
const corpo = (metodo: string, o: unknown): RequestInit =>
  ({ method: metodo, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });

/* ---- sessão ---- */
/** null = sem sessão (ou sem servidor) */
export const eu = () => chamar<Usuario>('/api/eu').catch(() => null);
export const entrar = (email: string, senha: string) => chamar<Usuario>('/api/auth/entrar', corpo('POST', { email, senha }));
export const registrar = (email: string, senha: string, nome: string, convite: string) =>
  chamar<Usuario & { importados: number }>('/api/auth/registrar', corpo('POST', { email, senha, nome, convite }));
export const sair = () => chamar('/api/auth/sair', { method: 'POST' });

/* ---- arquivos ---- */
/** null = sem servidor; [] = nada guardado ainda */
export async function listar(b: Balde): Promise<Arquivo[] | null> {
  try { return (await chamar<{ files: Arquivo[] }>(ROTA[b])).files; }
  catch { return null; }
}

export async function buscar(id: string): Promise<string> {
  const r = await fetch('/api/arquivos/' + id, { cache: 'no-store' });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.text();
}

/** o servidor não sobrescreve: devolve o nome final ("mapa (2).json") */
export async function guardar(b: Balde, nome: string, texto: string): Promise<string> {
  return (await chamar<{ name: string }>(ROTA[b] + '/' + encodeURIComponent(nome),
    { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: texto })).name;
}

export const apagar = (id: string) => chamar('/api/arquivos/' + id, { method: 'DELETE' });

/* ---- compartilhamento (só o dono) ---- */
export const compartilhadoCom = async (id: string) =>
  (await chamar<{ com: { email: string; nome: string }[] }>('/api/arquivos/' + id + '/compartilhos')).com;
export const compartilhar = (id: string, email: string) =>
  chamar('/api/arquivos/' + id + '/compartilhos', corpo('POST', { email }));
export const descompartilhar = (id: string, email: string) =>
  chamar('/api/arquivos/' + id + '/compartilhos/' + encodeURIComponent(email), { method: 'DELETE' });

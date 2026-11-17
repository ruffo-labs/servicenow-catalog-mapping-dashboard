/* Os três "baldes" de arquivo do servidor. Cada um tem a sua rota, de propósito:
   não há como abrir um arquivo do TO BE na aba do mapeamento. */
export type Balde = 'file' | 'tobe' | 'create';

const BALDE: Record<Balde, { api: string; dir: string; rotulo: string }> = {
  file: { api: '/api/files', dir: '/file/', rotulo: 'file/' },
  /* só de escrita: é a saída do botão "Gerar arquivo para criar" */
  create: { api: '/api/tocreate', dir: '/file-to-create/', rotulo: 'file-to-create/' },
  tobe: { api: '/api/tobe', dir: '/file-to-be/', rotulo: 'file-to-be/' }
};

export interface Arquivo { name: string; size: number; mtime: string }

export const rotulo = (b: Balde) => BALDE[b].rotulo;

/** null = sem servidor; [] = servidor com a pasta vazia */
export async function listar(b: Balde): Promise<Arquivo[] | null> {
  try {
    const r = await fetch(BALDE[b].api, { cache: 'no-store' });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    return Array.isArray(j.files) ? j.files : [];
  } catch {
    return null;
  }
}

export async function buscar(b: Balde, nome: string): Promise<string> {
  const r = await fetch(BALDE[b].dir + encodeURIComponent(nome), { cache: 'no-store' });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.text();
}

/** o servidor não sobrescreve: devolve o nome final ("mapa (2).json") */
export async function guardar(b: Balde, nome: string, texto: string): Promise<string> {
  const r = await fetch(BALDE[b].api + '/' + encodeURIComponent(nome), {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: texto
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'erro');
  return j.name;
}

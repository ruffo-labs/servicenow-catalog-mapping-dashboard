/* Tela de escolha de arquivo: o que está na pasta do servidor, mais importar e
   arrastar. Serve aos dois baldes: o mapeamento (tela de abertura) e o TO BE
   (embutida na seção dele). */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Arquivo, type Balde, buscar, guardar, listar, rotulo } from '../api';
import { ErroDeArquivo } from '../core/utils';
import { abrir } from '../store';
import { quando, tam } from '../ui/formatos';

export function Escolha({ balde, embutida = false }: { balde: Balde; embutida?: boolean }) {
  const nav = useNavigate();
  const entrada = useRef<HTMLInputElement>(null);
  /* undefined = buscando · null = sem servidor · [] = pasta vazia */
  const [arquivos, setArquivos] = useState<Arquivo[] | null | undefined>(undefined);
  const [erro, setErro] = useState('');
  const [sobre, setSobre] = useState(false);
  const pasta = rotulo(balde);

  useEffect(() => {
    let vivo = true;
    setArquivos(undefined);
    listar(balde).then(l => { if (vivo) setArquivos(l); });
    return () => { vivo = false; };
  }, [balde]);

  function usar(texto: string, nome: string, gravar: boolean) {
    try {
      abrir(balde, texto, nome);
    } catch (e) {
      setErro(e instanceof ErroDeArquivo ? e.message : 'Não consegui abrir o arquivo.');
      return;
    }
    setErro('');
    if (gravar && arquivos) {
      guardar(balde, nome, texto).then(
        n => console.info('Guardado em ' + pasta + n),
        e => console.warn('Não guardei na pasta: ' + e.message));
    }
    if (balde === 'file') nav('/visao-geral');
  }

  async function daPasta(nome: string) {
    try { usar(await buscar(balde, nome), nome, false); }
    catch { setErro('Não consegui abrir ' + nome); }
  }

  async function importar(f?: File) {
    if (!f) return;
    try { usar(await f.text(), f.name, true); }
    catch { setErro('Não consegui ler o arquivo.'); }
  }

  const lista =
    arquivos === undefined ? <div className="lib-off">procurando arquivos…</div>
    : arquivos === null ? (
      <div className="lib-off">
        <b>Não consegui falar com o servidor.</b>
        Suba <code>node server.js</code> (e, no desenvolvimento, <code>npm run dev</code> em{' '}
        <code>web/</code>). O botão abaixo continua funcionando.
      </div>)
    : !arquivos.length ? (
      <div className="lib-off">A pasta <code>{pasta}</code> está vazia. Importe um JSON abaixo — ele fica guardado lá.</div>)
    : (<>
        <div className="lib-head">{arquivos.length} arquivo(s) em <code>{pasta}</code> · mais recente primeiro</div>
        <div className="lib">
          {arquivos.map(f => (
            <button key={f.name} className="lib-row" title={'Abrir ' + f.name} onClick={() => daPasta(f.name)}>
              <span className="nm">{f.name}</span>
              <span className="mt">{quando(f.mtime)}</span>
              <span className="sz">{tam(f.size)}</span>
            </button>))}
        </div>
      </>);

  const corpo = (
    <div className="pick">
      {embutida ? (
        <div className="pick-head"><div><h1>TO BE</h1><p>Escolha o arquivo do catálogo novo, gerado sobre o mapeamento aberto.</p></div></div>
      ) : (
        <div className="pick-head">
          <div className="mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6da7ec" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M9 13h6" /><path d="M9 17h4" /></svg>
          </div>
          <div>
            <h1>Catalog Mapping</h1>
            <p>Análise de itens de catálogo do ServiceNow</p>
          </div>
        </div>)}

      {lista}
      {erro && <div className="lib-off" role="alert"><b>{erro}</b></div>}

      <div className={'drop' + (sobre ? ' over' : '')}
        onDragEnter={e => { e.preventDefault(); setSobre(true); }}
        onDragOver={e => { e.preventDefault(); setSobre(true); }}
        onDragLeave={e => { e.preventDefault(); setSobre(false); }}
        onDrop={e => { e.preventDefault(); setSobre(false); importar(e.dataTransfer.files[0]); }}>
        <button className="btn primary" onClick={() => entrada.current?.click()}>Importar um JSON novo</button>
        <input ref={entrada} type="file" accept="application/json,.json" hidden
          onChange={e => { importar(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="hint">ou arraste o arquivo aqui</div>
      </div>
    </div>);

  return embutida ? <div style={{ padding: '24px 0' }}>{corpo}</div> : <div id="empty">{corpo}</div>;
}

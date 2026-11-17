/* Tela de escolha de arquivo: o que está na pasta do servidor, mais importar e
   arrastar. Serve aos dois baldes: o mapeamento (tela de abertura) e o TO BE
   (embutida na seção dele). */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Arquivo, type Balde, apagar, buscar, compartilhadoCom, compartilhar, descompartilhar, guardar, listar, rotulo } from '../api';
import { ErroDeArquivo } from '../core/utils';
import { abrir } from '../store';
import { useUsuario } from '../Sessao';
import { quando, tam } from '../ui/formatos';

/* Uma linha da lista. Nos arquivos meus: compartilhar (com quem, por e-mail) e apagar. */
function Linha({ f, abrirArquivo, aoApagar }: { f: Arquivo; abrirArquivo: () => void; aoApagar: () => void }) {
  const [aberto, setAberto] = useState(false);
  const [com, setCom] = useState<string[]>([]);
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const recarregar = () => compartilhadoCom(f.id).then(l => setCom(l.map(x => x.email)), () => {});
  const alternar = () => { setAberto(!aberto); setMsg(''); if (!aberto) recarregar(); };
  const dar = async () => {
    try { await compartilhar(f.id, email); setEmail(''); setMsg(''); recarregar(); }
    catch (e: any) { setMsg(e.message); }
  };
  const tirar = (em: string) => descompartilhar(f.id, em).then(recarregar, e => setMsg(e.message));
  const excluir = async () => {
    if (!confirm('Apagar "' + f.name + '"? Quem recebeu o compartilhamento também perde o acesso.')) return;
    try { await apagar(f.id); aoApagar(); } catch (e: any) { setMsg(e.message); }
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, alignItems: 'stretch' }}>
        <button className="lib-row" style={{ flex: 1 }} title={'Abrir ' + f.name} onClick={abrirArquivo}>
          <span className="nm">{f.name}{f.dono && <> · <i>de {f.dono}</i></>}</span>
          <span className="mt">{quando(f.mtime)}</span>
          <span className="sz">{tam(f.size)}</span>
        </button>
        {f.meu && <button className="btn sm" onClick={alternar} aria-expanded={aberto}>Compartilhar</button>}
        {f.meu && <button className="btn sm" onClick={excluir} title="Apagar arquivo">Apagar</button>}
      </div>
      {aberto && (
        <div className="lib-off" style={{ marginTop: 6 }}>
          {com.length ? <>Compartilhado com: {com.map(em => (
            <span key={em}> <b>{em}</b> <button className="btn sm" onClick={() => tirar(em)}>remover</button></span>))}</>
            : 'Ninguém além de você vê este arquivo.'}
          <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
            <input className="btn" type="email" value={email} placeholder="e-mail de quem vai ver"
              onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && email && dar()} />
            <button className="btn sm primary" disabled={!email} onClick={dar}>Compartilhar</button>
          </div>
          {msg && <div role="alert"><b>{msg}</b></div>}
        </div>)}
    </div>);
}

export function Escolha({ balde, embutida = false }: { balde: Balde; embutida?: boolean }) {
  const nav = useNavigate();
  const entrada = useRef<HTMLInputElement>(null);
  /* undefined = buscando · null = sem servidor · [] = pasta vazia */
  const [arquivos, setArquivos] = useState<Arquivo[] | null | undefined>(undefined);
  const [erro, setErro] = useState('');
  const [sobre, setSobre] = useState(false);
  const pasta = rotulo(balde);
  const { usuario, sair } = useUsuario();

  const recarregar = () => listar(balde).then(setArquivos);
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
        n => { console.info('Guardado em ' + pasta + ': ' + n); recarregar(); },
        e => console.warn('Não guardei na pasta: ' + e.message));
    }
    if (balde === 'file') nav('/visao-geral');
  }

  async function daPasta(f: Arquivo) {
    try { usar(await buscar(f.id), f.name, false); }
    catch { setErro('Não consegui abrir ' + f.name); }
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
        Suba <code>node server/index.js</code> (ou, no desenvolvimento, <code>npm run dev</code> em{' '}
        <code>web/</code>). O botão abaixo continua funcionando.
      </div>)
    : !arquivos.length ? (
      <div className="lib-off">Você ainda não guardou nenhum arquivo. Importe um JSON abaixo — ele fica guardado na sua conta.</div>)
    : (<>
        <div className="lib-head">{arquivos.length} arquivo(s) · {pasta} e os compartilhados com você · mais recente primeiro</div>
        <div className="lib">
          {arquivos.map(f => <Linha key={f.id} f={f} abrirArquivo={() => daPasta(f)} aoApagar={recarregar} />)}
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

      {!embutida && (
        <div className="lib-head">{usuario.email} · <button className="btn sm" onClick={sair}>Sair</button></div>)}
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

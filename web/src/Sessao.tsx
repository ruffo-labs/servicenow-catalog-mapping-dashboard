/* Porteiro: sem sessão, só a tela de login/cadastro; com sessão, o app. O usuário
   fica num contexto para o cabeçalho mostrar quem é e oferecer "Sair". */
import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { type Usuario, entrar, eu, registrar, sair } from './api';

const Ctx = createContext<{ usuario: Usuario; sair: () => void } | null>(null);
export const useUsuario = () => useContext(Ctx)!;

function Login({ aoEntrar }: { aoEntrar: (u: Usuario) => void }) {
  const [novo, setNovo] = useState(false);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? '');
    setOcupado(true); setErro('');
    try {
      aoEntrar(novo
        ? await registrar(v('email'), v('senha'), v('nome'), v('convite'))
        : await entrar(v('email'), v('senha')));
    } catch (x: any) {
      setErro(x?.status ? x.message : 'Não consegui falar com o servidor (node server/index.js).');
    } finally { setOcupado(false); }
  }

  return (
    <div id="empty">
      <form className="pick" onSubmit={enviar} style={{ maxWidth: 380 }}>
        <div className="pick-head">
          <div><h1>Catalog Mapping</h1><p>{novo ? 'Criar conta' : 'Entre para ver os seus arquivos'}</p></div>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          {novo && <input name="nome" placeholder="Nome" autoComplete="name" className="btn" />}
          <input name="email" type="email" required placeholder="E-mail" autoComplete="username" className="btn" />
          <input name="senha" type="password" required minLength={novo ? 8 : undefined} placeholder={novo ? 'Senha (mín. 8 caracteres)' : 'Senha'}
            autoComplete={novo ? 'new-password' : 'current-password'} className="btn" />
          {novo && <input name="convite" placeholder="Código de convite (se houver)" className="btn" />}
          <button className="btn primary" disabled={ocupado}>{novo ? 'Criar conta' : 'Entrar'}</button>
        </div>
        {erro && <div className="lib-off" role="alert"><b>{erro}</b></div>}
        <div className="hint" style={{ marginTop: 14 }}>
          <button type="button" className="btn sm" onClick={() => { setNovo(!novo); setErro(''); }}>
            {novo ? 'Já tenho conta' : 'Criar conta'}
          </button>
        </div>
      </form>
    </div>);
}

export function Sessao({ children }: { children: ReactNode }) {
  /* undefined = perguntando ao servidor */
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined);
  useEffect(() => { eu().then(setUsuario); }, []);

  if (usuario === undefined) return null;
  if (!usuario) return <Login aoEntrar={setUsuario} />;
  /* recarrega ao sair: some da memória o arquivo do usuário anterior */
  return <Ctx.Provider value={{ usuario, sair: () => sair().finally(() => location.assign('/')) }}>{children}</Ctx.Provider>;
}

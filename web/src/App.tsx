import type { ReactElement } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './Layout';
import { Escolha } from './pages/Escolha';
import { Conversacional } from './pages/Conversacional';
import { Flows } from './pages/Flows';
import { Itens } from './pages/Itens';
import { Notificacoes, Reports, Sla } from './pages/EntornoListas';
import { Ofertas } from './pages/Ofertas';
import { Tabelas } from './pages/Tabelas';
import { TobeCat, TobeOv } from './pages/Tobe';
import { ToCreate } from './pages/ToCreate';
import { UserCriteria } from './pages/UserCriteria';
import { VariableSets } from './pages/VariableSets';
import { Volume } from './pages/Volume';
import { Overview } from './pages/Overview';
import { Portais } from './pages/Portais';
import { Sessao } from './Sessao';
import { Toast } from './ui/toast';
import { ABAS, COM_BUSCA } from './views';

/* uma entrada por aba de ABAS (views.ts) */
const PORTADAS: Record<string, ReactElement> = {
  overview: <Overview />,
  itens: <Itens />,
  vsets: <VariableSets />,
  offer: <Ofertas />,
  flows: <Flows />,
  crit: <UserCriteria />,
  sla: <Sla />,
  notif: <Notificacoes />,
  rep: <Reports />,
  portal: <Portais />,
  tables: <Tabelas />,
  vol: <Volume />,
  conv: <Conversacional />,
  tobeOv: <TobeOv />,
  tobeCat: <TobeCat />,
  tcOv: <ToCreate />
};

export function App() {
  return (
    <Sessao>
      <Routes>
        <Route path="/" element={<Escolha balde="file" />} />
        <Route element={<Layout />}>
          {Object.entries(ABAS).flatMap(([id, a]) => {
            const el = PORTADAS[id];
            /* abas de lista aceitam /:id — o registro já aberto */
            return [<Route key={id} path={a.rota} element={el} />,
                    ...(COM_BUSCA.has(id) ? [<Route key={id + ':id'} path={a.rota + '/:id'} element={el} />] : [])];
          })}
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toast />
    </Sessao>
  );
}

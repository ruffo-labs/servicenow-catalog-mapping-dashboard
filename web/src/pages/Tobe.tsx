/* As duas abas do TO BE. Sem o segundo arquivo carregado, as duas mostram a escolha. */
import { Escolha } from './Escolha';
import { TobeDepara } from './TobeDepara';
import { TobeVisaoGeral } from './TobeVisaoGeral';
import { temTobe, useCatalogo } from '../store';

export function TobeOv() {
  useCatalogo();
  return temTobe() ? <TobeVisaoGeral /> : <Escolha balde="tobe" embutida />;
}

export function TobeCat() {
  useCatalogo();
  return temTobe() ? <TobeDepara /> : <Escolha balde="tobe" embutida />;
}

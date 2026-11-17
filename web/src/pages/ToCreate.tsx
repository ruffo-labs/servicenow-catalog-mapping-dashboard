/* TO CREATE. Não lê arquivo nenhum: é o TO BE já filtrado e com os identificadores
   em branco — o mesmo objeto que o botão "Gerar arquivo para criar" grava, montado
   uma vez e guardado no TO BE carregado (trocar o TO BE joga o cache fora junto). */
import { Link } from 'react-router-dom';
import { fonteCriar, toCreate } from '../core/criar';
import { arr, fmt, has, itens } from '../core/utils';
import { S, temTobe, useCatalogo } from '../store';
import { Kv } from '../ui/blocks';
import { exportarExcel } from '../ui/download';
import { Download } from '../ui/icons';
import { ABAS } from '../views';

const Tile = ({ lbl, val, sub }: { lbl: string; val: number; sub: string }) => (
  <div className="tile tb" style={{ ['--tc' as string]: 'var(--c-tocreate)' } as React.CSSProperties}>
    <div className="lbl"><span className="dot" />{lbl}</div>
    <div className="val">{fmt(val)}</div>
    <div className="sub">{sub}</div>
  </div>
);

/* O vazio é próprio, e não a tela de escolha do TO BE: não há arquivo a escolher
   nesta aba, só uma dependência. */
function Vazio() {
  return (
    <div id="list" className="no-filters">
      <div className="page">
        <div className="page-head">
          <h2>TO CREATE</h2>
          <p>Esta aba não lê arquivo nenhum: ela é o TO BE já filtrado e com os
            identificadores em branco. Carregue o TO BE primeiro.</p>
        </div>
        <div className="tb-pick">
          <div className="lib-off">Nenhum arquivo de TO BE carregado — sem ele não há o que criar.</div>
          <div className="drop tb-drop">
            <Link className="btn primary" to={ABAS.tobeOv.rota}>Ir para o TO BE</Link>
          </div>
        </div>
      </div>
    </div>);
}

export function ToCreate() {
  useCatalogo();
  if (!temTobe()) return <Vazio />;

  const c = toCreate();
  const M = c.metadata, lista: any[] = arr(c.itens);
  const porAcao = (k: string) => lista.filter(i => i.acao_item === k).length;
  const soma = (f: (i: any) => number) => lista.reduce((a, i) => a + f(i), 0);
  const vars = soma(i => arr(i.catalog_variables).length);
  const comLabel = soma(i => arr(i.catalog_variables).filter((v: any) => has(v.conversational_label)).length);
  const fora: any[] = arr(M.ignorados);
  const orig = S.tobe.T.orig;

  return (
    <div id="list" className="no-filters">
      <div className="tb-bar tc">
        <span className="l">TO CREATE</span>
        <code>{S.tobe.srcName}</code>
        <span className="m">{itens(lista.length)} a criar · de {itens(orig)} mapeado(s) · sobre <b>{S.srcName}</b></span>
        <button className="btn sm" title="Baixar a planilha do catálogo a criar, no mesmo modelo da visão geral"
          onClick={() => exportarExcel(fonteCriar())}>
          <Download />Exportar para Excel
        </button>
      </div>

      <div className="ov-head"><h2>TO CREATE · visão geral</h2></div>

      <div className="hero tb tc">
        <div className="lbl">Itens de catálogo a criar</div>
        <div className="val">{fmt(lista.length)}</div>
        <div className="meta">de <b>{fmt(orig)}</b> itens mapeados · <b>{fmt(fora.length)}</b> em análise humana ficaram de fora<br />
          todo identificador vai em branco: os registros ainda não existem</div>
      </div>

      <div className="tiles">
        <Tile lbl="Itens novos" val={porAcao('criar')} sub="nascem do desmembramento de um item de hoje" />
        <Tile lbl="Itens reescritos" val={porAcao('alterar')} sub="o item de hoje, com o formulário refeito" />
        <Tile lbl="Variáveis a montar" val={vars} sub={fmt(comLabel) + ' com rótulo conversacional'} />
        <Tile lbl="Variable Sets citados" val={arr(c.variable_sets).length} sub="trazidos do mapeamento junto com o arquivo" />
        <Tile lbl="Frases de exemplo" val={soma(i => arr(i.frases_exemplo).length)} sub="o que a pessoa diria à Virtual Agent" />
        <Tile lbl="Flows a conferir" val={soma(i => arr(i.flows_relacionados).length)} sub="gatilhos herdados do item de origem" />
      </div>

      <div className="tb-blk"><div className="h">Como este arquivo foi montado</div>
        <div className="sec-body">
          <Kv pairs={[
            ['Fonte do TO BE', M.fonte_to_be, true],
            ['Fonte do mapeamento', M.fonte_mapeamento, true],
            ['Regras aplicadas', arr(M.regras).map((x: string, n: number) => <span key={n}>{n > 0 && <br />}{x}</span>)]
          ]} />
        </div>
      </div>

      {fora.length ? (
        <div className="tb-blk"><div className="h">Ficaram de fora · {itens(fora.length)}</div>
          <div className="tbl-scroll"><table className="tbl">
            <thead><tr><th>Item de hoje</th><th>Motivo</th></tr></thead>
            <tbody>{fora.slice(0, 40).map((x, n) => (
              <tr key={n}><td>{x.name || '(sem nome)'}</td><td>{x.motivo || '—'}</td></tr>))}</tbody>
          </table></div>
          {fora.length > 40 && <div className="empty-sec">e mais {fmt(fora.length - 40)} — a lista inteira sai na aba <b>Análise Humana</b> do Excel.</div>}
        </div>
      ) : (
        <div className="tb-blk"><div className="h">Ficaram de fora</div>
          <div className="empty-sec">Nenhum item foi para análise humana neste arquivo — todos os {itens(orig)} mapeados viraram item a criar.</div></div>)}
    </div>);
}

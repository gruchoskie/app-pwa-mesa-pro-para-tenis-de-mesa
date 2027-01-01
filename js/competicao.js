// Datas de competição e resultado de jogos, sem telas.
import { hoje, dataCurta } from './ui.js';

const emDias = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5;
export const fimDe = (c) => (c.dataFim && c.dataFim > c.data ? c.dataFim : c.data);
export const encerrada = (c) => fimDe(c) < hoje();
export const periodo = (c) => (fimDe(c) === c.data ? dataCurta(c.data) : `${dataCurta(c.data)} a ${dataCurta(fimDe(c))}`);

export function contagem(c) {
  const falta = emDias(c.data) - emDias(hoje());
  if (encerrada(c)) return 'Encerrada';
  if (falta < 0) return 'Em andamento';
  if (falta === 0) return 'É hoje!';
  return falta === 1 ? 'É amanhã' : `Faltam ${falta} dias`;
}

export const placar = (j) => `${j.setsAluno} x ${j.setsAdversario}`;
export const venceu = (j) => j.setsAluno > j.setsAdversario;
export const porDataDesc = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || '');
export function retrospecto(jogos) {
  const v = jogos.filter(venceu).length;
  const d = jogos.length - v;
  return `${v} ${v === 1 ? 'vitória' : 'vitórias'} e ${d} ${d === 1 ? 'derrota' : 'derrotas'}`;
}

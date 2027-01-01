// Regras das mensalidades, sem telas. Mês no formato AAAA-MM.
import { hoje, dataCurta } from './ui.js';

export const FORMAS = ['Pix', 'Dinheiro', 'Cartão', 'Transferência', 'Outra'];
export const ROTULOS = { pago: 'Pago', parcial: 'Pago em parte', isento: 'Isento', atrasado: 'Atrasado', aberto: 'A vencer' };

// [número do dia (0 = domingo), nome], na ordem da semana de trabalho.
export const DIAS = [[1, 'Segunda'], [2, 'Terça'], [3, 'Quarta'], [4, 'Quinta'], [5, 'Sexta'], [6, 'Sábado'], [0, 'Domingo']];
export const textoDias = (aluno) => DIAS.filter(([n]) => aluno.diasAula?.includes(n))
  .map(([n, nome]) => (aluno.horarios?.[n] ? `${nome} ${aluno.horarios[n]}` : nome)).join(', ');
export const temPlano = (aluno) => temMensalidade(aluno) || !!aluno.aulasPorMes || !!aluno.diasAula?.length;

// Aceita "150", "150,00" e "1.200,50". Vazio vira undefined; inválido vira NaN.
export function lerValor(texto) {
  let t = String(texto ?? '').replace(/R\$|\s/g, '');
  if (!t) return undefined;
  if (t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replaceAll('.', '').replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN;
}
export const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centavos = (v) => Math.round(v * 100) / 100;
export const somar = (lista) => centavos(lista.reduce((t, v) => t + v, 0));

export function somarMes(mes, delta) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
export const mesAtual = () => hoje().slice(0, 7);
export const nomeDoMes = (mes) => {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
};
// Dia 31 em mês curto vence no último dia.
export function vencimento(mes, dia) {
  const [a, m] = mes.split('-').map(Number);
  return `${mes}-${String(Math.min(dia, new Date(a, m, 0).getDate())).padStart(2, '0')}`;
}

export const temMensalidade = (aluno) => aluno.mensalidade > 0 && !!aluno.cobrarDesde;
export const cobraNoMes = (aluno, mes) =>
  temMensalidade(aluno) && mes >= aluno.cobrarDesde && (!aluno.cobrarAte || mes <= aluno.cobrarAte);
export const idPagamento = (alunoId, mes) => `${alunoId}:${mes}`;

// Situação de um aluno em um mês; null quando não há o que cobrar nem o que mostrar.
export function situacao(aluno, mes, pagamento) {
  if (!pagamento && !cobraNoMes(aluno, mes)) return null;
  const vence = vencimento(mes, aluno.diaVencimento || 10);
  if (pagamento) {
    const falta = Math.max(0, centavos(pagamento.devido - pagamento.valor));
    const estado = pagamento.forma === 'Isento' ? 'isento' : falta ? 'parcial' : 'pago';
    return { aluno, mes, vence, pagamento, devido: pagamento.devido, recebido: pagamento.valor, falta, estado, atrasado: falta > 0 && vence < hoje() };
  }
  const atrasado = vence < hoje();
  return { aluno, mes, vence, devido: aluno.mensalidade, recebido: 0, falta: aluno.mensalidade, estado: atrasado ? 'atrasado' : 'aberto', atrasado };
}

// Todos os meses, do início da cobrança até "ate".
export function mesesDoAluno(aluno, pagamentos, ate) {
  const porMes = new Map(pagamentos.filter((p) => p.alunoId === aluno.id).map((p) => [p.mes, p]));
  const meses = new Set(porMes.keys());
  if (temMensalidade(aluno)) {
    for (let m = aluno.cobrarDesde; m <= ate && (!aluno.cobrarAte || m <= aluno.cobrarAte); m = somarMes(m, 1)) meses.add(m);
  }
  return [...meses].sort().map((m) => situacao(aluno, m, porMes.get(m))).filter(Boolean);
}

export function descricao(s) {
  const venc = dataCurta(s.vence);
  if (s.estado === 'pago') return `Pago ${reais(s.recebido)} em ${dataCurta(s.pagamento.data)} (${s.pagamento.forma})`;
  if (s.estado === 'isento') return 'Isento neste mês';
  if (s.estado === 'parcial') return `Recebido ${reais(s.recebido)}, falta ${reais(s.falta)} (venc. ${venc})`;
  return `${reais(s.falta)} · ${s.estado === 'atrasado' ? 'venceu' : s.vence === hoje() ? 'vence hoje,' : 'vence'} ${venc}`;
}

export function mensagemCobranca(s, pix) {
  const linhas = [
    `Olá! Lembrete da mensalidade de ${nomeDoMes(s.mes)} do treino de ${s.aluno.nome}.`,
    `Valor${s.estado === 'parcial' ? ' restante' : ''}: ${reais(s.falta)}`,
    `${s.vence < hoje() ? 'Venceu' : 'Vence'} em ${dataCurta(s.vence)}.`,
  ];
  if (pix?.chave) linhas.push(`Chave Pix: ${pix.chave}${pix.nome ? ` (${pix.nome})` : ''}`);
  linhas.push('Se já pagou, desconsidere. Obrigado!');
  return linhas.join('\n');
}

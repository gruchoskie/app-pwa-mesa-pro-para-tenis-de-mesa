// Regras do treino, sem telas.
import { espelhar, valida } from './mesa.js';
import { jogadasDoExercicio } from './diagramas.js';
import { novoId } from './db.js';
import { hoje, dataCurta } from './ui.js';

export const BLOCOS = [
  ['aquecimento', 'Aquecimento'],
  ['mesa', 'Mesa'],
  ['fisico', 'Físico'],
  ['volta', 'Volta à calma'],
];

export const treinoVazio = (alunoId = '') => ({ alunoId, nome: '', data: hoje(), observacoes: '', blocos: { aquecimento: [], mesa: [], fisico: [], volta: [] } });
export const itensDe = (treino, bloco) => treino.blocos?.[bloco] ?? [];
export const canhoto = (aluno) => aluno?.mao === 'Canhoto';

// O item guarda uma cópia do exercício: apagar da biblioteca não muda treinos antigos.
export function novoItem(bloco, exercicio, aluno) {
  const e = exercicio ?? {};
  const item = { uid: novoId(), exercicioId: e.id ?? '', nome: e.nome ?? '', descricao: e.descricao ?? '' };
  if (bloco === 'mesa') {
    const jogadas = jogadasDoExercicio(e);
    const bolas = /(\d+) bolas/.exec(e.meta ?? '')?.[1];
    return { ...item, modo: 'bolas', quantidade: bolas ?? '', meta: e.meta ?? '', jogadas: canhoto(aluno) ? espelhar(jogadas) : jogadas.map((j) => ({ ...j })) };
  }
  if (bloco === 'fisico') {
    const m = /(\d+) séries de (\d+)( segundos)?/.exec(e.meta ?? '');
    return { ...item, series: m?.[1] ?? '', repeticoes: m ? m[2] + (m[3] ? ' s' : '') : '', carga: '', descanso: '', meta: e.meta ?? '' };
  }
  return { ...item, duracao: '' };
}

export function resumo(bloco, i) {
  let partes;
  if (bloco === 'mesa') {
    partes = [i.quantidade && `${i.quantidade} ${i.modo === 'tempo' ? 'min' : 'bolas'}`, i.meta && `meta: ${i.meta}`];
  } else if (bloco === 'fisico') {
    partes = [
      i.series && `${i.series} séries`, i.repeticoes && `${i.repeticoes} rep.`,
      i.carga && `carga ${i.carga}`, i.descanso && `descanso ${i.descanso} s`,
    ];
    if (!partes.some(Boolean)) partes = [i.meta];
  } else {
    partes = [i.duracao && `${i.duracao} min`];
  }
  return partes.filter(Boolean).join(' · ');
}

export function textoDoTreino(treino, aluno) {
  const linhas = [`*${treino.nome || 'Treino'}*`, [aluno?.nome, dataCurta(treino.data)].filter(Boolean).join(' · ')];
  for (const [chave, titulo] of BLOCOS) {
    const itens = itensDe(treino, chave);
    if (!itens.length) continue;
    linhas.push('', `*${titulo}*`);
    itens.forEach((i, n) => {
      linhas.push(`${n + 1}. ${i.nome}`);
      if (resumo(chave, i)) linhas.push(`   ${resumo(chave, i)}`);
    });
  }
  if (treino.observacoes) linhas.push('', `Observações: ${treino.observacoes}`);
  return linhas.join('\n');
}

// Número brasileiro para o link do WhatsApp; devolve '' se o contato não parecer telefone.
export function telefoneWhats(contato = '') {
  if (contato.includes('@')) return '';
  const d = contato.replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return (d.length === 12 || d.length === 13) && d.startsWith('55') ? d : '';
}

// Cópia independente, opcionalmente para outro aluno (espelha a mesa se a mão for diferente).
export function copiarTreino(treino, { alunoId = treino.alunoId, espelharMesa = false, sufixo = '' } = {}) {
  const { id, criadoEm, atualizadoEm, ...resto } = structuredClone(treino);
  const blocos = {};
  for (const [chave] of BLOCOS) {
    blocos[chave] = (resto.blocos?.[chave] ?? []).map((i) => ({
      ...i, uid: novoId(),
      ...(chave === 'mesa' && espelharMesa ? { jogadas: espelhar((i.jogadas ?? []).filter(valida)) } : {}),
    }));
  }
  return { ...resto, alunoId, blocos, data: hoje(), nome: `${resto.nome || 'Treino'}${sufixo}` };
}

import { COLECOES, listar, substituirTudo } from './db.js';
import { listarExercicios, esquecerExemplos } from './biblioteca.js';
import { apagarRascunhos } from './rascunho.js';

const CHAVE = 'mesa-pro:ultimo-backup';
const FORMATO = 2; // 2: passou a incluir a biblioteca de exercícios

export const ultimoBackup = () => localStorage.getItem(CHAVE);

export async function gerarArquivo() {
  await listarExercicios(); // garante que a biblioteca já foi criada
  const dados = {};
  for (const c of COLECOES) dados[c] = await listar(c);
  const texto = JSON.stringify({ app: 'mesa-pro', formato: FORMATO, exportadoEm: new Date().toISOString(), dados }, null, 2);
  const d = new Date();
  const dia = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
  return new File([texto], `mesa-pro-backup-${dia}.json`, { type: 'application/json' });
}

export function baixar(arquivo) {
  const url = URL.createObjectURL(arquivo);
  const a = document.createElement('a');
  a.href = url;
  a.download = arquivo.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const marcarBackup = () => localStorage.setItem(CHAVE, new Date().toISOString());

// Confere o arquivo inteiro antes de mexer em qualquer dado.
export async function lerArquivo(arquivo) {
  let conteudo;
  try { conteudo = JSON.parse(await arquivo.text()); } catch { throw new Error('O arquivo não é um backup válido.'); }
  if (conteudo?.app !== 'mesa-pro' || typeof conteudo.dados !== 'object' || conteudo.dados === null) {
    throw new Error('Este arquivo não é um backup do Mesa Pro.');
  }
  if (conteudo.formato > FORMATO) throw new Error('Backup feito em uma versão mais nova. Atualize o app.');
  for (const c of COLECOES) {
    const itens = conteudo.dados[c] ?? [];
    const ok = Array.isArray(itens) && itens.every((i) => i && typeof i.id === 'string' && i.id);
    if (!ok || (c === 'alunos' && !itens.every((i) => typeof i.nome === 'string' && i.nome))) {
      throw new Error('O backup está incompleto ou danificado.');
    }
  }
  return conteudo;
}

export async function restaurar(conteudo) {
  await substituirTudo(conteudo.dados);
  apagarRascunhos();
  // Backups antigos não traziam exercícios: recoloca os exemplos na próxima consulta.
  if (!(conteudo.formato >= 2)) esquecerExemplos();
}

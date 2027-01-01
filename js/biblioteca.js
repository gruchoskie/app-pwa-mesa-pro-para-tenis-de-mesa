import { listar, salvarNovos } from './db.js';
import { EXEMPLOS } from './exemplos.js';

const CHAVE = 'mesa-pro:exemplos-carregados';

// Inclui os exemplos que faltam, sem sobrescrever os que já foram editados.
export async function incluirExemplos() {
  const quantos = await salvarNovos('exercicios', EXEMPLOS);
  localStorage.setItem(CHAVE, '1');
  return quantos;
}

// Carrega os exemplos só na primeira vez: quem apaga um exemplo não o vê voltar sozinho.
export async function listarExercicios() {
  if (!localStorage.getItem(CHAVE)) await incluirExemplos();
  return listar('exercicios');
}

export const esquecerExemplos = () => localStorage.removeItem(CHAVE);

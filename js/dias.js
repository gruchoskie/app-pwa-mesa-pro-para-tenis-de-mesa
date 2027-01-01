// Escolha dos dias de treino: um botão grande para cada dia da semana.
import { h } from './ui.js';
import { DIAS } from './financeiro.js';

export function seletorDias(marcados) {
  const dias = new Set(marcados);
  const botoes = DIAS.map(([n, nome]) => h('button', {
    type: 'button', class: 'mini', 'aria-label': nome, 'aria-pressed': String(dias.has(n)),
    onclick: (e) => {
      if (dias.has(n)) dias.delete(n); else dias.add(n);
      e.currentTarget.setAttribute('aria-pressed', String(dias.has(n)));
    },
  }, nome.slice(0, 3)));
  return {
    elemento: h('fieldset', {}, h('legend', {}, 'Dias de treino'), h('div', { class: 'dias' }, botoes)),
    // Sempre na ordem da semana.
    valor: () => DIAS.map(([n]) => n).filter((n) => dias.has(n)),
  };
}

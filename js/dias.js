// Escolha dos dias de treino e do horário de cada um.
import { h } from './ui.js';
import { DIAS } from './financeiro.js';

export function seletorDias(marcados, horariosSalvos) {
  const dias = new Set(marcados);
  const horarios = { ...horariosSalvos };
  let ultimo = Object.values(horarios).at(-1) ?? '';
  const lista = h('div', { class: 'horarios' });

  // Um campo de horário para cada dia marcado, na ordem da semana.
  function desenharHorarios() {
    lista.replaceChildren(...DIAS.filter(([n]) => dias.has(n)).map(([n, nome]) => {
      const entrada = h('input', { type: 'time', 'aria-label': `Horário de ${nome.toLowerCase()}` });
      entrada.value = horarios[n] ?? '';
      const caixa = h('div', { class: entrada.value ? '' : 'sem-hora' }, entrada);
      entrada.addEventListener('input', () => {
        horarios[n] = entrada.value;
        if (entrada.value) ultimo = entrada.value;
        caixa.className = entrada.value ? '' : 'sem-hora';
      });
      return h('div', { class: 'horario' }, h('span', {}, nome), caixa);
    }));
  }

  const botoes = DIAS.map(([n, nome]) => h('button', {
    type: 'button', class: 'mini', 'aria-label': nome, 'aria-pressed': String(dias.has(n)),
    onclick: (e) => {
      if (dias.has(n)) dias.delete(n);
      else {
        dias.add(n);
        horarios[n] ||= ultimo; // costuma ser o mesmo horário: já vem preenchido
      }
      e.currentTarget.setAttribute('aria-pressed', String(dias.has(n)));
      desenharHorarios();
    },
  }, nome.slice(0, 3)));
  desenharHorarios();

  const marcadosEmOrdem = () => DIAS.map(([n]) => n).filter((n) => dias.has(n));
  return {
    elemento: h('fieldset', {}, h('legend', {}, 'Dias de treino'), h('div', { class: 'dias' }, botoes), lista),
    valor: () => ({
      diasAula: marcadosEmOrdem(),
      horarios: Object.fromEntries(marcadosEmOrdem().filter((n) => horarios[n]).map((n) => [n, horarios[n]])),
    }),
  };
}

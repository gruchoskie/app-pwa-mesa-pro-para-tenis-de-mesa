// Cria elementos sem usar innerHTML: o que o usuário digita nunca vira código.
export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [chave, valor] of Object.entries(props ?? {})) {
    if (valor === undefined || valor === null || valor === false) continue;
    if (chave.startsWith('on')) el.addEventListener(chave.slice(2), valor);
    else if (chave === 'class') el.className = valor;
    else el.setAttribute(chave, valor === true ? '' : valor);
  }
  el.append(...filhos.flat(Infinity).filter((f) => f !== undefined && f !== null && f !== false));
  return el;
}

export function avisar(texto) {
  const el = h('div', {}, texto);
  document.getElementById('aviso').append(el);
  setTimeout(() => el.remove(), 3500);
}

// Data local no formato AAAA-MM-DD / texto em português.
export const dataBR = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '');
export function hoje() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}
// Data sem hora (AAAA-MM-DD): formatada como texto para não mudar de dia por causa do fuso.
export const dataCurta = (d) => (d ? d.split('-').reverse().join('/') : '');
export const semAcento = (t = '') => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado', 'Competitivo'];

// [chave, rótulo, tipo ou lista de opções, atributos]
export function campo([chave, rotulo, tipo, extras], valor = '') {
  let controle;
  if (Array.isArray(tipo)) {
    controle = h('select', { name: chave, ...extras },
      h('option', { value: '' }, 'Selecione'),
      tipo.map((o) => h('option', { value: o }, o)));
  } else if (tipo === 'textarea') {
    controle = h('textarea', { name: chave, ...extras });
  } else {
    controle = h('input', { name: chave, type: tipo, ...extras });
  }
  controle.value = valor;
  return h('label', {}, rotulo, controle);
}

export const lerForm = (form) => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));

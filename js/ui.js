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
export const semAcento = (t = '') => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

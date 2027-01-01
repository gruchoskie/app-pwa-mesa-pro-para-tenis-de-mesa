// Guarda o treino enquanto é montado: uma ligação ou o app fechado não apaga o trabalho.
const PREFIXO = 'mesa-pro:rascunho:';

export function lerRascunho(chave, base) {
  try {
    const r = JSON.parse(localStorage.getItem(PREFIXO + chave));
    return r && r.base === base ? r.treino : undefined;
  } catch { return undefined; }
}
export function guardarRascunho(chave, base, treino) {
  try { localStorage.setItem(PREFIXO + chave, JSON.stringify({ base, treino })); } catch { /* sem espaço: segue sem rascunho */ }
}
export const apagarRascunho = (chave) => localStorage.removeItem(PREFIXO + chave);
export function apagarRascunhos() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIXO)) localStorage.removeItem(k);
}

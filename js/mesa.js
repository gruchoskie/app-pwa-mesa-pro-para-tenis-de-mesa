// Mesa vista de cima: aluno embaixo, treinador/adversário em cima.
// Zona = lado (a = aluno, t = treinador) + coluna (0 a 2, da esquerda do desenho) + c (curta) ou l (longa).
import { h } from './ui.js';

const LARG = 300;
const ALT = 540;
const MX = 20;
const MY = 34;
const MESA_L = LARG - 2 * MX;
const MESA_A = ALT - 2 * MY;
const COR = { a: '#fb923c', t: '#ffffff' };

const coluna = MESA_L / 3;
const faixa = MESA_A / 4;
const linhaDe = (z) => (z[0] === 't' ? (z[2] === 'l' ? 0 : 1) : (z[2] === 'c' ? 2 : 3));
const centro = (z) => [MX + coluna * (Number(z[1]) + 0.5), MY + faixa * (linhaDe(z) + 0.5)];
export const ZONAS = ['t', 'a'].flatMap((l) => ['l', 'c'].flatMap((p) => [0, 1, 2].map((c) => `${l}${c}${p}`)));

export const valida = (j) => !!j && ZONAS.includes(j.de) && ZONAS.includes(j.para) && j.de[0] !== j.para[0];
export const espelhar = (jogadas = []) => jogadas.map((j) => {
  const vira = (z) => `${z[0]}${2 - Number(z[1])}${z[2]}`;
  return { de: vira(j.de), para: vira(j.para) };
});

const NS = 'http://www.w3.org/2000/svg';
function s(tag, atributos = {}, ...filhos) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
  el.append(...filhos);
  return el;
}
const texto = (x, y, conteudo, extra = {}) =>
  s('text', { x, y, fill: '#fff', 'font-family': 'sans-serif', 'font-size': 13, 'text-anchor': 'middle', ...extra }, conteudo);

// Só usa atributos (sem CSS), para o mesmo desenho servir na tela e na imagem compartilhada.
export function desenharMesa(jogadas = [], { canhoto = false, marcada } = {}) {
  const svg = s('svg', { viewBox: `0 0 ${LARG} ${ALT}`, xmlns: NS, role: 'img', 'aria-label': `Mesa com ${jogadas.length} trajetória(s)` });
  svg.append(
    s('rect', { x: 0, y: 0, width: LARG, height: ALT, rx: 12, fill: '#0b3b36' }),
    s('rect', { x: MX, y: MY, width: MESA_L, height: MESA_A, fill: '#1d6fa5', stroke: '#fff', 'stroke-width': 3 }),
  );
  for (let i = 1; i < 3; i++) {
    const x = MX + coluna * i;
    svg.append(s('path', { d: `M${x} ${MY}V${ALT - MY}`, stroke: '#fff', 'stroke-opacity': 0.3, 'stroke-dasharray': '3 5' }));
  }
  for (const i of [1, 3]) {
    const y = MY + faixa * i;
    svg.append(s('path', { d: `M${MX} ${y}H${LARG - MX}`, stroke: '#fff', 'stroke-opacity': 0.3, 'stroke-dasharray': '3 5' }));
  }
  svg.append(
    s('path', { d: `M${MX - 10} ${ALT / 2}H${LARG - MX + 10}`, stroke: '#e5e7eb', 'stroke-width': 7 }),
    texto(LARG / 2, 22, 'Treinador / adversário'),
    texto(LARG / 2, ALT - 11, 'Aluno'),
    texto(MX + coluna / 2, ALT - 11, canhoto ? 'FH' : 'BH', { 'font-weight': 'bold' }),
    texto(LARG - MX - coluna / 2, ALT - 11, canhoto ? 'BH' : 'FH', { 'font-weight': 'bold' }),
  );
  if (marcada) {
    const [x, y] = centro(marcada);
    svg.append(s('circle', { cx: x, cy: y, r: 22, fill: '#facc15', 'fill-opacity': 0.5, stroke: '#facc15', 'stroke-width': 3 }));
  }
  const validas = jogadas.filter(valida);
  const numeros = validas.map((j, i) => {
    const [x1, y1] = centro(j.de);
    const [x2, y2] = centro(j.para);
    const cor = COR[j.de[0]];
    const dx = x2 - x1, dy = y2 - y1, n = Math.hypot(dx, dy);
    // Desvio para o lado: ida e volta entre as mesmas zonas não ficam sobrepostas.
    // Bolas repetidas no mesmo trajeto também ficam lado a lado.
    const repetidas = validas.slice(0, i).filter((o) => o.de === j.de && o.para === j.para).length;
    const afasta = 7 + repetidas * 13;
    const ox = (-dy / n) * afasta, oy = (dx / n) * afasta;
    const ux = dx / n, uy = dy / n;
    const ax = x1 + ox, ay = y1 + oy, bx = x2 + ox, by = y2 + oy;
    svg.append(
      s('path', { d: `M${ax} ${ay}L${bx - ux * 8} ${by - uy * 8}`, stroke: cor, 'stroke-width': 3.5, ...(j.de[0] === 't' ? { 'stroke-dasharray': '9 6' } : {}) }),
      s('path', { d: `M${bx} ${by}L${bx - ux * 14 - uy * 8} ${by - uy * 14 + ux * 8}L${bx - ux * 14 + uy * 8} ${by - uy * 14 - ux * 8}Z`, fill: cor }),
    );
    const t = 0.2 + (i % 4) * 0.08;
    return [ax + dx * t, ay + dy * t, cor, i + 1];
  });
  // Números por último, para ficarem acima de todas as linhas.
  for (const [x, y, cor, n] of numeros) {
    svg.append(
      s('circle', { cx: x, cy: y, r: 10, fill: cor, stroke: '#12221f' }),
      texto(x, y + 4.5, String(n), { fill: '#12221f', 'font-weight': 'bold' }),
    );
  }
  return svg;
}

const nomeZona = (z) => `${z[0] === 'a' ? 'lado do aluno' : 'lado do treinador'}, ${['esquerda', 'meio', 'direita'][z[1]]}, ${z[2] === 'c' ? 'curta' : 'longa'}`;

export const LEGENDA = 'Laranja contínua: bola do aluno. Branca tracejada: bola que chega até ele.';

// Dois toques por bola: de onde sai e onde quica.
export function editorMesa(inicial, { canhoto = false, aoMudar }) {
  let jogadas = (inicial ?? []).filter(valida);
  let origem;
  const quadro = h('div', { class: 'mesa' });
  const dica = h('p', { class: 'suave', role: 'status' });
  const mudar = (novas) => { jogadas = novas; origem = undefined; aoMudar(jogadas); desenhar(); };

  function tocar(zona) {
    if (!origem || origem[0] === zona[0]) { origem = zona; desenhar(); return; }
    mudar([...jogadas, { de: origem, para: zona }]);
  }
  function desenhar() {
    const svg = desenharMesa(jogadas, { canhoto, marcada: origem });
    for (const z of ZONAS) {
      const [x, y] = centro(z);
      const area = s('rect', {
        x: x - coluna / 2, y: y - faixa / 2, width: coluna, height: faixa, fill: 'transparent',
        role: 'button', tabindex: 0, 'aria-label': nomeZona(z), 'data-zona': z,
      });
      area.addEventListener('click', () => tocar(z));
      area.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocar(z); } });
      svg.append(area);
    }
    quadro.replaceChildren(svg);
    dica.textContent = origem ? 'Agora toque onde a bola quica, do outro lado.' : `Toque de onde sai a bola ${jogadas.length + 1}.`;
  }
  desenhar();

  const botao = (rotulo, acao) => h('button', { type: 'button', class: 'mini', onclick: acao }, rotulo);
  return h('div', { class: 'editor-mesa' },
    quadro, dica,
    h('div', { class: 'acoes' },
      botao('Desfazer bola', () => mudar(jogadas.slice(0, -1))),
      botao('Espelhar', () => mudar(espelhar(jogadas))),
      botao('Limpar', () => mudar([])),
    ),
    h('p', { class: 'suave' }, LEGENDA),
  );
}

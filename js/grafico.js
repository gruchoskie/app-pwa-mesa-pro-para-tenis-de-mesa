// Gráfico de linha de uma série só, com toque para ver cada valor e tabela com os dados.
import { h, dataCurta } from './ui.js';
import { formatar } from './evolucao.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, atributos, conteudo) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atributos)) el.setAttribute(k, v);
  if (conteudo !== undefined) el.append(conteudo);
  return el;
};
const L = 320, A = 150, E = 36, D = 14, T = 12, B = 26;
const dia = (d) => Date.parse(`${d}T00:00:00Z`);

export function grafico({ titulo, pontos, unidade = '', min, max, menorMelhor = false }) {
  const ultimo = pontos.at(-1);
  const valor = (v) => `${formatar(v)}${unidade === '%' ? '%' : unidade ? ` ${unidade}` : ''}`;
  const valores = pontos.map((p) => p.valor);
  let y0 = min ?? Math.min(...valores), y1 = max ?? Math.max(...valores);
  if (min === undefined) {
    const folga = (y1 - y0) * 0.15 || Math.max(y1 * 0.1, 1);
    y0 = Math.max(0, y0 - folga);
    y1 += folga;
  }
  const t0 = dia(pontos[0].data), t1 = dia(ultimo.data);
  const x = (p) => (t1 === t0 ? (L + E - D) / 2 : E + ((dia(p.data) - t0) / (t1 - t0)) * (L - E - D));
  const y = (v) => T + (1 - (v - y0) / (y1 - y0)) * (A - T - B);

  const svg = s('svg', { viewBox: `0 0 ${L} ${A}`, class: 'grafico', role: 'img', 'aria-label': `${titulo}: último valor ${valor(ultimo.valor)}` });
  for (const v of [y0, (y0 + y1) / 2, y1]) {
    svg.append(
      s('line', { x1: E, x2: L - D, y1: y(v), y2: y(v), class: 'grade' }),
      s('text', { x: E - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'eixo' }, Number(v.toFixed(1)).toLocaleString('pt-BR')),
    );
  }
  svg.append(s('text', { x: t1 === t0 ? x(ultimo) : E, y: A - 8, 'text-anchor': t1 === t0 ? 'middle' : 'start', class: 'eixo' }, dataCurta(pontos[0].data)));
  if (t1 !== t0) svg.append(s('text', { x: L - D, y: A - 8, 'text-anchor': 'end', class: 'eixo' }, dataCurta(ultimo.data)));
  if (pontos.length > 1) svg.append(s('polyline', { points: pontos.map((p) => `${x(p)},${y(p.valor)}`).join(' '), class: 'linha' }));

  const detalhe = h('p', { class: 'suave detalhe', role: 'status' }, 'Toque no gráfico para ver cada valor.');
  const marcas = pontos.map((p) => s('circle', { cx: x(p), cy: y(p.valor), r: 4.5, class: 'ponto' }));
  svg.append(...marcas);
  // O dedo não precisa acertar o ponto: vale o ponto mais próximo na horizontal.
  const escolher = (e) => {
    const caixa = svg.getBoundingClientRect();
    const px = ((e.clientX - caixa.left) / caixa.width) * L;
    const i = pontos.reduce((melhor, p, n) => (Math.abs(x(p) - px) < Math.abs(x(pontos[melhor]) - px) ? n : melhor), 0);
    marcas.forEach((m, n) => m.setAttribute('r', n === i ? 7 : 4.5));
    detalhe.textContent = `${dataCurta(pontos[i].data)}: ${valor(pontos[i].valor)}`;
  };
  svg.addEventListener('pointerdown', escolher);
  svg.addEventListener('pointermove', escolher);

  const diferenca = ultimo.valor - pontos[0].valor;
  const melhorou = menorMelhor ? diferenca < 0 : diferenca > 0;
  return h('div', { class: 'cartao' },
    h('div', { class: 'suave' }, menorMelhor ? `${titulo} (menor é melhor)` : titulo),
    h('div', { class: 'destaque' }, valor(ultimo.valor)),
    pontos.length > 1 && h('div', {},
      diferenca === 0 ? 'Igual à primeira medição'
        : `${diferenca > 0 ? '▲' : '▼'} ${formatar(Math.abs(diferenca))} desde a primeira${min !== undefined || menorMelhor || unidade === '%' ? (melhorou ? ' (melhorou)' : ' (piorou)') : ''}`),
    svg, detalhe,
    h('details', {}, h('summary', {}, 'Ver dados'),
      h('table', {}, h('tbody', {}, pontos.map((p) => h('tr', {}, h('td', {}, dataCurta(p.data)), h('td', {}, valor(p.valor))))))),
  );
}

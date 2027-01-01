// Monta o treino como imagem (PNG) para enviar no WhatsApp.
import { BLOCOS, itensDe, resumo, canhoto } from './treino.js';
import { desenharMesa, LEGENDA, valida } from './mesa.js';
import { dataCurta } from './ui.js';

const L = 1080;
const M = 60;

function carregar(svg) {
  svg.setAttribute('width', 600);
  svg.setAttribute('height', 1080);
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
  return img.decode().then(() => img);
}

function quebrar(ctx, texto, largura) {
  const linhas = [];
  for (const paragrafo of String(texto).split('\n')) {
    let linha = '';
    for (let palavra of paragrafo.split(/\s+/)) {
      const junto = linha ? `${linha} ${palavra}` : palavra;
      if (ctx.measureText(junto).width <= largura) { linha = junto; continue; }
      if (linha) linhas.push(linha);
      while (ctx.measureText(palavra).width > largura) { // palavra maior que a linha
        let n = palavra.length;
        while (n > 1 && ctx.measureText(palavra.slice(0, n)).width > largura) n--;
        linhas.push(palavra.slice(0, n));
        palavra = palavra.slice(n);
      }
      linha = palavra;
    }
    linhas.push(linha);
  }
  return linhas;
}

export async function imagemDoTreino(treino, aluno) {
  const operacoes = [];
  const medida = document.createElement('canvas').getContext('2d');
  let y = M;

  const escrever = (texto, { tam = 34, peso = 400, cor = '#12221f', x = M, largura = L - M - x } = {}) => {
    const fonte = `${peso} ${tam}px system-ui, sans-serif`;
    medida.font = fonte;
    for (const linha of quebrar(medida, texto, largura)) {
      const base = y + tam;
      operacoes.push((ctx) => { ctx.font = fonte; ctx.fillStyle = cor; ctx.fillText(linha, x, base); });
      y += tam * 1.35;
    }
  };

  escrever('MESA PRO', { tam: 28, peso: 700, cor: '#c2410c' });
  escrever(treino.nome || 'Treino', { tam: 52, peso: 700 });
  escrever([aluno?.nome, dataCurta(treino.data)].filter(Boolean).join(' · '), { cor: '#55675f' });

  let temMesa = false;
  for (const [chave, titulo] of BLOCOS) {
    const itens = itensDe(treino, chave);
    if (!itens.length) continue;
    y += 30;
    const topo = y;
    operacoes.push((ctx) => { ctx.fillStyle = '#0b3b36'; ctx.fillRect(M, topo, L - 2 * M, 64); });
    y += 12;
    escrever(titulo, { peso: 700, cor: '#fff', x: M + 20 });
    y = topo + 88;
    for (const [n, item] of itens.entries()) {
      const jogadas = chave === 'mesa' ? (item.jogadas ?? []).filter(valida) : [];
      const inicio = y;
      const largura = jogadas.length ? L - 2 * M - 360 : L - 2 * M;
      escrever(`${n + 1}. ${item.nome}`, { peso: 700, largura });
      if (resumo(chave, item)) escrever(resumo(chave, item), { tam: 30, largura });
      if (item.descricao) escrever(item.descricao, { tam: 28, cor: '#55675f', largura });
      if (jogadas.length) {
        temMesa = true;
        const img = await carregar(desenharMesa(jogadas, { canhoto: canhoto(aluno) }));
        operacoes.push((ctx) => ctx.drawImage(img, L - M - 330, inicio, 330, 594));
        y = Math.max(y, inicio + 594);
      }
      y += 28;
    }
  }
  if (temMesa) escrever(LEGENDA, { tam: 24, cor: '#55675f' });
  if (treino.observacoes) { y += 20; escrever(`Observações: ${treino.observacoes}`, { tam: 30 }); }

  // Celulares limitam o tamanho do canvas: treinos muito longos saem em escala menor.
  const altura = y + M;
  const escala = Math.min(1, 8000 / altura);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(L * escala);
  canvas.height = Math.round(altura * escala);
  const ctx = canvas.getContext('2d');
  ctx.scale(escala, escala);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, L, altura);
  for (const op of operacoes) op(ctx);
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não foi possível gerar a imagem.');
  return new File([blob], `treino-${treino.data || 'mesa-pro'}.png`, { type: 'image/png' });
}

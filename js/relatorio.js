// Relatório do aluno em uma única folha A4, desenhado como imagem.
import { FUNDAMENTOS, MEDIDAS, TESTES, serie, seriesDeTreino, formatar, porDataCrescente } from './evolucao.js';
import { dataCurta, hoje } from './ui.js';
import { retrospecto } from './competicao.js';

const L = 1240, A = 1754, M = 80;
const TINTA = '#12221f', SUAVE = '#55675f', MARCA = '#0b3b36', AZUL = '#2a78d6', TRILHO = '#e2e8e5';

export async function imagemDoRelatorio(aluno, avaliacoes, registros, jogos = []) {
  const canvas = document.createElement('canvas');
  canvas.width = L;
  canvas.height = A;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, L, A);
  let y = M;

  const fonte = (tam, peso = 400) => { ctx.font = `${peso} ${tam}px system-ui, sans-serif`; };
  // Corta com reticências: a folha tem tamanho fixo.
  const linhas = (texto, largura, maximo) => {
    const palavras = String(texto).split(/\s+/).filter(Boolean);
    const saida = [''];
    for (const p of palavras) {
      const junto = saida.at(-1) ? `${saida.at(-1)} ${p}` : p;
      if (ctx.measureText(junto).width <= largura || !saida.at(-1)) saida[saida.length - 1] = junto;
      else saida.push(p);
    }
    const cortadas = saida.slice(0, maximo).map((l, i) => {
      let fim = l;
      const sobrou = i === maximo - 1 && saida.length > maximo;
      if (!sobrou && ctx.measureText(fim).width <= largura) return fim;
      while (fim && ctx.measureText(`${fim}…`).width > largura) fim = fim.slice(0, -1);
      return `${fim}…`;
    });
    return cortadas;
  };
  const escrever = (texto, x, base, { tam = 28, peso = 400, cor = TINTA, largura = L - M - x, alinhar = 'left' } = {}) => {
    fonte(tam, peso);
    ctx.fillStyle = cor;
    ctx.textAlign = alinhar;
    ctx.fillText(linhas(texto, largura, 1)[0], x, base);
    ctx.textAlign = 'left';
  };
  const paragrafo = (texto, maximo, { tam = 26, cor = TINTA } = {}) => {
    fonte(tam);
    ctx.fillStyle = cor;
    for (const l of linhas(texto, L - 2 * M, maximo)) { ctx.fillText(l, M, y + tam); y += tam * 1.4; }
  };
  const secao = (titulo) => {
    y += 30;
    escrever(titulo, M, y + 30, { tam: 32, peso: 700, cor: MARCA });
    ctx.fillStyle = MARCA;
    ctx.fillRect(M, y + 44, L - 2 * M, 3);
    y += 64;
  };

  escrever('MESA PRO', M, y + 24, { tam: 26, peso: 700, cor: '#c2410c' });
  escrever(`Emitido em ${dataCurta(hoje())}`, L - M, y + 24, { tam: 24, cor: SUAVE, alinhar: 'right', largura: 500 });
  escrever(aluno.nome, M, y + 90, { tam: 56, peso: 700 });
  y += 116;
  escrever([aluno.idade && `${aluno.idade} anos`, aluno.nivel, aluno.mao, aluno.empunhadura, aluno.estilo].filter(Boolean).join(' · '), M, y + 28, { cor: SUAVE });
  y += 44;
  if (aluno.objetivo) paragrafo(`Objetivo: ${aluno.objetivo}`, 2);

  const limite = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const recentes = registros.filter((r) => r.data >= limite).length;
  y += 8;
  paragrafo(`Treinos registrados: ${registros.length} no total, ${recentes} nos últimos 30 dias. Avaliações: ${avaliacoes.length}.`, 1);
  if (jogos.length) paragrafo(`Jogos registrados: ${retrospecto(jogos)}.`, 1);

  secao('Fundamentos (nota de 1 a 5)');
  for (const [chave, rotulo] of FUNDAMENTOS) {
    const p = serie(avaliacoes, 'tecnica', chave);
    escrever(rotulo, M, y + 30);
    for (let n = 1; n <= 5; n++) {
      ctx.fillStyle = p.length && n <= p.at(-1).valor ? AZUL : TRILHO;
      ctx.beginPath();
      ctx.roundRect(M + 230 + (n - 1) * 92, y + 8, 88, 26, 5);
      ctx.fill();
    }
    escrever(p.length ? `${p.at(-1).valor}/5` : 'sem nota', M + 720, y + 30, { peso: 700 });
    if (p.length > 1) escrever(`antes: ${p[0].valor} (${dataCurta(p[0].data)})`, M + 820, y + 30, { tam: 24, cor: SUAVE });
    y += 48;
  }

  secao('Físico');
  const colunas = [M, 600, 820, 1040];
  const metricas = [...MEDIDAS, ...TESTES]
    .map(([chave, rotulo, unidade]) => ({ rotulo, unidade, p: serie(avaliacoes, 'fisica', chave) }))
    .filter((m) => m.p.length);
  if (!metricas.length) paragrafo('Sem medidas registradas.', 1, { cor: SUAVE });
  else {
    ['', 'Primeira', 'Atual', 'Diferença'].forEach((t, i) => t && escrever(t, colunas[i], y + 24, { tam: 22, cor: SUAVE }));
    y += 36;
    for (const m of metricas) {
      const ini = m.p[0].valor, fim = m.p.at(-1).valor, d = fim - ini;
      escrever(`${m.rotulo} (${m.unidade})`, colunas[0], y + 26, { tam: 26, largura: 500 });
      escrever(formatar(ini), colunas[1], y + 26, { tam: 26 });
      escrever(formatar(fim), colunas[2], y + 26, { tam: 26, peso: 700 });
      escrever(m.p.length > 1 ? `${d > 0 ? '+' : ''}${formatar(d)}` : '—', colunas[3], y + 26, { tam: 26 });
      y += 38;
    }
  }

  const { cargas } = seriesDeTreino(registros);
  if (cargas.length) {
    secao('Cargas');
    for (const c of cargas.slice(0, 4)) {
      escrever(c.nome, M, y + 26, { tam: 26, largura: 500 });
      escrever(`${formatar(c.pontos[0].valor)} kg`, colunas[1], y + 26, { tam: 26 });
      escrever(`${formatar(c.pontos.at(-1).valor)} kg`, colunas[2], y + 26, { tam: 26, peso: 700 });
      y += 38;
    }
  }

  const notas = [...avaliacoes, ...registros].filter((r) => r.observacoes).sort(porDataCrescente).reverse();
  if (notas.length && y < A - M - 160) {
    secao('Observações do treinador');
    for (const n of notas.slice(0, 3)) {
      if (y > A - M - 80) break;
      paragrafo(`${dataCurta(n.data)}: ${n.observacoes}`, 2);
      y += 8;
    }
  }

  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('Não foi possível gerar o relatório.');
  return new File([blob], `relatorio-${hoje()}.png`, { type: 'image/png' });
}

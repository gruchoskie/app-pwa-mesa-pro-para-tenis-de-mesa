import { h, avisar, campo, dataCurta, hoje, lerForm } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';
import { FUNDAMENTOS, MEDIDAS, TESTES, numero, formatar, serie, seriesDeTreino, porDataCrescente } from '../evolucao.js';
import { itensDe } from '../treino.js';
import { grafico } from '../grafico.js';
import { imagemDoRelatorio } from '../relatorio.js';
import { botoesDeImagem } from '../compartilhar.js';
import { lerRascunho, guardarRascunho, apagarRascunho } from '../rascunho.js';

const doAluno = async (colecao, alunoId) => (await listar(colecao)).filter((x) => x.alunoId === alunoId).sort(porDataCrescente);

const itemHistorico = (href, titulo, detalhe) => h('li', {},
  h('a', { class: 'item', href }, h('span', {}, h('strong', {}, titulo), h('span', { class: 'suave' }, detalhe))));

export async function painelEvolucao(alunoId) {
  const avaliacoes = await doAluno('avaliacoes', alunoId);
  const registros = await doAluno('registros', alunoId);
  const { cargas, acertos } = seriesDeTreino(registros);

  const bloco = (titulo, graficos) => graficos.length > 0 && [h('h2', {}, titulo), graficos];
  const tecnica = FUNDAMENTOS.map(([chave, titulo]) => [titulo, serie(avaliacoes, 'tecnica', chave)])
    .filter(([, p]) => p.length).map(([titulo, pontos]) => grafico({ titulo, pontos, min: 1, max: 5 }));
  const fisico = [...MEDIDAS, ...TESTES].map(([chave, titulo, unidade, menorMelhor]) => ({ titulo, unidade, menorMelhor, pontos: serie(avaliacoes, 'fisica', chave) }))
    .filter((g) => g.pontos.length).map(grafico);

  const historico = [
    ...avaliacoes.map((a) => ({ ...a, href: `#/avaliacoes/${a.id}`, titulo: 'Avaliação' })),
    ...registros.map((r) => ({ ...r, href: `#/registros/${r.id}`, titulo: `Treino feito: ${r.nomeTreino || 'Treino'}` })),
  ].sort(porDataCrescente).reverse();

  return h('div', {},
    h('a', { class: 'botao', href: `#/alunos/${alunoId}/avaliacao` }, '+ Nova avaliação'),
    h('a', { class: 'botao secundario', href: `#/alunos/${alunoId}/relatorio` }, 'Relatório de uma página'),
    !historico.length && h('div', { class: 'vazio' }, 'Faça a primeira avaliação ou registre um treino feito para ver a evolução.'),
    bloco('Fundamentos', tecnica),
    bloco('Físico', fisico),
    bloco('Acertos na mesa', acertos.map((s) => grafico({ titulo: s.nome, pontos: s.pontos, unidade: s.unidade }))),
    bloco('Cargas', cargas.map((s) => grafico({ titulo: s.nome, pontos: s.pontos, unidade: 'kg' }))),
    historico.length > 0 && [h('h2', {}, 'Histórico'),
      h('ul', { class: 'lista' }, historico.map((i) => itemHistorico(i.href, i.titulo, dataCurta(i.data))))],
  );
}

function botaoExcluir(colecao, id, pergunta, destino) {
  return h('button', {
    type: 'button', class: 'botao perigo',
    onclick: async () => {
      if (!confirm(pergunta)) return;
      await excluir(colecao, id);
      avisar('Excluído.');
      location.replace(destino);
    },
  }, 'Excluir');
}

// Nota de 1 a 5 em botões grandes; tocar de novo na nota escolhida apaga.
function seletorNota(rotulo, inicial, aoMudar) {
  let valor = inicial;
  const botoes = [1, 2, 3, 4, 5].map((n) => h('button', {
    type: 'button', class: 'mini', 'aria-pressed': String(n === valor), 'aria-label': `${rotulo}: nota ${n}`,
    onclick: () => {
      valor = valor === n ? undefined : n;
      botoes.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === valor)));
      aoMudar(valor);
    },
  }, String(n)));
  return h('fieldset', {}, h('legend', {}, rotulo), h('div', { class: 'acoes notas' }, botoes));
}

export async function telaFormAvaliacao({ id, alunoId }) {
  const antes = id ? await obter('avaliacoes', id) : undefined;
  if (id && !antes) { location.replace('#/alunos'); return; }
  const aluno = await obter('alunos', antes?.alunoId ?? alunoId);
  if (!aluno) { location.replace('#/alunos'); return; }
  const destino = `#/alunos/${aluno.id}/evolucao`;
  const tecnica = { ...antes?.tecnica };

  const decimal = ([chave, rotulo, unidade]) =>
    campo([chave, `${rotulo} (${unidade})`, 'text', { inputmode: 'decimal', autocomplete: 'off' }], antes?.fisica?.[chave]?.toString().replace('.', ',') ?? '');

  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const dados = lerForm(form);
      const fisica = {};
      for (const [chave, rotulo] of [...MEDIDAS, ...TESTES]) {
        const n = numero(dados[chave]);
        if (Number.isNaN(n)) { form.elements[chave].focus(); avisar(`Confira o número em "${rotulo}".`); return; }
        if (n !== undefined) fisica[chave] = n;
      }
      const notas = Object.fromEntries(Object.entries(tecnica).filter(([, v]) => v));
      if (!dados.data) { avisar('Informe a data.'); return; }
      if (!Object.keys(notas).length && !Object.keys(fisica).length && !dados.observacoes) { avisar('Preencha pelo menos um item.'); return; }
      form.querySelector('[type=submit]').disabled = true;
      await salvar('avaliacoes', { ...antes, alunoId: aluno.id, data: dados.data, observacoes: dados.observacoes, tecnica: notas, fisica });
      avisar('Avaliação salva.');
      location.replace(destino);
    },
  },
    campo(['data', 'Data', 'date', { required: true }], antes?.data ?? hoje()),
    h('h2', {}, 'Avaliação técnica'),
    FUNDAMENTOS.map(([chave, rotulo]) => seletorNota(rotulo, tecnica[chave], (v) => { tecnica[chave] = v; })),
    h('h2', {}, 'Peso e medidas'),
    h('div', { class: 'dupla' }, MEDIDAS.map(decimal)),
    h('h2', {}, 'Testes físicos'),
    TESTES.map(decimal),
    campo(['observacoes', 'Observações', 'textarea'], antes?.observacoes ?? ''),
    h('button', { type: 'submit', class: 'botao' }, 'Salvar avaliação'),
    id && botaoExcluir('avaliacoes', id, 'Excluir esta avaliação?', destino),
  );
  return { titulo: `Avaliação: ${aluno.nome}`, voltar: destino, conteudo: form };
}

export async function telaRegistro({ id, treinoId }) {
  const antes = id ? await obter('registros', id) : undefined;
  const treino = await obter('treinos', antes?.treinoId ?? treinoId);
  if (id ? !antes : !treino) { location.replace('#/treinos'); return; }
  const alunoId = antes?.alunoId ?? treino.alunoId;
  const aluno = await obter('alunos', alunoId);
  if (!aluno) { location.replace('#/treinos'); return; }
  const destino = id ? `#/alunos/${alunoId}/evolucao` : `#/treinos/${treinoId}`;

  const chave = `registro:${id ?? treinoId}`;
  const base = antes?.atualizadoEm ?? treino?.atualizadoEm ?? '';
  // Na edição vale o que foi registrado; no registro novo, o que está no treino.
  const inicial = antes ?? {
    data: hoje(), observacoes: '',
    itens: ['mesa', 'fisico'].flatMap((bloco) => itensDe(treino, bloco).map((i) => ({
      uid: i.uid, exercicioId: i.exercicioId, nome: i.nome, bloco,
      acertos: '', tentativas: bloco === 'mesa' && i.modo !== 'tempo' ? i.quantidade : '',
      carga: bloco === 'fisico' ? (/\d+([.,]\d+)?/.exec(i.carga ?? '')?.[0] ?? '') : '',
    }))),
  };
  const texto = (v) => v?.toString().replace('.', ',') ?? '';
  const r = lerRascunho(chave, base) ?? {
    data: inicial.data,
    observacoes: inicial.observacoes,
    itens: inicial.itens.map((i) => ({ ...i, acertos: texto(i.acertos), tentativas: texto(i.tentativas), carga: texto(i.carga) })),
  };
  const mudou = () => guardarRascunho(chave, base, r);
  const ligar = (objeto, nome, rotulo, tipo, extras) => {
    const el = campo([nome, rotulo, tipo, extras], objeto[nome] ?? '');
    el.addEventListener('input', (e) => { objeto[nome] = e.target.value; mudou(); });
    return el;
  };
  const inteiro = { inputmode: 'numeric', autocomplete: 'off' };

  const botao = h('button', {
    type: 'button', class: 'botao',
    onclick: async () => {
      const itens = [];
      for (const i of r.itens) {
        const valores = { acertos: numero(i.acertos), tentativas: numero(i.tentativas), carga: numero(i.carga) };
        if (Object.values(valores).some(Number.isNaN)) { avisar(`Confira os números em "${i.nome}".`); return; }
        if (valores.acertos > valores.tentativas) { avisar(`Há mais acertos que tentativas em "${i.nome}".`); return; }
        itens.push({ uid: i.uid, exercicioId: i.exercicioId, nome: i.nome, bloco: i.bloco, ...valores });
      }
      if (!r.data) { avisar('Informe a data.'); return; }
      botao.disabled = true;
      await salvar('registros', {
        ...antes, alunoId, treinoId: antes?.treinoId ?? treinoId, nomeTreino: antes?.nomeTreino ?? treino.nome,
        data: r.data, observacoes: r.observacoes.trim(), itens,
      });
      apagarRascunho(chave);
      avisar('Treino registrado.');
      location.replace(destino);
    },
  }, 'Salvar registro');

  return {
    titulo: `Pós-treino: ${aluno.nome}`,
    voltar: destino,
    conteudo: h('div', {},
      h('p', { class: 'suave' }, antes?.nomeTreino ?? treino.nome),
      ligar(r, 'data', 'Data', 'date'),
      r.itens.map((i) => h('fieldset', { class: 'cartao' },
        h('legend', {}, i.nome),
        i.bloco === 'mesa'
          ? h('div', { class: 'dupla' }, ligar(i, 'acertos', 'Acertos', 'text', inteiro), ligar(i, 'tentativas', 'De quantas', 'text', inteiro))
          : ligar(i, 'carga', 'Carga usada (kg)', 'text', { inputmode: 'decimal', autocomplete: 'off' }))),
      ligar(r, 'observacoes', 'Observações', 'textarea'),
      botao,
      id && botaoExcluir('registros', id, 'Excluir este registro?', destino)),
  };
}

export async function telaRelatorio(alunoId) {
  const aluno = await obter('alunos', alunoId);
  if (!aluno) { location.replace('#/alunos'); return; }
  const avaliacoes = await doAluno('avaliacoes', alunoId);
  const registros = await doAluno('registros', alunoId);
  const jogos = (await listar('jogos')).filter((j) => j.alunoId === alunoId);
  const promessa = imagemDoRelatorio(aluno, avaliacoes, registros, jogos);
  const folha = h('img', { class: 'folha', alt: `Relatório de ${aluno.nome}` });
  const imprimir = h('button', { type: 'button', class: 'botao secundario', disabled: true, onclick: () => window.print() }, 'Imprimir ou salvar PDF');
  promessa.then((arquivo) => {
    const leitor = new FileReader();
    leitor.onload = () => { folha.src = leitor.result; imprimir.disabled = false; };
    leitor.readAsDataURL(arquivo);
  }).catch(() => avisar('Não foi possível gerar o relatório.'));
  return {
    titulo: 'Relatório',
    voltar: `#/alunos/${alunoId}/evolucao`,
    conteudo: h('div', {}, folha, botoesDeImagem(promessa), imprimir),
  };
}

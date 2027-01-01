import { h, avisar, campo, dataCurta, semAcento } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';
import { listarExercicios } from '../biblioteca.js';
import { BLOCOS, treinoVazio, itensDe, canhoto, novoItem, resumo, textoDoTreino, telefoneWhats, copiarTreino } from '../treino.js';
import { desenharMesa, editorMesa, LEGENDA, valida } from '../mesa.js';
import { imagemDoTreino } from '../imagem.js';
import { baixar } from '../backup.js';
import { lerRascunho, guardarRascunho, apagarRascunho } from '../rascunho.js';

const porData = (a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || '');
const alunosOrdenados = async () => (await listar('alunos')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

export function itemTreino(t, nomeAluno) {
  return h('li', {}, h('a', { class: 'item', href: `#/treinos/${t.id}` },
    h('span', {},
      h('strong', {}, t.nome || 'Treino'),
      h('span', { class: 'suave' }, [nomeAluno, dataCurta(t.data)].filter(Boolean).join(' · ')))));
}

export async function listaDoAluno(alunoId) {
  const treinos = (await listar('treinos')).filter((t) => t.alunoId === alunoId).sort(porData);
  return h('div', {},
    h('a', { class: 'botao', href: `#/treinos/novo/${alunoId}` }, '+ Novo treino'),
    treinos.length
      ? h('ul', { class: 'lista' }, treinos.map((t) => itemTreino(t)))
      : h('div', { class: 'vazio' }, 'Nenhum treino ainda.'));
}

export async function telaTreinos() {
  const [treinos, alunos] = [(await listar('treinos')).sort(porData), await listar('alunos')];
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const lista = h('ul', { class: 'lista' });
  const filtrar = (texto) => {
    const busca = semAcento(texto.trim());
    const achados = treinos.filter((t) => semAcento(`${t.nome} ${nomes.get(t.alunoId) ?? ''}`).includes(busca));
    lista.replaceChildren(...achados.map((t) => itemTreino(t, nomes.get(t.alunoId))));
    if (!achados.length) lista.append(h('li', { class: 'vazio' }, treinos.length ? 'Nenhum treino encontrado.' : 'Nenhum treino montado ainda.'));
  };
  filtrar('');
  return {
    titulo: 'Treinos',
    conteudo: h('div', {},
      h('a', { class: 'botao', href: '#/treinos/novo' }, '+ Novo treino'),
      h('input', { type: 'search', placeholder: 'Buscar por treino ou aluno', 'aria-label': 'Buscar treino', oninput: (e) => filtrar(e.target.value) }),
      lista),
  };
}

const alertaRestricoes = (aluno) => aluno?.restricoes &&
  h('div', { class: 'cartao alerta' }, h('strong', {}, `Restrições de ${aluno.nome}`), h('dd', {}, aluno.restricoes));

export async function telaFormTreino(id, alunoInicial) {
  const salvoAntes = id ? await obter('treinos', id) : undefined;
  if (id && !salvoAntes) { location.replace('#/treinos'); return; }
  const alunos = await alunosOrdenados();
  if (!alunos.length) {
    return {
      titulo: 'Novo treino', voltar: '#/treinos',
      conteudo: h('div', { class: 'vazio' }, h('p', {}, 'Cadastre um aluno antes de montar o treino.'), h('a', { class: 'botao', href: '#/alunos/novo' }, '+ Novo aluno')),
    };
  }
  const exercicios = (await listarExercicios()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  const chave = id ?? `novo:${alunoInicial ?? ''}`;
  const base = salvoAntes?.atualizadoEm ?? '';
  const rascunho = lerRascunho(chave, base);
  const t = rascunho ?? structuredClone(salvoAntes ?? treinoVazio(alunoInicial));
  t.blocos ??= {};
  for (const [b] of BLOCOS) t.blocos[b] ??= [];
  const mudou = () => guardarRascunho(chave, base, t);
  const aluno = () => alunos.find((a) => a.id === t.alunoId);

  const restricoes = h('div', {});
  const mostrarRestricoes = () => restricoes.replaceChildren(...[alertaRestricoes(aluno())].filter(Boolean));

  const ligar = (objeto, nome, rotulo, tipo = 'text', extras = {}) => {
    const el = campo([nome, rotulo, tipo, extras], objeto[nome] ?? '');
    el.addEventListener('input', (e) => { objeto[nome] = e.target.value; mudou(); });
    return el;
  };

  const blocos = h('div', {});
  const seletor = h('dialog', { class: 'seletor' });

  function cartaoItem(bloco, item, n) {
    const lista = t.blocos[bloco];
    const mover = (delta) => { lista.splice(n, 1); lista.splice(n + delta, 0, item); mudou(); desenhar(); };
    const campos = [];
    const cabecalho = h('strong', {}, `${n + 1}. ${item.nome || 'Atividade'}`);
    if (!item.exercicioId) {
      const nome = ligar(item, 'nome', 'Nome da atividade');
      nome.addEventListener('input', () => { cabecalho.textContent = `${n + 1}. ${item.nome || 'Atividade'}`; });
      campos.push(nome);
    }
    if (bloco === 'mesa') {
      const modo = campo(['modo', 'Medir por', []], '');
      modo.querySelector('select').replaceChildren(h('option', { value: 'bolas' }, 'Bolas'), h('option', { value: 'tempo' }, 'Minutos'));
      modo.querySelector('select').value = item.modo || 'bolas';
      modo.addEventListener('change', (e) => { item.modo = e.target.value; mudou(); });
      campos.push(h('div', { class: 'dupla' }, modo, ligar(item, 'quantidade', 'Quantidade', 'number', { min: 0, inputmode: 'numeric' })));
      campos.push(ligar(item, 'meta', 'Meta (ex.: 20 bolas seguidas)'));
      const caixa = h('details', { open: item.aberto }, h('summary', {}, 'Desenho da mesa'));
      const montar = () => {
        if (caixa.open && caixa.children.length === 1) {
          caixa.append(editorMesa(item.jogadas, { canhoto: canhoto(aluno()), aoMudar: (j) => { item.jogadas = j; mudou(); } }));
        }
      };
      caixa.addEventListener('toggle', () => { item.aberto = caixa.open; mudou(); montar(); });
      montar();
      campos.push(caixa);
    } else if (bloco === 'fisico') {
      campos.push(
        h('div', { class: 'dupla' }, ligar(item, 'series', 'Séries', 'number', { min: 0, inputmode: 'numeric' }), ligar(item, 'repeticoes', 'Repetições')),
        h('div', { class: 'dupla' }, ligar(item, 'carga', 'Carga'), ligar(item, 'descanso', 'Descanso (s)', 'number', { min: 0, inputmode: 'numeric' })));
    } else {
      campos.push(ligar(item, 'duracao', 'Duração (min)', 'number', { min: 0, inputmode: 'numeric' }));
    }
    const botao = (rotulo, nome, acao, desativado) =>
      h('button', { type: 'button', class: 'mini', 'aria-label': `${nome} atividade ${n + 1}`, disabled: desativado, onclick: acao }, rotulo);
    return h('div', { class: 'cartao item-treino' },
      cabecalho,
      campos,
      h('div', { class: 'acoes' },
        botao('↑', 'Subir', () => mover(-1), n === 0),
        botao('↓', 'Descer', () => mover(1), n === lista.length - 1),
        botao('Remover', 'Remover', () => { lista.splice(n, 1); mudou(); desenhar(); })));
  }

  function desenhar() {
    blocos.replaceChildren(...BLOCOS.map(([bloco, titulo]) => h('section', { 'aria-label': titulo },
      h('h2', {}, titulo),
      t.blocos[bloco].map((item, n) => cartaoItem(bloco, item, n)),
      h('button', { type: 'button', class: 'botao secundario', onclick: () => escolher(bloco, titulo) }, `+ Adicionar em ${titulo}`))));
  }

  function escolher(bloco, titulo) {
    const doTipo = { mesa: 'Mesa', fisico: 'Físico' }[bloco];
    const opcoes = exercicios.filter((e) => !doTipo || e.tipo === doTipo);
    const lista = h('ul', { class: 'lista' });
    const adicionar = (exercicio) => {
      const item = novoItem(bloco, exercicio, aluno());
      t.blocos[bloco].push(item);
      mudou();
      seletor.close();
      desenhar();
      avisar(exercicio ? `Adicionado: ${exercicio.nome}` : 'Atividade livre adicionada.');
    };
    const filtrar = (texto) => {
      const busca = semAcento(texto.trim());
      lista.replaceChildren(...opcoes.filter((e) => semAcento(`${e.nome} ${e.categoria}`).includes(busca)).map((e) =>
        h('li', {}, h('button', { type: 'button', class: 'item', onclick: () => adicionar(e) },
          h('span', {}, h('strong', {}, e.nome), h('span', { class: 'suave' }, [e.categoria, e.nivel].filter(Boolean).join(' · ')))))));
    };
    filtrar('');
    seletor.replaceChildren(
      h('h2', {}, `Adicionar em ${titulo}`),
      h('button', { type: 'button', class: 'botao secundario', onclick: () => seletor.close() }, 'Fechar'),
      h('button', { type: 'button', class: 'botao', onclick: () => adicionar() }, 'Atividade livre'),
      h('input', { type: 'search', placeholder: 'Buscar exercício', 'aria-label': 'Buscar no seletor', oninput: (e) => filtrar(e.target.value) }),
      lista);
    seletor.showModal();
    seletor.scrollTop = 0;
  }

  const campoAluno = campo(['alunoId', 'Aluno', []], '');
  const seletorAluno = campoAluno.querySelector('select');
  seletorAluno.replaceChildren(h('option', { value: '' }, 'Selecione'), ...alunos.map((a) => h('option', { value: a.id }, a.nome)));
  seletorAluno.value = aluno() ? t.alunoId : '';
  seletorAluno.addEventListener('change', () => { t.alunoId = seletorAluno.value; mudou(); mostrarRestricoes(); desenhar(); });

  mostrarRestricoes();
  desenhar();

  const botaoSalvar = h('button', {
    type: 'button', class: 'botao',
    onclick: async () => {
      if (!aluno()) { seletorAluno.focus(); avisar('Escolha o aluno.'); return; }
      if (!BLOCOS.some(([b]) => t.blocos[b].length)) { avisar('Adicione pelo menos uma atividade.'); return; }
      botaoSalvar.disabled = true;
      try {
        const limpo = structuredClone(t);
        limpo.nome = limpo.nome.trim() || 'Treino';
        for (const [b] of BLOCOS) {
          for (const i of limpo.blocos[b]) { delete i.aberto; i.nome = i.nome.trim() || 'Atividade'; }
        }
        const salvo = await salvar('treinos', limpo);
        apagarRascunho(chave);
        avisar('Treino salvo.');
        location.replace(`#/treinos/${salvo.id}`);
      } catch (erro) {
        console.error(erro);
        botaoSalvar.disabled = false;
        avisar('Não foi possível salvar. Tente de novo.');
      }
    },
  }, 'Salvar treino');

  return {
    titulo: id ? 'Editar treino' : 'Novo treino',
    voltar: id ? `#/treinos/${id}` : '#/treinos',
    conteudo: h('div', {},
      rascunho && h('div', { class: 'cartao alerta' },
        h('strong', {}, 'Rascunho recuperado'),
        h('button', {
          type: 'button', class: 'botao secundario',
          onclick: () => { apagarRascunho(chave); dispatchEvent(new HashChangeEvent('hashchange')); },
        }, 'Descartar rascunho')),
      campoAluno,
      ligar(t, 'nome', 'Nome do treino'),
      ligar(t, 'data', 'Data', 'date'),
      restricoes, blocos,
      ligar(t, 'observacoes', 'Observações', 'textarea'),
      botaoSalvar, seletor),
  };
}

export async function telaTreino(id) {
  const t = await obter('treinos', id);
  if (!t) { location.replace('#/treinos'); return; }
  const aluno = await obter('alunos', t.alunoId);
  const texto = textoDoTreino(t, aluno);
  const fone = telefoneWhats(aluno?.contato);
  const link = (numero) => `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

  // A imagem é gerada antes do toque: compartilhar exige resposta imediata.
  let arquivo;
  const botaoImagem = h('button', { type: 'button', class: 'botao', disabled: true }, 'Preparando imagem…');
  const botaoBaixar = h('button', { type: 'button', class: 'botao secundario', disabled: true, onclick: () => baixar(arquivo) }, 'Baixar imagem');
  imagemDoTreino(t, aluno).then((f) => {
    arquivo = f;
    botaoBaixar.disabled = false;
    if (navigator.canShare?.({ files: [f] })) {
      botaoImagem.disabled = false;
      botaoImagem.textContent = 'Compartilhar imagem';
      botaoImagem.addEventListener('click', () => navigator.share({ files: [arquivo] }).catch((e) => {
        if (e.name !== 'AbortError') avisar('Não foi possível compartilhar. Use "Baixar imagem".');
      }));
    } else botaoImagem.hidden = true;
  }).catch((e) => {
    console.error(e);
    botaoImagem.textContent = 'Imagem indisponível';
  });

  const zap = (rotulo, numero, classe) => h('a', { class: classe, href: link(numero), target: '_blank', rel: 'noopener' }, rotulo);

  return {
    titulo: t.nome || 'Treino',
    voltar: '#/treinos',
    conteudo: h('div', {},
      h('p', { class: 'suave' }, [aluno?.nome ?? 'Aluno excluído', dataCurta(t.data)].filter(Boolean).join(' · ')),
      alertaRestricoes(aluno),
      BLOCOS.filter(([b]) => itensDe(t, b).length).map(([b, titulo]) => h('section', { 'aria-label': titulo },
        h('h2', {}, titulo),
        itensDe(t, b).map((i, n) => {
          const jogadas = b === 'mesa' ? (i.jogadas ?? []).filter(valida) : [];
          return h('div', { class: 'cartao' },
            h('strong', {}, `${n + 1}. ${i.nome}`),
            resumo(b, i) && h('div', {}, resumo(b, i)),
            i.descricao && h('div', { class: 'suave' }, i.descricao),
            jogadas.length > 0 && h('div', { class: 'mesa' }, desenharMesa(jogadas, { canhoto: canhoto(aluno) })));
        }))),
      itensDe(t, 'mesa').some((i) => i.jogadas?.length) && h('p', { class: 'suave' }, LEGENDA),
      t.observacoes && h('div', { class: 'cartao' }, h('strong', {}, 'Observações'), h('dd', {}, t.observacoes)),

      h('h2', {}, 'Compartilhar'),
      botaoImagem, botaoBaixar,
      fone && zap(`Texto no WhatsApp de ${aluno.nome}`, fone, 'botao secundario'),
      zap(fone ? 'Texto para outro contato' : 'Enviar texto no WhatsApp', '', 'botao secundario'),

      h('h2', {}, 'Este treino'),
      h('a', { class: 'botao secundario', href: `#/treinos/${id}/editar` }, 'Editar'),
      h('button', {
        type: 'button', class: 'botao secundario',
        onclick: async (e) => {
          e.currentTarget.disabled = true;
          const novo = await salvar('treinos', copiarTreino(t, { sufixo: ' (cópia)' }));
          avisar('Treino duplicado. Você está na cópia.');
          location.hash = `#/treinos/${novo.id}`;
        },
      }, 'Duplicar'),
      h('a', { class: 'botao secundario', href: `#/treinos/${id}/copiar` }, 'Copiar para outro aluno'),
      h('button', {
        type: 'button', class: 'botao perigo',
        onclick: async () => {
          if (!confirm(`Excluir o treino "${t.nome}"?`)) return;
          await excluir('treinos', id);
          apagarRascunho(id);
          avisar('Treino excluído.');
          location.replace('#/treinos');
        },
      }, 'Excluir treino')),
  };
}

export async function telaCopiarTreino(id) {
  const t = await obter('treinos', id);
  if (!t) { location.replace('#/treinos'); return; }
  const origem = await obter('alunos', t.alunoId);
  const outros = (await alunosOrdenados()).filter((a) => a.id !== t.alunoId);
  const copiar = async (destino) => {
    const espelharMesa = !!origem && canhoto(origem) !== canhoto(destino);
    const novo = await salvar('treinos', copiarTreino(t, { alunoId: destino.id, espelharMesa }));
    avisar(espelharMesa ? 'Treino copiado. A mesa foi espelhada: confira os desenhos e textos.' : 'Treino copiado.');
    location.replace(`#/treinos/${novo.id}`);
  };
  let copiando = false;
  return {
    titulo: 'Copiar para…',
    voltar: `#/treinos/${id}`,
    conteudo: outros.length
      ? h('ul', { class: 'lista' }, outros.map((a) => h('li', {}, h('button', {
        type: 'button', class: 'item',
        onclick: () => { if (!copiando) { copiando = true; copiar(a); } },
      }, h('span', {}, h('strong', {}, a.nome), a.restricoes && h('span', { class: 'suave' }, `Restrições: ${a.restricoes}`))))))
      : h('div', { class: 'vazio' }, 'Não há outro aluno cadastrado.'),
  };
}

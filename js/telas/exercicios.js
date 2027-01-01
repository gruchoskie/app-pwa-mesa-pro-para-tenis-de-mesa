import { h, avisar, campo, semAcento, lerForm, NIVEIS } from '../ui.js';
import { obter, salvar, excluir } from '../db.js';
import { listarExercicios, incluirExemplos } from '../biblioteca.js';
import { desenharMesa, editorMesa, LEGENDA } from '../mesa.js';
import { jogadasDoExercicio } from '../diagramas.js';

const CATEGORIAS = {
  Mesa: ['Forehand', 'Backhand', 'Saque', 'Recepção', 'Footwork', 'Multibolas'],
  'Físico': ['Agilidade', 'Deslocamento lateral', 'Tempo de reação', 'Core', 'Pernas', 'Prevenção de lesão no ombro'],
};

// Mantidos enquanto o app está aberto, para "voltar" não limpar os filtros.
const filtros = { busca: '', tipo: '', categoria: '', nivel: '' };

const opcoes = (lista) => lista.map((o) => h('option', { value: o }, o));

export async function telaExercicios() {
  const todos = (await listarExercicios()).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const lista = h('ul', { class: 'lista' });
  const total = h('p', { class: 'suave', role: 'status' });

  const busca = h('input', { type: 'search', placeholder: 'Buscar por nome ou objetivo', 'aria-label': 'Buscar exercício' });
  const categoria = h('select', { 'aria-label': 'Categoria' });
  const nivel = h('select', { 'aria-label': 'Nível' }, h('option', { value: '' }, 'Todos os níveis'), opcoes(NIVEIS));
  const tipos = [['', 'Todos'], ['Mesa', 'Mesa'], ['Físico', 'Físico']].map(([valor, rotulo]) => h('button', {
    type: 'button',
    onclick: () => { filtros.tipo = valor; filtros.categoria = ''; montarCategorias(); mostrar(); },
  }, rotulo));

  function montarCategorias() {
    const nomes = filtros.tipo ? CATEGORIAS[filtros.tipo] : Object.values(CATEGORIAS).flat();
    categoria.replaceChildren(h('option', { value: '' }, 'Todas as categorias'), ...opcoes(nomes));
    categoria.value = filtros.categoria;
  }

  function mostrar() {
    tipos.forEach((b, i) => b.setAttribute('aria-pressed', String(['', 'Mesa', 'Físico'][i] === filtros.tipo)));
    const termo = semAcento(filtros.busca.trim());
    const achados = todos.filter((e) =>
      (!filtros.tipo || e.tipo === filtros.tipo) &&
      (!filtros.categoria || e.categoria === filtros.categoria) &&
      (!filtros.nivel || e.nivel === filtros.nivel) &&
      semAcento(`${e.nome} ${e.objetivo}`).includes(termo));
    total.textContent = achados.length === 1 ? '1 exercício' : `${achados.length} exercícios`;
    lista.replaceChildren(...achados.map((e) => h('li', {},
      h('a', { class: 'item', href: `#/exercicios/${e.id}` },
        h('span', {},
          h('strong', {}, e.nome),
          h('span', { class: 'suave' }, [e.categoria, e.nivel].filter(Boolean).join(' · ')),
        )))));
  }

  busca.value = filtros.busca;
  nivel.value = filtros.nivel;
  busca.addEventListener('input', () => { filtros.busca = busca.value; mostrar(); });
  categoria.addEventListener('change', () => { filtros.categoria = categoria.value; mostrar(); });
  nivel.addEventListener('change', () => { filtros.nivel = nivel.value; mostrar(); });
  montarCategorias();
  mostrar();

  return {
    titulo: 'Exercícios',
    voltar: '#/mais',
    conteudo: h('div', {},
      h('a', { class: 'botao', href: '#/exercicios/novo' }, '+ Novo exercício'),
      h('div', { class: 'abas tres' }, tipos),
      busca, categoria, nivel, total, lista,
      h('button', {
        class: 'botao secundario', type: 'button',
        onclick: async () => {
          const quantos = await incluirExemplos();
          avisar(quantos ? `${quantos} exemplo(s) restaurado(s).` : 'Nenhum exemplo faltando.');
          if (quantos) dispatchEvent(new HashChangeEvent('hashchange'));
        },
      }, 'Restaurar exemplos apagados'),
    ),
  };
}

export async function telaExercicio(id) {
  const e = await obter('exercicios', id);
  if (!e) { location.replace('#/exercicios'); return; }
  return {
    titulo: e.nome,
    voltar: '#/exercicios',
    conteudo: h('div', {},
      h('dl', { class: 'cartao' },
        [['Tipo', e.tipo], ['Categoria', e.categoria], ['Nível', e.nivel], ['Objetivo', e.objetivo], ['Descrição', e.descricao], ['Meta', e.meta]]
          .filter(([, v]) => v)
          .map(([r, v]) => [h('dt', {}, r), h('dd', {}, v)])),
      e.tipo === 'Mesa' && jogadasDoExercicio(e).length > 0 && h('div', { class: 'cartao' },
        h('div', { class: 'mesa' }, desenharMesa(jogadasDoExercicio(e))),
        h('p', { class: 'suave' }, `Desenho para destro. ${LEGENDA}`)),
      h('a', { class: 'botao', href: `#/exercicios/${id}/editar` }, 'Editar exercício'),
      h('button', {
        class: 'botao perigo', type: 'button',
        onclick: async () => {
          if (!confirm(`Excluir o exercício "${e.nome}"?`)) return;
          await excluir('exercicios', id);
          avisar('Exercício excluído.');
          location.replace('#/exercicios');
        },
      }, 'Excluir exercício'),
    ),
  };
}

export async function telaFormExercicio(id) {
  const ex = id ? await obter('exercicios', id) : { tipo: filtros.tipo || 'Mesa', categoria: filtros.categoria };
  if (!ex) { location.replace('#/exercicios'); return; }

  const categoria = campo(['categoria', 'Categoria', [], { required: true }]);
  const seletor = categoria.querySelector('select');
  const tipo = campo(['tipo', 'Tipo', Object.keys(CATEGORIAS), { required: true }], ex.tipo);
  const montar = (valor = '') => {
    seletor.replaceChildren(h('option', { value: '' }, 'Selecione'), ...opcoes(CATEGORIAS[tipo.querySelector('select').value] ?? []));
    seletor.value = valor;
  };
  tipo.querySelector('select').addEventListener('change', () => montar());
  montar(ex.categoria);

  let jogadas = ex.jogadas;
  const desenho = h('details', {}, h('summary', {}, 'Desenho da mesa (para destro)'),
    editorMesa(jogadasDoExercicio(ex), { aoMudar: (j) => { jogadas = j; } }));
  const mostrarDesenho = () => { desenho.hidden = tipo.querySelector('select').value !== 'Mesa'; };
  tipo.querySelector('select').addEventListener('change', mostrarDesenho);
  mostrarDesenho();

  const botao = h('button', { class: 'botao', type: 'submit' }, 'Salvar');
  const form = h('form', {
    onsubmit: async (evento) => {
      evento.preventDefault();
      const dados = lerForm(form);
      if (!dados.nome || !dados.tipo || !dados.categoria) { avisar('Preencha nome, tipo e categoria.'); return; }
      botao.disabled = true;
      try {
        const salvo = await salvar('exercicios', { ...ex, ...dados, ...(jogadas && { jogadas }) });
        avisar('Exercício salvo.');
        location.replace(`#/exercicios/${salvo.id}`);
      } catch (erro) {
        console.error(erro);
        botao.disabled = false;
        avisar('Não foi possível salvar. Tente de novo.');
      }
    },
  },
    campo(['nome', 'Nome', 'text', { required: true, autocomplete: 'off' }], ex.nome),
    tipo,
    categoria,
    campo(['nivel', 'Nível', NIVEIS], ex.nivel),
    campo(['objetivo', 'Objetivo', 'textarea'], ex.objetivo),
    campo(['descricao', 'Descrição', 'textarea'], ex.descricao),
    campo(['meta', 'Meta (ex.: 20 bolas seguidas)', 'text'], ex.meta),
    desenho,
    botao,
  );
  return {
    titulo: id ? 'Editar exercício' : 'Novo exercício',
    voltar: id ? `#/exercicios/${id}` : '#/exercicios',
    conteudo: form,
  };
}

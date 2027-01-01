import { h, avisar, dataBR, semAcento } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';

const NIVEIS = ['Iniciante', 'Intermediário', 'Avançado', 'Competitivo'];
const MAOS = ['Destro', 'Canhoto'];
const EMPUNHADURAS = ['Clássica', 'Caneta', 'Outra'];
const ESTILOS = ['Ofensivo', 'Controle', 'Defensivo', 'All-round', 'Bloqueador', 'A definir'];

// [chave, rótulo, tipo, extras]
const CAMPOS = [
  ['nome', 'Nome', 'text', { required: true, autocomplete: 'off' }],
  ['idade', 'Idade', 'number', { min: 3, max: 110, inputmode: 'numeric' }],
  ['contato', 'Contato (WhatsApp ou e-mail)', 'text', { autocomplete: 'off' }],
  ['nivel', 'Nível', NIVEIS],
  ['objetivo', 'Objetivo', 'textarea'],
  ['mao', 'Mão dominante', MAOS],
  ['empunhadura', 'Empunhadura', EMPUNHADURAS],
  ['estilo', 'Estilo de jogo', ESTILOS],
  ['madeira', 'Madeira', 'text'],
  ['borrachaForehand', 'Borracha do forehand', 'text'],
  ['borrachaBackhand', 'Borracha do backhand', 'text'],
  ['restricoes', 'Restrições físicas', 'textarea'],
];

const porNome = (a, b) => a.nome.localeCompare(b.nome, 'pt-BR');

export async function telaAlunos() {
  const alunos = (await listar('alunos')).sort(porNome);
  const lista = h('ul', { class: 'lista' });
  const filtrar = (texto) => {
    const busca = semAcento(texto.trim());
    const achados = alunos.filter((a) => semAcento(`${a.nome} ${a.nivel} ${a.contato}`).includes(busca));
    lista.replaceChildren(...achados.map((a) => h('li', {},
      h('a', { class: 'item', href: `#/alunos/${a.id}` },
        h('span', { class: 'inicial', 'aria-hidden': 'true' }, [...a.nome][0].toUpperCase()),
        h('span', {},
          h('strong', {}, a.nome),
          h('span', { class: 'suave' }, [a.nivel, a.idade && `${a.idade} anos`].filter(Boolean).join(' · ')),
        ),
      ),
    )));
    if (!achados.length) {
      lista.append(h('li', { class: 'vazio' }, alunos.length ? 'Nenhum aluno encontrado.' : 'Cadastre seu primeiro aluno.'));
    }
  };
  filtrar('');
  return {
    titulo: 'Alunos',
    conteudo: h('div', {},
      h('a', { class: 'botao', href: '#/alunos/novo' }, '+ Novo aluno'),
      h('input', { type: 'search', placeholder: 'Buscar por nome, nível ou contato', 'aria-label': 'Buscar aluno', oninput: (e) => filtrar(e.target.value) }),
      lista,
    ),
  };
}

function campo([chave, rotulo, tipo, extras], valor = '') {
  let controle;
  if (Array.isArray(tipo)) {
    controle = h('select', { name: chave },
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

export async function telaFormAluno(id) {
  const aluno = id ? await obter('alunos', id) : {};
  if (!aluno) { location.replace('#/alunos'); return; }
  const botao = h('button', { class: 'botao', type: 'submit' }, 'Salvar');
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const dados = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, v.trim()]));
      if (!dados.nome) { form.elements.nome.focus(); avisar('Informe o nome do aluno.'); return; }
      botao.disabled = true; // evita cadastro em dobro com toque duplo
      try {
        const salvo = await salvar('alunos', { ...aluno, ...dados });
        avisar('Aluno salvo.');
        location.replace(`#/alunos/${salvo.id}`);
      } catch (erro) {
        console.error(erro);
        botao.disabled = false;
        avisar('Não foi possível salvar. Tente de novo.');
      }
    },
  }, CAMPOS.map((c) => campo(c, aluno[c[0]])), botao);
  return {
    titulo: id ? 'Editar aluno' : 'Novo aluno',
    voltar: id ? `#/alunos/${id}` : '#/alunos',
    conteudo: form,
  };
}

export async function telaFicha(id) {
  const aluno = await obter('alunos', id);
  if (!aluno) { location.replace('#/alunos'); return; }

  const dados = () => h('div', {},
    aluno.restricoes && h('div', { class: 'cartao alerta' }, h('strong', {}, 'Atenção às restrições'), h('dd', {}, aluno.restricoes)),
    h('dl', { class: 'cartao' },
      CAMPOS.filter(([k]) => k !== 'nome' && k !== 'restricoes' && aluno[k])
        .map(([k, rotulo]) => [h('dt', {}, rotulo), h('dd', {}, aluno[k])]),
      h('dt', {}, 'Cadastrado em'), h('dd', {}, dataBR(aluno.criadoEm)),
    ),
    h('a', { class: 'botao', href: `#/alunos/${id}/editar` }, 'Editar dados'),
    h('button', {
      class: 'botao perigo', type: 'button',
      onclick: async () => {
        if (!confirm(`Excluir ${aluno.nome}? Essa ação não pode ser desfeita.`)) return;
        await excluir('alunos', id);
        avisar('Aluno excluído.');
        location.replace('#/alunos');
      },
    }, 'Excluir aluno'),
  );
  const aviso = (texto) => () => h('div', { class: 'vazio' }, texto);
  const abas = [
    ['Dados', dados],
    ['Treinos', aviso('O histórico de treinos chega na etapa 3.')],
    ['Evolução', aviso('Avaliações e gráficos chegam na etapa 4.')],
    ['Jogos', aviso('O registro de jogos chega na etapa 5.')],
  ];
  const painel = h('div', { role: 'tabpanel' });
  const botoes = abas.map(([nome, montar]) => h('button', {
    type: 'button', role: 'tab',
    onclick: (e) => {
      for (const b of botoes) b.setAttribute('aria-selected', String(b === e.currentTarget));
      painel.replaceChildren(montar());
    },
  }, nome));
  botoes[0].setAttribute('aria-selected', 'true');
  painel.append(dados());
  return {
    titulo: aluno.nome,
    voltar: '#/alunos',
    conteudo: h('div', {}, h('div', { class: 'abas', role: 'tablist' }, botoes), painel),
  };
}

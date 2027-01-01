import { h, avisar, campo, dataBR, semAcento, lerForm, NIVEIS } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';
import { listaDoAluno } from './treinos.js';
import { painelEvolucao } from './evolucao.js';
import { painelJogos } from './competicoes.js';
import { painelPagamentos } from './pagamentos.js';
import { textoDias } from '../financeiro.js';
import { seletorDias } from '../dias.js';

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

export async function telaFormAluno(id) {
  const aluno = id ? await obter('alunos', id) : {};
  if (!aluno) { location.replace('#/alunos'); return; }
  const botao = h('button', { class: 'botao', type: 'submit' }, 'Salvar');
  const dias = seletorDias(aluno.diasAula, aluno.horarios);
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const dados = lerForm(form);
      if (!dados.nome) { form.elements.nome.focus(); avisar('Informe o nome do aluno.'); return; }
      botao.disabled = true; // evita cadastro em dobro com toque duplo
      try {
        const salvo = await salvar('alunos', { ...aluno, ...dados, ...dias.valor() });
        avisar('Aluno salvo.');
        location.replace(`#/alunos/${salvo.id}`);
      } catch (erro) {
        console.error(erro);
        botao.disabled = false;
        avisar('Não foi possível salvar. Tente de novo.');
      }
    },
  }, campo(CAMPOS[0], aluno.nome), dias.elemento, CAMPOS.slice(1).map((c) => campo(c, aluno[c[0]])), botao);
  return {
    titulo: id ? 'Editar aluno' : 'Novo aluno',
    voltar: id ? `#/alunos/${id}` : '#/alunos',
    conteudo: form,
  };
}

export async function telaFicha(id, abaInicial = 'Dados') {
  const aluno = await obter('alunos', id);
  if (!aluno) { location.replace('#/alunos'); return; }

  const treinos = (await listar('treinos')).filter((t) => t.alunoId === id);
  const historico = await listaDoAluno(id);
  const evolucao = await painelEvolucao(id);
  const jogos = await painelJogos(id);
  const pagamentos = await painelPagamentos(aluno);
  const dependentes = [];
  for (const colecao of ['avaliacoes', 'registros', 'jogos', 'pagamentos']) {
    for (const item of await listar(colecao)) if (item.alunoId === id) dependentes.push([colecao, item.id]);
  }

  const dados = () => h('div', {},
    aluno.restricoes && h('div', { class: 'cartao alerta' }, h('strong', {}, 'Atenção às restrições'), h('dd', {}, aluno.restricoes)),
    h('dl', { class: 'cartao' },
      CAMPOS.filter(([k]) => k !== 'nome' && k !== 'restricoes' && aluno[k])
        .map(([k, rotulo]) => [h('dt', {}, rotulo), h('dd', {}, aluno[k])]),
      aluno.aulasPorMes ? [h('dt', {}, 'Aulas por mês'), h('dd', {}, String(aluno.aulasPorMes))] : null,
      textoDias(aluno) ? [h('dt', {}, 'Dias de treino'), h('dd', {}, textoDias(aluno))] : null,
      h('dt', {}, 'Cadastrado em'), h('dd', {}, dataBR(aluno.criadoEm)),
    ),
    h('a', { class: 'botao', href: `#/alunos/${id}/editar` }, 'Editar dados'),
    h('button', {
      class: 'botao perigo', type: 'button',
      onclick: async () => {
        const junto = treinos.length || dependentes.length ? ` Treinos (${treinos.length}), avaliações, registros, jogos e pagamentos serão excluídos junto.` : '';
        if (!confirm(`Excluir ${aluno.nome}?${junto} Essa ação não pode ser desfeita.`)) return;
        for (const t of treinos) await excluir('treinos', t.id);
        for (const [colecao, item] of dependentes) await excluir(colecao, item);
        for (const c of await listar('competicoes')) {
          if (c.alunos?.includes(id)) await salvar('competicoes', { ...c, alunos: c.alunos.filter((a) => a !== id) });
        }
        await excluir('alunos', id);
        avisar('Aluno excluído.');
        location.replace('#/alunos');
      },
    }, 'Excluir aluno'),
  );
  const abas = [
    ['Dados', dados],
    ['Treinos', () => historico],
    ['Evolução', () => evolucao],
    ['Jogos', () => jogos],
    ['Pagamentos', () => pagamentos],
  ];
  const painel = h('div', { role: 'tabpanel' });
  const botoes = abas.map(([nome, montar]) => h('button', {
    type: 'button', role: 'tab',
    onclick: (e) => {
      for (const b of botoes) b.setAttribute('aria-selected', String(b === e.currentTarget));
      painel.replaceChildren(montar());
    },
  }, nome));
  const escolhida = Math.max(0, abas.findIndex(([nome]) => nome === abaInicial));
  botoes[escolhida].setAttribute('aria-selected', 'true');
  painel.append(abas[escolhida][1]());
  return {
    titulo: aluno.nome,
    voltar: '#/alunos',
    conteudo: h('div', {}, h('div', { class: 'abas', role: 'tablist' }, botoes), painel),
  };
}

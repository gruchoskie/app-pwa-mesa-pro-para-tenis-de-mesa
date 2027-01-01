import { h, avisar } from './ui.js';
import { telaInicio } from './telas/inicio.js';
import { telaAlunos, telaFicha, telaFormAluno } from './telas/alunos.js';
import { telaExercicios, telaExercicio, telaFormExercicio } from './telas/exercicios.js';
import { telaTreinos, telaTreino, telaFormTreino, telaCopiarTreino } from './telas/treinos.js';
import { telaFormAvaliacao, telaRegistro, telaRelatorio } from './telas/evolucao.js';
import { telaCompeticoes, telaCompeticao, telaFormCompeticao, telaFormJogo } from './telas/competicoes.js';
import { telaPagamentos, telaPagamento, telaMensalidade, telaPix } from './telas/pagamentos.js';
import { telaMais, telaBackup } from './telas/mais.js';

const rotas = [
  [/^\/$/, 'inicio', telaInicio],
  [/^\/alunos$/, 'alunos', telaAlunos],
  [/^\/alunos\/novo$/, 'alunos', () => telaFormAluno()],
  [/^\/alunos\/([^/]+)\/editar$/, 'alunos', telaFormAluno],
  [/^\/alunos\/([^/]+)$/, 'alunos', telaFicha],
  [/^\/alunos\/([^/]+)\/evolucao$/, 'alunos', (id) => telaFicha(id, 'Evolução')],
  [/^\/alunos\/([^/]+)\/avaliacao$/, 'alunos', (alunoId) => telaFormAvaliacao({ alunoId })],
  [/^\/alunos\/([^/]+)\/relatorio$/, 'alunos', telaRelatorio],
  [/^\/avaliacoes\/([^/]+)$/, 'alunos', (id) => telaFormAvaliacao({ id })],
  [/^\/registros\/([^/]+)$/, 'alunos', (id) => telaRegistro({ id })],
  [/^\/treinos\/([^/]+)\/registrar$/, 'treinos', (treinoId) => telaRegistro({ treinoId })],
  [/^\/treinos$/, 'treinos', telaTreinos],
  [/^\/treinos\/novo$/, 'treinos', () => telaFormTreino()],
  [/^\/treinos\/novo\/([^/]+)$/, 'treinos', (aluno) => telaFormTreino(undefined, aluno)],
  [/^\/treinos\/([^/]+)\/editar$/, 'treinos', (id) => telaFormTreino(id)],
  [/^\/treinos\/([^/]+)\/copiar$/, 'treinos', telaCopiarTreino],
  [/^\/treinos\/([^/]+)$/, 'treinos', telaTreino],
  [/^\/exercicios$/, 'mais', telaExercicios],
  [/^\/exercicios\/novo$/, 'mais', () => telaFormExercicio()],
  [/^\/exercicios\/([^/]+)\/editar$/, 'mais', telaFormExercicio],
  [/^\/exercicios\/([^/]+)$/, 'mais', telaExercicio],
  [/^\/alunos\/([^/]+)\/jogos$/, 'alunos', (id) => telaFicha(id, 'Jogos')],
  [/^\/alunos\/([^/]+)\/jogo$/, 'alunos', (alunoId) => telaFormJogo({ alunoId })],
  [/^\/jogos\/([^/]+)$/, 'alunos', (id) => telaFormJogo({ id })],
  [/^\/competicoes$/, 'mais', telaCompeticoes],
  [/^\/competicoes\/nova$/, 'mais', () => telaFormCompeticao()],
  [/^\/competicoes\/([^/]+)\/editar$/, 'mais', telaFormCompeticao],
  [/^\/competicoes\/([^/]+)\/jogo\/([^/]+)$/, 'mais', (competicaoId, alunoId) => telaFormJogo({ competicaoId, alunoId })],
  [/^\/competicoes\/([^/]+)$/, 'mais', telaCompeticao],
  [/^\/alunos\/([^/]+)\/pagamentos$/, 'alunos', (id) => telaFicha(id, 'Pagamentos')],
  [/^\/alunos\/([^/]+)\/mensalidade$/, 'alunos', telaMensalidade],
  [/^\/pagamentos$/, 'pagamentos', telaPagamentos],
  [/^\/pagamentos\/pix$/, 'pagamentos', telaPix],
  [/^\/pagamentos\/([^/]+)\/([^/]+)$/, 'pagamentos', telaPagamento],
  [/^\/mais$/, 'mais', telaMais],
  [/^\/backup$/, 'mais', telaBackup],
];

const tela = document.getElementById('tela');
const voltar = document.getElementById('voltar');
let pedidoAtual = 0;
let anterior;
const profundidade = (c) => c.split('/').filter(Boolean).length;
function animar(caminho) {
  if (caminho === anterior) { delete tela.dataset.entrada; return; } // mesma tela redesenhada
  const diferenca = anterior === undefined ? 0 : profundidade(caminho) - profundidade(anterior);
  tela.dataset.entrada = diferenca > 0 ? 'avancar' : diferenca < 0 ? 'voltar' : 'trocar';
  anterior = caminho;
}

async function desenhar() {
  const pedido = ++pedidoAtual;
  const caminho = location.hash.slice(1) || '/';
  const rota = rotas.find(([padrao]) => padrao.test(caminho));
  if (!rota) { location.replace('#/'); return; }
  const [padrao, aba, montar] = rota;
  let pagina;
  try {
    pagina = await montar(...caminho.match(padrao).slice(1));
  } catch (erro) {
    console.error(erro);
    pagina = {
      titulo: 'Ops',
      conteudo: h('div', { class: 'vazio' }, 'Não foi possível abrir os dados. Feche o app e abra de novo.'),
    };
  }
  if (pedido !== pedidoAtual) return; // o usuário já mudou de tela
  if (!pagina) return;
  document.getElementById('titulo').textContent = pagina.titulo;
  voltar.hidden = !pagina.voltar;
  if (pagina.voltar) voltar.href = pagina.voltar;
  animar(caminho);
  tela.replaceChildren(pagina.conteudo);
  for (const a of document.querySelectorAll('.barra a')) {
    if (a.dataset.aba === aba) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  window.scrollTo(0, 0);
}

addEventListener('hashchange', desenhar);
desenhar();

// Pede ao navegador para não apagar os dados quando faltar espaço.
navigator.storage?.persist?.().catch(() => {});

if ('serviceWorker' in navigator) {
  const jaControlado = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const oferecer = (sw) => {
      if (!jaControlado || !sw) return;
      document.getElementById('aviso').append(
        h('button', { onclick: () => sw.postMessage('atualizar') }, 'Nova versão disponível. Toque para atualizar.'),
      );
    };
    oferecer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const novo = reg.installing;
      novo.addEventListener('statechange', () => { if (novo.state === 'installed') oferecer(novo); });
    });
  }).catch(() => avisar('O modo offline não pôde ser ativado neste navegador.'));
  let recarregando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaControlado || recarregando) return;
    recarregando = true;
    location.reload();
  });
}

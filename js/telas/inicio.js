import { h } from '../ui.js';
import { itemTreino } from './treinos.js';
import { itemCompeticao, proximas } from './competicoes.js';
import { alunosEmAtraso } from './pagamentos.js';
import { listar } from '../db.js';
import { ultimoBackup } from '../backup.js';

export async function telaInicio() {
  const alunos = await listar('alunos');
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const ultimos = (await listar('treinos')).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)).slice(0, 3);
  const competicoes = (await proximas()).slice(0, 3);
  const atrasados = await alunosEmAtraso();
  const semBackupRecente = alunos.length > 0 &&
    (!ultimoBackup() || Date.now() - new Date(ultimoBackup()) > 7 * 864e5);
  return {
    titulo: 'Mesa Pro',
    conteudo: h('div', {},
      h('div', { class: 'cartao' },
        h('strong', {}, alunos.length === 1 ? '1 aluno cadastrado' : `${alunos.length} alunos cadastrados`),
        h('div', { class: 'suave' }, 'Mesa e preparo físico no mesmo lugar.'),
      ),
      atrasados > 0 && h('div', { class: 'cartao alerta' },
        h('strong', {}, atrasados === 1 ? '1 aluno com pagamento atrasado' : `${atrasados} alunos com pagamento atrasado`),
        h('a', { class: 'botao secundario', href: '#/pagamentos' }, 'Ver pagamentos')),
      competicoes.length > 0 && [h('h2', {}, 'Próximas competições'), h('ul', { class: 'lista' }, competicoes.map(itemCompeticao))],
      h('a', { class: 'botao', href: '#/treinos/novo' }, '+ Novo treino'),
      h('a', { class: 'botao secundario', href: '#/alunos/novo' }, '+ Novo aluno'),
      h('a', { class: 'botao secundario', href: '#/alunos' }, 'Ver alunos'),
      ultimos.length > 0 && [h('h2', {}, 'Últimos treinos'), h('ul', { class: 'lista' }, ultimos.map((t) => itemTreino(t, nomes.get(t.alunoId))))],
      semBackupRecente && h('div', { class: 'cartao alerta' },
        h('strong', {}, 'Faça um backup'),
        h('div', {}, 'Seus dados ficam só neste aparelho.'),
        h('a', { class: 'botao secundario', href: '#/backup' }, 'Ir para o backup'),
      ),
    ),
  };
}

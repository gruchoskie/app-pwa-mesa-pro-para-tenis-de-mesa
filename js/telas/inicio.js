import { h } from '../ui.js';
import { listar } from '../db.js';
import { ultimoBackup } from '../backup.js';
import { itemTreino } from './treinos.js';
import { itemCompeticao, proximas } from './competicoes.js';
import { mesAtual, mesesDoAluno, situacao, idPagamento, reais, somar, temMensalidade, nomeDoMes } from '../financeiro.js';

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

export async function telaInicio() {
  const alunos = (await listar('alunos')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  const pagamentos = await listar('pagamentos');
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const ultimos = (await listar('treinos')).sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm)).slice(0, 3);
  const competicoes = (await proximas()).slice(0, 3);
  const semBackupRecente = alunos.length > 0 &&
    (!ultimoBackup() || Date.now() - new Date(ultimoBackup()) > 7 * 864e5);

  const agora = new Date();
  const mes = mesAtual();
  // Quem parou (último mês já passou) não aparece na agenda do dia.
  const hora = (a) => a.horarios?.[agora.getDay()] ?? '';
  // Em ordem de horário; quem não tem horário fica no fim.
  const deHoje = alunos.filter((a) => a.diasAula?.includes(agora.getDay()) && !(a.cobrarAte && a.cobrarAte < mes))
    .sort((a, b) => (hora(a) || '99').localeCompare(hora(b) || '99'));
  const semDias = !alunos.some((a) => a.diasAula?.length);

  const porId = new Map(pagamentos.map((p) => [p.id, p]));
  const aReceber = somar(alunos.map((a) => situacao(a, mes, porId.get(idPagamento(a.id, mes)))?.falta ?? 0));
  const atrasos = alunos.map((a) => mesesDoAluno(a, pagamentos, mes).filter((s) => s.atrasado)).filter((l) => l.length);
  const atrasado = somar(atrasos.flat().map((s) => s.falta));
  const temCobranca = alunos.some(temMensalidade) || pagamentos.length > 0;

  const indicador = (rotulo, valor, detalhe, alerta) => h('a', { class: `indicador ${alerta ? 'alerta' : ''}`, href: '#/pagamentos' },
    h('span', { class: 'suave' }, rotulo), h('strong', {}, valor), h('span', { class: 'suave' }, detalhe));

  return {
    titulo: 'Mesa Pro',
    conteudo: h('div', {},
      h('section', { class: 'heroi', 'aria-label': 'Alunos de hoje' },
        h('div', {}, agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })),
        h('div', { class: 'numero' }, String(deHoje.length)),
        h('h2', {}, deHoje.length === 1 ? 'aluno hoje' : 'alunos hoje'),
        h('div', {}, `de ${plural(alunos.length, 'aluno cadastrado', 'alunos cadastrados')}`),
        deHoje.length > 0 && h('ul', {}, deHoje.map((a) => h('li', {}, h('a', { href: `#/alunos/${a.id}` }, hora(a) ? `${hora(a)} · ${a.nome}` : a.nome)))),
        semDias && alunos.length > 0 && h('p', {}, 'Marque os dias de treino no cadastro do aluno.'),
      ),
      temCobranca && h('div', { class: 'indicadores' },
        indicador('A receber no mês', reais(aReceber), nomeDoMes(mes)),
        indicador('Atrasado', reais(atrasado), plural(atrasos.length, 'aluno', 'alunos'), atrasado > 0)),
      h('a', { class: 'botao', href: '#/treinos/novo' }, '+ Novo treino'),
      h('a', { class: 'botao secundario', href: '#/alunos/novo' }, '+ Novo aluno'),
      competicoes.length > 0 && [h('h2', {}, 'Próximas competições'), h('ul', { class: 'lista' }, competicoes.map(itemCompeticao))],
      ultimos.length > 0 && [h('h2', {}, 'Últimos treinos'), h('ul', { class: 'lista' }, ultimos.map((t) => itemTreino(t, nomes.get(t.alunoId))))],
      semBackupRecente && h('div', { class: 'cartao alerta' },
        h('strong', {}, 'Faça um backup'),
        h('div', {}, 'Seus dados ficam só neste aparelho.'),
        h('a', { class: 'botao secundario', href: '#/backup' }, 'Ir para o backup'),
      ),
    ),
  };
}

import { h } from '../ui.js';
import { listar } from '../db.js';
import { ultimoBackup } from '../backup.js';

export async function telaInicio() {
  const alunos = await listar('alunos');
  const semBackupRecente = alunos.length > 0 &&
    (!ultimoBackup() || Date.now() - new Date(ultimoBackup()) > 7 * 864e5);
  return {
    titulo: 'Mesa Pro',
    conteudo: h('div', {},
      h('div', { class: 'cartao' },
        h('strong', {}, alunos.length === 1 ? '1 aluno cadastrado' : `${alunos.length} alunos cadastrados`),
        h('div', { class: 'suave' }, 'Mesa e preparo físico no mesmo lugar.'),
      ),
      h('a', { class: 'botao', href: '#/alunos/novo' }, '+ Novo aluno'),
      h('a', { class: 'botao secundario', href: '#/alunos' }, 'Ver alunos'),
      semBackupRecente && h('div', { class: 'cartao alerta' },
        h('strong', {}, 'Faça um backup'),
        h('div', {}, 'Seus dados ficam só neste aparelho.'),
        h('a', { class: 'botao secundario', href: '#/backup' }, 'Ir para o backup'),
      ),
    ),
  };
}

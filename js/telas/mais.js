import { h, avisar, dataBR } from '../ui.js';
import { listar } from '../db.js';
import { gerarArquivo, baixar, lerArquivo, restaurar, ultimoBackup, marcarBackup } from '../backup.js';

export function telaMais() {
  return {
    titulo: 'Mais',
    conteudo: h('div', {},
      h('a', { class: 'botao', href: '#/exercicios' }, 'Biblioteca de exercícios'),
      h('a', { class: 'botao', href: '#/competicoes' }, 'Competições'),
      h('a', { class: 'botao secundario', href: '#/backup' }, 'Backup dos dados'),
    ),
  };
}

export async function telaBackup() {
  const situacao = h('p', { class: 'suave' });
  const atualizar = () => {
    situacao.textContent = ultimoBackup() ? `Último backup: ${dataBR(ultimoBackup())}` : 'Nenhum backup feito ainda.';
  };
  atualizar();

  // O arquivo é preparado antes do toque: o compartilhamento exige resposta imediata ao toque.
  let arquivo = await gerarArquivo();
  const podeCompartilhar = navigator.canShare?.({ files: [arquivo] });

  const exportar = () => { baixar(arquivo); marcarBackup(); atualizar(); avisar('Backup salvo nos downloads.'); };
  const compartilhar = async () => {
    try {
      await navigator.share({ files: [arquivo], title: 'Backup do Mesa Pro' });
      marcarBackup();
      atualizar();
    } catch (erro) {
      if (erro.name !== 'AbortError') avisar('Não foi possível compartilhar. Use "Baixar backup".');
    }
  };

  const entrada = h('input', {
    type: 'file', accept: '.json,application/json', hidden: true,
    onchange: async () => {
      const escolhido = entrada.files[0];
      entrada.value = '';
      if (!escolhido) return;
      try {
        const conteudo = await lerArquivo(escolhido);
        const atuais = (await listar('alunos')).length;
        const novos = conteudo.dados.alunos?.length ?? 0;
        const pergunta = `Importar o backup de ${dataBR(conteudo.exportadoEm)} com ${novos} aluno(s)?\n\n` +
          `TODOS os dados atuais deste aparelho (${atuais} aluno(s)) serão substituídos.`;
        const pagos = (await listar('pagamentos')).length;
        const semPagamentos = !(conteudo.formato >= 3) && pagos
          ? `\n\nEste backup é antigo e não tem pagamentos: os ${pagos} registro(s) atuais serão apagados.` : '';
        if (!confirm(pergunta + semPagamentos)) return;
        await restaurar(conteudo);
        arquivo = await gerarArquivo();
        avisar('Backup importado.');
      } catch (erro) {
        avisar(erro.message || 'Não foi possível importar.');
      }
    },
  });

  return {
    titulo: 'Backup',
    voltar: '#/mais',
    conteudo: h('div', {},
      h('div', { class: 'cartao' },
        h('p', {}, 'Os dados ficam só neste aparelho. Guarde uma cópia no Drive, no e-mail ou em outro lugar seguro.'),
        h('p', {}, 'O arquivo contém dados pessoais dos alunos: envie apenas para você.'),
        situacao,
      ),
      podeCompartilhar && h('button', { class: 'botao', type: 'button', onclick: compartilhar }, 'Enviar backup'),
      h('button', { class: podeCompartilhar ? 'botao secundario' : 'botao', type: 'button', onclick: exportar }, 'Baixar backup'),
      h('button', { class: 'botao secundario', type: 'button', onclick: () => entrada.click() }, 'Importar backup'),
      entrada,
    ),
  };
}

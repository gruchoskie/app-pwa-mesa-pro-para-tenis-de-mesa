import { h, avisar, campo, hoje, lerForm } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';
import { telefoneWhats } from '../treino.js';
import {
  FORMAS, ROTULOS, lerValor, reais, somar, somarMes, mesAtual, nomeDoMes, temMensalidade, idPagamento,
  situacao, mesesDoAluno, descricao, mensagemCobranca, DIAS, textoDias, temPlano,
} from '../financeiro.js';

const alunosOrdenados = async () => (await listar('alunos')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
const paraCampo = (v) => (v === undefined ? '' : v.toFixed(2).replace('.', ','));

const item = (s, titulo) => h('li', {}, h('a', { class: `item ${s.atrasado ? 'alerta' : ''}`, href: `#/pagamentos/${s.aluno.id}/${s.mes}` },
  h('span', {},
    h('strong', {}, titulo),
    h('span', { class: 'contagem' }, `${ROTULOS[s.estado]} · `),
    h('span', { class: 'suave' }, descricao(s)))));

// Quantos alunos têm alguma mensalidade vencida e não quitada.
export async function alunosEmAtraso() {
  const pagamentos = await listar('pagamentos');
  return (await listar('alunos')).filter((a) => mesesDoAluno(a, pagamentos, mesAtual()).some((s) => s.atrasado)).length;
}

let mesVisto;

export async function telaPagamentos() {
  const alunos = await alunosOrdenados();
  const pagamentos = await listar('pagamentos');
  const porId = new Map(pagamentos.map((p) => [p.id, p]));
  const conteudo = h('div', {});
  mesVisto ??= mesAtual();

  function desenhar() {
    const doMes = alunos.map((a) => situacao(a, mesVisto, porId.get(idPagamento(a.id, mesVisto)))).filter(Boolean);
    const antigos = alunos.flatMap((a) => mesesDoAluno(a, pagamentos, somarMes(mesVisto, -1)))
      .filter((s) => s.atrasado && s.mes < mesVisto);
    const previsto = somar(doMes.map((s) => s.recebido + s.falta));
    const recebido = somar(doMes.map((s) => s.recebido));
    const falta = somar(doMes.map((s) => s.falta));
    // Atrasos do mês mostrado e dos anteriores, juntos e em primeiro lugar.
    const atrasados = [...antigos, ...doMes.filter((s) => s.atrasado)];
    const atrasado = somar(atrasados.map((s) => s.falta));
    const grupos = [
      ['A vencer', doMes.filter((s) => s.falta > 0 && !s.atrasado)],
      ['Quitados', doMes.filter((s) => s.falta === 0)],
    ];
    const seta = (texto, rotulo, delta) => h('button', {
      type: 'button', class: 'mini seta', 'aria-label': rotulo, onclick: () => { mesVisto = somarMes(mesVisto, delta); desenhar(); },
    }, texto);
    const semValor = alunos.filter((a) => !temMensalidade(a));

    // O número principal: quanto ainda falta entrar neste mês.
    const [inteiro, centavos] = falta.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).split(',');
    const numero = h('div', { class: 'numero dinheiro', 'data-total': 'falta', 'aria-label': reais(falta) },
      h('small', {}, 'R$'), inteiro, h('small', {}, `,${centavos}`));
    numero.style.setProperty('--letras', inteiro.length);
    const barra = h('div', {
      class: 'progresso', role: 'progressbar', 'aria-label': 'Recebido do previsto',
      'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': previsto ? Math.round((100 * recebido) / previsto) : 0,
    }, h('span', {}));
    barra.firstChild.style.setProperty('width', `${previsto ? Math.min(100, (100 * recebido) / previsto) : 0}%`);
    const indicador = (rotulo, chave, valor, alerta) => h('div', { class: `indicador ${alerta ? 'alerta' : ''}` },
      h('span', { class: 'suave' }, rotulo), h('strong', { 'data-total': chave }, reais(valor)));

    conteudo.replaceChildren(...[
      h('div', { class: 'mes' }, seta('‹', 'Mês anterior', -1), h('strong', {}, maiuscula(nomeDoMes(mesVisto))), seta('›', 'Próximo mês', 1)),
      h('section', { class: 'heroi', 'aria-label': 'Resumo do mês' },
        h('div', {}, 'Falta receber no mês'),
        numero, barra,
        h('div', {}, h('span', {}, 'Previsto no mês: '), h('strong', { 'data-total': 'previsto' }, reais(previsto)))),
      h('div', { class: 'indicadores' },
        indicador('Recebido', 'recebido', recebido),
        indicador('Atrasado no total', 'atrasado', atrasado, atrasado > 0)),
      atrasados.length > 0 && [
        h('h2', {}, `Atrasados (${atrasados.length})`),
        h('ul', { class: 'lista' }, atrasados.map((s) => item(s, s.mes === mesVisto ? s.aluno.nome : `${s.aluno.nome} · ${nomeDoMes(s.mes)}`)))],
      grupos.map(([titulo, lista]) => lista.length > 0 && [h('h2', {}, titulo), h('ul', { class: 'lista' }, lista.map((s) => item(s, s.aluno.nome)))]),
      !doMes.length && h('div', { class: 'vazio' }, 'Nenhuma cobrança neste mês.'),
      semValor.length > 0 && h('details', {}, h('summary', {}, `Sem mensalidade definida (${semValor.length})`),
        h('ul', { class: 'lista' }, semValor.map((a) => h('li', {}, h('a', { class: 'item', href: `#/alunos/${a.id}/mensalidade` },
          h('span', {}, h('strong', {}, a.nome), h('span', { class: 'suave' }, 'Toque para definir'))))))),
    ].flat(Infinity).filter(Boolean));
  }
  desenhar();
  return {
    titulo: 'Pagamentos',
    conteudo: h('div', {}, conteudo, h('a', { class: 'botao secundario', href: '#/pagamentos/pix' }, 'Minha chave Pix')),
  };
}

export async function painelPagamentos(aluno) {
  const pagamentos = await listar('pagamentos');
  // Mostra até o mês que vem, para registrar quem paga adiantado.
  const meses = mesesDoAluno(aluno, pagamentos, somarMes(mesAtual(), 1)).reverse();
  return h('div', {},
    temMensalidade(aluno)
      ? h('div', { class: 'cartao' },
        h('strong', {}, `${reais(aluno.mensalidade)} por mês`),
        h('div', { class: 'suave' }, `Vence no dia ${aluno.diaVencimento}. Cobrança desde ${nomeDoMes(aluno.cobrarDesde)}${aluno.cobrarAte ? ` até ${nomeDoMes(aluno.cobrarAte)}` : ''}.`))
      : h('div', { class: 'vazio' }, 'Mensalidade não definida.'),
    (aluno.aulasPorMes || aluno.diasAula?.length > 0) && h('div', { class: 'cartao' },
      aluno.aulasPorMes && h('strong', {}, `${aluno.aulasPorMes} ${aluno.aulasPorMes === 1 ? 'aula' : 'aulas'} por mês`),
      h('div', { class: 'suave' }, textoDias(aluno) || 'Dias de aula não informados.')),
    h('a', { class: 'botao', href: `#/alunos/${aluno.id}/mensalidade` }, temPlano(aluno) ? 'Alterar aulas e mensalidade' : 'Definir aulas e mensalidade'),
    h('ul', { class: 'lista' }, meses.map((s) => item(s, maiuscula(nomeDoMes(s.mes))))));
}

export async function telaMensalidade(alunoId) {
  const aluno = await obter('alunos', alunoId);
  if (!aluno) { location.replace('#/alunos'); return; }
  const destino = `#/alunos/${alunoId}/pagamentos`;
  const dias = new Set(aluno.diasAula);
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const d = lerForm(form);
      const aulas = d.aulasPorMes === '' ? undefined : Number(d.aulasPorMes);
      if (form.elements.aulasPorMes.validity.badInput || (aulas !== undefined && (!Number.isInteger(aulas) || aulas < 1 || aulas > 62))) {
        avisar('As aulas por mês vão de 1 a 62.');
        return;
      }
      const plano = { aulasPorMes: aulas, diasAula: DIAS.map(([n]) => n).filter((n) => dias.has(n)) };
      // A mensalidade é opcional para quem nunca teve; para quem tem, não pode ficar em branco.
      if (d.mensalidade || aluno.mensalidade) {
        const mensalidade = lerValor(d.mensalidade);
        const diaVencimento = Number(d.diaVencimento);
        if (!(mensalidade > 0)) { avisar('Informe o valor da mensalidade.'); return; }
        if (!Number.isInteger(diaVencimento) || diaVencimento < 1 || diaVencimento > 31) { avisar('O dia de vencimento vai de 1 a 31.'); return; }
        if (!/^\d{4}-\d{2}$/.test(d.cobrarDesde)) { avisar('Informe o primeiro mês de cobrança.'); return; }
        if (d.cobrarAte && (!/^\d{4}-\d{2}$/.test(d.cobrarAte) || d.cobrarAte < d.cobrarDesde)) { avisar('Confira o último mês de cobrança.'); return; }
        Object.assign(plano, { mensalidade, diaVencimento, cobrarDesde: d.cobrarDesde, cobrarAte: d.cobrarAte });
      } else if (!aulas && !plano.diasAula.length) {
        avisar('Preencha as aulas ou a mensalidade.');
        return;
      }
      form.querySelector('[type=submit]').disabled = true;
      // Relê o aluno para não desfazer uma edição feita enquanto esta tela estava aberta.
      await salvar('alunos', { ...(await obter('alunos', alunoId)), ...plano });
      avisar('Dados salvos.');
      location.replace(destino);
    },
  },
    h('h2', {}, 'Aulas'),
    campo(['aulasPorMes', 'Quantas aulas por mês', 'number', { min: 1, max: 62, inputmode: 'numeric' }], aluno.aulasPorMes ?? ''),
    h('fieldset', {}, h('legend', {}, 'Dias de aula'), DIAS.map(([n, nome]) => h('label', { class: 'marcar' },
      h('input', { type: 'checkbox', checked: dias.has(n), onchange: (e) => { if (e.target.checked) dias.add(n); else dias.delete(n); } }),
      nome))),
    h('h2', {}, 'Mensalidade'),
    campo(['mensalidade', 'Valor mensal (R$)', 'text', { inputmode: 'decimal', autocomplete: 'off' }], paraCampo(aluno.mensalidade)),
    campo(['diaVencimento', 'Dia do vencimento', 'number', { min: 1, max: 31, inputmode: 'numeric' }], aluno.diaVencimento ?? 10),
    campo(['cobrarDesde', 'Primeiro mês de cobrança', 'month'], aluno.cobrarDesde ?? mesAtual()),
    campo(['cobrarAte', 'Último mês (só se o aluno parou)', 'month'], aluno.cobrarAte ?? ''),
    h('p', { class: 'suave' }, 'Um novo valor vale para os meses ainda sem pagamento, inclusive os atrasados.'),
    h('button', { type: 'submit', class: 'botao' }, 'Salvar'));
  return { titulo: `Plano: ${aluno.nome}`, voltar: destino, conteudo: form };
}

export async function telaPagamento(alunoId, mes) {
  const aluno = await obter('alunos', alunoId);
  const pagamento = await obter('pagamentos', idPagamento(alunoId, mes));
  const s = aluno && /^\d{4}-\d{2}$/.test(mes) && situacao(aluno, mes, pagamento);
  if (!s) { location.replace('#/pagamentos'); return; }
  const pix = await obter('config', 'pix');
  const destino = `#/alunos/${alunoId}/pagamentos`;

  const gravar = async (dados) => {
    await salvar('pagamentos', { ...pagamento, id: idPagamento(alunoId, mes), alunoId, mes, devido: s.devido, ...dados });
    location.replace(destino);
  };
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const d = lerForm(form);
      const valor = lerValor(d.valor);
      if (!(valor > 0)) { avisar('Informe o valor recebido.'); return; }
      if (!d.data) { avisar('Informe a data.'); return; }
      form.querySelector('[type=submit]').disabled = true;
      // Um mês isento não guarda o valor devido: volta à mensalidade atual.
      const devido = s.estado === 'isento' ? aluno.mensalidade : s.devido;
      await gravar({ valor, devido, data: d.data, forma: d.forma, observacoes: d.observacoes });
      avisar('Pagamento registrado.');
    },
  },
    campo(['valor', 'Valor recebido no total (R$)', 'text', { inputmode: 'decimal', autocomplete: 'off' }],
      paraCampo(s.estado === 'isento' ? aluno.mensalidade : pagamento?.valor ?? s.devido)),
    campo(['data', 'Data do pagamento', 'date'], pagamento?.data ?? hoje()),
    campo(['forma', 'Forma', FORMAS], FORMAS.includes(pagamento?.forma) ? pagamento.forma : 'Pix'),
    campo(['observacoes', 'Observações', 'textarea'], pagamento?.observacoes ?? ''),
    h('button', { type: 'submit', class: 'botao' }, pagamento ? 'Salvar alteração' : 'Marcar como pago'));
  // O campo de forma começa em Pix; não há opção vazia.
  form.querySelector('option[value=""]').remove();

  let cobranca;
  if (s.falta > 0) {
    const texto = mensagemCobranca(s, pix);
    const fone = telefoneWhats(aluno.contato);
    cobranca = h('div', {},
      h('h2', {}, 'Cobrar'),
      h('div', { class: 'cartao' }, h('dd', {}, texto)),
      !pix?.chave && h('a', { class: 'botao secundario', href: '#/pagamentos/pix' }, 'Cadastrar minha chave Pix'),
      h('a', { class: 'botao secundario', href: `https://wa.me/${fone}?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener' },
        fone ? 'Cobrar no WhatsApp' : 'Escolher contato no WhatsApp'));
  }

  return {
    titulo: aluno.nome,
    voltar: destino,
    conteudo: h('div', {},
      h('div', { class: `cartao ${s.atrasado ? 'alerta' : ''}` },
        h('div', { class: 'destaque' }, ROTULOS[s.estado]),
        h('div', {}, maiuscula(nomeDoMes(mes))),
        h('div', { class: 'suave' }, descricao(s))),
      form,
      cobranca,
      !pagamento && h('button', {
        type: 'button', class: 'botao secundario',
        onclick: async () => {
          if (!confirm(`Isentar ${aluno.nome} em ${nomeDoMes(mes)}?`)) return;
          await gravar({ valor: 0, devido: 0, data: hoje(), forma: 'Isento', observacoes: '' });
        },
      }, 'Isentar este mês'),
      pagamento && h('button', {
        type: 'button', class: 'botao perigo',
        onclick: async () => {
          if (!confirm('Desfazer o registro deste mês?')) return;
          await excluir('pagamentos', pagamento.id);
          avisar('Registro desfeito.');
          location.replace(destino);
        },
      }, s.estado === 'isento' ? 'Desfazer isenção' : 'Desfazer pagamento')),
  };
}

export async function telaPix() {
  const pix = await obter('config', 'pix');
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      await salvar('config', { ...pix, id: 'pix', ...lerForm(form) });
      avisar('Chave Pix salva.');
      history.back();
    },
  },
    campo(['chave', 'Chave Pix', 'text', { autocomplete: 'off', autocapitalize: 'off' }], pix?.chave ?? ''),
    campo(['nome', 'Nome de quem recebe', 'text'], pix?.nome ?? ''),
    h('p', { class: 'suave' }, 'A chave vai na mensagem de cobrança. Confira com atenção antes de salvar.'),
    h('button', { type: 'submit', class: 'botao' }, 'Salvar chave'));
  return { titulo: 'Minha chave Pix', voltar: '#/pagamentos', conteudo: form };
}

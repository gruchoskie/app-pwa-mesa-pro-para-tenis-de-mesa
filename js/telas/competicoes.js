import { h, avisar, campo, dataCurta, hoje, lerForm, semAcento } from '../ui.js';
import { listar, obter, salvar, excluir } from '../db.js';
import { fimDe, encerrada, periodo, contagem, placar, venceu, porDataDesc, retrospecto } from '../competicao.js';
import { lerRascunho, guardarRascunho, apagarRascunho } from '../rascunho.js';

const alunosOrdenados = async () => (await listar('alunos')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
const porData = (a, b) => a.data.localeCompare(b.data);
const pad = (n) => String(n).padStart(2, '0');

export const itemCompeticao = (c) => h('li', {}, h('a', { class: 'item', href: `#/competicoes/${c.id}` },
  h('span', {},
    h('strong', {}, c.nome),
    h('span', { class: 'contagem' }, contagem(c)),
    h('span', { class: 'suave' }, ` · ${periodo(c)}`))));

export const proximas = async () => (await listar('competicoes')).filter((c) => !encerrada(c)).sort(porData);

const itemJogo = (j, nomeAluno) => h('li', {}, h('a', { class: 'item', href: `#/jogos/${j.id}` },
  h('span', {},
    h('strong', {}, `${venceu(j) ? 'Vitória' : 'Derrota'} ${placar(j)} contra ${j.adversario}`),
    h('span', { class: 'suave' }, [nomeAluno, dataCurta(j.data), j.nomeCompeticao].filter(Boolean).join(' · ')))));

// Mês mostrado no calendário; lembrado enquanto o app está aberto.
let mesVisto;

function calendario(competicoes) {
  mesVisto ??= hoje().slice(0, 7);
  const caixa = h('div', { class: 'cartao calendario' });
  function desenhar() {
    const [ano, mes] = mesVisto.split('-').map(Number);
    const primeiro = new Date(ano, mes - 1, 1);
    const dias = new Date(ano, mes, 0).getDate();
    const titulo = primeiro.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const mudar = (delta) => {
      const d = new Date(ano, mes - 1 + delta, 1);
      mesVisto = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      desenhar();
    };
    const seta = (texto, rotulo, delta) => h('button', { type: 'button', class: 'mini seta', 'aria-label': rotulo, onclick: () => mudar(delta) }, texto);
    const celulas = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d) => h('span', { class: 'suave', 'aria-hidden': 'true' }, d));
    for (let i = 0; i < primeiro.getDay(); i++) celulas.push(h('span', {}));
    for (let dia = 1; dia <= dias; dia++) {
      const data = `${mesVisto}-${pad(dia)}`;
      const noDia = competicoes.filter((c) => c.data <= data && data <= fimDe(c));
      const classe = data === hoje() ? 'dia hoje' : 'dia';
      celulas.push(noDia.length
        ? h('a', { class: `${classe} marcado`, href: `#/competicoes/${noDia[0].id}`, 'aria-label': `${dia}: ${noDia.map((c) => c.nome).join(', ')}` }, String(dia))
        : h('span', { class: classe }, String(dia)));
    }
    caixa.replaceChildren(
      h('div', { class: 'mes' }, seta('‹', 'Mês anterior', -1), h('strong', {}, titulo), seta('›', 'Próximo mês', 1)),
      h('div', { class: 'grade-mes' }, celulas));
  }
  desenhar();
  return caixa;
}

export async function telaCompeticoes() {
  const todas = (await listar('competicoes')).sort(porData);
  const futuras = todas.filter((c) => !encerrada(c));
  const passadas = todas.filter(encerrada).reverse();
  return {
    titulo: 'Competições',
    voltar: '#/mais',
    conteudo: h('div', {},
      h('a', { class: 'botao', href: '#/competicoes/nova' }, '+ Nova competição'),
      calendario(todas),
      h('h2', {}, 'Próximas'),
      futuras.length ? h('ul', { class: 'lista' }, futuras.map(itemCompeticao)) : h('div', { class: 'vazio' }, 'Nenhuma competição marcada.'),
      passadas.length > 0 && [h('h2', {}, 'Encerradas'), h('ul', { class: 'lista' }, passadas.map(itemCompeticao))]),
  };
}

export async function telaFormCompeticao(id) {
  const antes = id ? await obter('competicoes', id) : undefined;
  if (id && !antes) { location.replace('#/competicoes'); return; }
  const alunos = await alunosOrdenados();
  const marcados = new Set(antes?.alunos);
  const form = h('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const dados = lerForm(form);
      if (!dados.nome || !dados.data) { avisar('Informe o nome e a data.'); return; }
      if (dados.dataFim && dados.dataFim < dados.data) { avisar('A data final é anterior à inicial.'); return; }
      form.querySelector('[type=submit]').disabled = true;
      const salvo = await salvar('competicoes', { ...antes, ...dados, alunos: [...marcados] });
      avisar('Competição salva.');
      location.replace(`#/competicoes/${salvo.id}`);
    },
  },
    campo(['nome', 'Nome da competição', 'text', { required: true, autocomplete: 'off' }], antes?.nome),
    campo(['data', 'Data', 'date', { required: true }], antes?.data),
    campo(['dataFim', 'Último dia (se durar mais de um)', 'date'], antes?.dataFim),
    campo(['local', 'Local', 'text', { autocomplete: 'off' }], antes?.local),
    campo(['observacoes', 'Observações', 'textarea'], antes?.observacoes),
    alunos.length > 0 && h('fieldset', {}, h('legend', {}, 'Quem vai jogar'), alunos.map((a) => h('label', { class: 'marcar' },
      h('input', {
        type: 'checkbox', checked: marcados.has(a.id),
        onchange: (e) => { if (e.target.checked) marcados.add(a.id); else marcados.delete(a.id); },
      }),
      a.nome))),
    h('button', { type: 'submit', class: 'botao' }, 'Salvar competição'));
  return { titulo: id ? 'Editar competição' : 'Nova competição', voltar: id ? `#/competicoes/${id}` : '#/competicoes', conteudo: form };
}

export async function telaCompeticao(id) {
  const c = await obter('competicoes', id);
  if (!c) { location.replace('#/competicoes'); return; }
  const alunos = await alunosOrdenados();
  const nomes = new Map(alunos.map((a) => [a.id, a.nome]));
  const jogos = (await listar('jogos')).filter((j) => j.competicaoId === id).sort(porDataDesc);
  const inscritos = alunos.filter((a) => c.alunos?.includes(a.id));
  return {
    titulo: c.nome,
    voltar: '#/competicoes',
    conteudo: h('div', {},
      h('div', { class: 'cartao' },
        h('div', { class: 'destaque' }, contagem(c)),
        h('div', {}, periodo(c)),
        c.local && h('div', { class: 'suave' }, c.local),
        c.observacoes && h('dd', {}, c.observacoes)),
      h('h2', {}, 'Quem vai jogar'),
      inscritos.length
        ? h('ul', { class: 'lista' }, inscritos.map((a) => h('li', {}, h('a', { class: 'item', href: `#/competicoes/${id}/jogo/${a.id}` },
          h('span', {}, h('strong', {}, a.nome), h('span', { class: 'suave' }, 'Toque para registrar um jogo'))))))
        : h('p', { class: 'suave' }, 'Nenhum aluno marcado. Toque em Editar competição.'),
      jogos.length > 0 && [h('h2', {}, 'Jogos'), h('p', {}, retrospecto(jogos)), h('ul', { class: 'lista' }, jogos.map((j) => itemJogo(j, nomes.get(j.alunoId))))],
      h('a', { class: 'botao secundario', href: `#/competicoes/${id}/editar` }, 'Editar competição'),
      h('button', {
        type: 'button', class: 'botao perigo',
        onclick: async () => {
          if (!confirm(`Excluir "${c.nome}"? Os jogos registrados continuam na ficha dos alunos.`)) return;
          await excluir('competicoes', id);
          avisar('Competição excluída.');
          location.replace('#/competicoes');
        },
      }, 'Excluir competição')),
  };
}

export async function painelJogos(alunoId) {
  const jogos = (await listar('jogos')).filter((j) => j.alunoId === alunoId).sort(porDataDesc);
  return h('div', {},
    h('a', { class: 'botao', href: `#/alunos/${alunoId}/jogo` }, '+ Registrar jogo'),
    jogos.length
      ? [h('p', {}, retrospecto(jogos)), h('ul', { class: 'lista' }, jogos.map((j) => itemJogo(j)))]
      : h('div', { class: 'vazio' }, 'Nenhum jogo registrado.'));
}

export async function telaFormJogo({ id, alunoId, competicaoId }) {
  const antes = id ? await obter('jogos', id) : undefined;
  if (id && !antes) { location.replace('#/alunos'); return; }
  const aluno = await obter('alunos', antes?.alunoId ?? alunoId);
  if (!aluno) { location.replace('#/alunos'); return; }
  const competicoes = (await listar('competicoes')).sort((a, b) => porData(b, a));
  const doAluno = (await listar('jogos')).filter((j) => j.alunoId === aluno.id && j.id !== id).sort(porDataDesc);
  const ligada = competicoes.find((c) => c.id === (antes?.competicaoId ?? competicaoId));
  const destino = competicaoId ? `#/competicoes/${competicaoId}` : `#/alunos/${aluno.id}/jogos`;

  const chave = `jogo:${id ?? `${aluno.id}:${competicaoId ?? ''}`}`;
  const base = antes?.atualizadoEm ?? '';
  const inicial = antes ?? { competicaoId: ligada?.id ?? '', data: ligada && ligada.data <= hoje() && hoje() <= fimDe(ligada) ? hoje() : ligada?.data ?? hoje() };
  const r = lerRascunho(chave, base) ?? { ...inicial };

  const ligar = (nome, rotulo, tipo, extras) => campo([nome, rotulo, tipo, extras], r[nome] ?? '');
  const comp = campo(['competicaoId', 'Competição', []], '');
  const seletor = comp.querySelector('select');
  seletor.replaceChildren(h('option', { value: '' }, 'Treino ou amistoso'), ...competicoes.map((c) => h('option', { value: c.id }, `${c.nome} (${dataCurta(c.data)})`)));
  // Competição excluída: o jogo continua mostrando o nome que tinha.
  if (r.competicaoId && !competicoes.some((c) => c.id === r.competicaoId)) {
    seletor.append(h('option', { value: r.competicaoId }, antes?.nomeCompeticao ?? 'Competição excluída'));
  }
  seletor.value = r.competicaoId ?? '';

  // Ao digitar o adversário, mostra o que já foi anotado contra ele.
  const historico = h('div', {});
  const mostrarHistorico = (nome) => {
    const alvo = semAcento(nome.trim());
    const anteriores = alvo ? doAluno.filter((j) => semAcento(j.adversario) === alvo) : [];
    historico.replaceChildren(...(anteriores.length ? [h('div', { class: 'cartao alerta' },
      h('strong', {}, `Contra ${anteriores[0].adversario}: ${retrospecto(anteriores)}`),
      anteriores[0].funcionou && h('div', {}, `Funcionou: ${anteriores[0].funcionou}`),
      anteriores[0].falhou && h('div', {}, `Falhou: ${anteriores[0].falhou}`))] : []));
  };

  const numerico = { inputmode: 'numeric', min: 0, max: 4 };
  const form = h('form', {
    oninput: () => { Object.assign(r, lerForm(form)); guardarRascunho(chave, base, r); mostrarHistorico(r.adversario ?? ''); },
    onsubmit: async (e) => {
      e.preventDefault();
      const d = lerForm(form);
      if (!d.adversario || !d.data) { avisar('Informe o adversário e a data.'); return; }
      const setsAluno = Number(d.setsAluno), setsAdversario = Number(d.setsAdversario);
      const valido = (n, texto) => texto !== '' && Number.isInteger(n) && n >= 0 && n <= 4;
      if (!valido(setsAluno, d.setsAluno) || !valido(setsAdversario, d.setsAdversario) || setsAluno === setsAdversario) {
        avisar('Confira o placar em sets: de 0 a 4, sem empate.');
        return;
      }
      form.querySelector('[type=submit]').disabled = true;
      const escolhida = competicoes.find((c) => c.id === d.competicaoId);
      await salvar('jogos', {
        ...antes, ...d, alunoId: aluno.id, setsAluno, setsAdversario,
        nomeCompeticao: escolhida?.nome ?? (d.competicaoId ? antes?.nomeCompeticao ?? '' : ''),
      });
      apagarRascunho(chave);
      avisar('Jogo registrado.');
      location.replace(destino);
    },
  },
    comp,
    ligar('data', 'Data', 'date', { required: true }),
    ligar('adversario', 'Adversário', 'text', { required: true, autocomplete: 'off', list: 'adversarios' }),
    h('datalist', { id: 'adversarios' }, [...new Set(doAluno.map((j) => j.adversario))].map((n) => h('option', { value: n }))),
    historico,
    h('div', { class: 'dupla' },
      ligar('setsAluno', `Sets de ${aluno.nome.split(' ')[0]}`, 'number', numerico),
      ligar('setsAdversario', 'Sets do adversário', 'number', numerico)),
    ligar('parciais', 'Parciais (ex.: 11-8, 9-11)', 'text', { autocomplete: 'off' }),
    ligar('funcionou', 'O que funcionou', 'textarea'),
    ligar('falhou', 'O que falhou', 'textarea'),
    h('button', { type: 'submit', class: 'botao' }, 'Salvar jogo'),
    id && h('button', {
      type: 'button', class: 'botao perigo',
      onclick: async () => {
        if (!confirm('Excluir este jogo?')) return;
        await excluir('jogos', id);
        apagarRascunho(chave);
        avisar('Jogo excluído.');
        location.replace(destino);
      },
    }, 'Excluir jogo'));
  mostrarHistorico(r.adversario ?? '');
  return { titulo: `Jogo: ${aluno.nome}`, voltar: destino, conteudo: form };
}

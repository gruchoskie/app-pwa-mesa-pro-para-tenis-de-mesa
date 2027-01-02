// Etapa 6: mensalidades e pagamentos.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const NOVA = path.join(__dirname, '..');
const ANTIGA = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-v5-'));
execSync(`git -C "${NOVA}" archive b0b79c6 | tar -x -C "${ANTIGA}"`);
let raiz = ANTIGA;
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/mesa-pro\//, '');
  if (p === '' || p === '/') p = 'index.html';
  const alvo = path.join(raiz, p);
  if (!alvo.startsWith(raiz) || !fs.existsSync(alvo)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(alvo)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
  fs.createReadStream(alvo).pipe(res);
});

(async () => {
  await new Promise((ok) => servidor.listen(0, ok));
  const url = `http://localhost:${servidor.address().port}/mesa-pro/`;
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ ...devices['Pixel 7'], locale: 'pt-BR', acceptDownloads: true });
  const p = await contexto.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const passo = (t) => console.log('ok -', t);
  const foto = async (nome) => { await p.waitForTimeout(3700); await p.screenshot({ path: `${process.env.FOTOS}/${nome}.png` }); };
  const ler = (colecao) => p.evaluate((c) => new Promise((ok) => {
    indexedDB.open('mesa-pro').onsuccess = (e) => { e.target.result.transaction(c).objectStore(c).getAll().onsuccess = (r) => ok(r.target.result); };
  }), colecao);

  await p.clock.setFixedTime(new Date('2027-03-15T15:00:00'));
  await p.goto(url + '#/alunos/novo');
  await p.evaluate(() => navigator.serviceWorker.ready);
  const cadastrar = async (nome, contato = '') => {
    await p.goto(url + '#/alunos/novo');
    await p.getByLabel('Nome').fill(nome);
    await p.getByLabel('Contato').fill(contato);
    await p.getByRole('button', { name: 'Salvar' }).click();
    await p.getByRole('tab', { name: 'Dados' }).waitFor();
    return p.url().split('/').pop();
  };
  const ana = await cadastrar('Ana Teste', '11 98888-7777');

  raiz = NOVA;
  await p.reload();
  await p.getByRole('button', { name: /Nova versão disponível/ }).click();
  await p.getByRole('tab', { name: 'Pagamentos' }).click();
  await p.getByText('Mensalidade não definida.').waitFor();
  passo('atualiza da etapa 5 (banco de dados ampliado) sem perder o aluno');
  const bia = await cadastrar('Bia Teste');

  const definir = async (id, valor, dia, desde) => {
    await p.goto(url + `#/alunos/${id}/mensalidade`);
    await p.getByLabel('Valor mensal').fill(valor);
    await p.getByLabel('Dia do vencimento').fill(dia);
    await p.getByLabel('Primeiro mês').fill(desde);
    await p.getByRole('button', { name: 'Salvar', exact: true }).click();
    await p.getByRole('link', { name: 'Alterar aulas e mensalidade' }).waitFor();
  };
  await definir(ana, '1.200,50', '10', '2027-01');
  await definir(bia, '150', '31', '2027-02');
  assert.strictEqual(await p.locator('.item').count(), 3); // fev, mar e abr
  await p.getByText('venceu 28/02/2027').waitFor(); passo('valor com milhar e vencimento no fim do mês');

  // Aulas e dias: salvam junto com a mensalidade ou sozinhos.
  await p.goto(url + `#/alunos/${ana}/mensalidade`);
  await p.getByLabel('Quantas aulas').fill('8');
  await p.getByRole('button', { name: 'Quarta' }).click();
  await p.getByRole('button', { name: 'Segunda' }).click();
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('8 aulas por mês').waitFor();
  await p.getByText('Segunda, Quarta').waitFor();
  await p.goto(url + `#/alunos/${ana}`);
  await p.getByText('Dias de treino').waitFor();
  const caio = await cadastrar('Caio Sem Mensalidade');
  await p.goto(url + `#/alunos/${caio}/mensalidade`);
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('Preencha as aulas ou a mensalidade.').waitFor();
  await p.getByLabel('Quantas aulas').fill('4');
  await p.getByRole('button', { name: 'Sábado' }).click();
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('4 aulas por mês').waitFor();
  await p.getByText('Mensalidade não definida.').waitFor();
  await p.goto(url + `#/alunos/${ana}/mensalidade`);
  assert.strictEqual(await p.getByRole('button', { name: 'Quarta' }).getAttribute('aria-pressed'), 'true');

  // No cadastro do aluno os mesmos dias aparecem e podem ser trocados.
  await p.goto(url + `#/alunos/${ana}/editar`);
  await p.getByRole('button', { name: 'Sexta' }).click();
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('Segunda, Quarta, Sexta').waitFor();
  await p.goto(url + `#/alunos/${ana}/editar`);
  await p.getByRole('button', { name: 'Sexta' }).click();
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('Segunda, Quarta', { exact: true }).waitFor();
  await p.goto(url + '#/alunos/novo');
  await p.getByLabel('Nome').fill('Duda Horário');
  await p.getByRole('button', { name: 'Segunda' }).click(); // o relógio do teste está numa segunda
  await p.getByLabel('Horário de segunda').fill('18:30');
  await p.getByRole('button', { name: 'Quinta' }).click();
  assert.strictEqual(await p.getByLabel('Horário de quinta').inputValue(), '18:30');
  await p.getByLabel('Horário de quinta').fill('07:00');
  // Imita o iPhone, em que o campo de hora é mais largo que a coluna: nada pode vazar.
  await p.setViewportSize({ width: 320, height: 700 });
  const vaza = await p.locator('.horario input').evaluateAll((campos) => campos.map((c) => {
    c.style.setProperty('padding-left', '160px');
    const passou = c.getBoundingClientRect().right > document.querySelector('main form').getBoundingClientRect().right + 1;
    c.style.removeProperty('padding-left');
    return passou;
  }));
  assert.deepStrictEqual(vaza, [false, false]);
  await p.setViewportSize(devices['Pixel 7'].viewport);
  await foto('dias');
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('Segunda 18:30, Quinta 07:00').waitFor();
  const duda = p.url().split('/').pop();
  await p.goto(url + `#/alunos/${ana}/editar`);
  await p.getByLabel('Horário de segunda').fill('09:00');
  await p.getByRole('button', { name: 'Salvar', exact: true }).click();
  await p.getByText('Segunda 09:00, Quarta').waitFor();
  await p.goto(url + '#/');
  await p.getByRole('link', { name: '18:30 · Duda Horário' }).waitFor();
  assert.deepStrictEqual(await p.locator('.heroi li').allInnerTexts(), ['09:00 · Ana Teste', '18:30 · Duda Horário']);
  await p.goto(url + `#/alunos/${duda}`);
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  passo('horário por dia, repetido ao marcar, e alunos de hoje em ordem');
  await p.goto(url + `#/alunos/${ana}/mensalidade`);
  await p.getByRole('button', { name: 'Quarta' }).waitFor();
  await foto('plano');
  passo('aulas por mês e dias da semana, com ou sem mensalidade');

  await p.goto(url + '#/pagamentos/pix');
  await p.getByLabel('Chave Pix').fill('chave@exemplo.com');
  await p.getByLabel('Nome de quem recebe').fill('Treinador');
  await p.getByRole('button', { name: 'Salvar chave' }).click();
  await p.getByText('Chave Pix salva.').waitFor();

  await p.goto(url + '#/');
  await p.getByRole('link', { name: /Atrasado.*2 alunos/ }).waitFor();
  await p.goto(url + '#/pagamentos');
  const totais = async () => {
    const valores = [];
    for (const chave of ['previsto', 'recebido', 'falta', 'atrasado']) {
      const el = p.locator(`[data-total="${chave}"]`);
      valores.push(((chave === 'falta' ? await el.getAttribute('aria-label') : await el.innerText())).replace(/\s/g, ' '));
    }
    return valores;
  };
  await p.getByText('Março de 2027').waitFor();
  assert.deepStrictEqual(await totais(), ['R$ 1.350,50', 'R$ 0,00', 'R$ 1.350,50', 'R$ 3.751,50']);
  await p.getByRole('heading', { name: 'Atrasados (4)' }).waitFor(); passo('totais do mês e atrasados antigos');

  await p.goto(url + `#/pagamentos/${ana}/2027-03`);
  const href = await p.getByRole('link', { name: 'Cobrar no WhatsApp' }).getAttribute('href');
  assert(href.startsWith('https://wa.me/5511988887777?text='));
  const msg = decodeURIComponent(href.split('text=')[1]);
  for (const t of ['março de 2027', 'Ana Teste', '1.200,50', 'Venceu em 10/03/2027', 'chave@exemplo.com (Treinador)']) assert(msg.includes(t), t);
  passo('mensagem de cobrança com Pix');

  await p.getByLabel('Valor recebido').fill('500');
  await p.getByRole('button', { name: 'Marcar como pago' }).click();
  await p.getByText('Pago em parte').waitFor();
  await p.goto(url + `#/pagamentos/${ana}/2027-03`);
  await p.getByLabel('Valor recebido').fill('1.200,50');
  await p.getByLabel('Forma').selectOption('Dinheiro');
  await p.getByRole('button', { name: 'Salvar alteração' }).click();
  await p.getByText(/Pago R\$\s1\.200,50 em 15\/03\/2027 \(Dinheiro\)/).waitFor(); passo('pagamento parcial e depois completo');
  assert.strictEqual((await ler('pagamentos')).length, 1);

  await p.goto(url + `#/pagamentos/${bia}/2027-02`);
  await p.getByRole('button', { name: 'Isentar este mês' }).click();
  await p.getByText('Isento neste mês').waitFor(); passo('isenção');

  // Mudar o valor não altera o que já foi quitado.
  await definir(ana, '1300', '10', '2027-01');
  await p.getByText(/Pago R\$\s1\.200,50 em/).waitFor(); passo('novo valor preserva o que já foi pago');

  await p.goto(url + '#/pagamentos');
  await p.getByText('Previsto no mês:').waitFor();
  assert.deepStrictEqual(await totais(), ['R$ 1.350,50', 'R$ 1.200,50', 'R$ 150,00', 'R$ 2.600,00']);
  await foto('pagamentos');
  await p.goto(url + `#/alunos/${ana}/pagamentos`);
  await p.getByRole('link', { name: 'Alterar aulas e mensalidade' }).waitFor();
  await foto('ficha-pagamentos');
  await p.goto(url + `#/pagamentos/${ana}/2027-02`);
  await foto('cobranca');

  await p.goto(url + '#/backup');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar backup' }).click()]);
  const copia = path.join(os.tmpdir(), 'b6.json');
  await dl.saveAs(copia);
  const dados = JSON.parse(fs.readFileSync(copia));
  assert(dados.formato === 3 && dados.dados.pagamentos.length === 2 && dados.dados.config[0].chave === 'chave@exemplo.com');
  await p.goto(url + `#/pagamentos/${ana}/2027-03`);
  await p.getByRole('button', { name: 'Desfazer pagamento' }).click();
  await p.getByRole('link', { name: 'Alterar aulas e mensalidade' }).waitFor();
  assert.strictEqual((await ler('pagamentos')).length, 1);
  await p.goto(url + '#/backup');
  await p.locator('input[type=file]').setInputFiles(copia);
  await p.getByText('Backup importado.').waitFor();
  assert.strictEqual((await ler('pagamentos')).length, 2); passo('desfazer e restaurar pelo backup');

  await contexto.setOffline(true);
  await p.goto(url + '#/pagamentos');
  await p.reload();
  await p.getByText('Março de 2027').waitFor(); passo('pagamentos offline');
  await contexto.setOffline(false);

  await p.setViewportSize({ width: 320, height: 640 });
  for (const rota of ['pagamentos', 'pagamentos/pix', `alunos/${ana}/pagamentos`, `alunos/${ana}/mensalidade`, `pagamentos/${ana}/2027-03`]) {
    await p.goto(url + '#/' + rota);
    await p.waitForTimeout(200);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rolagem lateral em ' + rota);
  }
  passo('cabe em tela de 320 px');

  await p.goto(url + `#/alunos/${ana}`);
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  assert((await ler('pagamentos')).every((x) => x.alunoId === bia)); passo('excluir aluno remove os pagamentos dele');

  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

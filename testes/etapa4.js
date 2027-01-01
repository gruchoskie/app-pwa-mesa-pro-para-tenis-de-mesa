// Etapa 4: pós-treino, avaliações, gráficos e relatório.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const NOVA = path.join(__dirname, '..');
const ANTIGA = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-v3-'));
execSync(`git -C "${NOVA}" archive ab412a5 | tar -x -C "${ANTIGA}"`);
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

  // Dados criados na versão anterior.
  await p.goto(url + '#/alunos/novo');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.getByLabel('Nome').fill('Ana Teste');
  await p.getByLabel('Nível').selectOption('Intermediário');
  await p.getByLabel('Objetivo').fill('Disputar o regional com saque e terceira bola mais fortes.');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('tab', { name: 'Dados' }).waitFor();
  const aluno = p.url().split('/').pop();
  await p.goto(url + `#/treinos/novo/${aluno}`);
  await p.getByLabel('Nome do treino').fill('Base');
  for (const [bloco, busca] of [['Mesa', 'forehand na diagonal'], ['Físico', 'Agachamento']]) {
    await p.getByRole('button', { name: `+ Adicionar em ${bloco}` }).click();
    await p.getByLabel('Buscar no seletor').fill(busca);
    await p.locator('dialog .item').first().click();
  }
  await p.getByRole('region', { name: 'Mesa' }).getByLabel('Quantidade').fill('40');
  await p.getByLabel('Carga').fill('10 kg');
  await p.getByRole('button', { name: 'Salvar treino' }).click();
  await p.getByRole('heading', { name: 'Base' }).waitFor();
  const treino = p.url().split('/').pop();

  raiz = NOVA;
  await p.reload();
  await p.getByRole('button', { name: /Nova versão disponível/ }).click();
  await p.getByRole('link', { name: 'Registrar treino feito' }).waitFor();
  passo('atualiza da etapa 3 mantendo o treino');

  const registrar = async (data, acertos, carga, obs) => {
    await p.goto(url + `#/treinos/${treino}/registrar`);
    await p.getByLabel('Data').fill(data);
    assert.strictEqual(await p.getByLabel('De quantas').inputValue(), '40');
    await p.getByLabel('Acertos').fill(acertos);
    await p.getByLabel('Carga usada').fill(carga);
    await p.getByLabel('Observações').fill(obs);
    await p.getByRole('button', { name: 'Salvar registro' }).click();
    await p.getByRole('link', { name: 'Registrar treino feito' }).waitFor();
  };
  await p.goto(url + `#/treinos/${treino}/registrar`);
  await p.getByLabel('Acertos').fill('50');
  await p.getByRole('button', { name: 'Salvar registro' }).click();
  await p.getByText('Há mais acertos que tentativas').waitFor();
  await p.goto(url + '#/');
  await p.goto(url + `#/treinos/${treino}/registrar`);
  assert.strictEqual(await p.getByLabel('Acertos').inputValue(), '50'); passo('validação e rascunho do pós-treino');
  await registrar('2026-11-10', '24', '10', 'Perdeu a base no fim.');
  await registrar('2026-12-20', '33', '12,5', 'Bem melhor na diagonal.');
  let regs = await ler('registros');
  assert.strictEqual(regs.length, 2);
  assert(regs.some((r) => r.itens.some((i) => i.carga === 12.5))); passo('dois treinos registrados, com vírgula decimal');

  const avaliar = async (data, notas, peso, t) => {
    await p.goto(url + `#/alunos/${aluno}/avaliacao`);
    await p.getByLabel('Data').fill(data);
    const nomes = ['Forehand', 'Backhand', 'Saque', 'Recepção', 'Footwork'];
    for (const [i, n] of notas.entries()) await p.getByRole('button', { name: `${nomes[i]}: nota ${n}` }).click();
    await p.getByLabel('Peso').fill(peso);
    await p.getByLabel('Cintura').fill('70');
    await p.getByLabel('Corrida em T').fill(t);
    await p.getByRole('button', { name: 'Salvar avaliação' }).click();
    await p.getByRole('link', { name: '+ Nova avaliação' }).waitFor();
  };
  await p.goto(url + `#/alunos/${aluno}/avaliacao`);
  await p.getByRole('button', { name: 'Salvar avaliação' }).click();
  await p.getByText('Preencha pelo menos um item.').waitFor();
  await p.getByLabel('Peso').fill('abc');
  await p.getByRole('button', { name: 'Salvar avaliação' }).click();
  await p.getByText('Confira o número em "Peso".').waitFor();
  await avaliar('2026-10-05', [2, 2, 3, 2, 2], '62,4', '11,8');
  await avaliar('2026-12-28', [4, 3, 4, 3, 2], '60,9', '10,9'); passo('avaliações técnica e física');

  assert.strictEqual(await p.locator('svg.grafico').count(), 5 + 3 + 1 + 1);
  assert(await p.getByText('▼ 0,9 desde a primeira (melhorou)').isVisible());
  assert(await p.getByText('83%').first().isVisible());
  const g = p.locator('svg.grafico').first();
  await g.scrollIntoViewIfNeeded();
  const c = await g.boundingBox();
  await p.touchscreen.tap(c.x + c.width * 0.15, c.y + c.height / 2);
  await p.getByText('05/10/2026: 2', { exact: true }).waitFor(); passo('gráficos, tendência e toque no ponto');
  await foto('graficos');

  await p.getByRole('link', { name: 'Relatório de uma página' }).click();
  await p.waitForFunction(() => document.querySelector('.folha')?.naturalHeight === 1754);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar imagem' }).click()]);
  await dl.saveAs(`${process.env.FOTOS}/relatorio.png`);
  const pdf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
  assert.strictEqual((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1); passo('relatório em imagem e PDF de uma página');

  await contexto.setOffline(true);
  await p.reload();
  await p.waitForFunction(() => document.querySelector('.folha')?.naturalHeight === 1754);
  passo('relatório offline');
  await contexto.setOffline(false);

  await p.goto(url + `#/registros/${regs[0].id}`);
  await p.getByRole('button', { name: 'Excluir' }).click();
  await p.getByRole('link', { name: '+ Nova avaliação' }).waitFor();
  assert.strictEqual((await ler('registros')).length, 1); passo('excluir registro');

  await p.getByRole('tab', { name: 'Dados' }).click();
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  assert.strictEqual((await ler('registros')).length + (await ler('avaliacoes')).length + (await ler('treinos')).length, 0);
  passo('excluir aluno remove também avaliações e registros');

  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

// Etapa 5: competições, contagem regressiva, jogos e acabamento.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const NOVA = path.join(__dirname, '..');
const ANTIGA = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-v4-'));
execSync(`git -C "${NOVA}" archive 4777779 | tar -x -C "${ANTIGA}"`);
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

  // A data de hoje é fixada para a contagem regressiva ser previsível.
  await p.clock.setFixedTime(new Date('2027-03-10T15:00:00'));
  await p.goto(url + '#/alunos/novo');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.getByLabel('Nome').fill('Ana Teste');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('tab', { name: 'Dados' }).waitFor();
  const aluno = p.url().split('/').pop();

  raiz = NOVA;
  await p.reload();
  await p.getByRole('button', { name: /Nova versão disponível/ }).click();
  await p.getByRole('link', { name: 'Mais' }).click();
  await p.getByRole('link', { name: 'Competições' }).click();
  await p.getByText('Nenhuma competição marcada.').waitFor(); passo('atualiza da etapa 4');

  const competicao = async (nome, data, fim = '') => {
    await p.goto(url + '#/competicoes/nova');
    await p.getByLabel('Nome da competição').fill(nome);
    await p.getByLabel('Data', { exact: true }).fill(data);
    await p.getByLabel('Último dia').fill(fim);
    await p.getByLabel('Ana Teste').check();
    await p.getByRole('button', { name: 'Salvar competição' }).click();
    await p.getByRole('button', { name: 'Excluir competição' }).waitFor();
    return p.url().split('/').pop();
  };
  const regional = await competicao('Regional', '2027-03-22');
  await p.getByText('Faltam 12 dias').waitFor();
  await competicao('Copa da cidade', '2027-03-10', '2027-03-11');
  await p.getByText('É hoje!').waitFor();
  await competicao('Torneio de verão', '2027-02-06');
  await p.getByText('Encerrada').waitFor(); passo('contagem regressiva');

  await p.goto(url + '#/competicoes');
  assert.strictEqual(await p.locator('.dia.marcado').count(), 3);
  await foto('competicoes');
  await p.getByRole('button', { name: 'Mês anterior' }).click();
  assert.strictEqual(await p.locator('.dia.marcado').count(), 1);
  await p.getByRole('button', { name: 'Próximo mês' }).click(); passo('calendário');
  await p.goto(url + '#/');
  assert.deepStrictEqual(await p.locator('.item strong').allInnerTexts(), ['Copa da cidade', 'Regional']); passo('próximas no início');

  const jogar = async (adv, meus, dele) => {
    await p.goto(url + `#/competicoes/${regional}/jogo/${aluno}`);
    await p.getByLabel('Adversário', { exact: true }).fill(adv);
    await p.getByLabel('Sets de Ana').fill(meus);
    await p.getByLabel('Sets do adversário').fill(dele);
    await p.getByLabel('O que funcionou').fill('Saque curto');
    await p.getByLabel('O que falhou').fill('Recepção no cotovelo');
    await p.getByRole('button', { name: 'Salvar jogo' }).click();
  };
  await jogar('Marina Souza', '2', '2');
  await p.getByText('sem empate').waitFor();
  await p.getByRole('button', { name: 'Salvar jogo' }).waitFor();
  await p.goto(url + '#/');
  await p.goto(url + `#/competicoes/${regional}/jogo/${aluno}`);
  assert.strictEqual(await p.getByLabel('Adversário', { exact: true }).inputValue(), 'Marina Souza'); passo('placar validado e rascunho');
  await jogar('Marina Souza', '3', '1');
  await p.getByText('Vitória 3 x 1 contra Marina Souza').waitFor();
  await jogar('Bia Rocha', '1', '3');
  await p.getByText('1 vitória e 1 derrota').waitFor(); passo('jogos registrados');
  await foto('competicao');

  await p.goto(url + `#/alunos/${aluno}/jogo`);
  await p.getByLabel('Adversário', { exact: true }).fill('marina souza');
  await p.getByText('Contra Marina Souza: 1 vitória e 0 derrotas').waitFor();
  await foto('jogo'); passo('mostra o histórico contra o adversário');

  await p.goto(url + `#/competicoes/${regional}`);
  await p.getByRole('button', { name: 'Excluir competição' }).click();
  await p.getByRole('link', { name: '+ Nova competição' }).waitFor();
  await p.goto(url + `#/alunos/${aluno}/jogos`);
  await p.getByRole('link', { name: '+ Registrar jogo' }).waitFor();
  assert.strictEqual(await p.getByText('Regional').count(), 2); passo('excluir competição mantém os jogos');
  await p.getByRole('link', { name: /Vitória 3 x 1/ }).click();
  await p.getByLabel('Parciais').fill('11-8, 9-11, 11-6, 11-9');
  await p.getByRole('button', { name: 'Salvar jogo' }).click();
  await p.getByRole('link', { name: '+ Registrar jogo' }).waitFor();
  assert((await ler('jogos')).some((j) => j.parciais && j.nomeCompeticao === 'Regional')); passo('editar jogo');

  await p.goto(url + `#/alunos/${aluno}/relatorio`);
  await p.waitForFunction(() => document.querySelector('.folha')?.naturalHeight === 1754);

  await contexto.setOffline(true);
  await p.goto(url + '#/competicoes');
  await p.reload();
  await p.getByText('Copa da cidade').waitFor(); passo('competições offline');
  await contexto.setOffline(false);

  await p.goto(url + `#/alunos/${aluno}`);
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  assert.strictEqual((await ler('jogos')).length, 0);
  assert((await ler('competicoes')).every((c) => !c.alunos.length)); passo('excluir aluno remove jogos e inscrições');

  // Todas as telas principais sem rolagem lateral em um celular estreito.
  await p.setViewportSize({ width: 320, height: 640 });
  for (const rota of ['', 'alunos', 'alunos/novo', 'treinos', 'exercicios', 'competicoes', 'competicoes/nova', 'mais', 'backup']) {
    await p.goto(url + '#/' + rota);
    await p.waitForTimeout(200);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rolagem lateral em ' + rota);
  }
  passo('cabe em tela de 320 px');

  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

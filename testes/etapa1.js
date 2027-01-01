// Teste da etapa 1 em um celular simulado: node testes/etapa1.js
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json' };
const servidor = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/mesa-pro\//, '');
  if (p === '' || p === '/') p = 'index.html';
  const alvo = path.join(RAIZ, p);
  if (!alvo.startsWith(RAIZ) || !fs.existsSync(alvo)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TIPOS[path.extname(alvo)] || 'application/octet-stream' });
  fs.createReadStream(alvo).pipe(res);
});

(async () => {
  await new Promise((ok) => servidor.listen(0, ok));
  // Subpasta, como no GitHub Pages.
  const url = `http://localhost:${servidor.address().port}/mesa-pro/`;
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ ...devices['Pixel 7'], locale: 'pt-BR', acceptDownloads: true });
  const p = await contexto.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  let aceitar = true;
  p.on('dialog', (d) => (aceitar ? d.accept() : d.dismiss()));
  const passo = (t) => console.log('ok -', t);

  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.getByRole('link', { name: '+ Novo aluno' }).click();
  await p.getByRole('button', { name: 'Salvar' }).click();
  assert(p.url().endsWith('#/alunos/novo')); passo('nome é obrigatório');

  const preencher = async (nome) => {
    await p.getByLabel('Nome').fill(nome);
    await p.getByLabel('Idade').fill('14');
    await p.getByLabel('Contato').fill('11 90000-0000');
    await p.getByLabel('Nível').selectOption('Intermediário');
    await p.getByLabel('Objetivo').fill('Melhorar a recepção');
    await p.getByLabel('Mão dominante').selectOption('Canhoto');
    await p.getByLabel('Empunhadura').selectOption('Caneta');
    await p.getByLabel('Estilo de jogo').selectOption('Ofensivo');
    await p.getByLabel('Madeira').fill('Madeira X');
    await p.getByLabel('Borracha do forehand').fill('Borracha A');
    await p.getByLabel('Borracha do backhand').fill('Borracha B');
    await p.getByLabel('Restrições físicas').fill('Ombro direito sensível');
    await p.getByRole('button', { name: 'Salvar' }).dblclick();
    await p.getByRole('tab', { name: 'Dados' }).waitFor();
  };
  await preencher('João <img src=x onerror=alert(1)>');
  assert(await p.getByText('Atenção às restrições').isVisible());
  assert.strictEqual(await p.locator('main img').count(), 0);
  passo('cadastro completo; texto digitado não vira código');
  const ficha = await p.locator('dl').innerText();
  for (const t of ['14', 'Intermediário', 'Canhoto', 'Caneta', 'Ofensivo', 'Madeira X', 'Borracha A', 'Borracha B', 'Melhorar a recepção']) assert(ficha.includes(t), t);
  assert(!ficha.includes('[object'));
  await p.waitForTimeout(3700); // espera o aviso sumir antes da foto
  await p.screenshot({ path: process.env.FOTOS + '/ficha.png' });

  await p.getByRole('link', { name: 'Editar dados' }).click();
  assert.strictEqual(await p.getByLabel('Nível').inputValue(), 'Intermediário');
  await p.getByLabel('Nome').fill('João Álvares');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('tab', { name: 'Dados' }).waitFor(); passo('edição');

  await p.goto(url + '#/alunos/novo');
  await preencher('Beatriz Lima');
  await p.getByRole('link', { name: 'Alunos' }).click();
  await p.locator('.item').first().waitFor();
  assert.strictEqual(await p.locator('.item').count(), 2);
  await p.getByLabel('Buscar aluno').fill('joao alv');
  assert.strictEqual(await p.locator('.item').count(), 1); passo('lista e busca sem acento; toque duplo não duplica');
  await p.getByLabel('Buscar aluno').fill('');
  await p.screenshot({ path: process.env.FOTOS + '/lista.png' });

  await contexto.setOffline(true);
  await p.reload();
  await p.locator('.item').first().waitFor();
  assert.strictEqual(await p.locator('.item').count(), 2); passo('abre offline com os dados');
  await contexto.setOffline(false);

  await p.goto(url + '#/backup');
  const [download] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar backup' }).click()]);
  const copia = path.join(os.tmpdir(), download.suggestedFilename());
  await download.saveAs(copia);
  assert.strictEqual(JSON.parse(fs.readFileSync(copia)).dados.alunos.length, 2); passo('exporta backup');

  await p.goto(url + '#/alunos');
  await p.getByRole('link', { name: /Beatriz/ }).click();
  aceitar = false;
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  assert(await p.getByRole('tab', { name: 'Dados' }).isVisible());
  aceitar = true;
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  assert.strictEqual(await p.locator('.item').count(), 1); passo('excluir pede confirmação');

  await p.goto(url + '#/backup');
  const importar = async (arquivo, aviso) => {
    await p.locator('input[type=file]').setInputFiles(arquivo);
    await p.getByText(aviso).last().waitFor();
  };
  const ruim = path.join(os.tmpdir(), 'ruim.json');
  fs.writeFileSync(ruim, '{"app":"outro"}');
  await importar(ruim, 'Este arquivo não é um backup do Mesa Pro.');
  fs.writeFileSync(ruim, '{"app":"mesa-pro","formato":1,"dados":{"alunos":[{"id":"1"}]}}');
  await importar(ruim, 'O backup está incompleto ou danificado.');
  await importar(copia, 'Backup importado.');
  await p.goto(url + '#/alunos');
  await p.locator('.item').first().waitFor();
  assert.strictEqual(await p.locator('.item').count(), 2); passo('importa backup e recusa arquivo inválido');

  await p.goto(url + '#/');
  await p.getByText('2 alunos cadastrados').waitFor();
  await p.waitForTimeout(3700);
  await p.screenshot({ path: process.env.FOTOS + '/inicio.png' });

  const cdp = await contexto.newCDPSession(p);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  console.log('erros de instalação:', JSON.stringify(installabilityErrors));
  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

// Etapa 2: atualização a partir da versão publicada na etapa 1 e biblioteca de exercícios.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const NOVA = path.join(__dirname, '..');
const ANTIGA = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-v1-'));
execSync(`git -C "${NOVA}" archive d47d3a6 | tar -x -C "${ANTIGA}"`);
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
  const contexto = await navegador.newContext({ ...devices['Pixel 7'], locale: 'pt-BR' });
  const p = await contexto.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const passo = (t) => console.log('ok -', t);
  const contar = async (n) => {
    await p.getByText(n === 1 ? '1 exercício' : `${n} exercícios`, { exact: true }).waitFor();
    assert.strictEqual(await p.locator('.item').count(), n);
  };

  await p.goto(url + '#/alunos/novo');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.getByLabel('Nome').fill('Aluno Antigo');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('tab', { name: 'Dados' }).waitFor();

  raiz = NOVA;
  await p.reload();
  await p.getByRole('button', { name: /Nova versão disponível/ }).click();
  await p.getByRole('link', { name: 'Mais' }).click();
  await p.getByRole('link', { name: 'Biblioteca de exercícios' }).click();
  await contar(42);
  await p.goto(url + '#/alunos');
  await p.getByRole('link', { name: /Aluno Antigo/ }).waitFor();
  passo('atualiza da etapa 1 sem perder alunos e traz 42 exemplos');

  await p.goto(url + '#/exercicios');
  await contar(42);
  await p.screenshot({ path: process.env.FOTOS + '/biblioteca.png' });
  await p.getByRole('button', { name: 'Mesa', exact: true }).click();
  await contar(24);
  await p.getByLabel('Categoria').selectOption('Saque');
  await contar(4);
  await p.getByRole('button', { name: 'Físico', exact: true }).click();
  await contar(18);
  await p.getByLabel('Buscar exercício').fill('prancha');
  await contar(2); passo('filtros e busca');
  await p.getByLabel('Buscar exercício').fill('');

  await p.getByRole('link', { name: '+ Novo exercício' }).click();
  await p.getByLabel('Nome').fill('Meu exercício');
  await p.getByLabel('Tipo').selectOption('Mesa');
  await p.getByLabel('Categoria').selectOption('Saque');
  await p.getByLabel('Nível').selectOption('Avançado');
  await p.getByLabel('Meta').fill('20 bolas seguidas');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('link', { name: 'Editar exercício' }).click();
  assert.strictEqual(await p.getByLabel('Categoria').inputValue(), 'Saque');
  await p.getByLabel('Nome').fill('Meu saque');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('link', { name: 'Editar exercício' }).waitFor();
  await p.getByText('20 bolas seguidas', { exact: true }).waitFor(); passo('criar e editar');

  await p.goto(url + '#/exercicios/ex-sq-1/editar');
  await p.getByLabel('Nome').fill('Saque curto (meu jeito)');
  await p.getByRole('button', { name: 'Salvar' }).click();
  await p.getByRole('link', { name: 'Editar exercício' }).waitFor();
  await p.goto(url + '#/exercicios/ex-fh-1');
  await p.getByRole('button', { name: 'Excluir exercício' }).click();
  await p.getByRole('link', { name: '+ Novo exercício' }).waitFor();
  await p.reload();
  await p.getByRole('button', { name: 'Todos' }).click();
  await contar(42); // 42 - 1 excluído + 1 criado
  assert.strictEqual(await p.getByText('Contra-ataque de forehand na diagonal').count(), 0);
  passo('excluir: exemplo apagado não volta sozinho');
  await p.getByRole('button', { name: 'Restaurar exemplos apagados' }).click();
  await contar(43);
  assert.strictEqual(await p.getByText('Saque curto (meu jeito)').count(), 1);
  passo('restaurar exemplos preserva os editados');

  const importar = async (dados, formato) => {
    const arq = path.join(os.tmpdir(), 'b.json');
    fs.writeFileSync(arq, JSON.stringify({ app: 'mesa-pro', formato, exportadoEm: new Date().toISOString(), dados }));
    await p.goto(url + '#/backup');
    await p.locator('input[type=file]').setInputFiles(arq);
    await p.getByText('Backup importado.').last().waitFor();
    await p.goto(url + '#/exercicios');
  };
  await importar({ alunos: [], exercicios: [] }, 1);
  await contar(42); passo('backup da etapa 1 mantém os exemplos');
  await importar({ alunos: [], exercicios: [] }, 2);
  await contar(0); passo('backup atual respeita biblioteca vazia');

  await p.getByRole('button', { name: 'Restaurar exemplos apagados' }).click();
  await contar(42);
  await contexto.setOffline(true);
  await p.reload();
  await contar(42);
  await p.goto(url + '#/exercicios/ex-om-1');
  await p.getByText('manguito').waitFor(); passo('biblioteca funciona offline');
  await p.waitForTimeout(3700);
  await p.screenshot({ path: process.env.FOTOS + '/exercicio.png' });

  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

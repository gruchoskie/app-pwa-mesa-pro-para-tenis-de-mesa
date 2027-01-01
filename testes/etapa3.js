// Etapa 3: montagem de treino, desenho da mesa, cópias e compartilhamento.
const { chromium, devices } = require('playwright');
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execSync } = require('child_process');

const NOVA = path.join(__dirname, '..');
const ANTIGA = fs.mkdtempSync(path.join(os.tmpdir(), 'mesa-v2-'));
execSync(`git -C "${NOVA}" archive 44771df | tar -x -C "${ANTIGA}"`);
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
  // Simula o menu de compartilhar do celular e guarda o que foi enviado.
  await contexto.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (d) => { window.enviado = { nome: d.files[0].name, tipo: d.files[0].type, tam: d.files[0].size }; };
  });
  const p = await contexto.newPage();
  const erros = [];
  p.on('pageerror', (e) => erros.push(e.message));
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  p.on('dialog', (d) => d.accept());
  const passo = (t) => console.log('ok -', t);
  const foto = async (nome) => { await p.waitForTimeout(3700); await p.screenshot({ path: `${process.env.FOTOS}/${nome}.png` }); };
  const aluno = async (nome, mao, contato, restricoes = '') => {
    await p.goto(url + '#/alunos/novo');
    await p.getByLabel('Nome').fill(nome);
    await p.getByLabel('Mão dominante').selectOption(mao);
    await p.getByLabel('Contato').fill(contato);
    await p.getByLabel('Restrições').fill(restricoes);
    await p.getByRole('button', { name: 'Salvar' }).click();
    await p.getByRole('tab', { name: 'Dados' }).waitFor();
    return p.url().split('/').pop();
  };

  await p.goto(url);
  await p.evaluate(() => navigator.serviceWorker.ready);
  const ana = await aluno('Ana Destra', 'Destro', '(11) 98888-7777', 'Joelho esquerdo');
  await aluno('Caio Canhoto', 'Canhoto', 'caio@exemplo.com');

  raiz = NOVA;
  await p.reload();
  await p.getByRole('button', { name: /Nova versão disponível/ }).click();
  await p.getByRole('link', { name: 'Treinos' }).click();
  await p.getByText('Nenhum treino montado ainda.').waitFor();
  passo('atualiza da etapa 2');

  await p.goto(url + `#/treinos/novo/${ana}`);
  await p.getByText('Joelho esquerdo').waitFor();
  await p.getByRole('button', { name: 'Salvar treino' }).click();
  await p.getByText('Adicione pelo menos uma atividade.').waitFor();
  await p.getByLabel('Nome do treino').fill('Terça forehand');

  const adicionar = async (bloco, busca) => {
    await p.getByRole('button', { name: `+ Adicionar em ${bloco}` }).click();
    if (!busca) return p.getByRole('button', { name: 'Atividade livre' }).click();
    await p.getByLabel('Buscar no seletor').fill(busca);
    await p.locator('dialog .item').first().click();
  };
  await adicionar('Aquecimento');
  const secao = (nome) => p.getByRole('region', { name: nome });
  await secao('Aquecimento').getByLabel('Nome da atividade').fill('Corrida leve');
  await secao('Aquecimento').getByLabel('Duração').fill('8');
  await adicionar('Mesa', 'forehand na diagonal');
  await adicionar('Mesa', 'Falkenberg');
  assert.strictEqual(await secao('Mesa').getByLabel('Meta').first().inputValue(), '20 bolas seguidas');
  await secao('Mesa').getByLabel('Quantidade').first().fill('100');
  await adicionar('Físico', 'Agachamento');
  assert.strictEqual(await secao('Físico').getByLabel('Séries').inputValue(), '3');
  assert.strictEqual(await secao('Físico').getByLabel('Repetições').inputValue(), '12');
  await secao('Físico').getByLabel('Carga').fill('10 kg');
  await secao('Físico').getByLabel('Descanso').fill('60');
  await adicionar('Volta à calma');
  await secao('Volta à calma').getByLabel('Nome da atividade').fill('Alongamento');
  passo('quatro blocos, com valores vindos da biblioteca');

  // Editor: a terceira atividade de mesa é livre e desenhada com toques.
  await adicionar('Mesa');
  const livre = secao('Mesa').locator('.item-treino').last();
  await livre.getByLabel('Nome da atividade').fill('Meu drill');
  await livre.getByText('Desenho da mesa').click();
  await livre.locator('[data-zona="a0l"]').click();
  await livre.locator('[data-zona="a1c"]').click(); // mesmo lado: só troca a origem
  await livre.locator('[data-zona="t2c"]').click();
  await livre.locator('[data-zona="t0l"]').click();
  await livre.locator('[data-zona="a2l"]').click();
  await livre.getByRole('img', { name: 'Mesa com 2 trajetória(s)' }).waitFor().catch(async () => assert.fail('trajetórias não apareceram'));
  await livre.getByRole('button', { name: 'Desfazer bola' }).click();
  await livre.getByText('Toque de onde sai a bola 2.').waitFor();
  await livre.getByRole('button', { name: 'Subir atividade 3' }).click();
  passo('editor da mesa, desfazer e reordenar');
  await livre.scrollIntoViewIfNeeded();
  await secao('Mesa').locator('.item-treino').nth(1).evaluate((el) => el.scrollIntoView());
  await foto('editor');

  await p.goto(url + '#/alunos');
  await p.goto(url + `#/treinos/novo/${ana}`);
  await p.getByText('Rascunho recuperado').waitFor();
  assert.strictEqual(await p.getByLabel('Nome do treino').inputValue(), 'Terça forehand');
  assert.strictEqual(await p.locator('.item-treino').count(), 6); passo('rascunho sobrevive à saída da tela');

  await p.getByRole('button', { name: 'Salvar treino' }).click();
  await p.getByRole('button', { name: 'Compartilhar imagem' }).waitFor();
  const treinoAna = p.url().split('/').pop();
  assert.strictEqual(await p.locator('.mesa svg').count(), 3); passo('treino salvo, um desenho por drill de mesa');
  await foto('treino');

  await p.getByRole('button', { name: 'Compartilhar imagem' }).click();
  const enviado = await p.evaluate(() => window.enviado);
  assert(enviado.tipo === 'image/png' && enviado.tam > 30000, JSON.stringify(enviado));
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Baixar imagem' }).click()]);
  await dl.saveAs(`${process.env.FOTOS}/compartilhada.png`); passo('imagem gerada e compartilhada');

  const href = await p.getByRole('link', { name: 'Texto no WhatsApp de Ana Destra' }).getAttribute('href');
  assert(href.startsWith('https://wa.me/5511988887777?text='));
  const texto = decodeURIComponent(href.split('text=')[1]);
  for (const t of ['Terça forehand', 'Corrida leve', '8 min', '100 bolas', '3 séries · 12 rep. · carga 10 kg · descanso 60 s', 'Alongamento']) assert(texto.includes(t), t);
  assert(!texto.includes('Joelho')); passo('texto do WhatsApp, sem dados de saúde');

  const lerTreinos = () => p.evaluate(() => new Promise((ok) => {
    indexedDB.open('mesa-pro').onsuccess = (e) => { e.target.result.transaction('treinos').objectStore('treinos').getAll().onsuccess = (r) => ok(r.target.result); };
  }));

  await p.getByRole('button', { name: 'Duplicar' }).click();
  await p.getByRole('heading', { name: 'Terça forehand (cópia)' }).waitFor();
  assert.strictEqual((await lerTreinos()).length, 2); passo('duplicar');

  await p.goto(url + `#/treinos/${treinoAna}/copiar`);
  await p.getByRole('button', { name: /Caio Canhoto/ }).click();
  await p.getByRole('button', { name: 'Compartilhar imagem' }).waitFor();
  const todos = await lerTreinos();
  const deAna = todos.find((t) => t.id === treinoAna);
  const deCaio = todos.find((t) => t.alunoId !== ana);
  const diag = (t) => t.blocos.mesa.find((i) => i.exercicioId === 'ex-fh-1').jogadas[0];
  assert.deepStrictEqual(diag(deAna), { de: 't0l', para: 'a2l' });
  assert.deepStrictEqual(diag(deCaio), { de: 't2l', para: 'a0l' });
  assert.strictEqual(await p.getByText('Joelho esquerdo').count(), 0);
  assert.strictEqual(await p.getByRole('link', { name: /Texto no WhatsApp de/ }).count(), 0);
  passo('copiar para canhoto espelha a mesa');

  await p.getByRole('link', { name: 'Editar', exact: true }).click();
  await p.locator('.item-treino').first().getByRole('button', { name: /^Remover/ }).click();
  await p.getByRole('button', { name: 'Salvar treino' }).click();
  await p.getByRole('button', { name: 'Compartilhar imagem' }).waitFor();
  assert.strictEqual(await p.getByText('Corrida leve').count(), 0); passo('editar treino salvo');

  await p.goto(url + '#/exercicios/ex-sq-1');
  await p.getByRole('link', { name: 'Editar exercício' }).waitFor();
  await p.locator('.mesa svg').waitFor(); passo('desenho na biblioteca');

  await contexto.setOffline(true);
  await p.goto(url + `#/treinos/${treinoAna}`);
  await p.reload();
  await p.getByRole('button', { name: 'Compartilhar imagem' }).waitFor(); passo('treino e imagem funcionam offline');
  await contexto.setOffline(false);

  await p.goto(url + `#/alunos/${ana}`);
  await p.getByRole('tab', { name: 'Treinos' }).click();
  assert.strictEqual(await p.locator('.item').count(), 2);
  await p.getByRole('tab', { name: 'Dados' }).click();
  await p.getByRole('button', { name: 'Excluir aluno' }).click();
  await p.getByLabel('Buscar aluno').waitFor();
  assert.strictEqual((await lerTreinos()).length, 1); passo('histórico na ficha; excluir aluno leva os treinos dele');

  assert.deepStrictEqual(erros, []);
  passo('sem erros no console');
  await navegador.close();
  servidor.close();
})().catch((e) => { console.error(e); process.exit(1); });

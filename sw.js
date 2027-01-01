// Mude a versão a cada publicação para os aparelhos receberem os arquivos novos.
const CACHE = 'mesa-pro-v15';
const ARQUIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/luz.js', 'img/fundo.jpg', 'js/db.js', 'js/ui.js', 'js/backup.js',
  'js/telas/inicio.js', 'js/telas/alunos.js', 'js/telas/mais.js', 'js/telas/exercicios.js',
  'js/biblioteca.js', 'js/exemplos.js',
  'js/mesa.js', 'js/diagramas.js', 'js/treino.js', 'js/imagem.js', 'js/rascunho.js', 'js/telas/treinos.js',
  'js/evolucao.js', 'js/grafico.js', 'js/compartilhar.js', 'js/relatorio.js', 'js/telas/evolucao.js',
  'js/competicao.js', 'js/telas/competicoes.js',
  'js/financeiro.js', 'js/dias.js', 'js/telas/pagamentos.js',
  'icones/icone-192.png', 'icones/icone-512.png', 'icones/mascara-512.png', 'icones/apple-180.png',
];

self.addEventListener('install', (e) => {
  // cache: 'reload' evita guardar uma cópia velha do cache HTTP.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS.map((a) => new Request(a, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nome of await caches.keys()) {
      if (nome.startsWith('mesa-pro-') && nome !== CACHE) await caches.delete(nome);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => { if (e.data === 'atualizar') self.skipWaiting(); });

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const salvo = await cache.match(e.request, { ignoreSearch: true });
    if (salvo) return salvo;
    return fetch(e.request);
  })());
});

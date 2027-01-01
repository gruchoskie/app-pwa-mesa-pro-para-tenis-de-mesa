// Dados guardados no próprio aparelho (IndexedDB).
const NOME = 'mesa-pro';
const VERSAO = 2; // 2: pagamentos e configurações

// O backup percorre esta lista: toda coleção nova entra aqui e aumenta a VERSAO.
export const COLECOES = ['alunos', 'exercicios', 'treinos', 'registros', 'avaliacoes', 'competicoes', 'jogos', 'pagamentos', 'config'];

let conexao;
function abrir() {
  conexao ??= new Promise((ok, erro) => {
    const pedido = indexedDB.open(NOME, VERSAO);
    pedido.onupgradeneeded = () => {
      for (const c of COLECOES) {
        if (!pedido.result.objectStoreNames.contains(c)) pedido.result.createObjectStore(c, { keyPath: 'id' });
      }
    };
    pedido.onsuccess = () => {
      pedido.result.onversionchange = () => pedido.result.close();
      ok(pedido.result);
    };
    pedido.onerror = () => { conexao = undefined; erro(pedido.error); };
  });
  return conexao;
}

// Só resolve quando a transação termina, ou seja, quando o dado foi mesmo gravado.
async function transacao(colecoes, modo, acao) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const t = db.transaction(colecoes, modo);
    let pedido;
    t.oncomplete = () => ok(pedido?.result);
    t.onabort = t.onerror = () => erro(t.error ?? new Error('Falha ao acessar os dados'));
    try { pedido = acao(t); } catch (e) { t.abort(); erro(e); }
  });
}

export const novoId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

export const listar = (c) => transacao(c, 'readonly', (t) => t.objectStore(c).getAll());
export const obter = (c, id) => transacao(c, 'readonly', (t) => t.objectStore(c).get(id));
export const excluir = (c, id) => transacao(c, 'readwrite', (t) => { t.objectStore(c).delete(id); });

export async function salvar(c, dados) {
  const agora = new Date().toISOString();
  const item = { ...dados, id: dados.id ?? novoId(), criadoEm: dados.criadoEm ?? agora, atualizadoEm: agora };
  await transacao(c, 'readwrite', (t) => { t.objectStore(c).put(item); });
  return item;
}

// Grava só os itens cujo id ainda não existe. Devolve quantos entraram.
export async function salvarNovos(c, itens) {
  const agora = new Date().toISOString();
  let quantos = 0;
  await transacao(c, 'readwrite', (t) => {
    const loja = t.objectStore(c);
    const pedido = loja.getAllKeys();
    pedido.onsuccess = () => {
      const existentes = new Set(pedido.result);
      for (const item of itens) {
        if (existentes.has(item.id)) continue;
        loja.add({ ...item, criadoEm: agora, atualizadoEm: agora });
        quantos++;
      }
    };
  });
  return quantos;
}

// Troca todo o conteúdo em uma única transação: ou entra tudo, ou nada muda.
export const substituirTudo = (dados) =>
  transacao(COLECOES, 'readwrite', (t) => {
    for (const c of COLECOES) {
      const loja = t.objectStore(c);
      loja.clear();
      for (const item of dados[c] ?? []) loja.put(item);
    }
  });

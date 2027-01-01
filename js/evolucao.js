// Contas sobre avaliações e registros de treino, sem telas.
export const FUNDAMENTOS = [
  ['forehand', 'Forehand'], ['backhand', 'Backhand'], ['saque', 'Saque'], ['recepcao', 'Recepção'], ['footwork', 'Footwork'],
];
// [chave, rótulo, unidade, menor é melhor]
export const MEDIDAS = [
  ['peso', 'Peso', 'kg'], ['altura', 'Altura', 'cm'], ['cintura', 'Cintura', 'cm'], ['quadril', 'Quadril', 'cm'],
  ['braco', 'Braço', 'cm'], ['coxa', 'Coxa', 'cm'],
];
export const TESTES = [
  ['corridaT', 'Corrida em T', 's', true], ['lateral', 'Passada lateral em 30 s', 'toques'],
  ['reacao', 'Reação: capturas em 10', 'capturas'], ['prancha', 'Prancha', 's'],
];

// Aceita vírgula. Vazio vira undefined; texto que não é número positivo vira NaN.
export function numero(texto) {
  const t = String(texto ?? '').trim().replace(',', '.');
  if (!t) return undefined;
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}
export const formatar = (n) => (Number.isFinite(n) ? n.toLocaleString('pt-BR', { maximumFractionDigits: 2 }) : '—');

export const porDataCrescente = (a, b) => (a.data || '').localeCompare(b.data || '') || (a.criadoEm || '').localeCompare(b.criadoEm || '');

// Pontos {data, valor} de um campo das avaliações (grupo: 'tecnica' ou 'fisica').
export const serie = (avaliacoes, grupo, chave) => [...avaliacoes].sort(porDataCrescente)
  .map((a) => ({ data: a.data, valor: a[grupo]?.[chave] }))
  .filter((p) => Number.isFinite(p.valor));

// Uma série de carga e uma de acertos por exercício, a partir dos treinos registrados.
export function seriesDeTreino(registros) {
  const cargas = new Map();
  const acertos = new Map();
  for (const r of [...registros].sort(porDataCrescente)) {
    const doDia = new Map();
    for (const i of r.itens ?? []) {
      const chave = i.exercicioId || i.nome;
      const d = doDia.get(chave) ?? { nome: i.nome };
      if (Number.isFinite(i.carga)) d.carga = Math.max(d.carga ?? 0, i.carga);
      if (Number.isFinite(i.acertos)) {
        d.acertos = (d.acertos ?? 0) + i.acertos;
        d.tentativas = Number.isFinite(i.tentativas) && d.tentativas !== null ? (d.tentativas ?? 0) + i.tentativas : null;
      }
      doDia.set(chave, d);
    }
    for (const [chave, d] of doDia) {
      for (const [mapa, ponto] of [
        [cargas, d.carga !== undefined && { data: r.data, valor: d.carga }],
        [acertos, d.acertos !== undefined && { data: r.data, valor: d.acertos, tentativas: d.tentativas || undefined }],
      ]) {
        if (!ponto) continue;
        if (!mapa.has(chave)) mapa.set(chave, { nome: d.nome, pontos: [] });
        mapa.get(chave).nome = d.nome;
        mapa.get(chave).pontos.push(ponto);
      }
    }
  }
  // Percentual só quando todos os pontos têm tentativas; senão, número de acertos.
  const listaAcertos = [...acertos.values()].map(({ nome, pontos }) => (pontos.every((p) => p.tentativas)
    ? { nome, unidade: '%', pontos: pontos.map((p) => ({ data: p.data, valor: Math.round((100 * p.valor) / p.tentativas) })) }
    : { nome, unidade: 'acertos', pontos }));
  return { cargas: [...cargas.values()], acertos: listaAcertos };
}

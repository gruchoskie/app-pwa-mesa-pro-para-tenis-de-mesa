// Trajetórias sugeridas para os exemplos de mesa, pensadas para aluno destro.
const j = (...pares) => pares.map((p) => { const [de, para] = p.split('>'); return { de, para }; });

const diagonalFH = j('t0l>a2l', 'a2l>t0l');
const diagonalBH = j('t2l>a0l', 'a0l>t2l');

export const DIAGRAMAS = {
  'ex-fh-1': diagonalFH,
  'ex-fh-2': j('t2l>a2l', 'a2l>t2l'),
  'ex-fh-3': diagonalFH,
  'ex-fh-4': diagonalFH,
  'ex-bh-1': diagonalBH,
  'ex-bh-2': diagonalBH,
  'ex-bh-3': j('t1c>a1c', 'a1c>t2l'),
  'ex-bh-4': diagonalBH,
  'ex-sq-1': j('a0l>t1c'),
  'ex-sq-2': j('a0l>t2l', 'a0l>t1l'),
  'ex-sq-3': j('a0l>t0c', 'a0l>t2l'),
  'ex-sq-4': j('a0l>t0c', 'a0l>t1l', 'a0l>t2l'),
  'ex-rc-1': j('t1c>a1c', 'a1c>t1c'),
  'ex-rc-2': j('t1c>a1c', 'a1c>t2l'),
  'ex-rc-3': j('t1c>a1c', 'a1c>t1l'),
  'ex-rc-4': j('t1l>a2l', 'a2l>t0l'),
  'ex-fw-1': j('t1l>a0l', 'a0l>t1l', 't1l>a2l', 'a2l>t1l'),
  'ex-fw-2': j('t1l>a0l', 't1l>a0l', 't1l>a2l'),
  'ex-fw-3': j('t1l>a1l', 't1l>a2l'),
  'ex-fw-4': j('t1c>a1c', 't1l>a2l'),
  'ex-mb-1': j('t1c>a2l', 'a2l>t0l'),
  'ex-mb-2': j('t1c>a2l', 't1c>a0l'),
  'ex-mb-3': j('t1c>a2l', 't1c>a2l'),
  'ex-mb-4': j('t1c>a0l', 't1c>a1l', 't1c>a2l'),
};

// O que o treinador desenhou no exercício vale mais que a sugestão.
export const jogadasDoExercicio = (e) => e.jogadas ?? DIAGRAMAS[e.id] ?? [];

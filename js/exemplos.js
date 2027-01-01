// Exercícios que já vêm no app. Os ids são fixos: não mude nem reaproveite.
const N = { i: 'Iniciante', m: 'Intermediário', a: 'Avançado', c: 'Competitivo' };

const grupo = (tipo, categoria, prefixo, linhas) =>
  linhas.map(([nome, nivel, objetivo, descricao, meta], i) => ({
    id: `ex-${prefixo}-${i + 1}`, tipo, categoria, nome, nivel: N[nivel], objetivo, descricao, meta,
  }));

export const EXEMPLOS = [
  ...grupo('Mesa', 'Forehand', 'fh', [
    ['Contra-ataque de forehand na diagonal', 'i', 'Dar regularidade ao golpe básico', 'Troca de bolas na diagonal de forehand, com ritmo médio e contato à frente do corpo.', '20 bolas seguidas'],
    ['Forehand na paralela', 'm', 'Controlar a direção pela linha', 'O aluno joga de forehand na paralela e o parceiro devolve no bloqueio.', '15 bolas seguidas'],
    ['Top spin de forehand contra bloqueio', 'm', 'Gerar rotação com consistência', 'Parceiro bloqueia no mesmo ponto; o aluno ataca com top spin usando pernas e tronco.', '10 top spins seguidos'],
    ['Abertura de forehand em bola cortada', 'a', 'Iniciar o ataque contra cavado', 'Bola longa com backspin no forehand; abrir de baixo para cima com muita rotação.', '8 acertos em 10'],
  ]),
  ...grupo('Mesa', 'Backhand', 'bh', [
    ['Contra-ataque de backhand na diagonal', 'i', 'Firmar o golpe básico de backhand', 'Troca na diagonal de backhand com movimento curto e cotovelo à frente.', '20 bolas seguidas'],
    ['Bloqueio de backhand', 'i', 'Aprender a absorver o ataque', 'Parceiro ataca no backhand; o aluno bloqueia cedo, ajustando o ângulo da raquete.', '15 bloqueios seguidos'],
    ['Flick de backhand sobre a mesa', 'a', 'Atacar a bola curta', 'Bola curta no meio; entrar com a perna e acelerar o antebraço e o punho.', '7 acertos em 10'],
    ['Top spin de backhand contra cavado', 'm', 'Abrir o jogo pelo backhand', 'Bola longa cortada no backhand; flexionar as pernas e raspar a bola para cima.', '8 acertos em 10'],
  ]),
  ...grupo('Mesa', 'Saque', 'sq', [
    ['Saque curto com backspin', 'i', 'Impedir o ataque direto do adversário', 'Contato fino embaixo da bola, que deve quicar duas vezes do outro lado.', '7 saques curtos em 10'],
    ['Saque longo e rápido', 'm', 'Surpreender quem espera saque curto', 'Saque veloz no fundo, alternando backhand e cotovelo do adversário.', '7 acertos em 10 no alvo'],
    ['Saque pêndulo com efeito lateral', 'm', 'Variar a rotação com o mesmo gesto', 'Alternar lateral com backspin e lateral com top, disfarçando o contato.', '10 saques alternados sem erro'],
    ['Saque com alvos', 'i', 'Ganhar precisão na colocação', 'Colocar papéis em três zonas da mesa e sacar em cada um na ordem.', 'Acertar cada alvo 3 vezes'],
  ]),
  ...grupo('Mesa', 'Recepção', 'rc', [
    ['Devolução curta no cavado', 'm', 'Neutralizar o saque curto', 'Tocar a bola logo após o quique e devolver curta, com a raquete aberta.', '7 curtas em 10'],
    ['Cavado longo no backhand', 'i', 'Receber saque cortado com segurança', 'Empurrar a bola com firmeza para o fundo do backhand do sacador.', '8 acertos em 10'],
    ['Leitura de rotação', 'm', 'Identificar o efeito antes de responder', 'Antes de cada devolução, o aluno diz em voz alta: corte, top ou sem efeito.', '8 leituras certas em 10'],
    ['Recepção de saque longo com ataque', 'a', 'Tomar a iniciativa na recepção', 'Saques longos em zonas variadas; responder com top spin.', '7 ataques certos em 10'],
  ]),
  ...grupo('Mesa', 'Footwork', 'fw', [
    ['Um no backhand, um no forehand', 'i', 'Coordenar passada lateral e troca de golpe', 'Bolas alternadas nos dois lados; voltar à posição base após cada golpe.', '20 bolas seguidas'],
    ['Falkenberg', 'a', 'Integrar pivô e deslocamento amplo', 'Sequência: backhand no lado esquerdo, forehand no pivô e forehand no canto direito. Para canhotos, espelhar.', '5 sequências completas'],
    ['Forehand em dois pontos', 'm', 'Deslocar sem cruzar os pés', 'Bolas no meio e no canto do forehand, alternadas, todas de forehand.', '30 bolas seguidas'],
    ['Dentro e fora', 'm', 'Entrar na bola curta e recuar', 'Uma bola curta e uma longa; avançar com a perna e voltar à base.', '10 pares seguidos'],
  ]),
  ...grupo('Mesa', 'Multibolas', 'mb', [
    ['Multibolas de forehand em ritmo', 'i', 'Automatizar o gesto do forehand', 'Treinador alimenta no mesmo ponto em ritmo constante.', '40 bolas, 30 na mesa'],
    ['Multibolas aleatória em dois pontos', 'm', 'Decidir e se mover sob pressão', 'Bolas no forehand ou no backhand sem ordem definida.', '30 bolas, 22 na mesa'],
    ['Multibolas cortada e depois top', 'a', 'Ligar a abertura ao contra-ataque', 'Uma bola cortada para abrir e em seguida uma bola com top para acelerar.', '10 pares, 7 completos'],
    ['Multibolas de intensidade', 'c', 'Sustentar a técnica com cansaço', 'Séries rápidas cobrindo a mesa toda, com pausa curta entre elas.', '4 séries de 30 bolas'],
  ]),
  ...grupo('Físico', 'Agilidade', 'ag', [
    ['Escada de agilidade', 'i', 'Melhorar a coordenação dos pés', 'Dois apoios em cada espaço, de frente e depois de lado, na ponta dos pés.', '6 passagens sem tocar a escada'],
    ['Corrida entre cones em T', 'm', 'Mudar de direção com controle', 'Percurso em T com avanço, deslocamento lateral e recuo.', 'Anotar o melhor de 3 tempos'],
    ['Saltitos em cruz', 'm', 'Ganhar rapidez de apoio', 'Saltar com os dois pés para frente, lados e trás a partir de um ponto central.', '3 séries de 20 segundos'],
  ]),
  ...grupo('Físico', 'Deslocamento lateral', 'dl', [
    ['Passada lateral entre marcas', 'i', 'Fixar a base baixa no deslocamento', 'Tocar duas marcas a 3 metros, sem cruzar os pés e sem levantar o tronco.', '3 séries de 30 segundos'],
    ['Deslocamento com elástico', 'm', 'Fortalecer o glúteo para o movimento lateral', 'Elástico acima dos joelhos; passos laterais curtos mantendo a tensão.', '3 séries de 12 passos por lado'],
    ['Salto lateral alternado', 'a', 'Ganhar potência para alcançar bolas abertas', 'Saltar de uma perna para a outra, estabilizando a aterrissagem.', '3 séries de 8 por lado'],
  ]),
  ...grupo('Físico', 'Tempo de reação', 'tr', [
    ['Pegar a bolinha em queda', 'i', 'Reagir a um estímulo visual', 'O treinador solta a bola sem avisar; o aluno pega antes do segundo quique.', '8 capturas em 10'],
    ['Comando de cores', 'm', 'Decidir rápido antes de se mover', 'Cada cor indica um cone; o treinador chama e o aluno toca e volta à base.', '3 séries de 30 segundos sem erro'],
    ['Bola na parede', 'm', 'Acelerar a resposta de mão e olho', 'Arremessar a bolinha na parede e pegar alternando as mãos, cada vez mais perto.', '30 capturas seguidas'],
  ]),
  ...grupo('Físico', 'Core', 'co', [
    ['Prancha frontal', 'i', 'Estabilizar o tronco', 'Apoio nos antebraços e pés, quadril alinhado, respirando normalmente.', '3 séries de 30 segundos'],
    ['Prancha lateral', 'm', 'Fortalecer a lateral do tronco', 'Apoio em um antebraço, corpo em linha. Fazer dos dois lados.', '3 séries de 25 segundos por lado'],
    ['Rotação de tronco com elástico', 'm', 'Transferir força no golpe', 'Elástico preso na altura do peito; girar o tronco com o quadril firme.', '3 séries de 12 por lado'],
  ]),
  ...grupo('Físico', 'Pernas', 'pn', [
    ['Agachamento livre', 'i', 'Dar sustentação à posição de jogo', 'Pés na largura do quadril, descer com controle e joelhos alinhados aos pés.', '3 séries de 12'],
    ['Avanço alternado', 'm', 'Fortalecer a entrada na bola curta', 'Passo à frente, descer o joelho de trás e empurrar para voltar.', '3 séries de 10 por perna'],
    ['Elevação de panturrilha', 'i', 'Manter o jogo na ponta dos pés', 'Subir e descer devagar na ponta dos pés, com apoio se precisar.', '3 séries de 15'],
  ]),
  ...grupo('Físico', 'Prevenção de lesão no ombro', 'om', [
    ['Rotação externa com elástico', 'i', 'Fortalecer o manguito rotador', 'Cotovelo junto ao corpo a 90 graus; girar para fora devagar. Parar se houver dor.', '3 séries de 15 por braço'],
    ['Elevação em Y no chão', 'm', 'Estabilizar as escápulas', 'Deitado de barriga para baixo, elevar os braços em Y sem encolher os ombros.', '3 séries de 10'],
    ['Remada com elástico', 'i', 'Equilibrar o trabalho dos golpes à frente', 'Puxar o elástico aproximando as escápulas, com ombros baixos.', '3 séries de 15'],
  ]),
];

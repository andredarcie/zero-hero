import type { HeldItemKind } from '@/game/entities/ItemPickup';
import { MUSHROOM_KINDS } from '@/game/fungi/fungi';
import { NEARBY_MUSHROOMS } from '@/game/world/valleyGuidance';

/**
 * AS MISSÕES DOS NPCs — a estrutura, não uma tela.
 *
 * Um NPC PEDE alguma coisa; cumprido o pedido, ele passa a falar OUTRO roteiro. É só isso, e é
 * de propósito: **este sistema não tem interface**. Não há diário de missões, não há marcador de
 * objetivo, não há barra de progresso — o jogo continua ensinando pelo mundo, e o único sinal de
 * que a missão fechou é o NPC dizendo outra coisa (mais o "!" que ele já ganha por ter fala nova,
 * que é a máquina de sempre e não um enfeite de missão). Uma tarefa que precise de legenda para
 * ser entendida é uma tarefa mal escrita, exatamente como uma trava que precise de legenda.
 *
 * A IDENTIDADE DE UMA MISSÃO É O ROTEIRO, não a espécie (`world.dialogs[id]`, ver
 * WorldNpcSpawn.dialog): o mesmo gato mora em três cartas ensinando três coisas, e uma missão por
 * ESPÉCIE faria os três gatos pedirem — e receberem — a mesma coisa.
 *
 * O contador de cada tarefa mora no SAVE (`adventureState().questProgress`), então:
 *   • missão é da AVENTURA. Level e explorador nunca hidratam o save, e deixá-los escrever nele
 *     sujaria a aventura de quem só foi jogar um puzzle.
 *   • progresso NUNCA volta: o contador só sobe, e "cumprida" é lido dele (não há um segundo
 *     booleano de "fechou" para discordar da soma).
 *
 * As falas alternativas moram no `public/world.json`, como toda fala de NPC — `<id>Done`,
 * escritas por `node scripts/add-npc-quests.mjs`. Sem a entrada lá, o NPC simplesmente continua
 * no roteiro de sempre: uma missão sem fala nova não quebra nada, só não aparece.
 */

/**
 * O QUE UM NPC PODE PEDIR. Cada tipo tem UM lugar no jogo que o alimenta (ver
 * `GameScene.questEvent`) — um tipo novo é uma linha aqui e uma linha lá, nunca um sistema novo.
 *
 *   deliver — ENTREGAR a este NPC, e ele cobra na hora de FALAR: conversar com quem pediu É o
 *             gesto de entregar. Com uma mão só, a entrega é a coisa que está NELA, uma de cada
 *             vez — quatro gravetos são quatro viagens, e cada uma tem corpo na tela (a coisa
 *             salta das costas do herói, o NPC pula).
 *   gather  — APANHAR N unidades ao longo da partida. Não consome: contar é o pedido.
 *   craft   — FABRICAR N numa estação (bancada ou forno).
 *   grow    — fazer BROTAR N canteiros: semente na terra, água no monte, e esperar.
 *   paint   — TERMINAR o quadro da Sisi (o fim da quest em etapas dela: ver quests/PainterQuest).
 *   fire    — ACENDER o fogo do Marco com a lenha que o herói preparou (ver quests/LumberQuest).
 *   sky     — ACHAR os quatro alvos no telescópio da Thea (ver quests/AstronomerQuest).
 *   light   — ACENDER N fogueiras do overworld.
 *   explore — PISAR em N telas diferentes (o mesmo fog of war do mapa).
 */
export type QuestTask =
  | { kind: 'deliver'; item: HeldItemKind; count: number }
  | { kind: 'gather'; item: HeldItemKind; count: number }
  | { kind: 'craft'; item: HeldItemKind; count: number }
  | { kind: 'grow'; count: number }
  | { kind: 'paint'; count: number }
  | { kind: 'fire'; count: number }
  | { kind: 'sky'; count: number }
  | { kind: 'light'; count: number }
  | { kind: 'explore'; count: number };

export type NpcQuest = {
  /** A chave do roteiro que PEDE (world.dialogs) — e a identidade da missão. */
  dialog: string;
  /** O roteiro alternativo, falado a partir do instante em que a última tarefa cai. */
  doneDialog: string;
  /** O conjunto de tarefas, sem ordem. A missão fecha quando a última fecha, ou ao chegar em `need`. */
  tasks: QuestTask[];
  /** Quantas tarefas bastam, quando nem todas são obrigatórias. O resto continua valendo, mas é opcional. */
  need?: number;
  /**
   * O que o NPC PÕE NA MÃO do herói na primeira conversa — a ferramenta do próprio pedido. Um
   * pedido que exige um machado que o jogador não sabe onde achar não é um pedido, é um enigma.
   */
  gift?: Array<{ item: HeldItemKind; count: number }>;
  /**
   * OS DEGRAUS DE UM PEDIDO LONGO, em ordem. Quem pede uma coisa que leva cinco passos para
   * fazer diz o PRÓXIMO passo a cada conversa: o primeiro item da lista que o herói ainda não
   * teve nas mãos (`seenItems`) escolhe a fala `npc.<dialog>Hint.<item>`. É a pessoa ensinando, e
   * não uma tela — e cada degrau cumprido reacende o "!" dela, porque ela tem fala nova.
   */
  hints?: readonly HeldItemKind[];
};

/**
 * A CHAVE DE UMA TAREFA dentro da missão dela. Ela vem do CONTEÚDO da tarefa e não do índice,
 * senão reordenar a lista mexeria no progresso de quem já está jogando. Duas tarefas com a mesma
 * chave na mesma missão são um erro de autoria (são uma tarefa só, com o número maior).
 */
export const taskKey = (task: QuestTask): string => {
  switch (task.kind) {
    case 'deliver':
    case 'gather':
    case 'craft':
      return `${task.kind}:${task.item}`;
    default:
      return task.kind;
  }
};

/**
 * O BARALHO DE PEDIDOS: UMA missão por vizinho, e cada uma é uma tarefa PEQUENA DE PROPÓSITO.
 *
 * O cavaleiro já lutou o que tinha para lutar — a espada ficou fincada na entrada do vale, e o
 * mago deixou a pergunta que sobra: e agora? A resposta do jogo é a gente do lugar, cada uma com
 * um afazer de todo dia. Nada aqui é urgente, nada se perde, e nenhum pedido tem prazo.
 *
 *   a coletora (radiationSuit) — quatro dos seis fungos do vale, colhidos com a faca dela (os outros são opcionais)
 *   a pintora  (painter)       — quatro plantas de tinta, do buraco ao quadro (em etapas)
 *   o lenhador (businessMan)   — um fogo que dura: cortar, rachar, empilhar, secar e acender
 *   a astrônoma (astronaut)    — o telescópio: tripé de ferro, lente de vidro, e uma noite no planalto
 *
 * A BARRA DE FERRO É O COMEÇO DO PEDIDO DA THEA, e o único que atravessa a cadeia toda: o mundo não tem ferro no
 * chão, então ela só existe fabricada — minério da picareta, forno (pedra+pedra) na bancada,
 * carvão (lenha+lenha) e esponja (minério+carvão) no forno, e as marteladas que fazem dela barra.
 * A picareta que a Thea dá é a chave: a pedra do forno e o minério saem dela. O resto é em etapas.
 *
 * Quando o último pedido fecha, o portão do jardim no centro do vale ABRE (ver
 * GameScene.openGardenGate) — e lá dentro está a fogueira do fim.
 *
 * DUAS REGRAS DE AUTORIA, e as duas são consequência de o sistema não ter tela:
 *
 * 1. **O pedido tem de estar na FALA do NPC** (locale `npc.<id>`). Sem diário, a fala é o único
 *    lugar onde o objetivo existe.
 * 2. **O pedido tem de ser cumprível com o mundo de HOJE e com o presente que o próprio NPC dá**
 *    (`gift`). A pintora, o lenhador e a astrônoma dão uma coisa por etapa.
 */
export const NPC_QUESTS: Readonly<Record<string, NpcQuest>> = {
  // A COLETORA pede que o herói TRAGA quatro das seis espécies do vale, quaisquer (uma tarefa
  // `deliver` por espécie; cada espécie existe uma vez no mundo): o cogumelo colhido vai nas costas, e a faca volta para ela no corte —
  // é devolvida quando ele chega com o cogumelo. A faca é o presente; as dicas, na ordem do caminho
  // a partir dela, dizem onde cada fungo nasce e como reconhecê-lo.
  radiationSuit: {
    dialog: 'radiationSuit',
    doneDialog: 'radiationSuitDone',
    tasks: MUSHROOM_KINDS.map((item) => ({ kind: 'deliver' as const, item, count: 1 })),
    need: 4,
    gift: [{ item: 'knife', count: 1 }],
    hints: [
      ...(Object.keys(NEARBY_MUSHROOMS) as Array<keyof typeof NEARBY_MUSHROOMS>),
      ...MUSHROOM_KINDS.filter((kind) => !(kind in NEARBY_MUSHROOMS)),
    ],
  },
  painter: {
    dialog: 'painter',
    doneDialog: 'painterDone',
    tasks: [{ kind: 'paint', count: 1 }],
  },
  businessMan: {
    dialog: 'businessMan',
    doneDialog: 'businessManDone',
    tasks: [{ kind: 'fire', count: 1 }],
  },
  astronaut: {
    dialog: 'astronaut',
    doneDialog: 'astronautDone',
    tasks: [{ kind: 'sky', count: 1 }],
  },
};

/** A missão daquele roteiro, se ele pede alguma coisa. */
export const questFor = (dialogId: string): NpcQuest | undefined => NPC_QUESTS[dialogId];

/** Quantas missões o jogo tem hoje. */
export const QUEST_COUNT = Object.keys(NPC_QUESTS).length;

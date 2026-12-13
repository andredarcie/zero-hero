import type { NpcKind, PickupKind } from '@/game/world/ScreenContent';

// The world is a finite, fully-authored 5x5-chunk map defined entirely by a single
// `world.json`. These types are the schema shared by the runtime loader (WorldData.ts) and
// the offline seed generator (scripts/generateWorld.ts). Keep them close to the existing
// runtime shapes (ScreenContent spawns, DialogScript) so nothing downstream has to change.
export const WORLD_SCHEMA_VERSION = 1;

export type WorldMeta = {
  name: string;
  schemaVersion: typeof WORLD_SCHEMA_VERSION;
  worldChunksX: number; // number of chunks across (e.g. 8)
  worldChunksY: number; // number of chunks down (e.g. 8)
  /**
   * O MUNDO CRESCEU PARA O NORTE (a praia, 2026-11-19): a linha de chunk mais ao norte da grade. Ausente = 0, o mapa de
   * sempre. Negativo, o mapa ganha linhas ACIMA da linha 0 (`cy` de `originCy` a `originCy + worldChunksY - 1`), e
   * nenhuma coordenada que já existia muda: os tiles novos têm `worldY` negativo. Crescer para baixo renumeraria nada;
   * crescer para cima sem isto renumeraria o vale inteiro (as relíquias, os biomas, o acampamento, os saves).
   */
  originCy?: number;
  chunkColumns: number; // tiles per chunk, must equal CHUNK_COLUMNS (validated on load)
  chunkRows: number; // tiles per chunk, must equal CHUNK_ROWS (validated on load)
  tileSize: number;
  tilesetKey: string;
  playerStart: { worldX: number; worldY: number };
  exportedAt: string;
};

// Entity placements use absolute tile coordinates — the exact shape the runtime managers
// already consume (see PickupSpawn/NpcSpawn in ScreenContent.ts).
export type WorldPickupSpawn = { type: PickupKind; worldX: number; worldY: number };
/**
 * `dialog` é o ROTEIRO desta instância, e não do tipo dela.
 *
 * A fala nasceu indexada por espécie (`dialogs[kind]`), e isso bastava enquanto cada NPC morava num
 * lugar só. Com o baralho de cartas o mesmo gato passou a viver em três mapas diferentes ensinando
 * três coisas diferentes — e um roteiro por espécie faz o gato do machado explicar a picareta. Este
 * campo aponta para uma chave qualquer de `dialogs`; sem ele, continua valendo o tipo.
 */
export type WorldNpcSpawn = { type: NpcKind; worldX: number; worldY: number; dialog?: string };

// One screen = terrain grids + the entities that live on it. This is the unit the runtime
// streams and the (future) editor will paint, so terrain and content are co-located.
export type WorldChunk = {
  cx: number; // chunk index, 0..worldChunksX-1
  cy: number; // chunk index, 0..worldChunksY-1
  ground: number[][]; // [row][col], chunkRows x chunkColumns
  upper: Array<Array<number | null>>;
  collisions: boolean[][];
  /**
   * A SERRA (ver world/relief.ts): 0 chão, 1 planalto um nível acima, 2..5 a ESCADA que sobe para
   * o norte, leste, sul ou oeste; 6..7 a mata fechada, um ou dois níveis acima. Opcional — um chunk sem serra não carrega a grade.
   */
  relief?: number[][];
  /**
   * O SOLO PINTADO (ver constants.setSoilSource): 0 automático (a terra sai da conta de ruído e bioma), 1 grama
   * (nunca terra), 2 terra (sempre). Pintado com a ferramenta Solo do editor. Opcional, como a serra.
   */
  soil?: number[][];
  pickups: WorldPickupSpawn[];
  npcs: WorldNpcSpawn[];
};

// World-level props (not tied to a chunk) so a campfire/dry bush/door can be free-placed
// and repeated. Their collision is resolved at runtime, not baked into the grid:
// `dryBush` blocks until fire burns it to ash; `lockedDoor` blocks until opened with a key;
// `dryTree` blocks until chopped to a stump with the axe; `rock` blocks until broken with
// the pickaxe; `tallGrass` blocks until cut with the scythe (or burned); `water` (a river tile)
// blocks — a bridge can be built over it ONLY where a `bridgeSpot` marker is placed (2 wood
// sticks / a felled tree); `dryShrub` is a small dead bush the axe clears (no drop, no regrow) —
// a pure physical barrier; `plantSpot` is a
// small dug hole: step on it carrying SEEDS (the scythe's product) to plant — a mound covers the
// hole, a full bucket waters it, and real tall grass sprouts after a while; consume that grass
// (scythe → new seeds, or fire) and the hole reopens. The game's renewable, placeable fuel.
// `swingGate` is the locked door's twin WITHOUT a lock: it opens by itself when the hero bumps
// it, but only if the tile BEHIND it is clear — a swing leaf needs room to swing. It is the one
// barrier in the game that no item opens; what opens it is changing the far side.
// `toolbox` is the workbench: two slot tiles behind it, the machine, and the output tile in front
// (A B [caixa] resultado). Drop an item on each slot and a RECIPE turns the pair into a third
// item — the only thing in the game that makes an item out of other items, instead of out of a
// prop the hero hits with a tool.
// `hearth` e a FOGUEIRA DO FIM: uma fogueira que nao segue o relogio do dia e que so o heroi
// acende, dentro do jardim que o portao fecha. `gardenGate` e esse portao: ele nao tem chave, ele
// abre quando o ultimo pedido dos vizinhos fecha. Ver GameScene.openGardenGate.
export type PropKind = 'campfire' | 'dryBush' | 'lockedDoor' | 'swingGate' | 'dryTree' | 'rock'
  | 'ironRock' | 'coalRock' | 'tallGrass' | 'lava' | 'water' | 'dryShrub' | 'bridgeSpot' | 'moonflower'
  | 'plantSpot' | 'toolbox' | 'furnace'
  | 'altar' | 'hearth' | 'gardenGate'
  // O BOSQUE (objects/BigTrees): o carvalho velho, a bétula, o carvalhinho e o tronco caído (este deita em dois
  // tiles, x e x+1). São props, e não posições no código, para o editor poder pôr, mover e APAGAR — o autor tentou
  // apagar uma e não conseguiu. Bloqueiam a passagem pelo próprio prop (BigTrees.at), sem colisão pintada.
  | 'oakTree' | 'birchTree' | 'youngOak' | 'fallenLog'
  // A CERCA DE MADEIRA (objects/WoodFence): um prop por tile, que se liga sozinho aos vizinhos; a ponta é pilar de portão.
  | 'woodFence'
  // O QUINTAL DO LENHADOR (objects/LumberYard): pilha de lenha, cavalete com serra, tocos, carrinho de mão, placa.
  | 'woodpile' | 'sawhorse' | 'stump' | 'axeStump' | 'wheelbarrow' | 'yardSign'
  // A FORJA VELHA (objects/OldForge): a chaminé caída e o suporte de ferramentas do ferreiro que foi embora.
  | 'forgeRubble' | 'forgeRack'
  // A CRATERA DA NAVE DA THEA (objects/CrashSite): o buraco da queda e os pedaços da nave, onde era a casa dela.
  | 'crashCrater' | 'shipHull' | 'shipThruster' | 'shipFin'
  // A PRAIA DO NORTE (objects/CoconutPalms): o coqueiro, que bloqueia o tile do pé como as árvores do bosque.
  | 'coconutPalm';

/** Os props do bosque (ver acima). */
export const BOSQUE_PROP_KINDS: ReadonlySet<PropKind> = new Set<PropKind>(['oakTree', 'birchTree', 'youngOak', 'fallenLog']);

// Which way a prop faces. Clockwise from north, and the SAME order as the frames in a directional
// sheet, so `dir` indexes the art directly: 0=N 1=L 2=S 3=O.
export type PropDir = 0 | 1 | 2 | 3;
// `lit` only applies to campfires: an optional override forcing a fire to start already lit.
// The runtime does not depend on it — the campfire nearest the player start is always the lit
// "home" fire — so it survives being dropped by editor saves (which re-emit only type/x/y).
// `floodgate` only applies to a `lockedDoor`: opening it (with a key) DRAINS the run of water it
// holds back, opening a path AND laying a firebreak. Like `lit`, an editor save drops the flag,
// so floodgate doors are authored in gen-levels, not built in the editor.
// `dir` applies to workstations and unlike `lit`/`floodgate` above it is NOT droppable.
// Their rotation is
// placed by hand in the editor and IS the prop's behaviour — which tile it takes from and which
// it puts to. So the editor store had to learn to carry `dir` through place/erase/undo, instead
// of re-emitting bare type/x/y the way it does for every other prop.
export type WorldProp = {
  type: PropKind;
  worldX: number;
  worldY: number;
  lit?: boolean;
  floodgate?: boolean;
  dir?: PropDir;
};

export type WorldDialogLine = { speaker: 'npc' | 'narrator'; text: string; symbols?: string };

// Folds NPC_DIALOGS + DIALOG_VOICES into one editable record per NPC.
export type WorldDialog = {
  npcName: string;
  npcColorHex: string;
  npcAssetKey: string;
  npcFrame?: number;
  voice: { freq: number; wave: OscillatorType };
  lines: WorldDialogLine[];
};

export type WorldData = {
  meta: WorldMeta;
  chunks: WorldChunk[]; // exactly worldChunksX * worldChunksY entries
  props: WorldProp[];
  /**
   * Os roteiros. A chave é normalmente o NpcKind — e continua sendo o padrão —, mas uma INSTÂNCIA
   * pode apontar para uma chave própria (ver WorldNpcSpawn.dialog), e por isso o índice é string:
   * é o que deixa o mesmo gato ensinar o machado numa carta e a picareta na outra.
   */
  dialogs: Partial<Record<NpcKind, WorldDialog>> & Partial<Record<string, WorldDialog>>;
};

export const GUIDE_SYMBOLS = {
  shui: 'Cogumelo',
  sisi: 'Pincel',
  marco: 'Machado',
  thea: 'Telescópio',
  camp: 'Acampamento',
  garden: 'Portão',
  hearth: 'Fogueira',
} as const;

export type ValleyDestination = keyof typeof GUIDE_SYMBOLS;

export const LAVA_LESSON = {
  firstStep: { x: 10, y: 4 },
} as const;

export const NEARBY_MUSHROOMS = {
  porcini: { x: 2, y: 40 },
  puffball: { x: 5, y: 38 },
  inkCap: { x: 10, y: 38 },
  oyster: { x: 8, y: 43 },
} as const;

const previousMushroomTiles = {
  puffball: { x: 12, y: 21 },
  inkCap: { x: 11, y: 10 },
  oyster: { x: 44, y: 30 },
} as const;

export const relocateMushroom = (
  kind: string,
  worldX: number,
  worldY: number,
  authored: ReadonlyArray<{ type: string; worldX: number; worldY: number }>,
): { worldX: number; worldY: number } => {
  const moved = Object.keys(previousMushroomTiles).find((name) => name === kind) as keyof typeof previousMushroomTiles | undefined;
  if (!moved) return { worldX, worldY };
  const previous = previousMushroomTiles[moved];
  const next = NEARBY_MUSHROOMS[moved];
  if (worldX === previous.x && worldY === previous.y &&
    authored.some((item) => item.type === kind && item.worldX === next.x && item.worldY === next.y)) {
    return { worldX: next.x, worldY: next.y };
  }
  return { worldX, worldY };
};

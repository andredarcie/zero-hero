import type { AdventureSnapshot } from './adventureState';
import type { HeldItemKind } from '@/game/entities/ItemPickup';

export const TOOL_SPOTS: readonly [HeldItemKind, number, number][] = [
  ['shovel', 31, 53], ['knife', 5, 40], ['axe', 53, 5],
  ['pickaxe', 41, 5], ['bucket', 17, 17], ['scythe', 26, 46],
];

// Idempotente. O mapa antigo também podia conter ferramentas emprestadas e chaves no chão.
export function prepareValley(s: AdventureSnapshot): void {
  const items = s.groundItems.get('world') ?? [];
  if (s.gateOpened || items.some(i => i.kind === 'key') || s.inventory.some(i => i.kind === 'key')) s.gardenKeyGiven = true;
  if (s.gardenKeyGiven) {
    s.found.add('key');
    s.inventory = s.inventory.filter(i => i.kind !== 'key');
    if (!s.gateOpened) s.inventory.push({ kind: 'key', count: 1 });
    if (items.some(i => i.kind === 'key')) s.groundItems.set('world', items.filter(i => i.kind !== 'key'));
  }
  for (const item of s.basket) s.found.add(item);
  for (const [key, count] of s.questProgress) {
    if (count && key.startsWith('radiationSuit/deliver:')) s.found.add(key.split(':')[1]);
  }
  if (s.basket.length || [...s.questProgress].some(([key, count]) => count && key.startsWith('radiationSuit/'))) s.found.add('foraging');
  const { skyQuest: sky, paintQuest: paint, lumberQuest: fire } = s;
  for (const target of sky.found) s.found.add(target);
  if (sky.found.length) s.found.add('observing');
  if (sky.stage === 'start') sky.stage = 'iron';
  if (sky.stage === 'done' || sky.departed) sky.stage = 'night';
  if (sky.stage === 'night') s.found.add('telescope');
  if (paint.stage === 'done' || paint.stage === 'review' || paint.art) paint.stage = 'paint';
  if (paint.art) s.found.add('painting');
  if (paint.stage === 'start') paint.stage = 'dig';
  if (fire.stage === 'start') fire.stage = 'gather';
  if (fire.stage === 'ready') fire.stage = 'light';
  if (fire.stage === 'done') s.found.add('campfire');
}

import { describe, expect, it } from 'vitest';

import { DECOR_KINDS } from '@/game/entities/ItemPickup';
import {
  BENCH_MATERIALS, HOME_BUILDS, HOME_EXPERIENCES, canAfford, homeMenu, isBenchMaterial, isHomePiece, refund, spend,
} from './homeBuilds';

// O QUE O ACAMPAMENTO PODE GANHAR: as construções, pagas com o material que a bancada guarda (só o que o vale nunca
// deixa acabar), uma nova de cada vez; e as lembranças das experiências descobertas no vale.

const none = (): number => 0;

describe('as peças do lar', () => {
  it('toda construção custa só material que nunca acaba, e todo enfeite do caderno tem a sua', () => {
    for (const b of HOME_BUILDS.filter((x) => !x.experience)) {
      expect(Object.keys(b.cost ?? {}).length, b.kind).toBeGreaterThan(0);
      for (const m of Object.keys(b.cost ?? {})) expect(isBenchMaterial(m), `${b.kind}: ${m}`).toBe(true);
    }
    for (const kind of DECOR_KINDS) expect(isHomePiece(kind), kind).toBe(true);
    expect(isHomePiece('sword')).toBe(false);
  });

  it('cada experiência do vale libera uma lembrança gratuita na bancada', () => {
    const mementos = HOME_BUILDS.filter((b) => b.experience);
    expect(mementos.map((b) => b.experience).sort()).toEqual([...HOME_EXPERIENCES].sort());
    expect(mementos.map((b) => [b.experience, b.kind])).toEqual([
      ['foraging', 'rack'],
      ['painting', 'easel'],
      ['campfire', 'woodpile'],
      ['telescope', 'chart'],
    ]);
    for (const m of mementos) expect(m.cost).toBeUndefined();
  });

  it('a bancada mostra o que já se fez, UMA construção nova e as lembranças das experiências descobertas', () => {
    const recipes = HOME_BUILDS.filter((b) => !b.experience).map((b) => b.kind);
    const built = new Set<string>();
    for (const kind of recipes) {
      const menu = homeMenu(built, () => false, none, {});
      expect(menu.map((e) => e.kind)).toEqual([...built, kind]);
      expect(menu.at(-1)?.next).toBe(true);
      built.add(kind);
    }
    const all = homeMenu(built, (exp) => exp === 'painting', none, {});
    expect(all.map((e) => e.kind)).toEqual([...recipes, 'easel']);
    expect(all.find((e) => e.kind === 'easel')).toMatchObject({ state: 'ready', next: false, experience: 'painting' });
  });

  it('a carta diz se dá para pagar', () => {
    const menu = homeMenu(new Set(['log', 'tub']), () => false, none, { wood: 2 });
    expect(menu.find((e) => e.kind === 'log')?.state).toBe('ready');
    expect(menu.find((e) => e.kind === 'tub')?.state).toBe('lacking');
  });

  it('CADA PEÇA UMA VEZ SÓ: a posta sai da lista (a escada continua), e desmontada volta', () => {
    const built = new Set(['log', 'sign', 'tub']);
    const placed = new Set<string>(['log', 'sign', 'easel']);
    const count = (k: string): number => (placed.has(k) ? 1 : 0);
    const menu = homeMenu(built, (exp) => exp === 'painting', count, { wood: 9 });
    expect(menu.map((e) => e.kind)).toEqual(['tub', 'sundial']);
    expect(menu.find((e) => e.kind === 'sundial')?.next).toBe(true);
    placed.delete('sign');
    placed.delete('easel');
    const back = homeMenu(built, (exp) => exp === 'painting', count, { wood: 9 });
    expect(back.map((e) => e.kind)).toEqual(['sign', 'tub', 'sundial', 'easel']);
  });

  it('pagar tira do estoque o que custa, e nunca deixa negativo; desmontar devolve', () => {
    expect(refund({ wood: 2, charcoal: 1 }, { wood: 1, stone: 4 })).toEqual({ wood: 3, stone: 4, charcoal: 1, ore: 0 });
    expect(refund(undefined, { ore: 1 })).toEqual({ wood: 0, stone: 0, charcoal: 0, ore: 1 });
    expect(canAfford({ wood: 2, stone: 1 }, { wood: 2, stone: 1 })).toBe(true);
    expect(canAfford({ wood: 2, stone: 1 }, { wood: 3 })).toBe(false);
    expect(canAfford(undefined, {})).toBe(true);
    expect(spend({ wood: 2, stone: 1 }, { wood: 5, stone: 1, ore: 2 })).toEqual({ wood: 3, stone: 0, charcoal: 0, ore: 2 });
    expect(BENCH_MATERIALS).toEqual(['wood', 'stone', 'charcoal', 'ore']);
  });
});

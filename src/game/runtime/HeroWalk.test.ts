import { loadImage, createCanvas } from 'canvas';
import { describe, expect, it } from 'vitest';
import { HERO_FRAMES as frames, TIMINGS } from '@/game/constants';
import { CAPE_COLORS } from './homeState';
import { createHeroView, resetHeroView, tickHeroView } from './HeroView';
import { faceHero, HERO_WALKS } from './HeroWalk';

const stride = TIMINGS.walkCycleTiles;

describe('passada do Zero', () => {
  it.each([
    [0, 1, frames.walkDown, frames.idleDown],
    [0, -1, frames.walkUp, frames.idleUp],
    [1, 0, frames.walkSide, frames.idleSide],
    [-1, 0, [...frames.walkSide.slice(4), ...frames.walkSide.slice(0, 4)], frames.idleSide],
  ] as const)('completa o ciclo sem reiniciar na mudança de tile (%i,%i)', (dx, dy, cycle, idle) => {
    const hero = createHeroView();
    faceHero(hero, dx, dy, true);
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0) faceHero(hero, dx, dy, true);
      tickHeroView(hero, 16);
      expect(hero.flipX).toBe(dx < 0);
      expect(hero.frame).toBe(cycle[i % 8]);
      expect(hero.bobLift).toBe(i % 4 >= 2 ? 1 / 16 : 0);
      hero.walkDist += stride / 8;
    }
    faceHero(hero, dx, dy, false);
    expect(hero).toMatchObject({ frame: idle, walking: false, bobLift: 0 });
  });

  it('mantém o pé e a fase ao virar, mesmo quando o perfil é espelhado', () => {
    const hero = createHeroView();
    faceHero(hero, 0, 1, true);
    hero.walkDist = stride * 3 / 8;
    faceHero(hero, 1, 0, true);
    expect(hero.frame).toBe(frames.walkSide[3]);
    faceHero(hero, -1, 0, true);
    expect(hero.frame).toBe(frames.walkSide[7]);
    faceHero(hero, 0, -1, true);
    tickHeroView(hero, 200);
    expect(hero.frame).toBe(frames.walkUp[3]);
  });

  it('alterna os pés em dois toques separados e não anima parado', () => {
    const hero = createHeroView();
    faceHero(hero, 0, 1, true);
    const first = hero.frame;
    hero.walkDist += stride / 2;
    faceHero(hero, 0, 1, false);
    tickHeroView(hero, 500);
    expect(hero.frame).toBe(frames.idleDown);
    faceHero(hero, 0, 1, true);
    expect(hero.frame).not.toBe(first);
    resetHeroView(hero);
    expect(hero).toEqual(createHeroView());
  });

  it('respeita as poses de ação e as de roteiro', () => {
    const hero = createHeroView();
    faceHero(hero, 0, -1, true);
    hero.attackMs = 80;
    tickHeroView(hero, 40);
    expect(hero.frame).toBe(frames.attackUp);
    hero.walkDist = stride / 2;
    tickHeroView(hero, 40);
    expect(hero.frame).toBe(frames.walkUp[4]);
    faceHero(hero, 0, 1, false);
    hero.frame = frames.meditate;
    tickHeroView(hero, 16);
    expect(hero.frame).toBe(frames.meditate);
  });

  it('de costas, a capa cobre os braços do ombro até a altura das manoplas', async () => {
    const image = await loadImage('public/assets/characters/player/hero.png');
    const ctx = createCanvas(16, 16).getContext('2d');
    const cloth = new Set(CAPE_COLORS.map(hex => Number.parseInt(hex.slice(1), 16)));
    const outline = 0x1d2b53;
    frames.walkUp.forEach((id, pose) => {
      const cols = image.width / 16;
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(image, -(id % cols) * 16, -Math.floor(id / cols) * 16);
      const shoulder = pose % 4 >= 2 ? 9 : 10;
      for (let y = shoulder; y < shoulder + 4; y++) {
        const row = ctx.getImageData(0, y, 16, 1).data;
        let width = 0;
        for (let i = 0; i < row.length; i += 4) {
          if (!row[i + 3]) continue;
          const rgb = (row[i] << 16) | (row[i + 1] << 8) | row[i + 2];
          if (rgb === outline) continue;
          expect(cloth.has(rgb), `quadro ${id} em (${i / 4}, ${y})`).toBe(true);
          width++;
        }
        expect(width).toBeGreaterThanOrEqual(10);
      }
    });
  });

  it('a folha instalada tem poses distintas, com sola no chão e movimento do tronco', async () => {
    const image = await loadImage('public/assets/characters/player/hero.png');
    const ctx = createCanvas(16, 16).getContext('2d');
    const strip = (id: number, y: number, height: number) => {
      const cols = image.width / 16;
      ctx.clearRect(0, 0, 16, 16);
      ctx.drawImage(image, -(id % cols) * 16, -Math.floor(id / cols) * 16);
      return Buffer.from(ctx.getImageData(0, y, 16, height).data);
    };
    for (const { cycle } of Object.values(HERO_WALKS)) {
      const poses = cycle.map(id => strip(id, 0, 16).toString('hex'));
      expect(new Set(poses).size).toBe(8);
      for (const id of cycle) {
        expect(strip(id, 15, 1).some((value, i) => i % 4 === 3 && value === 255)).toBe(true);
      }
      // Mesma altura do elmo, pé oposto. Os braços ou as pregas da capa mudam acima da cintura.
      for (const [y, height] of [[10, 3], [14, 2]]) {
        expect(strip(cycle[0], y, height)).not.toEqual(strip(cycle[4], y, height));
      }
    }
  });
});

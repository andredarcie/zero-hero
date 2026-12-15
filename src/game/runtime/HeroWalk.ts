import { HERO_FRAMES as frames, TIMINGS } from '@/game/constants';
import type { HeroView } from './HeroView';

export const HERO_WALKS = {
  down: { idle: frames.idleDown, attack: frames.attack, cycle: frames.walkDown },
  up:   { idle: frames.idleUp, attack: frames.attackUp, cycle: frames.walkUp },
  side: { idle: frames.idleSide, attack: frames.attack, cycle: frames.walkSide },
} as const;

const STEP = TIMINGS.walkCycleTiles / 2;
const POSES_PER_STEP = frames.walkDown.length / 2;

/** O passo muda de desenho ao virar, mas continua apoiado na mesma perna. */
export function poseWalk(hero: HeroView): void {
  const { cycle } = HERO_WALKS[hero.walkFacing];
  // Espelhar o perfil também troca o lado do corpo mais perto da câmera.
  const offset = hero.flipX ? POSES_PER_STEP : 0;
  const pose = Math.floor(hero.walkDist / STEP * POSES_PER_STEP + 1e-8);
  hero.frame = cycle[(pose + offset) % cycle.length];
  // Na passagem e no impulso, o ombro sobe um pixel dentro da própria arte.
  hero.bobLift = pose % POSES_PER_STEP >= 2 ? 1 / 16 : 0;
}

export function faceHero(hero: HeroView, dx: number, dy: number, moving: boolean): void {
  hero.walkFacing = dy < 0 ? 'up' : dy > 0 || dx === 0 ? 'down' : 'side';
  hero.flipX = hero.walkFacing === 'side' && dx < 0;
  if (moving) {
    poseWalk(hero);
  } else {
    // Guarde só o próximo pé de contato. Dois toques curtos alternam os pés,
    // sem carregar para a retomada uma pose de passagem interrompida.
    if (hero.walking) hero.walkDist = (Math.round(hero.walkDist / STEP) % 2) * STEP;
    hero.frame = HERO_WALKS[hero.walkFacing].idle;
    hero.bobLift = 0;
  }
  hero.walking = moving;
}

import { HERO_FRAMES } from '@/game/constants';
import { HERO_WALKS, poseWalk } from './HeroWalk';

/**
 * The hero's whole visual state — plain data, no 2D GameObject.
 *
 * The hero used to be an INVISIBLE 2D sprite that drew nothing: it carried the state
 * (position, frame, flip, tint, alpha) and `syncHeroBillboard` mirrored it onto the 3D
 * billboard the player actually sees. Now the state simply IS the state, and the billboard
 * is its only view. The engine still animates it — tweens take any object, not just GameObjects —
 * so the breathing, the lunge of a swing and every cut-scene move keep working.
 * The one thing a plain object cannot borrow from the engine is the animation component, so the
 * walk cycle is ticked here (see tickHeroView).
 */
export interface HeroView {
  /** Screen px: the centre pin the hero is nailed to. */
  x: number;
  y: number;
  /** One tile on screen. The hero's FEET sit half a tile below (x, y). */
  sizePx: number;
  /**
   * Breathing squash/stretch, 1 = at rest. The billboard grows out of its planted feet, so
   * scaleY never shifts the foot line — the old sprite had to flip its origin to the bottom
   * (and shift y half a tile back) to get the same thing.
   */
  scaleX: number;
  scaleY: number;
  alpha: number;
  frame: number;
  flipX: boolean;
  /** null = no tint. */
  tint: number | null;
  walking: boolean;
  /** Distância em tiles, contínua nas viradas e entre passos. */
  walkDist: number;
  walkFacing: keyof typeof HERO_WALKS;
  /** Deslocamento dos ombros desenhado no quadro, para alinhar os itens carregados. */
  bobLift: number;
  /** Elevação do corpo inteiro nas cenas (portal, queda, meditação). */
  lift: number;
  /**
   * Screen-plane rotation in degrees, 0 = upright. Only the portal turns it: a billboard has no
   * yaw (see the robotic arm's `dir`), so this spins the ART in the camera plane — which is
   * exactly what a body tumbling into a vortex does, and the one case where the billboard's
   * lack of a third axis is the right answer instead of a limitation.
   */
  spin: number;
  /**
   * A INVESTIDA DO GOLPE, em tiles — o corpo do herói indo atrás da lâmina.
   *
   * Ele não fazia nada ao golpear: a espada varria e o corpo ficava parado, então os 160ms em que
   * o golpe prende os pés (SWING_ROOT_MS) liam como TRAVAMENTO em vez de esforço. Um deslocamento
   * curto para a frente, que sai rápido e volta devagar, é o que transforma a raiz em peso.
   *
   * Em tiles e aplicado na POSIÇÃO do billboard (syncHeroBillboard), nunca no `x/y` de tela: aquele
   * par pertence ao arremesso de dano, que tem o próprio tween e o próprio repin — os dois brigando
   * pelo mesmo campo é o tipo de bug que só aparece quando se apanha no meio de um golpe.
   */
  lungeX: number;
  lungeY: number;
  /**
   * Quanto tempo ainda resta da POSE DE ATAQUE, em ms (0 = não está golpeando).
   *
   * É um relógio e não um booleano porque quem liga a pose (o golpe) e quem a desliga (o tempo)
   * são coisas diferentes: o botão não sabe quando o gesto acaba, e amarrar o desligamento a um
   * `delayedCall` deixaria a pose presa se um segundo golpe saísse antes do primeiro terminar.
   * Contado em `tickHeroView`, junto com o resto do que anima o corpo.
   */
  attackMs: number;
}

export const createHeroView = (): HeroView => ({
  x: 0,
  y: 0,
  sizePx: 1,
  scaleX: 1,
  scaleY: 1,
  alpha: 1,
  frame: HERO_FRAMES.idleDown,
  flipX: false,
  tint: null,
  walking: false,
  walkDist: 0,
  walkFacing: 'down',
  bobLift: 0,
  lift: 0,
  spin: 0,
  lungeX: 0,
  lungeY: 0,
  attackMs: 0,
});

/**
 * Devolve o heroi ao estado de nascenca, sem trocar o OBJETO.
 *
 * O `hero` da GameScene e um campo `readonly` inicializado uma vez — e o motor REUSA a mesma
 * instancia de cena num `scene.restart()`. Entao tudo o que uma cena escreveu aqui (o alpha da
 * morte, o tint do dano, e agora a escala 0.001 e o giro que a succao do portal deixam) chega
 * inteiro na cena seguinte. O heroi do level novo nascia invisivel.
 *
 * `x`, `y` e `sizePx` ficam de fora porque nao sao estado do heroi: sao recalculados todo frame
 * a partir da camera e do tile (GameScene.render3D escreve `sizePx`, syncHeroBillboard le).
 */
export const resetHeroView = (hero: HeroView): void => {
  const born = createHeroView();
  hero.scaleX = born.scaleX;
  hero.scaleY = born.scaleY;
  hero.alpha = born.alpha;
  hero.frame = born.frame;
  hero.flipX = born.flipX;
  hero.tint = born.tint;
  hero.walking = born.walking;
  hero.walkDist = born.walkDist;
  hero.walkFacing = born.walkFacing;
  hero.bobLift = born.bobLift;
  hero.lift = born.lift;
  hero.spin = born.spin;
  hero.lungeX = born.lungeX;
  hero.lungeY = born.lungeY;
  hero.attackMs = born.attackMs;
};

/** O gesto tem prioridade. Ociosidade deixa as poses de roteiro e meditação intactas. */
export const tickHeroView = (hero: HeroView, deltaMs: number): void => {
  if (hero.attackMs > 0) {
    hero.attackMs = Math.max(0, hero.attackMs - deltaMs);
    const clip = HERO_WALKS[hero.walkFacing];
    if (hero.attackMs > 0) {
      hero.frame = clip.attack;
      hero.bobLift = 0;
      return;
    }
    hero.frame = clip.idle;
  }
  if (hero.walking) poseWalk(hero);
};

/** The hero's foot line in screen px — where the billboard plants him on the ground. */
export const heroFootY = (hero: HeroView): number => hero.y + hero.sizePx * 0.5;

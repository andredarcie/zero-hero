// O FOGO DO VALE: a chama que passa de um tile ao vizinho, o graveto aceso largado no chão, acender uma fogueira, as
// fogueiras que seguem o relógio e os vizinhos que as cuidam.

import * as Engine from '@/game/engine';
import { adventureState } from '@/game/runtime/adventureState';
import { getDay, getTimeOfDay } from '@/game/runtime/timeOfDay';
import { CampfireObject } from '@/game/objects/CampfireObject';
import { getSoundManager } from '@/game/audio/SoundManager';
import { FireVisitor } from '@/game/entities/FireVisitor';
import type { GameScene } from '../GameScene';
import { CARDINAL_DIRS } from './sceneDefs';

// How long a burning tile takes to set its neighbours alight. Slow enough that the fire is a
// thing you WATCH travel, fast enough that a fuse pays off inside one held thought. See
// GameScene.scheduleFireSpread.
const FIRE_SPREAD_MS = 850;


/** O que FireSpread usa de GameScene (e a cena do motor, que ele passa a quem monta objetos do mundo). */
export type FireSpreadHost = Engine.Scene & Pick<GameScene,
  'adventure' | 'save' | 'camp' | 'delivery' | 'itemManager' | 'npcManager' | 'playerWorld' | 'props' | 'query' | 'questSetup'
  | 'sparkle' | 'time'
>;

export class FireSpread {
  // As fogueiras que um pedido deixou acesas para sempre (a do Marco): o relogio nao as apaga.
  public readonly keptLitFires = new Set<CampfireObject>();
  /** O vizinho indo acender a fogueira dele (ver fireKeeperLights). */
  public readonly fireKeepers = new Map<CampfireObject, { visitor: FireVisitor; timers: Engine.Time.TimerEvent[] }>();

  public constructor(private readonly host: FireSpreadHost) {}

  public lightCampfire(cf: CampfireObject, wx: number, wy: number): void {
    if (cf.isLit) return;
    if (!cf.light()) return;
    this.startFuel(cf);
    adventureState().found.add('campfire');
    this.host.save.persistAdventure();
    getSoundManager().nature.playIgnite();
    this.host.sparkle.spawnFireHitEffect(wx, wy);
    this.host.sparkle.softWash(0xffc86e, 0.12, 900);
  }

  // ── Fire spread ────────────────────────────────────────────────────────────
  // Fire is the one system in this world the player STEERS instead of unlocks. Everything
  // else here is a lock and a key — bump the rock with the pickaxe, the tree with the axe —
  // a 1:1 table with exactly one right answer. Fire is
  // different: it travels on its own, through whatever will carry it, and it does not care
  // what you still needed. So the question stops being "which item?" and becomes "what will
  // this reach, and what do I have to cut away first so it doesn't?".
  //
  // The fuel graph is: tall grass, dry bushes, and BUILT BRIDGES (they are wood — see
  // WaterObject.burn). Stone, water, lava and bare ground are firebreaks; the scythe and the
  // axe MAKE firebreaks, which is what finally gives them a use beyond opening their own tile.
  //
  // A DEAD CAMPFIRE catches from an adjacent flame — that is the whole point. It means a fire
  // can be lit WITHOUT the hero ever standing next to it: lay a path of fuel and let the fire
  // walk there. But a LIT campfire never spreads outward: it is a sink, not a source.
  // Otherwise every hearth in the world would set its own meadow alight the moment it was lit.
  public scheduleFireSpread(wx: number, wy: number): void {
    this.host.time.delayedCall(FIRE_SPREAD_MS, () => {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        this.igniteFlammableAt(wx + dx, wy + dy);
      }
    });
  }

  /**
   * A versao CONDICIONAL do scheduleFireSpread, para um graveto ACESO pousado no chao. Um
   * arbusto que agendou espalhamento ainda esta queimando quando o fusivel de FIRE_SPREAD_MS
   * vence — mas um ITEM pode ter sido recolhido nesse meio-tempo, e fogo nao nasce de um tile vazio.
   * O teste no DISPARO (hasLitItemAt) tambem cobre o caso-borda do deposito com combustivel
   * exatamente zero: pousa como madeira apagada e nao arma espalhamento nenhum.
   */
  public scheduleGroundTorchSpread(wx: number, wy: number): void {
    this.host.time.delayedCall(FIRE_SPREAD_MS, () => {
      if (!this.host.itemManager?.hasLitItemAt(wx, wy)) return;
      for (const [dx, dy] of CARDINAL_DIRS) {
        this.igniteFlammableAt(wx + dx, wy + dy);
      }
    });
  }

  /**
   * Set alight whatever burns on this tile, and chain the spread onward from it. Each object's
   * own ignite() refuses if it is already burning or spent, which is what terminates the chain.
   * Returns true if something caught here.
   */
  private igniteFlammableAt(wx: number, wy: number): boolean {
    const bush = this.host.query.getDryBushAt(wx, wy);
    if (bush?.ignite()) {
      this.host.sparkle.spawnFireHitEffect(wx, wy);
      this.scheduleFireSpread(wx, wy);
      return true;
    }

    const grass = this.host.query.getTallGrassAt(wx, wy);
    if (grass?.ignite()) {
      this.host.sparkle.spawnFireHitEffect(wx, wy);
      this.scheduleFireSpread(wx, wy);
      return true;
    }

    // A bridge is wood: it carries the flame across the water and is eaten doing it.
    const water = this.host.query.getWaterAt(wx, wy);
    if (water?.burn()) {
      this.host.sparkle.spawnFireHitEffect(wx, wy);
      this.scheduleFireSpread(wx, wy);
      return true;
    }

    // The destination. Fire stops here — a lit hearth does not go on to burn the world down.
    const campfire = this.host.query.getCampfireAt(wx, wy);
    if (campfire && !campfire.isLit && !campfire.isHeldCold) {
      this.lightCampfire(campfire, wx, wy);
      return true;
    }

    return false;
  }

  public startFuel(fire: CampfireObject): void {
    if (!this.host.adventure) return;
    adventureState().fireUntil[fire.worldX + ',' + fire.worldY] = getDay() + getTimeOfDay() + 0.5;
  }

  public restoreFuel(): void {
    if (!this.host.adventure) return;
    const fuel = adventureState().fireUntil;
    for (const fire of [...this.host.props.campfires, ...this.host.props.hearths]) {
      const key = fire.worldX + ',' + fire.worldY;
      if (fuel[key] === undefined && fire.isLit) this.startFuel(fire);
      fire.setClockLit(fuel[key] > getDay() + getTimeOfDay());
    }
  }

  public syncCampfiresToClock(): void {
    if (!this.host.adventure || this.host.camp.rest.isResting) return;
    const fuel = adventureState().fireUntil;
    const now = getDay() + getTimeOfDay();
    for (const fire of [...this.host.props.campfires, ...this.host.props.hearths]) {
      if (fire === this.host.questSetup.lumberQuest?.fire) continue;
      const key = fire.worldX + ',' + fire.worldY;
      if (!fire.isLit) {
        if (fuel[key]) fuel[key] = 0;
        continue;
      }
      if (fuel[key] <= now) {
        fire.extinguish();
        fuel[key] = 0;
        this.host.save.persistAdventure();
      }
    }
  }
}

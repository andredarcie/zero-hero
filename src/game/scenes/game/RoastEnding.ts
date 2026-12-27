// O FIM: a fogueira do jardim que só o herói acende, o espeto, o marshmallow, e a cena que leva aos créditos (e deles
// à manhã seguinte no acampamento: MorningAfter).

import { HERO_FRAMES } from '@/game/constants';
import { isNightTime, setTimeOfDay } from '@/game/runtime/timeOfDay';
import { CampfireObject } from '@/game/objects/CampfireObject';
import { ROAST_STICK_DONE_TEXTURE, ROAST_STICK_TEXTURE } from '@/game/render3d/cozyTextures';
import { getSoundManager } from '@/game/audio/SoundManager';
import { HearthReunion } from '@/game/entities/HearthReunion';
import { adventureState } from '@/game/runtime/adventureState';
import type { GameScene } from '../GameScene';
import { Billboard3D } from '@/game/render3d/Billboard3D';
import { INTRO_CLOCK } from './sceneDefs';

/** O que RoastEnding usa de GameScene. */
export type RoastEndingHost = Pick<GameScene,
  'actions' | 'adventure' | 'camp' | 'carry' | 'cinema' | 'cutsceneActive' | 'dialog' | 'fire' | 'arc'
  | 'hero' | 'heroBillboard' | 'life' | 'morning' | 'movementController' | 'npcManager'
  | 'playerWorld' | 'props' | 'query' | 'questSetup' | 'save' | 'sparkle' | 'steps'
  | 'tweens' | 'world3d'
>;

export class RoastEnding {
  /** Todo mundo em volta da fogueira do fim. */
  public reunion?: HearthReunion;
  public roasting = false;
  public roastStick?: Billboard3D;
  private skewer?: Billboard3D;

  public constructor(private readonly host: RoastEndingHost) {}

  public setSkewer(hearth?: CampfireObject): void {
    this.skewer?.destroy();
    this.skewer = undefined;
    if (!hearth || this.host.arc.has('ending')) return;
    this.skewer = this.host.world3d?.objects.addBillboard('wood-icon', 0)
      .setPosition(hearth.worldX - 0.28, hearth.worldY + 0.26)
      .setDisplaySize(0.42, 0.42);
  }

  public tendHearthAt(wx: number, wy: number): boolean {
    const hearth = this.host.query.getHearthAt(wx, wy);
    if (!hearth || !this.host.arc.has('gate')) return false;
    // Depois dos creditos ela vira uma fogueira como as outras: quem cuida dela e restAtFireAt.
    if (this.host.arc.has('ending')) return false;
    if (this.host.cutsceneActive) return true;
    if (!hearth.isLit) {
      void this.lightHearth(hearth, wx, wy);
      return true;
    }
    void this.playRoastEnding(hearth, wx, wy);
    return true;
  }

  /** Acender a fogueira do fim: tres faiscas, a chama pegando aos poucos, e o calor. */
  private async lightHearth(hearth: CampfireObject, wx: number, wy: number): Promise<void> {
    this.host.cutsceneActive = true;
    this.host.steps.stopBreathing();
    for (let i = 0; i < 3; i += 1) {
      this.host.hero.frame = HERO_FRAMES.attack;
      getSoundManager().work.playRockSmash();
      this.host.sparkle.spawnFireHitEffect(wx, wy);
      await this.host.cinema.wait(180);
      this.host.hero.frame = HERO_FRAMES.idleDown;
      await this.host.cinema.wait(320);
    }
    await new Promise<void>((resolve) => {
      const grow = { t: 0 };
      this.host.tweens.add({
        targets: grow, t: 1, duration: 1600, ease: 'Sine.easeIn',
        onUpdate: () => hearth.igniteProgress(grow.t),
        onComplete: () => resolve(),
      });
    });
    hearth.light();
    this.host.fire.startFuel(hearth);
    adventureState().found.add('campfire');
    this.host.arc.reach('hearth');
    getSoundManager().nature.playHearthCatch();
    this.host.sparkle.spawnFireHitEffect(wx, wy);
    this.host.sparkle.softWash(0xffd28c, 0.22, 1400);
    this.host.save.persistAdventure();
    this.host.cutsceneActive = false;
  }

  /**
   * O FIM. Ele senta na frente do fogo, espeta um marshmallow no graveto e o segura sobre a chama.
   * Ele doura aos poucos, os vaga-lumes passam, a brisa mexe no mato. Ninguem diz nada por
   * um tempo — e entao o quadro escurece e os creditos sobem.
   */
  private async playRoastEnding(
    hearth: CampfireObject, wx: number, wy: number,
  ): Promise<void> {
    const w3 = this.host.world3d;
    const hb = this.host.heroBillboard;
    if (!w3 || !hb) return;
    this.host.cutsceneActive = true;
    this.roasting = true;
    this.host.arc.reach('ending');
    this.skewer?.destroy();
    this.skewer = undefined;
    this.host.carry.updateBackItem();
    this.host.carry.backItemBb?.setVisible(false);
    this.host.actions.actionButtons?.setVisible(false);
    this.host.actions.controlsHint?.destroy();
    this.host.actions.controlsHint = undefined;
    // O SAVE SO APRENDE O FIM QUANDO OS CREDITOS SOBEM (la embaixo).
    this.host.steps.stopBreathing();
    getSoundManager().music.fadeMusicOut();

    // Mais tarde, naquela noite: o mundo apaga um instante e volta escuro, so o fogo e os
    // vaga-lumes acesos.
    await this.host.cinema.fadeWorld(0, 1, 900);
    setTimeOfDay(INTRO_CLOCK);
    this.host.life.ambienceClockMs = 0;
    this.host.props.campfiresFollowNight = !isNightTime();
    this.host.fire.syncCampfiresToClock();
    if (!hearth.isLit) hearth.light();
    // No corte para o escuro, ele já está acima do fogo, olhando para baixo: de frente para a câmera,
    // e com a roda dos amigos à vista.
    if (!this.host.query.isSolidForEntities(wx, wy - 1)) {
      this.host.playerWorld.worldX = wx;
      this.host.playerWorld.worldY = wy - 1;
      this.host.movementController?.interruptMovement(wx, wy - 1);
      await this.host.cinema.wait(60);
    }
    // SENTADO: o corpo baixa e alarga um pouco (a pose de quem dobrou os joelhos na frente do
    // fogo), de frente para a chama.
    const toFire = { dx: Math.sign(wx - this.host.playerWorld.worldX), dy: Math.sign(wy - this.host.playerWorld.worldY) };
    this.host.cinema.scriptFace(toFire.dx, toFire.dy);
    this.host.hero.scaleY = 0.84;
    this.host.hero.scaleX = 1.04;
    const stick = w3.objects.addBillboard(ROAST_STICK_TEXTURE, 0, { centered: true })
      .setDisplaySize(0.62, 0.62);
    const stickAt = (): void => {
      stick.setPosition(hb.x + toFire.dx * 0.55 + 0.08, hb.y + toFire.dy * 0.42 + 0.06);
    };
    stickAt();
    stick.setElevation(0.42);
    this.roastStick = stick;
    await this.host.cinema.fadeWorld(1, 0, 1800);

    // O espeto balanca devagar sobre a chama — a mao de quem nao tem pressa nenhuma.
    this.host.tweens.add({ targets: stick, elevation: 0.5, duration: 1400, ease: 'Sine.easeInOut', yoyo: true, repeat: -1 });
    const quietly = async (beats: number): Promise<void> => {
      for (let i = 0; i < beats; i += 1) {
        await this.host.cinema.wait(900);
        stickAt();
        if (i % 2 === 0) this.host.sparkle.spawnFireHitEffect(wx, wy);
        this.host.world3d?.objects.rustleDecor(this.host.playerWorld.worldX - 1, this.host.playerWorld.worldY);
        this.host.world3d?.objects.rustleDecor(this.host.playerWorld.worldX + 1, this.host.playerWorld.worldY + 1);
      }
    };
    await quietly(6);
    // E então, sem aviso, os amigos. A câmera abre um pouco, para caber a roda inteira.
    void this.host.cinema.dollyTo(1.2, 2400);
    // Dourou.
    stick.setTexture(ROAST_STICK_DONE_TEXTURE, 0);
    getSoundManager().ui.playSingingBowl();
    this.host.sparkle.spawnFireHitEffect(wx, wy);
    await this.host.cinema.wait(2400);

    void this.host.cinema.dollyTo(1, 1200);
    this.host.save.persistAdventure();
    // Debaixo da tela dos créditos o mundo também escurece: quando ela some, a fogueira não reaparece por um instante
    // antes de a cena recomeçar na manhã seguinte.
    void this.host.cinema.fadeWorld(0, 1, 2400);
    this.host.cinema.rollCredits(this.host.adventure ? () => this.host.morning.restartAtCamp() : undefined);
  }
}

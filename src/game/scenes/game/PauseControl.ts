// A PAUSA: abrir o menu (o jogo para por baixo) e fechar (ele volta); o ajuste do zoom, que abre das opções; e o
// caderno das conversas, que abre do menu.

import { PauseMenu } from '@/game/runtime/PauseMenu';
import { Basket } from '@/game/runtime/Basket';
import { isMushroomKind } from '@/game/fungi/fungi';
import { ZoomSetup } from '@/game/runtime/ZoomSetup';
import { adventureState } from '@/game/runtime/adventureState';
import { getSoundManager } from '@/game/audio/SoundManager';
import * as Engine from '@/game/engine';
import type { GameScene } from '../GameScene';
import { PauseTouchButton } from '@/game/runtime/PauseMenu';

/** O que PauseControl usa de GameScene (e a cena do motor, que ele passa a quem monta objetos do mundo). */
export type PauseControlHost = Engine.Scene & Pick<GameScene,
  'props' | 'playerWorld' | 'sparkle' | 'actions' | 'adventure' | 'camp' | 'cutsceneActive' | 'dialog' | 'dialogCam'
  | 'forage' | 'hand' | 'heldItem' | 'orders' | 'save' | 'scene' | 'view' | 'world3d'
>;

export class PauseControl {
  // Pause: the DOM menu (only while open) + the always-there touch button on mobile. While
  // the menu is up the scene is hard-paused (scene.pause() — update, tweens, timers, anims
  // all freeze on the current frame); the DOM keeps working because it lives off-canvas.
  public pauseMenu?: PauseMenu;
  public pauseTouchButton?: PauseTouchButton;
  /** O ajuste do zoom, aberto das opções por cima do jogo parado (ver ZoomSetup). */
  public zoomSetup?: ZoomSetup;
  /** A cesta de cogumelos, aberto do menu por cima do jogo parado (ver Basket). */
  public basket?: Basket;

  public constructor(private readonly host: PauseControlHost) {}

  public openPauseMenu(): void {
    // Never pause over another modal state — their overlays own ESC/scrim already, and the
    // dialog camera pan must not be frozen midway.
    if (this.pauseMenu || this.host.dialog.dialogOpen || this.host.dialogCam.camShifting
      || this.host.hand.itemGetOpen || this.host.cutsceneActive
      || this.host.camp.notebook.overlay || this.host.camp.sketching.overlay
      || this.host.camp.home.isOpen || this.host.camp.build.isOpen
      || this.host.camp.meditation.active || this.host.forage.foraging
      || this.host.orders.orderOverlay) return;
    // A bolsa e a pausa nunca convivem: uma congela o mundo e a outra existe justamente por nao
    // congelar. Quem abre a pausa fecha a bolsa (sem equipar nada — fechar nao e confirmar).
    this.pauseTouchButton?.setVisible(false);
    this.host.actions.actionButtons?.setVisible(false);
    // scene.get('title') is undefined in the editor playtest config; without it "quit" would
    // have nowhere to go, so the entry is hidden.
    const canQuit = Boolean(this.host.scene.get('title'));
    this.pauseMenu = new PauseMenu(this.host, {
      onResume: () => this.closePauseMenu(),
      onQuit: canQuit ? () => this.quitToTitle() : undefined,
      onZoom: () => this.openZoomSetup(),
      onBasket: this.host.adventure ? () => this.openBasket() : undefined,
    });
    this.host.actions.useBufferMs = 0;
    this.host.scene.pause();
  }

  private quitToTitle(): void {
    this.closePauseMenu();
    this.host.cutsceneActive = true;
    getSoundManager().music.stopMusic();
    getSoundManager().ambience.stopAmbience();
    this.host.save.persistAdventure();
    const camera = this.host.cameras.main;
    camera.once(Engine.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.host.scene.start('title'));
    camera.fadeOut(400, 0, 0, 0);
  }

  /**
   * O AJUSTE DO ZOOM: o menu some, o quadro parado fica, e a régua mexe nele. A cena está pausada e não desenha
   * sozinha, então cada mudança desenha UM quadro à mão, com o tempo parado (delta 0) e a câmera pulando para o zoom
   * novo em vez de deslizar — o mundo não anda um passo. O OK devolve as opções, com o valor novo na linha.
   */
  private openZoomSetup(): void {
    if (!this.pauseMenu || this.zoomSetup) return;
    this.pauseMenu.suspend();
    this.zoomSetup = new ZoomSetup({
      redraw: () => {
        this.host.world3d?.cam.snapZoom();
        this.host.view.render3D(0, 0);
      },
      onDone: () => this.closeZoomSetup(),
    });
  }

  private closeZoomSetup(): void {
    this.zoomSetup?.destroy();
    this.zoomSetup = undefined;
    this.pauseMenu?.wake();
  }

  private openBasket(): void {
    if (!this.pauseMenu || this.basket) return;
    this.pauseMenu.suspend();
    const { worldX: x, worldY: y } = this.host.playerWorld;
    const fire = [...this.host.props.campfires, ...this.host.props.hearths].find(f =>
      f.isLit && Math.abs(f.worldX - x) + Math.abs(f.worldY - y) === 1);
    const held = this.host.heldItem;
    const heldMushroom = isMushroomKind(held) ? {
      kind: held,
      putBack: () => {
        adventureState().basket.push(held);
        this.host.hand.clearHeldItem();
        this.host.save.persistAdventure();
        getSoundManager().ui.playItemStash();
        this.closePauseMenu();
      },
    } : undefined;
    this.basket = new Basket(Boolean(fire), (kind, action) => {
      const st = adventureState();
      const index = st.basket.indexOf(kind);
      if (index < 0 || (action !== 'take' && !fire)) return;
      st.basket.splice(index, 1);
      if (action === 'take') this.host.hand.takeIntoHand(kind);
      else st.found.add(action);
      this.host.save.persistAdventure();
      this.closePauseMenu();
      if (action === 'take') {
        getSoundManager().ui.playItemStash();
        return;
      }
      if (!fire) return;
      this.host.sparkle.spawnFireHitEffect(fire.worldX, fire.worldY);
      this.host.sparkle.spawnHearts(x, y);
      if (action === 'tea') getSoundManager().ui.playCozyChime();
      else getSoundManager().nature.playIgnite();
    }, () => {
      this.basket = undefined;
      this.pauseMenu?.wake();
    }, heldMushroom);
  }

  private closePauseMenu(): void {
    if (!this.pauseMenu) return;
    this.zoomSetup?.destroy();
    this.zoomSetup = undefined;
    this.basket?.destroy();
    this.basket = undefined;
    this.pauseMenu.destroy();
    this.pauseMenu = undefined;
    this.pauseTouchButton?.setVisible(true);
    this.host.actions.actionButtons?.setVisible(true);
    this.host.scene.resume();
  }
}

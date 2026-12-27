// O DESCANSO E A COMPANHIA: sentar na fogueira, dormir no acampamento, o banco com vista, bater numa porta, o vizinho
// que traz chá e o que vem sentar junto, o chá de cogumelo da Shui, e a foice da Morte.

import { tLines, type I18nLine } from '@/game/i18n/i18n';
import { canStep } from '@/game/world/relief';
import { findVisitPath, type VisitTile } from '@/game/world/visitPath';
import { CAMP_BED, CAMP_RING } from '@/game/objects/HeroCamp';
import { CAMP_SEAT_LIFT } from '@/game/objects/CampPieces';
import { getSoundManager } from '@/game/audio/SoundManager';
import { getDialog, getDialogVoice } from '@/game/world/WorldData';
import { pathStaysOpen } from '@/game/runtime/homeGrid';
import type { ValleyFind } from '@/game/objects/ValleyFinds';
import type * as Engine from '@/game/engine';
import type { GameScene } from '../GameScene';
import { isNightTime, isSleepTime, setTimeScale } from '@/game/runtime/timeOfDay';
import { CatCare } from '@/game/systems/CatCare';
import { AnimalSketching } from './AnimalSketching';
import { BuildMode } from './BuildMode';
import { CampHome } from './CampHome';
import { CampNotebook } from './CampNotebook';
import { Meditation } from './Meditation';
import { SeaWatch } from './SeaWatch';
import { ShuiTea } from './ShuiTea';
import { StoneSkipping } from './StoneSkipping';
import { Resting } from '@/game/systems/Resting';
import { USE_COOLDOWN_MS } from './sceneDefs';

/** O passo para cima do banco: sem pressa, mas sem a cerimônia da abertura. */
const FIND_STEP_MS = 300;

/** O que CampLife usa de GameScene (e a cena do motor, que ele passa a quem monta objetos do mundo). */
export type CampLifeHost = Engine.Scene & Pick<GameScene,
  'actions' | 'adventure' | 'arc' | 'bumps' | 'camera' | 'cameraLook' | 'cameraLookBlend' | 'camp' | 'carry' | 'cinema'
  | 'cutsceneActive' | 'debris' | 'dialog' | 'dialogCam' | 'groundItems' | 'hand' | 'heldItem' | 'hero' | 'inventory'
  | 'itemManager' | 'movementController' | 'npcManager' | 'orders' | 'pause' | 'playerWorld' | 'props' | 'query'
  | 'questSetup' | 'save' | 'scene' | 'seenDialogKeys' | 'seenItems' | 'sparkle' | 'steps' | 'tileSize' | 'torch'
  | 'uiTileSize' | 'valley' | 'verbs' | 'view' | 'world3d'
>;

export class CampLife {
  // O DESCANSO (systems/Resting): sentado numa fogueira, num banco com vista, ao lado do telescópio, ou dormindo no
  // colchão do acampamento — com a Morte vindo nas noites de lá.
  public readonly rest: Resting;
  // A COMPANHIA: o gato que chega com o primeiro favor (e o barril dele), e o vizinho que vem sentar na fogueira.
  public readonly catCare: CatCare;
  // O CADERNO DE CAMPO em cima do colchão: a coleção de tudo que o herói já pegou e dos bichos que ele desenhou.
  public readonly notebook: CampNotebook;
  // O LAZER: desenhar os bichos do vale no caderno, quicar pedra na água, e meditar na pedra do alto da colina.
  public readonly sketching: AnimalSketching;
  public readonly skipping: StoneSkipping;
  public readonly meditation: Meditation;
  // O CHÁ DA SHUI, quando o pedido dos cogumelos fecha: o cogumelo que veio na cesta, a viagem, a volta.
  public readonly tea: ShuiTea;
  // OLHAR O MAR: a cadeira do guarda-sol da praia do norte (SeaWatch).
  public readonly seaWatch: SeaWatch;
  // O LAR: a bancada que guarda o material, as peças postas, o mato cortado, o nome na chegada (CampHome), e o modo de
  // construção da bancada, com o jogo parado e a grade no chão (BuildMode).
  public readonly home: CampHome;
  public readonly build: BuildMode;

  public constructor(private readonly host: CampLifeHost) {
    this.tea = new ShuiTea(host);
    this.home = new CampHome(host);
    this.build = new BuildMode(host);
    // o mato que volta só fecha um tile se a grade disser que ninguém fica preso (o caminho até as peças e a saída)
    this.home.grassCanClose = (x, y) => pathStaysOpen(this.build.world(), { x, y });
    this.sketching = new AnimalSketching(host);
    this.skipping = new StoneSkipping(host);
    this.meditation = new Meditation(host);
    this.notebook = new CampNotebook(host, this.sketching);
    this.rest = new Resting({
      scene: this.host,
      hero: this.host.hero,
      heroTile: () => ({ x: this.host.playerWorld.worldX, y: this.host.playerWorld.worldY }),
      setTimeScale: (scale) => setTimeScale(scale),
      isSleepTime: () => isSleepTime(),
      isNightTime: () => isNightTime(),
      settleBody: () => {
        this.host.steps.stopBreathing();
        this.host.movementController?.hold(true);
        this.host.actions.controlsHint?.destroy();
        this.host.actions.controlsHint = undefined;
      },
      dropStep: () => this.host.movementController?.interruptMovement(this.host.playerWorld.worldX, this.host.playerWorld.worldY),
      freeFeet: () => {
        this.host.movementController?.interruptMovement(this.host.playerWorld.worldX, this.host.playerWorld.worldY);
        this.host.movementController?.hold(false);
      },
      dolly: (factor, ms) => { void this.host.cinema.dollyTo(factor, ms); },
      vignette: (level, ms) => this.host.cinema.setVignette(level, ms),
      listenKeys: (onKey) => {
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
      },
      hideBackItem: () => { this.host.carry.backItemBb?.setVisible(false); },
      dirt: (x, y, count) => this.host.debris.spawnDirtBurst(x, y, count),
      snoreSpot: () => {
        if (!this.host.camera) return null;
        const at = this.host.camera.tileToScreen(this.host.playerWorld.worldX, this.host.playerWorld.worldY, this.host.tileSize);
        return { x: at.x - this.host.tileSize * 0.45, y: at.y - this.host.tileSize * 0.45, px: Math.max(1, Math.round(this.host.tileSize / 24)) };
      },
      onStoodUp: (was) => {
        if (was.sleeping) this.host.carry.updateBackItem();
        if (was.atFind) {
          this.host.cameraLook = undefined;
          this.seaWatch.stoodUp();
          // do assento baixo (o tronco) o corpo desce para o chão
          if (this.host.hero.lift > 0) this.host.tweens.add({ targets: this.host.hero, lift: 0, duration: 220, ease: 'Quad.easeIn' });
        }
        this.host.questSetup.clearMug();
        this.host.actions.useBufferMs = 0;
        this.host.actions.useCooldownMs = USE_COOLDOWN_MS;
      },
      sendGuestHome: () => {},
      keepGuestForSky: () => {},
      canVisit: () => false,
      heard: (key) => this.host.seenDialogKeys.has(key),
      hear: (key) => { this.host.seenDialogKeys.add(key); },
      persist: () => this.host.save.persistAdventure(),
      growOvernight: () => { this.host.questSetup.painterQuest?.growOvernight(); },
      isSolid: (x, y) => this.host.query.isSolidForEntities(x, y),
      guestTile: () => null,
      smoke: (x, y) => this.host.debris.spawnSmokePuff(x, y),
      deathSays: (_body, _lines, onClosed) => { onClosed(); },
      cutscene: (on) => {
        this.host.cutsceneActive = on;
        this.host.actions.actionButtons?.setVisible(!on);
        this.host.pause.pauseTouchButton?.setVisible(!on);
      },
      leaveScythe: () => {},
    });
    this.seaWatch = new SeaWatch(host, this.rest);
    this.catCare = new CatCare({
      scene: this.host,
      ready: () => false,
      heroTile: () => ({ x: this.host.playerWorld.worldX, y: this.host.playerWorld.worldY }),
      facing: () => this.host.movementController?.facing ?? { dx: 0, dy: 1 },
      heroVisualTile: () => this.host.verbs.heroVisualTile(),
      isSolid: (x, y) => this.host.query.isSolidForEntities(x, y),
      restFire: () => (this.rest.isResting ? this.rest.fireTile ?? null : null),
      roaming: () => !this.host.cutsceneActive && !this.host.dialog.dialogOpen && !this.rest.isResting,
      canAct: () => this.host.actions.canAct(),
      hearts: (x, y) => this.host.sparkle.spawnHearts(x, y),
      narrate: (lines) => this.host.camp.narrate(lines),
      say: (script, voice) => this.host.dialog.openDialogScript(script, undefined, voice),
      voice: () => getDialogVoice('blackCat'),
      heard: (key) => this.host.seenDialogKeys.has(key),
      hear: (key) => { this.host.seenDialogKeys.add(key); },
      persist: () => this.host.save.persistAdventure(),
    });
  }

  /**
   * DESCANSAR. O Z numa fogueira ACESA (uma qualquer do vale; a do fim tem o gesto proprio ate os
   * creditos) senta o cavaleiro de frente para ela, e o tempo passa depressa: o ceu anda, a luz
   * muda, os grilos e os passaros trocam de turno. Nada a fazer, nada a ganhar — e esse e o ponto.
   * Qualquer tecla (ou seta) levanta.
   */
  public restAtFireAt(wx: number, wy: number): boolean {
    const fire = this.host.query.getRestFireAt(wx, wy);
    if (!fire?.isLit || this.rest.isResting) return false;
    this.rest.sit(wx, wy);
    return true;
  }

  /** A foice da Morte cai onde ela esteve (ver Resting), a menos que o herói já tenha uma. */
  public dropDeathScythe(at: { x: number; y: number }): void {
    const owned = this.host.inventory.owns('scythe') || (this.host.itemManager?.snapshot() ?? []).some((i) => i.kind === 'scythe');
    const tile = owned ? null : this.host.groundItems.dropNear('scythe', 1, at.x, at.y);
    if (tile) this.host.sparkle.spawnGrowSparkle(tile[0], tile[1]);
  }

  /**
   * DORMIR NO COLCHÃO DO ACAMPAMENTO (pedido do autor): o mago manda o herói descansar ali, e o Z diante do colchão o
   * leva para cima dele e o deita, com as pedras do acampamento ao lado. Não precisa de fogo aceso: é a casa dele. A
   * primeira noite aqui é quando a Morte aparece pela primeira vez (ver Resting).
   */
  private async sleepAtCamp(): Promise<void> {
    if (this.rest.isResting || this.host.cutsceneActive) return;
    this.host.cutsceneActive = true;
    await this.host.cinema.scriptStep(CAMP_BED.x - this.host.playerWorld.worldX, CAMP_BED.y - this.host.playerWorld.worldY, FIND_STEP_MS);
    this.host.movementController?.interruptMovement(CAMP_BED.x, CAMP_BED.y);
    this.host.cutsceneActive = false;
    this.rest.lieDown(CAMP_RING.x, CAMP_RING.y, { fixedBed: true, atCamp: true });
    this.host.save.persistAdventure();
  }

  /**
   * O Z numa peça do acampamento. As de início: o caderno abre, o colchão deita, o fogo frio se lê. As que o jogador pôs
   * (CampHome.usePieceAt): a tina tinge, a placa se escreve, o tronco e o banquinho são de sentar, a lembrança se lê.
   */
  public useCampAt(wx: number, wy: number): boolean {
    const piece = this.host.valley.heroCamp?.at(wx, wy);
    if (!piece) {
      return this.home.usePieceAt(wx, wy, (key) => this.narrate(tLines(key)), (view) => {
        const seat = this.host.valley.campPieces?.at(wx, wy);
        void this.sitAtFind({ kind: 'bench', x: wx, y: wy }, view, seat ? CAMP_SEAT_LIFT[seat] ?? 0 : 0);
      });
    }
    // O CADERNO: abrir e ler (o som é o do papel, não o da madeira).
    if (piece === 'notebook') {
      this.notebook.open();
      return true;
    }
    getSoundManager().work.playFindTouch('bench');
    // O COLCHÃO: deitar e dormir.
    if (piece === 'bed') {
      void this.sleepAtCamp();
      return true;
    }
    if (piece === 'ring') return this.restAtFireAt(wx, wy);
    this.narrate(tLines(`camp.${piece}`));
    return true;
  }

  /** O Z num achado: o que tem vista senta, o resto se lê. */
  public useFindAt(wx: number, wy: number): boolean {
    const find = this.host.valley.valleyFinds?.at(wx, wy);
    if (!find) return false;
    getSoundManager().work.playFindTouch(find.kind);
    if (find.view) { void this.sitAtFind(find, find.view); return true; }
    // A placa do jardim alto muda quando o portão abre.
    this.narrate(tLines(find.kind === 'sign' && this.host.arc.has('gate') ? 'finds.signOpen' : `finds.${find.kind}`));
    return true;
  }

  /** Uma linha sem ninguém falando: o roteiro do mago, sem nome e sem voz (os achados, o acampamento, o barril). */
  public narrate(lines: I18nLine[]): void {
    const base = getDialog('wizard');
    if (base) this.host.dialog.openDialogScript({ ...base, npcName: '', lines }, undefined, undefined);
  }

  /**
   * SENTAR NUM ACHADO: o herói dá um passo para cima dele e vira de frente. O tile continua sólido para
   * quem vem de fora, mas nada impede de sair dele, e por isso levantar é só andar. `seatLift` é a altura do assento
   * baixo (o tronco do acampamento, objects/CampPieces): o corpo sobe junto com o passo e desce ao levantar.
   */
  private async sitAtFind(find: ValleyFind, view: { x: number; y: number }, seatLift = 0): Promise<void> {
    this.host.cutsceneActive = true;
    if (seatLift > 0) this.host.tweens.add({ targets: this.host.hero, lift: seatLift, duration: FIND_STEP_MS, ease: 'Quad.easeOut' });
    await this.host.cinema.scriptStep(find.x - this.host.playerWorld.worldX, find.y - this.host.playerWorld.worldY, FIND_STEP_MS);
    this.host.movementController?.interruptMovement(find.x, find.y);
    this.host.cutsceneActive = false;
    this.host.cinema.scriptFace(0, 1);
    this.rest.sitOnFind(view);
    this.host.cameraLook = view;
  }

  /** O caminho de quem vem sentar (ver world/visitPath), pelo chão que o herói também não atravessa. */
  public visitPath(
    home: VisitTile,
    seats: ReadonlyArray<VisitTile>,
    hero: VisitTile,
    fire: VisitTile,
  ): Array<[number, number]> | null {
    return findVisitPath(home, seats, hero, fire, (x, y, nx, ny) => !this.host.query.isSolidForEntities(nx, ny) && canStep(x, y, nx, ny));
  }
}

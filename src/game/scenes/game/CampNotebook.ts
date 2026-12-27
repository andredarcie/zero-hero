// O CADERNO DE CAMPO DO ACAMPAMENTO (pedido do autor, 2026-11-11): o Z no caderninho em cima do colchão abre a coleção
// de tudo que o herói já pegou (runtime/notebook, a lista; runtime/NotebookOverlay, a tela).

import type { HeldItemKind } from '@/game/entities/ItemPickup';
import { FUNGUS_SPECS, isMushroomKind } from '@/game/fungi/fungi';
import { getSoundManager } from '@/game/audio/SoundManager';
import { t, tWords } from '@/game/i18n/i18n';
import { adventureState } from '@/game/runtime/adventureState';
import { notebookEntries, type NotebookEntry, type NotebookSection } from '@/game/runtime/notebook';
import { NotebookOverlay, type NotebookPage, type NotebookView } from '@/game/runtime/NotebookOverlay';
import { isTouchDevice } from '@/game/runtime/PauseMenu';
import type { AnimalKind } from '@/game/runtime/sketches';
import { spriteDataUrl } from '@/game/runtime/spriteDataUrl';
import { isRelicKind, type RelicKind } from '@/game/relics/relics';
import { relicTexture } from '@/game/render3d/relicTextures';
import type * as Engine from '@/game/engine';
import type { GameScene } from '../GameScene';
import type { AnimalSketching } from './AnimalSketching';
import { ITEM_VISUAL_2D } from './sceneDefs';

const SECTION_GLYPHS: Record<NotebookSection, string> = {
  tools: 'Machado', materials: 'Pedra', home: 'Casa', neighbours: 'Pincel', activities: 'Fogueira', sky: 'Telescópio',
  mushrooms: 'Cogumelo', animals: 'Rato', relics: 'Baú',
};

/** O que CampNotebook usa de GameScene (e a cena do motor, de onde saem as artes). */
export type CampNotebookHost = Engine.Scene & Pick<GameScene, 'actions' | 'seenItems' | 'steps'>;

export class CampNotebook {
  /** O caderno aberto. Enquanto ele existe, o mundo fica parado (FrameTick) e as mãos também (ActionInput). */
  public overlay?: NotebookOverlay;

  /** `sketching`: os bichos desenhados (o desenho a pena de cada um vem de lá). */
  public constructor(private readonly host: CampNotebookHost, private readonly sketching: AnimalSketching) {}

  public open(): void {
    if (this.overlay) return;
    this.host.actions.useBufferMs = 0;
    this.host.steps.stopBreathing();
    this.host.actions.actionButtons?.setVisible(false);
    // A tarja de teclas do jogo some, como na bancada: o rodapé do caderno diz o que as teclas fazem ali.
    this.host.actions.controlsHint?.destroy();
    this.host.actions.controlsHint = undefined;
    getSoundManager().ui.playPaperUnfold();
    const touch = isTouchDevice();
    this.overlay = new NotebookOverlay({
      view: this.view(touch),
      onClose: () => {
        this.overlay = undefined;
        this.host.actions.actionButtons?.setVisible(true);
      },
    }, touch);
  }

  /** As páginas, com o texto e a arte do jogo (a mesma de toda a interface: ITEM_VISUAL_2D). */
  public view(touch = false): NotebookView {
    const entries = notebookEntries(this.host.seenItems);
    const known = entries.filter((e) => e.known).length;
    // O caderno é de um lugar: com nome na placa (CampHome), a capa diz de onde.
    const home = adventureState().home.name;
    return {
      title: home ? `${t('notebook.title')} · ${home}` : t('notebook.title'),
      close: t('notebook.close'),
      count: t('notebook.count').replace('{n}', String(known)).replace('{total}', String(entries.length)),
      pages: entries.map((e) => {
        if (e.section === 'activities' || e.section === 'sky') {
          const icon = ({ campfire: 'splitWood', foraging: 'porcini', painting: 'brush' } as Record<string, HeldItemKind>)[e.kind] ?? 'telescope';
          const visual = ITEM_VISUAL_2D[icon];
          return {
            kind: e.kind, known: e.known, sectionGlyph: SECTION_GLYPHS[e.section],
            section: t(`notebook.sections.${e.section}`), name: t(`items.name.${e.kind}`),
            icon: spriteDataUrl(this.host, visual.texture, visual.frame, 2),
            art: spriteDataUrl(this.host, visual.texture, visual.frame, 6),
            text: [t(`notebook.entry.${e.kind}`)],
          };
        }
        const page = e.section === 'animals' ? this.animalPage(e)
          : isRelicKind(e.kind) ? this.relicPage(e.kind, e.known)
            : this.page(e.kind as HeldItemKind, t(`notebook.sections.${e.section}`), e.known);
        return { ...page, sectionGlyph: SECTION_GLYPHS[e.section] };
      }),
      foot: t(touch ? 'notebook.keysTouch' : 'notebook.keys'),
      unknownName: t('notebook.unknownName'),
      unknownText: t('notebook.unknownText'),
      partialText: t('notebook.partial'),
    };
  }

  /** O BICHO: o desenho a pena dele (pela metade, se for o caso); sem desenho nenhum, o vulto do bicho. */
  private animalPage(e: NotebookEntry): NotebookPage {
    const kind = e.kind as AnimalKind;
    const drawn = (e.sketch ?? 0) > 0;
    const art = drawn ? this.sketching.inkUrl(kind, e.sketch ?? 0) : this.sketching.modelUrl(kind);
    const name = `sketch.animals.${kind}`;
    return {
      kind, section: t('notebook.sections.animals'), known: e.known, partial: drawn && !e.known,
      icon: art, art, name: t(`${name}.name`), latin: t(`${name}.latin`), text: [t(`${name}.fact`)],
      symbols: 'Olhar|Desenhar|Livro',
    };
  }

  /**
   * A RELÍQUIA: o desenho dela, o nome, o que ela é (a "fita de Mega Drive · 2011", no lugar do nome científico), o que
   * a obra é, e a nota, quando tem (`relics.<kind>.notes`, uma lista; sem ela, a página não tem a linha "~").
   */
  private relicPage(kind: RelicKind, known: boolean): NotebookPage {
    const key = `relics.${kind}`;
    const texture = relicTexture(kind);
    return {
      kind, section: t('notebook.sections.relics'), known, name: t(`${key}.name`),
      icon: spriteDataUrl(this.host, texture, 0, 1), art: spriteDataUrl(this.host, texture, 0, 3),
      latin: t(`${key}.what`), text: [t(`${key}.text`)], notes: tWords(`${key}.notes`),
      symbols: 'Terra rachada|Colher|Baú',
    };
  }

  private page(kind: HeldItemKind, section: string, known: boolean): NotebookPage {
    const visual = ITEM_VISUAL_2D[kind];
    const base = {
      kind, section, known, name: t(`items.name.${kind}`),
      icon: spriteDataUrl(this.host, visual.texture, visual.frame, 2),
      art: spriteDataUrl(this.host, visual.texture, visual.frame, 6),
    };
    if (!isMushroomKind(kind)) return { ...base, text: [t(`notebook.entry.${kind}`)] };
    // O COGUMELO: a mesma ficha da colheita (o nome científico, se se come, a curiosidade e as notas).
    const species = `fungi.species.${kind}`;
    const edibility = FUNGUS_SPECS[kind].edibility;
    return {
      ...base,
      latin: t(`${species}.latin`) + ' · ×' + adventureState().basket.filter(k => k === kind).length,
      edibility: { label: t(`fungi.edibility.${edibility}`), poison: edibility === 'poison' },
      text: [t(`${species}.curiosity`)],
      notes: tWords(`${species}.notes`),
    };
  }

  /** Fecha sem avisar ninguém: o desmonte da cena. */
  public destroy(): void {
    this.overlay?.destroy();
    this.overlay = undefined;
  }
}

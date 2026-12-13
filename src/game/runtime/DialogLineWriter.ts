import { getSoundManager } from '@/game/audio/SoundManager';
import type { DialogLine } from '@/game/dialogs/NpcDialogs';
import { glyphPageLabel, glyphPages, glyphSequence } from '@/game/dialogs/ValleySpeech';
import { planSpeech, type SpokenSyllable } from '@/game/dialogs/voicePersonas';
import { t, symbolsForLine } from '@/game/i18n/i18n';
import { isInstantText } from '@/game/runtime/accessibility';
import type { DialogOverlay } from './DialogOverlay';

const SYLLABLES = ['ma', 'ti', 'lo', 'ke', 'ru', 'ne', 'po', 'si'];
const GLYPH_INTERVAL_MS = 124;

type WriterHost = Pick<DialogOverlay,
  'bodyEl' | 'close' | 'isTyping' | 'nextEl' | 'persona' | 'portraitEl'
  | 'scene' | 'script' | 'talk' | 'typewriterEvent' | 'voice'
>;

export class DialogLineWriter {
  private lineIndex = 0;
  private pageIndex = 0;
  private pages: string[] = [];
  private glyphIndex = 0;
  private glyphs: HTMLSpanElement[] = [];
  private current?: DialogLine;
  public readonly heard: DialogLine[] = [];
  public voicedGlyphs = 0;
  public lastPitch?: number;

  public constructor(private readonly host: WriterHost) {}

  public showLine(index: number): void {
    const line = this.host.script.lines[index];
    if (!line) { this.host.close(); return; }
    this.current = line;
    this.lineIndex = index;
    this.pageIndex = 0;
    this.pages = glyphPages(symbolsForLine(line));
    this.showPage();
  }

  private showPage(): void {
    const line = this.current;
    if (!line) return;
    this.glyphIndex = 0;
    this.host.isTyping = true;
    this.host.nextEl.disabled = true;
    this.host.nextEl.removeAttribute('data-opt');
    this.host.nextEl.classList.remove('zh-ready');
    this.host.portraitEl.classList.toggle('zh-silent', line.speaker === 'narrator');
    this.host.bodyEl.dataset.letters = this.host.persona.letters;
    this.host.bodyEl.removeAttribute('aria-label');
    this.glyphs = glyphSequence(this.pages[this.pageIndex]);
    this.host.bodyEl.replaceChildren(...this.glyphs);
    this.host.bodyEl.style.setProperty('--slots', String(this.glyphs.length));
    if (this.pageIndex === 0) this.host.script.onLine?.(this.lineIndex);
    if (isInstantText()) { this.revealAll(); return; }
    const voice = line.speaker === 'npc' ? this.host.voice : undefined;
    if (voice && this.host.persona.radio) getSoundManager().ui.playRadioClick(false);
    const spoken = this.glyphs.map((_, order) => SYLLABLES[(order + this.lineIndex + this.pageIndex) % SYLLABLES.length]).join(' ') + '.';
    const syllables = voice ? planSpeech(spoken, this.host.persona, voice.freq).flatMap(({ syllable }) => syllable ? [syllable] : []) : [];
    const reveal = (): void => {
      this.glyphs[this.glyphIndex].classList.add('zh-on');
      this.speak(syllables[this.glyphIndex++]);
      if (this.glyphIndex === this.glyphs.length) {
        this.finish();
        return;
      }
      this.host.typewriterEvent = this.host.scene.time.delayedCall(GLYPH_INTERVAL_MS + this.host.persona.charMs, reveal);
    };
    this.host.typewriterEvent = this.host.scene.time.delayedCall(GLYPH_INTERVAL_MS / 2, reveal);
  }

  public advance(): void {
    if (!this.current) return;
    if (this.host.isTyping) { this.revealAll(); return; }
    if (this.pageIndex + 1 < this.pages.length) {
      this.pageIndex += 1;
      this.showPage();
      return;
    }
    if (this.lineIndex + 1 < this.host.script.lines.length) this.showLine(this.lineIndex + 1);
    else this.host.close();
  }

  private revealAll(): void {
    this.host.typewriterEvent?.remove();
    this.glyphs.forEach((glyph) => glyph.classList.add('zh-on'));
    this.finish();
  }

  private speak(syllable: SpokenSyllable | undefined): void {
    if (!syllable) return;
    getSoundManager().ui.playDialogSyllable(syllable);
    this.host.talk.kick(this.host.persona, syllable.accent);
    this.lastPitch = syllable.freq;
    this.voicedGlyphs += 1;
  }

  private finish(): void {
    const line = this.current;
    if (!line) return;
    this.host.typewriterEvent = undefined;
    this.host.isTyping = false;
    if (this.host.voice && this.host.persona.radio && line.speaker === 'npc' && !isInstantText()) {
      getSoundManager().ui.playRadioClick(true);
    }
    const lastPage = this.pageIndex + 1 === this.pages.length;
    if (lastPage) this.heard.push({ ...line, symbols: symbolsForLine(line) });
    this.host.bodyEl.setAttribute('aria-label', glyphPageLabel(this.pages[this.pageIndex], line.text, this.pageIndex));
    const last = lastPage && this.lineIndex + 1 >= this.host.script.lines.length;
    const next = this.host.nextEl;
    next.dataset.opt = last ? 'close' : 'continue';
    next.setAttribute('aria-label', t(last ? 'dialog.close' : 'dialog.continue'));
    next.disabled = false;
    next.classList.add('zh-ready');
  }
}

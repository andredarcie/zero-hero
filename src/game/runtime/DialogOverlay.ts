import type * as Engine from '@/game/engine';
import { dialogBoxMetrics } from '@/game/constants';
import { type DialogLine, type DialogScript, type DialogVoice } from '@/game/dialogs/NpcDialogs';
import { personaFor, type VoicePersona } from '@/game/dialogs/voicePersonas';
import type { Billboard3D } from '@/game/render3d/Billboard3D';
import { TalkingBody } from '@/game/runtime/TalkingBody';
import { getKeyCode, getTextScale } from '@/game/runtime/accessibility';
import { DialogLineWriter } from './DialogLineWriter';

const STYLE_ID = 'zh-dialog-style';
const portraitLift = 0.8;
const portraitTilt = 160;
const openDelayMs = 180;
const closeDelayMs = 150;
const CSS = `
#zh-dialog-root { position:fixed; inset:0; z-index:50; pointer-events:none; }
#zh-dialog-root * { box-sizing:border-box; }
.zh-dlg-scrim { position:absolute; inset:0; pointer-events:auto; }
.zh-dlg-dock { position:absolute; display:grid; place-items:end center; pointer-events:none; }
.zh-dlg-panel {
  position:relative; display:flex; align-items:center; width:max-content; max-width:100%;
  min-height:var(--bubble-height); padding:9px 10px; gap:8px; pointer-events:auto;
  border:1px solid #ae9163; border-radius:12px; color:#f2dfb0;
  background:linear-gradient(160deg,#273229,#131d19 80%); box-shadow:0 6px 20px #0b100cb0,inset 0 0 0 2px #1a241d;
  transform-origin:34px 100%; transform:translateY(10px) scale(.92); opacity:0;
  transition:opacity 150ms ease,transform 280ms cubic-bezier(.2,1.38,.45,1);
  touch-action:manipulation; -webkit-tap-highlight-color:transparent;
}
.zh-in .zh-dlg-panel { opacity:1; transform:none; }
.zh-dlg-panel::before {
  content:''; position:absolute; top:-6px; left:27px; width:9px; height:9px;
  background:#273229; border-top:1px solid #ae9163; border-left:1px solid #ae9163; rotate:45deg;
}
.zh-dlg-portrait { width:var(--portrait-size); height:var(--portrait-size); flex:none;
  object-fit:contain; image-rendering:pixelated; background:#131917; border:1px solid #ae9163; border-radius:6px;
  transform-origin:50% 100%; align-self:center; }
.zh-dlg-portrait.zh-silent { display:none; }
.zh-dlg-panel:has(.zh-silent)::before { display:none; }
.zh-dlg-body {
  display:flex; align-items:center; justify-content:center; margin:0;
  --glyph-size:min(var(--size), max(20px, calc((var(--available) - 2px * var(--slots)) / var(--slots))));
  gap:2px; font-size:18px; min-height:var(--size); min-width:0;
}
.zh-dlg-body .zh-valley-glyph { opacity:0; }
.zh-dlg-body .zh-valley-glyph.zh-on { opacity:1; animation:zh-glyph-pop 260ms cubic-bezier(.22,.75,.28,1) both; }
.zh-dlg-body[data-letters="drop"] .zh-valley-glyph.zh-on { animation-name:zh-glyph-drop; }
.zh-dlg-body[data-letters="drift"] .zh-valley-glyph.zh-on { animation-name:zh-glyph-drift; }
.zh-dlg-body[data-letters="shiver"] .zh-valley-glyph.zh-on,
.zh-dlg-body[data-letters="snap"] .zh-valley-glyph.zh-on { animation-duration:170ms; }
.zh-dlg-next {
  flex:none; width:26px; height:42px; padding:0; border:0; background:none;
  color:#f1b959; opacity:0; cursor:pointer; font:inherit; display:grid; place-items:center;
}
.zh-dlg-next.zh-ready { opacity:1; }
.zh-dlg-next span { width:8px; height:8px; border-right:2px solid; border-bottom:2px solid; rotate:45deg; }
.zh-dlg-next[data-opt="close"] span { border:1px solid; background:currentColor; scale:.62; }
.zh-dlg-next:focus-visible { outline:2px solid #f1b959; border-radius:4px; }
@keyframes zh-glyph-pop { 0% { opacity:0; transform:translateY(9px) scale(.62); } 65% { opacity:1; transform:translateY(-3px) scale(1.09); } }
@keyframes zh-glyph-drop { from { opacity:0; transform:translateY(-10px) rotate(9deg); } }
@keyframes zh-glyph-drift { from { opacity:0; transform:translateY(6px); } }
@media (prefers-reduced-motion:reduce) {
  .zh-dlg-panel { transition:none; }
  .zh-dlg-body .zh-valley-glyph.zh-on { animation:none; }
}
`;

export class DialogOverlay {
  private readonly root: HTMLDivElement;
  private readonly dock: HTMLDivElement;
  private readonly panel: HTMLDivElement;
  private readonly scrim: HTMLDivElement;
  public readonly portraitEl: HTMLImageElement;
  public readonly bodyEl: HTMLDivElement;
  public readonly nextEl: HTMLButtonElement;
  public readonly persona: VoicePersona;
  public readonly talk: TalkingBody;
  public isTyping = false;
  public typewriterEvent?: Engine.Time.TimerEvent;
  private armed = false;
  private destroyed = false;
  private closing = false;
  private readonly writer = new DialogLineWriter(this);

  public constructor(
    public readonly scene: Engine.Scene,
    public readonly script: DialogScript,
    private readonly onClose: () => void,
    public readonly voice?: DialogVoice,
    speaker?: Billboard3D,
  ) {
    this.persona = personaFor(script);
    this.talk = new TalkingBody(speaker);
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
    }

    this.root = document.createElement('div');
    this.root.id = 'zh-dialog-root';
    this.scrim = this.div('zh-dlg-scrim');
    this.dock = this.div('zh-dlg-dock');
    this.panel = this.div('zh-dlg-panel');
    this.portraitEl = document.createElement('img');
    this.portraitEl.className = 'zh-dlg-portrait';
    this.portraitEl.alt = script.npcName;
    this.portraitEl.src = this.buildPortraitUrl();
    this.portraitEl.style.borderColor = script.npcColorHex;
    this.bodyEl = this.div('zh-dlg-body');
    this.bodyEl.setAttribute('aria-live', 'polite');
    this.nextEl = document.createElement('button');
    this.nextEl.type = 'button';
    this.nextEl.className = 'zh-dlg-next';
    this.nextEl.disabled = true;
    this.nextEl.appendChild(document.createElement('span'));
    this.panel.append(this.portraitEl, this.bodyEl, this.nextEl);
    this.dock.appendChild(this.panel);
    this.root.append(this.scrim, this.dock);
    document.body.appendChild(this.root);
    this.layout();
    window.addEventListener('resize', this.layout);
    window.addEventListener('keydown', this.handleKeyDown, true);
    this.panel.addEventListener('click', this.handlePointer);
    this.scrim.addEventListener('click', this.handlePointer);
    this.scene.events.on('update', this.animateTalk);
    requestAnimationFrame(() => { if (!this.destroyed && !this.closing) this.root.classList.add('zh-in'); });
    this.scene.time.delayedCall(openDelayMs, () => {
      if (this.destroyed || this.closing) return;
      this.armed = true;
      this.writer.showLine(0);
    });
  }

  public update(): void { /* The DOM handles its own events. */ }

  public get heardLines(): readonly DialogLine[] {
    return this.writer.heard;
  }

  public get visibleGlyphs(): string[] {
    return Array.from(this.bodyEl.querySelectorAll<HTMLElement>('[data-glyph].zh-on'),
      (node) => node.dataset.glyph ?? '');
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.typewriterEvent?.remove();
    this.typewriterEvent = undefined;
    this.scene.events.off('update', this.animateTalk);
    this.talk.restore();
    window.removeEventListener('resize', this.layout);
    window.removeEventListener('keydown', this.handleKeyDown, true);
    this.root.remove();
  }

  private div(className: string): HTMLDivElement {
    const el = document.createElement('div');
    el.className = className;
    return el;
  }

  private readonly layout = (): void => {
    const rect = this.scene.game.canvas.getBoundingClientRect();
    const { margin, boxHeight } = dialogBoxMetrics(rect.width, rect.height);
    const width = Math.max(1, Math.min(660, rect.width - 2 * margin));
    const portraitSize = Math.round(Math.max(31, Math.min(49, boxHeight * 0.58)));
    const glyphSize = Math.round(Math.min(boxHeight - 23, 47 * getTextScale()));
    this.dock.style.left = Math.round(rect.left + (rect.width - width) / 2) + 'px';
    this.dock.style.width = width + 'px';
    this.dock.style.bottom = 'calc(' + Math.round(window.innerHeight - rect.bottom + margin) + 'px + env(safe-area-inset-bottom, 0px))';
    this.dock.style.setProperty('--bubble-height', boxHeight + 'px');
    this.dock.style.setProperty('--portrait-size', portraitSize + 'px');
    this.dock.style.setProperty('--size', glyphSize + 'px');
    this.dock.style.setProperty('--available', Math.max(150, width - portraitSize - 65) + 'px');
  };

  private buildPortraitUrl(): string {
    const key = this.script.npcAssetKey;
    const tex = this.scene.textures.get(key);
    const frame = this.script.npcFrame ?? (tex.has('0') ? '0' : undefined);
    return frame === undefined
      ? this.scene.textures.getBase64(key)
      : this.scene.textures.getBase64(key, String(frame));
  }

  private readonly animateTalk = (_time: number, delta: number): void => {
    if (this.destroyed) return;
    this.talk.update(delta);
    const { stretch, lean } = this.talk;
    this.portraitEl.style.transform = 'translateY(' + (-Math.max(0, stretch) * portraitLift) + 'em) '
      + 'rotate(' + (lean * portraitTilt) + 'deg) scale(' + (1 - stretch * 0.6) + ', ' + (1 + stretch) + ')';
  };

  private readonly handlePointer = (): void => {
    if (this.armed && !this.closing) this.writer.advance();
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.destroyed || this.closing) return;
    const confirmKey = ['Space', 'Enter', 'NumpadEnter', 'KeyZ', getKeyCode('hand')].includes(event.code);
    if (confirmKey) {
      event.preventDefault();
      if (!event.repeat && this.armed) this.writer.advance();
    } else if (event.code === 'Escape') {
      event.preventDefault();
      this.close();
    }
  };

  public close(): void {
    if (this.closing) return;
    this.closing = true;
    this.typewriterEvent?.remove();
    this.typewriterEvent = undefined;
    this.root.classList.remove('zh-in');
    this.scene.time.delayedCall(closeDelayMs, () => { if (!this.destroyed) this.onClose(); });
  }
}

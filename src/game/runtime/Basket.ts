import { FUNGUS_SPECS, MUSHROOM_KINDS, type MushroomKind } from '@/game/fungi/fungi';
import { t } from '@/game/i18n/i18n';
import { adventureState } from './adventureState';

export class Basket {
  private readonly dialog = document.createElement('dialog');

  public constructor(
    atFire: boolean,
    use: (kind: MushroomKind, action: 'take' | 'tea' | 'roast') => void,
    close: () => void,
    held?: { kind: MushroomKind; putBack: () => void },
  ) {
    const d = this.dialog;
    d.setAttribute('data-zh-ui', '');
    d.style.cssText = 'width:min(26rem,90vw);max-height:85dvh;background:#241c19;color:#ffe9ac;border:2px solid #dcad59;padding:1.2em;font:16px system-ui';
    const title = document.createElement('h2');
    title.textContent = t('pause.basket');
    title.style.marginTop = '0';
    d.append(title);
    const button = (label: string, click: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.style.cssText = 'font:inherit;padding:.5em;background:#4b3727;color:inherit;border:1px solid #af9156;cursor:pointer';
      b.onclick = click;
      return b;
    };
    const stock = adventureState().basket;
    const hint = document.createElement('p');
    hint.textContent = t(!stock.length && !held ? 'pause.emptyBasket' : atFire ? 'pause.prepare' : 'pause.nearFire');
    d.append(hint);
    if (held) {
      const heldRow = document.createElement('div');
      heldRow.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 0;border-top:1px solid #604631';
      const label = document.createElement('span');
      label.style.flex = '1';
      label.textContent = t(`items.name.${held.kind}`);
      heldRow.append(label, button(t('pause.putBack'), held.putBack));
      d.append(heldRow);
    }
    for (const kind of MUSHROOM_KINDS) {
      const n = stock.filter(item => item === kind).length;
      if (!n) continue;
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:6px;padding:6px 0;border-top:1px solid #604631';
      const label = document.createElement('span');
      label.style.flex = '1';
      label.textContent = `${t(`items.name.${kind}`)} × ${n}`;
      row.append(label);
      row.append(button(t('pause.take'), () => {
        use(kind, 'take');
      }));
      const edible = FUNGUS_SPECS[kind].edibility;
      if (atFire && edible !== 'poison') {
        for (const action of ['roast', 'tea'] as const) {
          if (action === 'tea' && edible !== 'edible') continue;
          const labelKey = action === 'tea' ? t('pause.tea') : t('pause.roast');
          row.append(button(labelKey, () => {
            if (!window.confirm(t('pause.consume').replace('{name}', t(`items.name.${kind}`)))) return;
            use(kind, action);
          }));
        }
      }
      d.append(row);
    }
    d.append(button(t('notebook.close'), () => d.close()));
    d.onclose = () => { this.destroy(); close(); };
    d.onkeydown = e => {
      e.stopPropagation();
      if (e.code === 'KeyX') d.close();
      if (e.code === 'KeyZ') (document.activeElement as HTMLElement)?.click();
      if (!e.code.startsWith('Arrow')) return;
      e.preventDefault();
      const choices = [...d.querySelectorAll('button')];
      const i = choices.indexOf(document.activeElement as HTMLButtonElement);
      choices[(i + (/Up|Left/.test(e.code) ? -1 : 1) + choices.length) % choices.length].focus();
    };
    document.body.append(d);
    d.showModal();
  }

  public destroy(): void {
    this.dialog.onclose = null;
    if (this.dialog.open) this.dialog.close();
    this.dialog.remove();
  }
}

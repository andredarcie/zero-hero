import speech from './valleySpeech.json';
import names from './valleyGlyphs.json';
import quantityLayouts from './valleyQuantity.json';

const columns = 12;
const rows = Math.ceil(names.length / columns);
const indexByName = new Map(names.map((name, index) => [name, index]));
const phrases: Readonly<Record<string, readonly string[]>> = speech;
export const valleyGlyphPath = '/assets/ui/valley-glyphs-revised.png';
const atlas = import.meta.env.BASE_URL + valleyGlyphPath.slice(1);
export const valleyGlyphTexture = 'valley-glyphs';
export const glyphFrame = (name: string): number => indexByName.get(name) ?? indexByName.get('Algo falta') ?? 0;

export const speechFor = (key: string): readonly string[] | undefined => phrases[key];

const dyeGlyphs: Readonly<Record<string, string>> = {
  urucum: 'Urucum', anil: 'Anil', curcuma: 'Cúrcuma', garanca: 'Garança', natural: 'Folha',
};
export const dyeGlyph = (dye: string): string => dyeGlyphs[dye] ?? 'Tinta';

export const glyphSequence = (sequence: string): HTMLSpanElement[] => sequence.split('|').map(glyphSprite);

export const glyphPages = (sequence: string): string[] => sequence.split(' / ');

export const glyphPageLabel = (sequence: string, reference: string, page: number): string => {
  const captions = reference.split(' / ');
  return captions[page] ?? sequence.replaceAll('|', ', ').replaceAll('*', ' × ').replace(/@\d+/gu, '');
};

export const glyphSprite = (token: string): HTMLSpanElement => {
  const [name, modifier] = token.split(/(?=[*@])/u, 2);
  const index = glyphFrame(name);
  const el = document.createElement('span');
  el.className = 'zh-valley-glyph';
  el.dataset.glyph = name;
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'display:inline-block;position:relative;flex:none;width:var(--glyph-size, 2em);height:var(--glyph-size, 2em);vertical-align:middle;line-height:1';
  const face = document.createElement('span');
  face.style.cssText = 'display:block;width:100%;height:100%;image-rendering:pixelated';
  face.style.backgroundImage = 'url("' + atlas + '")';
  face.style.backgroundSize = (100 * columns) + '% ' + (100 * rows) + '%';
  face.style.backgroundPosition = (100 * (index % columns) / (columns - 1)) + '% ' + (100 * Math.floor(index / columns) / (rows - 1)) + '%';
  if (modifier?.startsWith('@')) face.style.transform = 'rotate(' + Number(modifier.slice(1)) + 'deg)';
  el.appendChild(face);
  if (modifier?.startsWith('*')) {
    el.style.marginBottom = '8px';
    el.appendChild(quantityMarks(Number(modifier.slice(1))));
  }
  return el;
};

const quantityMarks = (count: number): HTMLSpanElement => {
  const dots = document.createElement('span');
  dots.dataset.quantity = String(count);
  const layout = quantityLayouts[count - 1];
  if (!layout) return dots;
  dots.style.cssText = 'position:absolute;top:calc(100% - 2px);left:50%;transform:translateX(-50%);display:grid;grid-template:repeat(3,4px)/repeat(3,4px);gap:1px;padding:1px;background:#141b18;border-radius:3px';
  for (const position of layout) {
    const dot = document.createElement('i');
    dot.style.background = '#ffe3a1';
    dot.style.gridArea = `${Math.floor(position / 3) + 1} / ${position % 3 + 1}`;
    dots.appendChild(dot);
  }
  return dots;
};

export const showGlyphs = (target: HTMLElement, sequence: string, description = ''): void => {
  target.replaceChildren(...glyphSequence(sequence));
  if (description) {
    if (target.tagName !== 'BUTTON') target.setAttribute('role', 'img');
    target.setAttribute('aria-label', description);
  }
};

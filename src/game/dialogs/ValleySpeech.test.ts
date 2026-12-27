// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { glyphPages, glyphSequence, speechFor } from './ValleySpeech';
import authored from './valleySpeech.json';
import glyphNames from './valleyGlyphs.json';
import portuguese from '@/game/i18n/dialogos/pt-br.json';
import english from '@/game/i18n/dialogos/en.json';
import { symbolsForLine, tLines, withDialogCount } from '@/game/i18n/i18n';

const dialogLeaves = (key: string, value: unknown): Array<[string, number]> => {
  if (Array.isArray(value)) return [[key, value.length]];
  if (typeof value === 'string') return key.endsWith('.name') || key === 'death.name' ? [] : [[key, 1]];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([segment, child]) => dialogLeaves(key + '.' + segment, child));
};

const paths = (catalog: object): Array<[string, number]> => Object.values(catalog).flatMap((entry) => {
  const lines = (entry as { falas?: Record<string, unknown> } | undefined)?.falas;
  return Object.entries(lines ?? {}).flatMap(([key, value]) => dialogLeaves(key, value));
});

describe('valley speech', () => {
  it('authors one pictographic beat for every existing dialogue beat in both reference catalogs', () => {
    const missing = [...paths(portuguese), ...paths(english)]
      .filter(([key, count]) => speechFor(key)?.length !== count);
    expect(missing).toEqual([]);
  });

  it('only uses glyphs in the atlas and well-formed quantity or direction marks', () => {
    const names = new Set(glyphNames);
    const unmapped = Object.values(authored).flatMap((beats) => beats.flatMap(glyphPages)).flatMap((page) => page.split('|'))
      .filter((token) => {
        const [name, modifier] = token.split(/(?=[*@])/u, 2);
        return !names.has(name) || (modifier && !/^(?:\*[1-8n]|@(?:45|90|135|180|225|270|315))$/u.test(modifier));
      });
    expect(unmapped).toEqual([]);
  });

  it('keeps remaining quest counts attached to the object they describe', () => {
    const line = withDialogCount(tLines('npc.painterStep.sow')[0], 3);
    expect(glyphSequence(symbolsForLine(line))[0].querySelector('[data-quantity]')?.children.length).toBe(3);
  });

  it('keeps the route and the instruction to rest on separate pages of the same translated turn', () => {
    const route = tLines('wizard.intro')[3];
    expect(glyphPages(symbolsForLine(route))).toEqual(['Lago|Ir|Acampamento', 'Descansar']);
  });

  it('gives each short Death dialogue page its own accessible description in both languages', () => {
    const catalogs = [portuguese, english];
    for (const catalog of catalogs) {
      const { death } = catalog._simbolos;
      for (const visit of ['visit', 'visit2', 'visit3'] as const) {
        const pages = speechFor('death.' + visit)?.map(glyphPages);
        expect(pages?.map((turn) => turn.length)).toEqual(death[visit].map((line) => line.split(' / ').length));
        expect(pages?.flat().every((page) => page.split('|').length <= 5)).toBe(true);
      }
    }
  });

  it('uses recognizable die positions for three and five marks', () => {
    const [three, five] = glyphSequence('Cogumelo*3|Pedra*5');
    const positions = (glyph: HTMLElement) => Array.from(glyph.querySelectorAll('i'), dot => dot.style.gridArea);
    expect(positions(three)).toEqual(['1 / 1', '2 / 2', '3 / 3']);
    expect(positions(five)).toEqual(['1 / 1', '1 / 3', '2 / 2', '3 / 1', '3 / 3']);
  });

  it('reconstructs the original glyph sequence for a saved conversation without symbols', () => {
    const line = tLines('npc.radiationSuit.lines')[1];
    const original = portuguese.shui.falas['npc.radiationSuit'].lines[1];
    expect(symbolsForLine({ speaker: line.speaker, text: original })).toBe(line.symbols);
    expect(symbolsForLine({ speaker: line.speaker, text: line.text })).toBe(line.symbols);
  });
});

import { localStore, sessionStore, type KeyValueStore } from '@/game/platform/platform';
import { withKeyNames } from '@/game/runtime/accessibility';
import { speechFor } from '@/game/dialogs/ValleySpeech';
import dialogosEn from './dialogos/en.json';
import dialogosPtBr from './dialogos/pt-br.json';
import en from './locales/en.json';
import ptBr from './locales/pt-br.json';

// Interface labels and accessibility descriptions use the locale. Dialogue images and their
// order come from the shared valleySpeech catalog, independent of the locale.

export interface I18nLine { speaker: 'npc' | 'narrator'; text: string; symbols?: string }
export interface I18nNpc { name: string; lines: I18nLine[] }

export type Lang = 'en' | 'pt-br';
export const LANGS: readonly Lang[] = ['en', 'pt-br'];

// AS FALAS DOS PERSONAGENS moram à parte, em dialogos/<lang>.json, um arquivo por língua agrupado por personagem
// (com a ficha filosófica de cada um, que o jogo não lê): é lá que se edita o que eles dizem. Cada fala é um texto
// por linha, e "[narrador] " / "[narrator] " no começo faz dela narração. Aqui elas voltam para o caminho que o
// código pede (`falas` → "wizard.intro", "npc.painterStep"...) e o catálogo fica como sempre foi.
type Tree = Record<string, unknown>;
const NARRATOR_TAG = /^\[(narrador|narrator)\] /u;
const toLines = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map((line) => {
      const text = String(line);
      const tag = NARRATOR_TAG.exec(text);
      return tag ? { speaker: 'narrator', text: text.slice(tag[0].length) } : { speaker: 'npc', text };
    });
  }
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toLines(v)]));
  return value;
};
const withDialogs = (locale: unknown, dialogs: unknown): unknown => {
  const root = JSON.parse(JSON.stringify(locale)) as Tree;
  for (const [id, entry] of Object.entries(dialogs as Tree)) {
    if (!entry || typeof entry !== 'object') continue; // o "_leia"
    const falas = (entry as { falas?: Tree }).falas ?? {};
    for (const [path, value] of Object.entries(falas)) {
      const keys = path.split('.');
      const last = keys.pop();
      if (!last) throw new Error(`dialogos/${id}: caminho vazio`);
      let node = root;
      for (const key of keys) node = (node[key] ??= {}) as Tree;
      node[last] = toLines(value);
    }
  }
  return root;
};

// The catalogs are looked up dynamically by dot-path, so their literal types don't matter here —
// treat them as opaque trees.
let dialogs: Readonly<Record<Lang, unknown>> = { en: dialogosEn, 'pt-br': dialogosPtBr };
let CATALOGS: Readonly<Record<Lang, unknown>> = { en: withDialogs(en, dialogs.en), 'pt-br': withDialogs(ptBr, dialogs['pt-br']) };

const LANG_KEY = 'zh.lang';

const isLocalRun = (): boolean => {
  if (import.meta.env.DEV) return true;
  try {
    return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(window.location.hostname);
  } catch {
    return false;
  }
};

const isLang = (value: unknown): value is Lang => (LANGS as readonly unknown[]).includes(value);

const readStored = (storage: () => KeyValueStore): Lang | undefined => {
  try {
    const value = storage().getItem(LANG_KEY);
    return isLang(value) ? value : undefined;
  } catch {
    return undefined;
  }
};

const resolveLang = (): Lang => {
  if (isLocalRun()) return readStored(sessionStore) ?? 'pt-br';
  const chosen = readStored(localStore);
  if (chosen) return chosen;
  try {
    return navigator.language.toLowerCase().startsWith('pt') ? 'pt-br' : 'en';
  } catch {
    return 'en';
  }
};

const LANG: Lang = resolveLang();
let CATALOG: unknown = CATALOGS[LANG];
let FALLBACK: unknown = CATALOGS.en;

// O EDITOR DE FALAS (editor/DialogEditor) grava os dialogos/*.json pelo dev server: o jogo aberto (e o "Testar" do
// editor) pega o texto novo na hora, sem recarregar a página — e sem perder o mundo que está sendo editado.
if (import.meta.hot) {
  import.meta.hot.accept(['./dialogos/en.json', './dialogos/pt-br.json'], ([nextEn, nextPt]) => {
    dialogs = {
      en: (nextEn as { default?: unknown } | undefined)?.default ?? dialogs.en,
      'pt-br': (nextPt as { default?: unknown } | undefined)?.default ?? dialogs['pt-br'],
    };
    CATALOGS = { en: withDialogs(en, dialogs.en), 'pt-br': withDialogs(ptBr, dialogs['pt-br']) };
    CATALOG = CATALOGS[LANG];
    FALLBACK = CATALOGS.en;
  });
}

/** A lingua desta sessao. */
export const getLang = (): Lang => LANG;

const lookup = (root: unknown, key: string): unknown =>
  key.split('.').reduce<unknown>(
    (acc, part) => (acc && typeof acc === 'object' ? (acc as Record<string, unknown>)[part] : undefined),
    root,
  );

const find = (key: string): unknown => {
  const value = lookup(CATALOG, key);
  return value === undefined ? lookup(FALLBACK, key) : value;
};

// String lookup by dot-path (e.g. "shop.title"), falling back to English, then to the raw key (so
// a missing string is VISIBLE on screen rather than blank).
export const t = (key: string): string => {
  const value = find(key);
  return typeof value === 'string' ? withKeyNames(value) : key;
};

/** Existe um texto nesta chave (na língua do jogo ou no inglês)? Para quem tem uma variante opcional (a do controle). */
export const hasText = (key: string): boolean => typeof find(key) === 'string';

// Structured lookup (arrays/objects).
const tRaw = <T>(key: string): T | undefined => {
  const value = find(key);
  return value === undefined ? undefined : (value as T);
};

export const tWords = (key: string): string[] => tRaw<string[]>(key) ?? [];

export const tLines = (key: string): I18nLine[] => {
  const reference = tRaw<I18nLine[]>(key) ?? [];
  const symbols = speechFor(key);
  if (!symbols) return reference.map((line) => ({ ...line, text: withKeyNames(line.text) }));
  const captions = lookup(dialogs[LANG], '_simbolos.' + key) as readonly string[] | undefined;
  return symbols.map((sequence, index) => ({
    speaker: reference[index]?.speaker ?? 'npc',
    text: withKeyNames(captions?.[index] ?? reference[index]?.text ?? ''),
    symbols: sequence,
  }));
};

export const symbolLine = (key: string): I18nLine => ({ speaker: 'npc', text: t(key), symbols: speechFor(key)?.[0] });

export const withDialogCount = (line: I18nLine, count: number): I18nLine => ({
  ...line,
  text: line.text.replace('{n}', String(count)),
  symbols: line.symbols?.replace('*n', '*' + count),
});

const legacySpeech = new Map<string, string>();
const legacyCounts: Array<{ prefix: string; suffix: string; symbols: string }> = [];
const indexLegacySpeech = (node: unknown, path: string, dialogCatalog: unknown): void => {
  if (!node || typeof node !== 'object') {
    const symbols = speechFor(path)?.[0];
    if (symbols && typeof node === 'string' && node) legacySpeech.set(node, symbols);
    return;
  }
  if (Array.isArray(node)) {
    const captions = lookup(dialogCatalog, '_simbolos.' + path) as readonly string[] | undefined;
    node.forEach((line, index) => {
      const symbols = speechFor(path)?.[index];
      const text = (line as Partial<I18nLine> | undefined)?.text;
      if (!text || !symbols) return;
      const caption = captions?.[index];
      if (caption) legacySpeech.set(caption, symbols);
      if (text.includes('{n}')) {
        const [prefix, suffix] = text.split('{n}');
        legacyCounts.push({ prefix, suffix, symbols });
      } else legacySpeech.set(text, symbols);
    });
    return;
  }
  for (const [key, value] of Object.entries(node)) indexLegacySpeech(value, path ? path + '.' + key : key, dialogCatalog);
};

for (const lang of LANGS) indexLegacySpeech(CATALOGS[lang], '', dialogs[lang]);

export const symbolsForLine = (line: I18nLine): string => {
  if (line.symbols) return line.symbols;
  const stored = legacySpeech.get(line.text);
  if (stored) return stored;
  for (const { prefix, suffix, symbols } of legacyCounts) {
    if (!line.text.startsWith(prefix) || !line.text.endsWith(suffix)) continue;
    const count = line.text.slice(prefix.length, line.text.length - suffix.length);
    if (/^\d+$/u.test(count)) return symbols.replace('*n', '*' + count);
  }
  return 'Algo falta';
};

// NPC name + lines for a dialog kind, if the catalog defines it. Returns undefined when the kind
// is unknown, so callers can fall back to the world.json text.
export const localizedNpc = (kind: string): I18nNpc | undefined => {
  const node = tRaw<I18nNpc>(`npc.${kind}`);
  if (!node || typeof node.name !== 'string' || !Array.isArray(node.lines)) return undefined;
  return { name: node.name, lines: tLines(`npc.${kind}.lines`) };
};

// Mirror the catalog's language onto <html lang> for a11y / correct hyphenation.
export const applyHtmlLang = (): void => {
  try { document.documentElement.lang = t('meta.htmlLang'); } catch { /* no DOM */ }
};

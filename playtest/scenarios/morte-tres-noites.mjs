// AS TRÊS NOITES DA MORTE — pedido do autor: ela vem nas três primeiras noites dormidas no colchão do acampamento,
// uma por noite, no caminho de Nietzsche (o diagnóstico, a travessia, a afirmação), e na quarta não vem mais.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const KEYS = ['death/visit', 'death/visit2', 'death/visit3'];
const LINE_COUNTS = [5, 7, 11];
const SCREENSHOTS = [
  { 3: 'retorno', 4: 'promessa' },
  { 1: 'carga', 3: 'portao', 4: 'repeticao' },
  { 3: 'semente', 6: 'presente', 7: 'uso-da-foice', 11: 'adeus' },
];

export default {
  name: 'morte-tres-noites',
  description: 'A Morte vem nas três primeiras noites no acampamento, uma por noite e em ordem; na quarta, não.',
  needsGame: false,
  async run({ driver, shot, assert, log }) {
    const { page } = driver;
    const state = () => page.evaluate(() => window.gameDebug?.getState() ?? null);
    await page.addInitScript(() => {
      if (sessionStorage.getItem('morte3')) return;
      sessionStorage.setItem('morte3', '1');
      localStorage.setItem('zh.cozy.v1', JSON.stringify({ started: true, introSeen: true }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
    await sleep(1200);

    const night = async (n) => {
      // Ao lado do colchão, de frente para ele: o Z deita.
      await page.evaluate(() => {
        const g = window.gameDebug; window.gameTime.set(0.6);
        g.hero.teleport(54, 48, -1, 0);
      });
      await sleep(600);
      await page.keyboard.press('z');
      await sleep(1500);
      const lying = await page.evaluate(() => window.gameDebug.camp.rest().sleeping && window.gameDebug.camp.rest().atCamp);
      assert(`Noite ${n}: deitado no colchão`, lying, '');
      const before = await page.evaluate((keys) => keys.filter((k) => window.gameDebug.dialog.heard(k)), KEYS);
      // A noite passa: a hora de dormir, e depois a manhã.
      await page.evaluate(() => window.gameTime.set(0.95));
      await sleep(800);
      await page.evaluate(() => window.gameTime.set(0.235));
      let first = null;
      const phrases = [];
      let linesRead = 0;
      for (let i = 0; i < 25; i += 1) {
        const st = await state();
        if (st.dialogOpen) {
          await page.locator('.zh-dlg-next.zh-ready').waitFor({ state: 'visible', timeout: 8000 });
          const body = page.locator('.zh-dlg-body');
          const text = await body.getAttribute('aria-label');
          const glyphs = await body.locator(':scope > .zh-valley-glyph.zh-on').evaluateAll(
            (elements) => elements.map((element) => element.dataset.glyph),
          );
          const count = await body.locator(':scope > .zh-valley-glyph.zh-on').count();
          assert(`Noite ${n}, fala ${linesRead + 1}: só símbolos visíveis e descrição acessível`,
            count > 0 && count === await body.locator(':scope > *').count() && Boolean(text) && !(await body.textContent()).trim());
          linesRead += 1;
          first ??= text;
          phrases.push(glyphs.join('|'));
          const screenshot = SCREENSHOTS[n - 1]?.[linesRead];
          if (screenshot) await shot(`noite-${n}-${screenshot}`, { note: text });
          await page.locator('.zh-dlg-next.zh-ready').click();
        }
        await sleep(300);
        if (linesRead === LINE_COUNTS[n - 1] && !(await state()).dialogOpen) break;
      }
      if (first !== null) {
        await page.waitForFunction((key) => window.gameDebug.dialog.heard(key), KEYS[n - 1], { timeout: 8000 });
      }
      const after = await page.evaluate((keys) => keys.filter((k) => window.gameDebug.dialog.heard(k)), KEYS);
      log(`  noite ${n}: ${JSON.stringify(before)} → ${JSON.stringify(after)} | ${JSON.stringify(phrases)}`);
      // Levanta e se afasta do colchão.
      for (let i = 0; i < 10 && (await state()).resting; i += 1) { await page.keyboard.press('ArrowUp'); await sleep(400); }
      await sleep(600);
      return { before, after, came: first !== null, phrases, linesRead };
    };

    const scythes = () => page.evaluate(() => window.gameDebug.items.ground().filter((i) => i.kind === 'scythe').length);
    for (let n = 1; n <= 3; n += 1) {
      const r = await night(n);
      assert(`Noite ${n}: a Morte veio`, r.came, JSON.stringify(r));
      assert(`Noite ${n}: todas as falas apareceram`, r.linesRead === LINE_COUNTS[n - 1], String(r.linesRead));
      assert(`Noite ${n}: só a visita ${n}, em ordem`, r.after.length === n && r.after[n - 1] === KEYS[n - 1] && r.before.length === n - 1, JSON.stringify(r));
      // A foice é o presente do FIM da terceira noite (pedido do autor, 2026-11-17): antes dela, nenhuma.
      if (n < 3) assert(`Noite ${n}: ainda sem foice (ela só avisa e volta)`, (await scythes()) === 0, String(await scythes()));
      if (n === 1) assert('Noite 1: retorno e promessa em balões separados',
        r.phrases[2] === 'Noite|Caveira|Ir|Acampamento' && r.phrases[3] === 'Noite|Caveira|Entregar|Presente');
      if (n === 2) assert('Noite 2: a transformação precede o portão quebrado',
        r.phrases[1] === 'Camelo|Em seguida|Leão' && r.phrases[2] === 'Leão|Portão|Em seguida|Portão quebrado');
      if (n === 3) assert('Noite 3: receber a foice e aprender a usá-la são etapas distintas',
        r.phrases[5] === 'Caveira|Entregar|Foice' && r.phrases[6] === 'Foice|Cortar|Mato');
    }
    const r4 = await night(4);
    assert('Noite 4: ela não vem mais', !r4.came && r4.after.length === 3, JSON.stringify(r4));
    assert('Só uma foice no mundo (a do fim da terceira noite)', (await scythes()) === 1, String(await scythes()));
  },
};

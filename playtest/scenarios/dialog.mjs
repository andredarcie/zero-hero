export default {
  name: 'dialog',
  description: 'Check sequential glyph speech, quantity marks and dismissal.',
  needsGame: true,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    const world = await page.evaluate(async () => (await fetch('/world.json')).json());
    const approach = async (kind) => {
      const npc = world.chunks.flatMap((chunk) => chunk.npcs ?? []).find((npc) => npc.type === kind);
      await page.evaluate(({ worldX, worldY }) => {
        window.gameTime.set(0.45);
        window.gameDebug.hero.teleport(worldX, worldY + 1, 0, -1);
      }, npc);
      await driver.settle(450);
      await page.keyboard.press('z');
      await page.waitForSelector('.zh-dlg-panel');
    };
    await approach('radiationSuit');
    assert('Shui opened from the interaction button', (await driver.getState())?.dialogOpen === true);
    const body = driver.page.locator('.zh-dlg-body');
    await page.waitForFunction(() => {
      const box = window.gameDebug.dialog.box();
      return box?.typing && box.shown === 1 && box.total === 3;
    });
    await page.waitForSelector('.zh-dlg-next[data-opt="continue"]');
    const firstLine = await page.evaluate(() => window.gameDebug.dialog.box());
    assert('Shui reveals three symbols with one syllable each',
      firstLine.glyphs.join('|') === 'Olhar|Cogumelo|Mycelium' && firstLine.shown === 3 && firstLine.voiced === 3);
    assert('The bubble contains only glyphs and exposes its description',
      await body.locator(':scope > .zh-valley-glyph').count() === await body.locator(':scope > *').count()
      && (await body.textContent()).trim() === '' && (await body.getAttribute('aria-label')).includes('o resto vive no chão'));
    await shot('shui-simbolos', { note: 'A primeira fala da Shui em símbolos' });
    await driver.advanceDialog(1);
    await driver.page.waitForSelector('[data-glyph="Cogumelo"] [data-quantity="4"]');
    await driver.page.waitForSelector('.zh-dlg-next[data-opt="continue"]');
    const phrase = await body.locator('[data-glyph]').evaluateAll((nodes) => nodes.map((el) => el.dataset.glyph));
    assert('Shui asks to gather four mushrooms', phrase.join('|') === 'Colher|Cogumelo', phrase.join(' '));
    assert('No visible prose', (await body.textContent()).trim() === '');
    const shuiVoice = await page.evaluate(() => window.gameDebug.dialog.box());
    assert('Each revealed glyph requests a syllable', shuiVoice.voiced === firstLine.voiced + 2);
    const panel = await driver.page.locator('.zh-dlg-panel').boundingBox();
    assert('Compact bubble', panel.height < 104 && panel.width < 550, JSON.stringify(panel));
    await shot('shui-quatro-cogumelos', { note: 'Two glyphs with four quantity marks' });

    const advance = page.locator('.zh-dlg-next');
    await advance.click();
    for (let i = 0; i < 8 && (await driver.getState())?.dialogOpen; i += 1) {
      await page.keyboard.press('z');
      await driver.settle(220);
    }
    assert('Dialog closed through the interaction button', (await driver.getState())?.dialogOpen === false);
    await page.waitForFunction(() => window.gameDebug.items.held() === 'knife');
    assert('Shui still gives the quest knife', true);
    await driver.settle(450);
    if ((await driver.getState())?.itemGetOpen) await page.keyboard.press('z');
    await page.waitForFunction(() => !window.gameDebug.getState().itemGetOpen);

    await approach('astronaut');
    assert('Thea opened from the interaction button', (await driver.getState())?.dialogOpen === true);
    await driver.page.waitForSelector('.zh-dlg-body .zh-valley-glyph.zh-on');
    await driver.page.waitForSelector('.zh-dlg-next[data-opt="continue"]');
    const theaPitch = await page.evaluate(() => window.gameDebug.dialog.box().pitch);
    assert('The two NPCs have distinct pitches', Number.isFinite(shuiVoice.pitch) && Number.isFinite(theaPitch) && Math.abs(theaPitch - shuiVoice.pitch) > 12);
    await shot('thea-simbolos', { note: 'Another speaker, voice and portrait' });
    await driver.closeDialog();

    await page.evaluate(() => {
      for (const item of ['porcini', 'morel', 'puffball']) {
        window.gameDebug.quest.event({ type: 'deliver', dialog: 'radiationSuit', item, units: 1 });
      }
      window.gameDebug.items.take('inkCap');
    });
    await approach('radiationSuit');
    // O último cogumelo é entregue na conversa. As três falas sobre a espécie vêm antes do verso.
    for (let i = 0; i < 3; i += 1) {
      await page.locator('.zh-dlg-next.zh-ready').click({ timeout: 8000 });
    }
    await page.waitForSelector('.zh-dlg-next[data-opt="continue"]');
    assert('Shui confirma a coleta em um balão próprio', await body.locator('[data-glyph="Concluído"]').count() === 1
      && await body.locator('[data-glyph="Água"]').count() === 0);
    await page.locator('.zh-dlg-next.zh-ready').click();
    await page.waitForSelector('.zh-dlg-next[data-opt="continue"]');
    const lesson = await body.locator(':scope > .zh-valley-glyph.zh-on').evaluateAll((nodes) => nodes.map((node) => node.dataset.glyph));
    assert('Shui tells the water and stone lesson in symbols',
      lesson.join('|') === 'Água|Esperar|Em seguida|Cova|Pedra'
      && (await body.getAttribute('aria-label')).includes('Água') && (await body.textContent()).trim() === '');
    await shot('shui-agua-e-pedra', { note: 'A fala da água e da pedra no balão de símbolos' });
    await driver.advanceDialog(1);
    await page.waitForSelector('.zh-dlg-body [data-glyph="Amanita"].zh-on');
    await driver.closeDialog();
  },
};

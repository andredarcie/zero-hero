// DESCANSO — acender uma fogueira e sentar nela para ver o tempo passar sozinho: o Z acende, o Z senta, o relogio corre
// depressa sem visitantes, e uma seta levanta (o relogio volta ao normal).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tap = async (page, key) => { await page.keyboard.down(key); await sleep(50); await page.keyboard.up(key); await sleep(250); };

export default {
  name: 'descanso',
  description: 'Z acende e senta na fogueira; o tempo corre sem visitantes; uma seta levanta.',
  needsGame: false,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    await page.addInitScript(() => {
      localStorage.setItem('zh.cozy.v1', JSON.stringify({ started: true, introSeen: true }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
    await page.evaluate(() => window.gameTime.set(0.85));
    await sleep(900);
    // Uma fogueira do vale com o tile ao sul livre: o heroi fica ali, olhando para o norte.
    const spot = await page.evaluate(() => {
      const g = window.gameDebug;
      const f = g.props.campfires().find((c) => !g.world.solid(c.x, c.y + 1));
      g.hero.teleport(f.x, f.y + 1, 0, -1);
      return { x: f.x, y: f.y, lit: f.lit };
    });
    await sleep(400);
    await tap(page, 'ArrowUp');
    if (!spot.lit) {
      await tap(page, 'z');
      await sleep(500);
      const litNow = await page.evaluate(([x, y]) => window.gameDebug.camp.campfire(x, y)?.lit === true, [spot.x, spot.y]);
      assert('O Z na fogueira fria acende o fogo', litNow, JSON.stringify(spot));
    }
    await tap(page, 'z');
    await sleep(400);
    const t0 = await page.evaluate(() => window.gameTime.get().phase);
    const seated = await driver.getState();
    assert('O Z na fogueira acesa senta o heroi sozinho', seated.resting && !seated.companions.visitor, JSON.stringify(spot));
    await sleep(2500);
    await shot('sentado', { note: 'Sentado na fogueira, o tempo passando sozinho' });
    const t1 = await page.evaluate(() => window.gameTime.get().phase);
    const hours = (((t1 - t0) % 1) + 1) % 1 * 24;
    assert('Sentado, o tempo corre depressa', hours > 1.5, `${hours.toFixed(2)}h em 2,5s`);
    await tap(page, 'ArrowLeft');
    await sleep(300);
    const after = await driver.getState();
    assert('Uma seta levanta sem visitantes', !after.resting && !after.companions.visitor, '');
    assert('Levantar nao anda (so levanta)', after.player.worldX === spot.x && after.player.worldY === spot.y + 1, JSON.stringify(after.player));
    const t2 = await page.evaluate(() => window.gameTime.get().phase);
    await sleep(2000);
    const t3 = await page.evaluate(() => window.gameTime.get().phase);
    const normal = (((t3 - t2) % 1) + 1) % 1 * 24 * 60;
    assert('De pe, o relogio volta ao normal', normal < 20, `${normal.toFixed(1)} min em 2s`);
  },
};

// ACAMPAMENTO — o canto do herói (objects/HeroCamp.ts): na beira do laguinho, a leste do começo. Ele COMEÇA só com o
// colchão, o fogo com a panela e o caderno; o resto o jogador põe pela bancada (o cenário `lar`). A lembrança de uma
// experiência descoberta no vale não aparece sozinha: fica à espera na bancada.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default {
  name: 'acampamento',
  description: 'O acampamento começa com o colchão, o fogo e o caderno; a lembrança de uma experiência fica à espera na bancada.',
  needsGame: false,
  async run({ driver, shot, assert, log }) {
    const { page } = driver;
    const state = () => page.evaluate(() => window.gameDebug?.getState() ?? null);

    await page.addInitScript(() => {
      localStorage.setItem('zh.cozy.v1', JSON.stringify({ started: true, introSeen: true }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
    await sleep(1200);

    const camp = await page.evaluate(() => {
      const g = window.gameDebug;
      return {
        bed: g.valley.campAt(53, 48),
        ring: g.valley.campAt(53, 49),
        notebook: g.valley.campAt(53, 47),
        solid: [g.world.solid(53, 48), g.world.solid(53, 49), g.world.solid(53, 47)],
        front: [g.world.solid(54, 48)],
        pieces: g.valley.pieces(),
        log: g.valley.campAt(52, 49),
      };
    });
    log(`  acampamento: ${JSON.stringify(camp)}`);
    assert('O acampamento começa com o colchão, o fogo com a panela e o caderno', camp.bed === 'bed' && camp.ring === 'ring' && camp.notebook === 'notebook', JSON.stringify(camp));
    assert('As peças são sólidas, e o lado do colchão fica livre', camp.solid.every(Boolean) && !camp.front.some(Boolean), JSON.stringify(camp));
    assert('E só isso: nada posto, nem o tronco de antes', camp.pieces.length === 0 && camp.log === null, JSON.stringify(camp));

    // O herói chega a pé, do começo, até a frente do colchão.
    const reach = await page.evaluate(() => {
      const g = window.gameDebug;
      const hero = g.hero.at();
      const start = [hero.x, hero.y];
      const seen = new Set([start.join(',')]);
      const q = [start];
      while (q.length) {
        const [x, y] = q.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = `${x + dx},${y + dy}`;
          if (seen.has(k) || g.world.solid(x + dx, y + dy) || seen.size > 4000) continue;
          seen.add(k); q.push([x + dx, y + dy]);
        }
      }
      return { bed: seen.has('54,48'), bench: seen.has('54,45') };
    });
    assert('Do começo, o herói chega ao lado do colchão e à frente da bancada', reach.bed && reach.bench, JSON.stringify(reach));

    // A experiência de pintura é descoberta: o quadro NÃO aparece sozinho no acampamento; fica à espera na bancada.
    await page.evaluate(() => {
      const g = window.gameDebug; window.gameTime.set(0.45);
      g.hero.teleport(54, 51, 0, -1);
      g.camp.discover('painting');
    });
    for (let i = 0; i < 6; i += 1) {
      const st = await state();
      if (st.dialogOpen || st.itemGetOpen) await page.keyboard.press('z');
      await sleep(150);
    }
    const after = await page.evaluate(() => ({ pieces: window.gameDebug.valley.pieces(), easel: window.gameDebug.valley.campAt(55, 47) }));
    assert('Descoberta a pintura, o quadro não aparece sozinho no acampamento', after.pieces.length === 0 && after.easel === null, JSON.stringify(after));
    await page.evaluate(() => window.gameDebug.hero.teleport(54, 45, 1, 0));
    await sleep(400);
    await page.keyboard.press('z');
    await page.waitForFunction(() => window.gameDebug.camp.build().open, null, { timeout: 8000 });
    const build = await page.evaluate(() => window.gameDebug.camp.build());
    log(`  bancada: ${JSON.stringify(build.cards)}`);
    assert('Na bancada, o quadro espera como lembrança gratuita', build.cards.some((c) => c.kind === 'easel' && c.state === 'ready'), JSON.stringify(build.cards));
    await shot('00-acampamento', { note: 'A bancada com a lembrança do quadro à espera' });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.gameDebug.camp.build().open, null, { timeout: 8000 });
    assert('O Esc fecha a bancada e o jogo volta', !(await page.evaluate(() => window.gameDebug.camp.build().paused)), '');
  },
};

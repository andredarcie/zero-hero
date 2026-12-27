// Um save fixture põe o telescópio já instalado para testar a atividade sem NPCs.
// A jornada normal ainda precisa construir e instalar o instrumento no ofício da forja.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default {
  name: 'telescopio',
  description: 'Usar o telescópio em sessões repetidas, de dia e à noite, sem encerrar a atividade.',
  needsGame: false,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    await page.addInitScript(() => {
      localStorage.setItem('zh.cozy.v1', JSON.stringify({
        started: true,
        introSeen: true,
        respawn: { worldX: 32, worldY: 21 },
        skyQuest: { stage: 'night', found: [] },
      }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.solo.sky.stage === 'night', null, { timeout: 30000 });

    const state = () => page.evaluate(() => window.gameDebug.getState());
    const overlay = () => page.evaluate(() => window.gameDebug.quest.astronomerOverlay());
    await page.evaluate(() => {
      window.gameTime.set(0.5);
      window.gameDebug.hero.teleport(32, 21, 0, -1);
    });
    await sleep(500);
    const before = await state();
    assert('Telescópio instalado no mirante', before.solo.sky.stage === 'night' && before.solo.discovered.includes('telescope'));
    assert('Zero continua sozinho no mirante', before.solo.npcs.length === 0 && !before.companions.cat && !before.companions.visitor);

    const openSession = async (label) => {
      await page.keyboard.press('z');
      await page.waitForFunction(() => window.gameDebug.quest.astronomerOverlay()?.kind === 'sky', null, { timeout: 10000 });
      await shot(label, { note: 'Sessão aberta no telescópio' });
      assert(`${label}: o caderno registra observação`, (await state()).solo.discovered.includes('observing'));
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => window.gameDebug.quest.astronomerOverlay() === null, null, { timeout: 10000 });
      await sleep(200);
      assert(`${label}: Zero retoma o controle`, (await overlay()) === null && !(await state()).dialogOpen);
    };

    await openSession('01-dia');
    await page.evaluate(() => window.gameTime.set(0));
    await openSession('02-noite');
    await openSession('03-noite-outra-sessao');
    const end = await state();
    assert('O telescópio continua instalado depois de três sessões', end.solo.sky.stage === 'night' && end.solo.discovered.includes('telescope'));
    assert('Nenhuma visita interrompe a observação', end.solo.npcs.length === 0 && !end.companions.visitor);
  },
};

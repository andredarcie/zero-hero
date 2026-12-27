// ABERTURA — a chegada solitária, sem conversa nem personagem esperando no vale.
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export default {
  name: 'abertura',
  description: 'A abertura termina com Zero sozinho e no controle.',
  needsGame: false,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    const state = () => page.evaluate(() => window.gameDebug?.getState() ?? null);
    await page.evaluate(() => { try { localStorage.removeItem('zh.cozy.v1'); } catch { /* sem storage */ } });
    await driver.open('/?play&intro');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });

    const initial = await state();
    assert('A abertura toca numa jornada nova', initial.cutsceneActive && !initial.introDone, JSON.stringify(initial));
    await page.waitForFunction(() => window.gameDebug.scene.sword().inHands, null, { timeout: 20000 });
    await sleep(2600);
    await shot('espada', { note: 'Zero finca a espada na estrada' });
    await page.waitForFunction(() => {
      const sword = window.gameDebug.scene.sword();
      return sword.planted && !sword.inHands;
    }, null, { timeout: 15000 });

    await page.waitForFunction(() => {
      const s = window.gameDebug.getState();
      return s.introDone && !s.cutsceneActive && !s.dialogOpen;
    }, null, { timeout: 15000 });
    await sleep(800);
    const end = await state();
    await shot('controle', { note: 'A cena termina e Zero fica sozinho no vale' });
    assert('Zero está no controle sem diálogo', end.introDone && !end.cutsceneActive && !end.dialogOpen, JSON.stringify(end));
    assert('Nenhum NPC aparece na aventura', end.solo.npcs.length === 0, JSON.stringify(end.solo.npcs));
    assert('Nenhum companheiro ou visitante aparece', !end.companions.cat && !end.companions.visitor, JSON.stringify(end.companions));
  },
};

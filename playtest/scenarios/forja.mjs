// A FORJA VELHA E A CRATERA (objects/OldForge.ts, CrashSite.ts): no vale solitário não há morador esperando ali;
// a picareta está acessível no chão e o forno, a bigorna, a cratera e a parede da forja continuam jogáveis.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default {
  name: 'forja',
  description: 'A forja velha e a cratera no modo solitário: sem NPCs, picareta disponível e placa legível.',
  needsGame: false,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    await page.addInitScript(() => {
      localStorage.setItem('zh.cozy.v1', JSON.stringify({ started: true, introSeen: true }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
    await sleep(1200);
    const put = (x, y, fx = 0, fy = -1) => page.evaluate(([px, py, dx, dy]) => {
      const g = window.gameDebug;
      g.hero.teleport(px, py, dx, dy);
    }, [x, y, fx, fy]);
    await page.evaluate(() => { window.gameTime.setDay(2); window.gameTime.set(0.45); });

    const st = await page.evaluate(() => {
      const g = window.gameDebug;
      const state = g.getState();
      return {
        noHouse: [[36, 7], [37, 7], [38, 7], [36, 8], [38, 8], [39, 8]].every(([x, y]) => !g.world.solid(x, y)),
        crash: [[37, 8], [37, 6], [36, 9], [39, 7]].every(([x, y]) => g.world.solid(x, y)),
        ruins: [[46, 5], [45, 8], [45, 3]].every(([x, y]) => g.world.solid(x, y)),
        free: [[44, 5], [45, 6], [44, 7], [43, 6], [42, 7], [43, 8]].every(([x, y]) => !g.world.solid(x, y)),
        npcs: state.solo.npcs.length,
        pickaxe: state.groundItems.some((i) => i.kind === 'pickaxe') || g.items.owns('pickaxe'),
      };
    });
    assert('Não há casa nem moradores na cratera', st.noHouse && st.npcs === 0, JSON.stringify(st));
    assert('A picareta está disponível sem depender de NPC', st.pickaxe, JSON.stringify(st));
    assert('Cratera: o fundo e os pedaços da nave barram o passo', st.crash, JSON.stringify(st));
    assert('Forja velha: os restos barram o passo', st.ruins, JSON.stringify(st));
    assert('Forja velha: o forno e a bigorna continuam livres dos quatro lados', st.free, JSON.stringify(st));

    await put(37, 11, 0, -1);
    await sleep(1600);
    await shot('01-cratera', { note: 'A cratera vazia no modo solitário' });
    await put(44, 9, 0, -1);
    await sleep(1400);
    await shot('02-forja-velha', { note: 'O forno e a bigorna da forja velha' });
    await put(45, 4, 0, -1);
    await sleep(1200);
    await page.keyboard.press('z');
    await sleep(1000);
    const reading = await page.evaluate(() => ({ open: !!window.gameDebug.dialog.open(), npcs: window.gameDebug.getState().solo.npcs.length }));
    await shot('03-placa-da-forja', { note: 'Lendo a parede da forja: "A forja velha."' });
    assert('Forja velha: a parede se lê (Z abre a narração, sem NPCs)', reading.open && reading.npcs === 0, JSON.stringify(reading));
  },
};

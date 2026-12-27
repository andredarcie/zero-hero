import { makePlayer } from '../lib/player.mjs';

export default {
  name: 'vale-solitario',
  description: 'Caminhar até a pá e a chave e entrar no jardim sem fazer atividades.',
  needsGame: false,
  async run({ driver, shot, assert, log }) {
    const { page } = driver;
    const p = makePlayer({ page, log });
    await page.evaluate(() => localStorage.removeItem('zh.cozy.v1'));
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.introDone);
    await p.loadRelief();
    await p.free();
    const start = await p.state();
    assert('Sozinho no vale', !start.solo.npcs.length && !start.companions.cat && !start.companions.visitor);
    const shovel = start.groundItems.find(i => i.kind === 'shovel');
    await p.walkTo([{ x: shovel.worldX, y: shovel.worldY }], 'pá');
    await p.press('z');
    await p.drain('pá');
    assert('Pá encontrada', (await p.state()).inventory.some(i => i.kind === 'shovel'));
    await p.walkTo([start.solo.keySpot], 'solo rachado');
    await shot('01-terra');
    await p.press('x');
    await p.waitFor(s => s.solo.arc.gardenKey, 'chave escavada', 60000);
    await p.drain('chave');
    const st = await p.state();
    assert('Só a chave, sem pedidos', st.inventory.some(i => i.kind === 'key') && !st.ending.gateOpen);
    await p.approachSolid({ x: 30, y: 35 }, 'grade');
    await p.press('z');
    await p.waitFor(s => s.ending.gateOpen && !s.cutsceneActive, 'abrir o portão', 90000);
    await p.walkTo([{ x: 30, y: 34 }], 'jardim');
    await p.free();
    const end = await p.state();
    assert('A chave ficou na fechadura', !end.inventory.some(i => i.kind === 'key'));
    assert('Sem ofícios', !end.solo.basket.length && !end.solo.painting.art && !end.solo.sky.found.length && !end.solo.lumber.laid);
    await shot('02-jardim');
  },
};

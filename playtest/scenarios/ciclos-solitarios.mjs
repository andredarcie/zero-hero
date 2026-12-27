// CICLOS SOLITÁRIOS — valida a repetição das atividades opcionais sem NPCs, a sincronia do quadro com o cavalete do
// acampamento, a cesta de cogumelos sem travamento e a rota inversa (concluir todas as atividades opcionais NÃO
// concede a chave do jardim, que permanece enterrada em (29,43)).
import { makePlayer, sleep } from '../lib/player.mjs';

export default {
  name: 'ciclos-solitarios',
  description: 'Repete colheita/cesta, fogueira de lenha e horta/pintura sem NPCs, confirmando que a chave segue enterrada.',
  needsGame: false,
  async run({ driver, shot, assert, log }) {
    const { page } = driver;
    const g = (fn, arg) => page.evaluate(fn, arg);
    const p = makePlayer({ page, log });
    const teleport = async (x, y, dx = 0, dy = -1) => {
      await g(([a, b, c, d]) => window.gameDebug.hero.teleport(a, b, c, d), [x, y, dx, dy]);
      await sleep(250);
    };

    await page.addInitScript(() => {
      if (sessionStorage.getItem('ciclos')) return;
      sessionStorage.setItem('ciclos', '1');
      localStorage.setItem('zh.cozy.v1', JSON.stringify({ started: true, introSeen: true, day: 1, clock: 0.42 }));
    });
    await driver.open('/?play');
    await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
    await sleep(1200);
    await p.free();

    const checkAlone = async (when) => {
      const st = await p.state();
      assert(`${when}: sem NPCs, gato, visitantes nem diálogo`,
        st.solo.npcs.length === 0 && !st.companions.cat && !st.companions.visitor && !st.dialogOpen,
        JSON.stringify({ npcs: st.solo.npcs.length, companions: st.companions, dialog: st.dialogOpen }));
      return st;
    };
    await checkAlone('Início');

    // ── 1. COGUMELOS: COLHEITA → RENASCIMENTO NO DIA SEGUINTE → 2ª COLHEITA → CESTA (PEGAR/DEVOLVER/CHÁ/ASSAR) ──
    const mushroom = await g(() => window.gameDebug.getState().groundItems.find((i) => i.kind === 'porcini'));
    assert('Porcini presente no mapa', Boolean(mushroom), JSON.stringify(mushroom));
    await g(() => { window.gameDebug.items.take('knife'); window.gameDebug.items.markSeen('knife'); });
    await p.drain('faca');
    await g(([x, y]) => window.gameDebug.forage.basket('porcini', x, y), [mushroom.worldX, mushroom.worldY]);
    await sleep(400);
    let st = await p.state();
    assert('1ª colheita guarda porcini na cesta e marca renascimento para o dia seguinte',
      st.solo.basket.includes('porcini') && st.solo.discovered.includes('foraging') && st.solo.regrowth.porcini === 2,
      JSON.stringify({ basket: st.solo.basket, regrowth: st.solo.regrowth }));

    // Avança 1 dia para o porcini renascer no mesmo lugar.
    await g(() => { window.gameTime.setDay(2); window.gameTime.set(0.42); });
    await page.waitForFunction(
      ([x, y]) => window.gameDebug.items.kindAt(x, y) === 'porcini',
      [mushroom.worldX, mushroom.worldY],
      { timeout: 6000 },
    );
    await g(([x, y]) => window.gameDebug.forage.basket('porcini', x, y), [mushroom.worldX, mushroom.worldY]);
    await sleep(400);
    st = await p.state();
    assert('2ª colheita no dia seguinte acumula 2 porcinis na cesta',
      st.solo.basket.filter((k) => k === 'porcini').length === 2,
      JSON.stringify(st.solo.basket));

    // Acende a fogueira do acampamento (53,49) e testa a cesta ao lado dela.
    await teleport(54, 49, -1, 0);
    await p.press('z');
    await sleep(400);
    assert('Fogueira do acampamento acesa para preparo', await g(() => window.gameDebug.camp.campfire(53, 49)?.lit === true), '');

    const openBasket = async () => {
      await page.waitForFunction(() => !window.gameDebug.camp.build().paused, null, { timeout: 5000 });
      await page.keyboard.press('Escape');
      await page.waitForSelector('#zh-pause-root', { timeout: 5000 });
      await page.locator('#zh-pause-root .zh-pause-btn', { hasText: /Cesta|Basket/i }).click();
      await page.waitForSelector('dialog[data-zh-ui]', { timeout: 5000 });
      await sleep(150);
    };

    // Pegar da cesta e devolver sem travar o herói.
    await openBasket();
    await page.locator('dialog[data-zh-ui] button', { hasText: /Pegar|Take/i }).first().click();
    await sleep(300);
    assert('Pegar da cesta coloca porcini nas costas sem travar o jogo', (await p.state()).heldItem === 'porcini', '');
    await openBasket();
    await page.locator('dialog[data-zh-ui] button', { hasText: /Guardar|Put back/i }).first().click();
    await sleep(300);
    st = await p.state();
    assert('Guardar na cesta devolve o cogumelo e libera as costas',
      st.heldItem !== 'porcini' && st.solo.basket.filter((k) => k === 'porcini').length === 2,
      JSON.stringify({ held: st.heldItem, basket: st.solo.basket }));

    // Preparar chá e assar ao lado da fogueira acesa.
    for (const [label, regex, flag] of [['chá', /Chá|Tea/i, 'tea'], ['assar', /Assar|Roast/i, 'roast']]) {
      await openBasket();
      page.once('dialog', (d) => d.accept());
      await page.locator('dialog[data-zh-ui] button', { hasText: regex }).first().click();
      await sleep(350);
      st = await p.state();
      assert(`Preparo de ${label} consome 1 cogumelo e registra no caderno`, st.solo.discovered.includes(flag), JSON.stringify(st.solo.discovered));
    }
    assert('Os dois porcinis foram consumidos nos preparos', (await p.state()).solo.basket.length === 0, '');
    await checkAlone('Após ciclo de cogumelos');

    // ── 2. FOGUEIRA DO QUINTAL: 2 CICLOS COMPLETOS (RACHAR → EMPILHAR → ACENDER → APAGAR → REACENDER) ───────────
    const playSplit = async () => {
      await page.waitForFunction(() => window.gameDebug.quest.lumberOverlay()?.kind === 'split', null, { timeout: 10000 });
      for (let i = 0; i < 600; i += 1) {
        const o = await g(() => window.gameDebug.quest.lumberOverlay());
        if (!o) return;
        if (o.phase === 'aim' && Math.abs(o.aim - o.grainX) < 4) await page.keyboard.press('z');
        else if (o.phase === 'force' && o.force >= 0.68 && o.force <= 0.84) await page.keyboard.press('z');
        await sleep(25);
      }
      throw new Error('timeout no minigame de rachar');
    };
    const playFire = async () => {
      await page.waitForFunction(() => window.gameDebug.quest.lumberOverlay()?.kind === 'fire', null, { timeout: 10000 });
      for (let i = 0; i < 200; i += 1) {
        const o = await g(() => window.gameDebug.quest.lumberOverlay());
        if (!o) return;
        if (o.phase === 'strike') { await page.keyboard.press('z'); await sleep(140); }
        else if (o.phase === 'blow') { await page.keyboard.press('z'); await sleep(520); }
        else await sleep(150);
      }
      throw new Error('timeout no minigame de acender');
    };
    const runLumberCycle = async (cycle) => {
      const info = await g(() => window.gameDebug.quest.lumber());
      for (let k = 0; k < 2; k += 1) {
        await g(() => { window.gameDebug.items.markSeen('wood'); window.gameDebug.items.markSeen('splitWood'); window.gameDebug.items.hold('wood'); });
        await teleport(info.blockTile.x, info.blockTile.y + 1, 0, -1);
        await p.press('z');
        await playSplit();
        await p.drain(`rachar ${cycle}.${k + 1}`);
        await sleep(300);
        await teleport(info.pitTile.x, info.pitTile.y + 1, 0, -1);
        await p.press('z');
        if (k === 1) {
          await page.waitForFunction(() => window.gameDebug.quest.lumber()?.stage === 'light', null, { timeout: 8000 });
        } else {
          await sleep(1100);
        }
      }
      const ready = await g(() => window.gameDebug.quest.lumber());
      assert(`Fogueira ciclo ${cycle}: pronta para acender`, ready.stage === 'light', JSON.stringify(ready));
      await teleport(info.pitTile.x, info.pitTile.y + 1, 0, -1);
      await p.press('z');
      await playFire();
      await sleep(400);
      const done = await g(([x, y]) => ({
        lumber: window.gameDebug.quest.lumber(),
        fire: window.gameDebug.camp.campfire(x, y),
      }), [info.pitTile.x, info.pitTile.y]);
      assert(`Fogueira ciclo ${cycle}: acesa e sem visitantes`, done.lumber.done && done.fire?.lit === true, JSON.stringify(done));
      await checkAlone(`Fogueira ciclo ${cycle}`);
    };

    await runLumberCycle(1);
    await shot('01-fogueira-ciclo1', { note: 'Fogueira do quintal acesa no 1º ciclo, sem Marco' });
    // Avança o relógio além do tempo da lenha: a fogueira apaga e volta para a etapa de rachar.
    await g(() => { window.gameTime.setDay(3); window.gameTime.set(0.45); });
    await page.waitForFunction(() => window.gameDebug.quest.lumber()?.stage === 'gather', null, { timeout: 6000 });
    await runLumberCycle(2);
    await shot('02-fogueira-ciclo2', { note: 'Fogueira do quintal reacendida no 2º ciclo' });

    // ── 3. HORTA DE TINTAS + PINTURA EDITÁVEL + SINCRONIA DO CAVALETE + REPLANTIO ───────────────────────────────
    await g(() => {
      window.gameDebug.items.markSeen('shovel');
      window.gameDebug.items.markSeen('dyeSeeds');
      window.gameDebug.items.markSeen('dyeBundle');
      window.gameDebug.items.markSeen('brush');
      window.gameDebug.items.markSeen('bucket');
      window.gameDebug.items.markSeen('bucketFull');
    });
    const plots = [{ x: 15, y: 19 }, { x: 16, y: 19 }, { x: 18, y: 19 }, { x: 19, y: 19 }];
    for (const c of plots) {
      await g(() => window.gameDebug.items.hold('shovel'));
      await teleport(c.x, c.y, 0, 1);
      await p.press('x');
      await sleep(750);
    }
    const dugSpots = await g(() => window.gameDebug.getState().plantSpots.filter((s) => s.state === 'hole'));
    assert('4 covas rachadas cavadas na horta', dugSpots.length >= 4, JSON.stringify(dugSpots));
    for (const c of plots) {
      await g(() => window.gameDebug.items.hold('dyeSeeds'));
      await teleport(c.x, c.y + 1, 0, -1);
      await p.press('x');
      await sleep(350);
    }
    await teleport(17, 22, 0, -1);
    await sleep(350);
    for (const c of plots) {
      await g(() => window.gameDebug.items.hold('bucketFull'));
      await teleport(c.x, c.y + 1, 0, -1);
      await p.press('x');
      await sleep(600);
      assert('Regar não abre diálogo de personagem', !(await p.state()).dialogOpen, '');
    }
    // Dorme no colchão do acampamento para amadurecer a horta (e valida ausência da Morte!).
    await g(() => { window.gameTime.set(0.88); });
    await teleport(54, 48, -1, 0);
    await p.press('z');
    await page.waitForFunction(() => window.gameDebug.camp.rest().sleeping, null, { timeout: 6000 });
    await page.waitForFunction(() => !window.gameDebug.camp.rest().resting, null, { timeout: 30000 });
    await sleep(600);
    const afterSleep = await checkAlone('Após dormir no colchão do acampamento');
    assert('Nenhuma visita da Morte aconteceu', (await g(() => window.gameDebug.camp.rest().deathTile)) === null, '');

    // Colhe as 4 flores e mistura na mesa de tintas.
    await teleport(17, 20, 0, -1);
    await sleep(500);
    await page.waitForFunction(() => {
      const pq = window.gameDebug.quest.painter();
      return pq && pq.plots.length >= 4 && pq.plots.every((lvl) => lvl >= 3);
    }, null, { timeout: 8000 });
    for (const c of plots) {
      await teleport(c.x, c.y + 1, 0, -1);
      await p.press('z');
      await sleep(350);
      await p.drain('flor');
    }
    const faceAdjacent = async (tile) => {
      const stand = await g(([tx, ty]) => {
        for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          if (!window.gameDebug.world.solid(tx + dx, ty + dy)) return { x: tx + dx, y: ty + dy, dx: -dx, dy: -dy };
        }
        return null;
      }, [tile.x, tile.y]);
      assert(`Tile adjacente livre para (${tile.x},${tile.y})`, Boolean(stand), JSON.stringify(tile));
      await teleport(stand.x, stand.y, stand.dx, stand.dy);
    };
    const mixTile = await g(() => window.gameDebug.verbs.tiles('hand', 'mix', 17, 17, 5, 60)[0]);
    assert('Mesa de tintas pronta para misturar as 4 flores', Boolean(mixTile), JSON.stringify(mixTile));
    await faceAdjacent(mixTile);
    await p.press('z');
    await sleep(500);
    await p.drain('pincel');

    const easelTile = await g(() => window.gameDebug.verbs.tiles('hand', 'paint', 17, 17, 6, 60)[0]);
    assert('Cavalete do ateliê montado e pronto para pintar', Boolean(easelTile), JSON.stringify(easelTile));

    // Pinta, salva, coloca o cavalete no acampamento, apaga e repinta.
    const drawAndSave = async () => {
      await page.waitForSelector('#zh-paint-root canvas', { timeout: 6000 });
      const box = await page.locator('#zh-paint-root canvas').boundingBox();
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, { steps: 6 });
      await page.mouse.up();
      await sleep(150);
      await page.locator('#zh-paint-root .zh-paint-done').click();
      await page.waitForSelector('#zh-paint-root', { state: 'detached', timeout: 6000 });
      await sleep(300);
    };
    await faceAdjacent(easelTile);
    await p.press('z');
    await drawAndSave();
    st = await p.state();
    assert('1ª pintura salva e registrada como experiência', st.solo.painting.art && st.solo.discovered.includes('painting'), JSON.stringify(st.solo.painting));

    // Coloca a lembrança do quadro no acampamento pela bancada.
    await teleport(54, 45, 1, 0);
    await p.press('z');
    await page.waitForFunction(() => window.gameDebug.camp.build().open, null, { timeout: 8000 });
    await page.click('.zh-build-card[data-kind="easel"]');
    await sleep(200);
    const free = (await g(() => window.gameDebug.camp.build())).cells.find((c) => c.state === 'free');
    const px = await g(([x, y]) => window.gameDebug.camp.buildTilePx(x, y), [free.x, free.y]);
    await page.mouse.click(px.x, px.y);
    await sleep(300);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.gameDebug.camp.build().open, null, { timeout: 8000 });
    await sleep(300);

    // Reabre o cavalete do ateliê, apaga a arte e pinta de novo.
    await faceAdjacent(easelTile);
    await p.press('z');
    await page.waitForSelector('#zh-paint-root canvas', { timeout: 6000 });
    page.once('dialog', (d) => d.accept());
    await page.locator('#zh-paint-root button', { hasText: /Apagar|Erase/i }).click();
    await sleep(250);
    assert('Apagar limpa a arte salva', !(await p.state()).solo.painting.art, '');
    await drawAndSave();
    assert('2ª pintura salva novamente no cavalete editável', (await p.state()).solo.painting.art === true, '');
    await shot('03-pintura-ciclo2', { note: 'Pintura apagada e refeita no ateliê' });

    // Confirma que os canteiros da horta reabriram e aceitam um 2º plantio.
    await g(() => window.gameDebug.items.hold('dyeSeeds'));
    await teleport(plots[0].x, plots[0].y + 1, 0, -1);
    await p.press('x');
    await sleep(450);
    const replanted = await g(([x, y]) => window.gameDebug.getState().plantSpots.find((s) => s.worldX === x && s.worldY === y)?.state, [plots[0].x, plots[0].y]);
    assert('Horta aceita novo ciclo de plantio após a colheita', replanted === 'sown' || replanted === 'mound' || replanted === 'planted', String(replanted));

    // ── 4. ROTA INVERSA: TODAS AS ATIVIDADES FEITAS NÃO CONCEDEM A CHAVE DO JARDIM ─────────────────────────────
    await g(() => window.gameDebug.camp.discover('telescope'));
    const final = await checkAlone('Final dos ciclos');
    const keyBuried = await g(() => ({
      ownsKey: window.gameDebug.items.owns('key'),
      atSpot: window.gameDebug.relics.at(29, 43),
      rockWest: window.gameDebug.world.solid(28, 43),
    }));
    assert('Todas as 4 experiências registradas',
      ['foraging', 'painting', 'campfire', 'telescope'].every((k) => final.solo.discovered.includes(k)),
      JSON.stringify(final.solo.discovered));
    assert('Mesmo após todas as atividades, a chave continua enterrada em (29,43) e o portão fechado',
      !keyBuried.ownsKey && !final.solo.arc.gardenKey && !final.ending.gateOpen
      && keyBuried.atSpot.buried === 'key' && keyBuried.rockWest,
      JSON.stringify({ keyBuried, arc: final.solo.arc, ending: final.ending }));
    await shot('04-rota-inversa', { note: 'Atividades concluídas; chave continua enterrada em (29,43)' });
    void afterSleep;
  },
};

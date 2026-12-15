// The hero has no 2D GameObject any more: he is plain state (HeroView) drawn by the 3D
// billboard alone. Everything the old invisible sprite used to carry — the walk cycle, the
// facing flip and the idle breathing — now has to come from that state. This walks each one and
// watches the billboard. (The knockback, the hurt blink and the death stand-in left the game with
// the combat; their asserts went with them.)
export default {
  name: 'hero-view',
  description: 'Walk cycle, flip, the item on the back and the breathing that keeps the feet planted.',
  needsGame: true,
  async run({ driver, shot, assert }) {
    const { page } = driver;

    const hero = () => page.evaluate(() => {
      const g = window.gameDebug;
      const h = g.hero.view();
      const b = g.hero.billboard();
      return {
        x: h.x, y: h.y, frame: h.frame, flipX: h.flipX, alpha: h.alpha, tint: h.tint,
        scaleY: h.scaleY, walking: h.walking, sizePx: h.sizePx,
        bbY: b?.y, bbVisible: b?.visible, bbFrame: b?.texKey, bbAlpha: b?.alpha,
        centreX: g.scene.cameraCentreX(),
      };
    });

    // ── Walk cycle ───────────────────────────────────────────────────────────
    // Sample a whole stride at game time, including both contacts. A real-time
    // sampler can skip a 50 ms pose (especially under software WebGL).
    for (const [key, keyCode, dx, dy, start, idle] of [
      ['ArrowRight', 39, 1, 0, 26, 9], ['ArrowLeft', 37, -1, 0, 26, 9],
      ['ArrowDown', 40, 0, 1, 10, 3], ['ArrowUp', 38, 0, -1, 18, 4],
    ]) {
      const sample = await page.evaluate(({ key, keyCode, dx, dy }) => {
        const g = window.gameDebug;
        const origin = g.hero.at();
        const lane = (x, y) => {
          if (g.world.solid(x, y)) return false;
          for (let i = 0; i < 5; i++) {
            if (g.hero.stepBlocked(x + i * dx, y + i * dy, dx, dy)) return false;
          }
          return true;
        };
        // The clearing contains an NPC and the sword. Never test the walk against either.
        const findStart = () => {
          for (let r = 0; r <= 10; r++) {
            for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
              if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
              const x = origin.x + i, y = origin.y + j;
              if (lane(x, y)) return { x, y };
            }
          }
          throw Error('no clear lane for ' + key);
        };
        const from = findStart();
        g.hero.teleport(from.x, from.y, dx, dy);
        const fire = type => {
          const event = new KeyboardEvent(type, { key, code: key, bubbles: true });
          Object.defineProperty(event, 'keyCode', { value: keyCode });
          window.dispatchEvent(event);
        };
        const frames = [];
        fire('keydown');
        try {
          for (let i = 0; i < 8; i++) {
            window.advanceTime(i ? g.hero.stepMs() / 4 : 1000 / 60);
            const view = g.hero.view(), bb = g.hero.billboard();
            frames.push({ id: view.frame, flip: view.flipX, match: view.walking &&
              bb?.frame === view.frame && bb.elevation === view.lift });
          }
        } finally {
          fire('keyup');
        }
        window.advanceTime(g.hero.stepMs() + 50);
        const stopped = g.hero.view();
        g.hero.teleport(origin.x, origin.y);
        return { frames, idle: stopped.frame, walking: stopped.walking, flip: stopped.flipX };
      }, { key, keyCode, dx, dy });
      const ids = sample.frames.map(f => f.id);
      assert(key + ' shows all eight poses', new Set(ids).size === 8 &&
        ids.every(id => id >= start && id < start + 8), ids.join(', '));
      assert(key + ' matches the billboard with a planted foot', sample.frames.every(f =>
        f.match && f.flip === (dx < 0)), JSON.stringify(sample.frames));
      assert(key + ' stops facing the same way', !sample.walking && sample.idle === idle &&
        sample.flip === (dx < 0), JSON.stringify(sample));
      await shot(key, { note: 'At rest after ' + key });
    }
    await page.evaluate(() => window.gameDebug.hero.face(0, 1));

    // ── The item slung on the back ───────────────────────────────────────────
    // The item billboard is CENTRED, so its -35° tilt pivots about its middle. With the
    // default foot origin it pivoted about its bottom edge and the blade swung clean out of
    // the hero's silhouette. Facing down, the body should hide all but the tip.
    await page.evaluate(() => {
      const g = window.gameDebug;
      g.items.hold('sword');
      g.fire.douse();
    });
    await driver.settle(400);
    await shot('back-item', { note: 'sword slung on the back: only the tip clears the shoulder' });

    // ── Breathing: the feet must stay planted ────────────────────────────────
    // The old sprite flipped its origin to the bottom to grow upward; the billboard already
    // stands on its feet. If the foot line moves while breathing, the hero visibly hops.
    await driver.settle(1200); // let the idle breathing tween get going
    const breath = await page.evaluate(async () => {
      const g = window.gameDebug;
      const feet = [];
      const scales = [];
      for (let i = 0; i < 45; i++) {
        feet.push(g.hero.billboard().y);
        scales.push(g.hero.view().scaleY);
        await new Promise((r) => requestAnimationFrame(r));
      }
      const span = (a) => Math.max(...a) - Math.min(...a);
      return { footSpan: span(feet), scaleSpan: span(scales) };
    });
    assert('Idle breathing is stretching the hero', breath.scaleSpan > 0.001, `scaleY span=${breath.scaleSpan}`);
    assert(
      'Breathing keeps the feet planted (no hop)',
      breath.footSpan < 0.002,
      `billboard foot moved ${breath.footSpan} tiles while breathing`,
    );

    // At rest the hero sits on the camera's centre, at full alpha and with no tint.
    const settled = await hero();
    assert('At rest the hero is centred on the camera', Math.abs(settled.x - settled.centreX) < 1, `x=${settled.x} centre=${settled.centreX}`);
    assert('At rest the hero is fully opaque and untinted', settled.alpha === 1 && settled.tint === null, `alpha=${settled.alpha} tint=${settled.tint}`);
  },
};

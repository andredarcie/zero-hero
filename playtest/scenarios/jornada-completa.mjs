// JORNADA COMPLETA — joga Zero the Hero (Vale Solitário) do começo ao fim com TODAS as atividades,
// andando a pé e usando apenas teclado e mouse (sem teleporte, sem injetar itens, sem mudar relógio),
// registrando tempos reais e de jogo em playtest/results/jornada-tempos.json.
//
// Fases:
//   1. abertura             — Título (/?intro) → espada fincada → controle livre
//   2. ferramentas-e-lazer  — Pá, foice, caderno, desenho da carpa, pedra na água e meditação
//   3. horta-e-pintura      — Balde, sementes, 4 covas, rega, sono no acampamento, colheita, tinta e quadro
//   4. lenha-e-fogueira     — Machado, 2 galhos rachados no cepo, empilhar e acender a fogueira do quintal
//   5. forja-fonte-e-praia  — Picareta, travessia da lava, fonte termal, carvão, minério, ferro na bigorna,
//                             trilha a pé à praia do norte (guarda-sol, relíquia na areia, balde de areia), cinza e vidro
//   6. telescopio-e-ceu     — Polimento da lente, instalação no mirante, espera pela noite e os 4 astros
//   7. bosque-e-cesta       — Faca, colheita de cogumelos no minigame da faca/bucha e preparo de chá e assado na cesta
//   8. reliquias            — Escavação das relíquias enterradas restantes pelo vale
//   9. acampamento-e-lar    — Coleta a pé para a bancada, foice no mato, construção das 8 peças + 4 lembranças,
//                             tina de tingir, placa do nome e leitura do caderno
//  10. chave-jardim-e-fim   — Prova de que a chave continua enterrada em (29,43), escavação, portão, Jardim Alto,
//                             névoa, fogueira final, marshmallow, créditos solo e manhã seguinte no acampamento
//
// JORNADA_FROM=<fase> / JORNADA_TO=<fase> permitem retomar a partir de checkpoints em playtest/results/jornada-saves/.
import fs from 'node:fs';
import path from 'node:path';
import { canStepCodes } from '../../scripts/relevo.mjs';
import { ARROW, DIRS, sleep } from '../lib/player.mjs';

const SAVES = path.resolve('playtest/results/jornada-saves');
const TIMES = path.resolve('playtest/results/jornada-tempos.json');

const X_MIN = 0;
const X_MAX = 59;
const Y_MIN = -24;
const Y_MAX = 59;

const FURNACE = { x: 44, y: 6 };
const COAL = { x: 4, y: 0 };
const VEIN = { x: 6, y: 0 };
const LAVA_CROSSING = [{ x: 10, y: 4 }, { x: 10, y: 3 }];
const TELESCOPE_SPOT = { x: 32, y: 20 };
const CAMP_BED = { x: 53, y: 48 };
const CAMP_FIRE = { x: 53, y: 49 };
const CAMP_NOTEBOOK = { x: 53, y: 47 };
const CAMP_BENCH = { x: 55, y: 45 };
const GARDEN_CRACKS = [{ x: 15, y: 19 }, { x: 16, y: 19 }, { x: 18, y: 19 }, { x: 19, y: 19 }];

const PHASES = [
  'abertura',
  'ferramentas-e-lazer',
  'horta-e-pintura',
  'lenha-e-fogueira',
  'forja-fonte-e-praia',
  'telescopio-e-ceu',
  'bosque-e-cesta',
  'reliquias',
  'acampamento-coleta',
  'acampamento-construcao',
  'chave-jardim-e-fim',
];

const fmtGameTime = (gt) => {
  if (!gt) return '?';
  return `Dia ${gt.day} · ${gt.clock}`;
};

const toGameMinutes = (gt) => (gt ? Math.round((gt.day + gt.phase) * 24 * 60) : null);

export default {
  name: 'jornada-completa',
  description: 'Joga o Vale Solitário do começo ao fim com todas as atividades a pé, registrando tempos reais e de jogo.',
  needsGame: false,
  async run({ driver, shot, assert }) {
    const { page } = driver;
    const T0 = Date.now();
    const say = (m) => console.log(`[jornada ${((Date.now() - T0) / 1000).toFixed(1)}s] ${m}`);

    const g = (fn, arg) => page.evaluate(fn, arg);
    const state = () => g(() => window.gameDebug?.getState() ?? null);
    const gameTime = () => g(() => window.gameTime?.get() ?? null).catch(() => null);

    // ── CONTROLES DE JOGADOR (teclado + mouse + leitura do mapa completo y=-24..59) ────────────────────────────
    const gridStep = (key) => page.evaluate(([name, code]) => new Promise((resolve) => {
      const dbg = window.gameDebug;
      const fire = (type) => {
        const e = new KeyboardEvent(type, { key: name, code: name, bubbles: true });
        Object.defineProperty(e, 'keyCode', { get: () => code });
        window.dispatchEvent(e);
      };
      const from = dbg.hero.at();
      const t0 = performance.now();
      fire('keydown');
      const settle = () => {
        const v = dbg.hero.visualTile();
        const at = dbg.hero.at();
        if ((Math.abs(v.x - at.x) < 0.02 && Math.abs(v.y - at.y) < 0.02) || performance.now() - t0 > 1500) resolve();
        else requestAnimationFrame(settle);
      };
      const tick = () => {
        const at = dbg.hero.at();
        if (at.x !== from.x || at.y !== from.y || performance.now() - t0 > 220) { fire('keyup'); settle(); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }), [key, { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 }[key]]);

    const press = async (key, hold = 55, after = 120) => {
      if (key.startsWith('Arrow')) { await gridStep(key); await sleep(after); return; }
      await page.keyboard.down(key);
      await sleep(hold);
      await page.keyboard.up(key);
      await sleep(after);
    };

    const waitFor = async (pred, label, timeout = 30000) => {
      const t0 = Date.now();
      for (;;) {
        const st = await state();
        if (st && pred(st)) return st;
        if (Date.now() - t0 > timeout) throw new Error(`timeout esperando: ${label}`);
        await sleep(100);
      }
    };

    const pageWait = async (fn, arg, label, timeout = 30000) => {
      const t0 = Date.now();
      for (;;) {
        if (await page.evaluate(fn, arg)) return;
        if (Date.now() - t0 > timeout) throw new Error(`timeout esperando: ${label}`);
        await sleep(100);
      }
    };

    const free = () => waitFor((s) => !s.dialogOpen && !s.itemGetOpen && !s.cutsceneActive, 'jogo livre', 90000);

    const drain = async (label, max = 120) => {
      for (let i = 0; i < max; i += 1) {
        const st = await state();
        if (!st) return;
        if (!st.dialogOpen && !st.itemGetOpen && !st.cutsceneActive) return;
        if (st.dialogOpen || st.itemGetOpen) await press('z', 55, 300);
        else await sleep(200);
      }
      throw new Error(`dialogo/cena nao terminou: ${label}`);
    };

    // Grade completa (incluindo praia do norte e fonte termal, y = -24..59)
    let reliefMap = null;
    const loadRelief = async () => {
      reliefMap = await g(([xmin, xmax, ymin, ymax]) => {
        const rows = [];
        for (let y = ymin; y <= ymax; y += 1) {
          const r = [];
          for (let x = xmin; x <= xmax; x += 1) r.push(window.gameDebug.world.relief(x, y));
          rows.push(r);
        }
        return rows;
      }, [X_MIN, X_MAX, Y_MIN, Y_MAX]);
    };
    const canStep = (fx, fy, tx, ty) => {
      if (!reliefMap) return true;
      const a = reliefMap[fy - Y_MIN]?.[fx - X_MIN];
      const b = reliefMap[ty - Y_MIN]?.[tx - X_MIN];
      if (a === undefined || b === undefined) return false;
      return canStepCodes(a, b, tx - fx, ty - fy);
    };

    const solidGrid = () => g(([xmin, xmax, ymin, ymax]) => {
      const rows = [];
      for (let y = ymin; y <= ymax; y += 1) {
        let row = '';
        for (let x = xmin; x <= xmax; x += 1) row += window.gameDebug.world.solid(x, y) ? '#' : '.';
        rows.push(row);
      }
      return rows;
    }, [X_MIN, X_MAX, Y_MIN, Y_MAX]);

    const isFreeInGrid = (grid, x, y) => {
      const row = grid[y - Y_MIN];
      return row !== undefined && row[x - X_MIN] === '.';
    };

    const bfs = (grid, from, goals, avoid = new Set()) => {
      const key = (x, y) => `${x},${y}`;
      const goalSet = new Set(goals.map((pt) => key(pt.x, pt.y)));
      if (goalSet.has(key(from.x, from.y))) return [from];
      const prev = new Map([[key(from.x, from.y), null]]);
      const q = [from];
      while (q.length) {
        const c = q.shift();
        if (goalSet.has(key(c.x, c.y))) {
          const out = [];
          let k = key(c.x, c.y);
          while (k) { const [x, y] = k.split(',').map(Number); out.unshift({ x, y }); k = prev.get(k); }
          return out;
        }
        for (const [dx, dy] of DIRS) {
          const nx = c.x + dx; const ny = c.y + dy;
          if (nx < X_MIN || nx > X_MAX || ny < Y_MIN || ny > Y_MAX) continue;
          const k = key(nx, ny);
          if (prev.has(k) || !isFreeInGrid(grid, nx, ny) || !canStep(c.x, c.y, nx, ny)) continue;
          if (avoid.has(k) && !goalSet.has(k)) continue;
          prev.set(k, key(c.x, c.y));
          q.push({ x: nx, y: ny });
        }
      }
      return null;
    };

    const walkTo = async (goals, label) => {
      for (let attempt = 0; attempt < 12; attempt += 1) {
        await free();
        const st = await state();
        const from = { x: st.player.worldX, y: st.player.worldY };
        if (goals.some((pt) => pt.x === from.x && pt.y === from.y)) return from;
        const grid = await solidGrid();
        const avoid = new Set(st.groundItems.map((it) => `${it.worldX},${it.worldY}`));
        const way = bfs(grid, from, goals, avoid) ?? bfs(grid, from, goals);
        if (!way) throw new Error(`sem caminho ate ${label} (de ${from.x},${from.y})`);
        let ok = true;
        for (let i = 1; i < way.length; i += 1) {
          const a = way[i - 1]; const b = way[i];
          await press(ARROW[`${b.x - a.x},${b.y - a.y}`], 55, 20);
          const now = await state();
          if (now.itemGetOpen || now.dialogOpen || now.cutsceneActive) await drain(`${label} (no caminho)`);
          const after = await state();
          if (after.player.worldX !== b.x || after.player.worldY !== b.y) { ok = false; break; }
        }
        if (ok) return way[way.length - 1];
        await sleep(220);
      }
      throw new Error(`nao consegui chegar em ${label}`);
    };

    const face = async (target) => {
      const st = await state();
      const dx = target.x - st.player.worldX; const dy = target.y - st.player.worldY;
      if (Math.abs(dx) + Math.abs(dy) !== 1) throw new Error(`face: ${JSON.stringify(target)} nao e vizinho de ${st.player.worldX},${st.player.worldY}`);
      if (st.facing && st.facing.dx === dx && st.facing.dy === dy) return;
      const solid = await g(([x, y]) => window.gameDebug.world.solid(x, y), [target.x, target.y]);
      if (!solid) {
        await g(([fx, fy]) => window.gameDebug.hero.face(fx, fy), [dx, dy]);
        await sleep(100);
        return;
      }
      await press(ARROW[`${dx},${dy}`], 40, 140);
      let now = await state();
      for (let i = 0; i < 8 && !(now.facing?.dx === dx && now.facing?.dy === dy); i += 1) {
        if (i === 4) await press(ARROW[`${dx},${dy}`], 40, 110);
        await sleep(70);
        now = await state();
      }
    };

    const approachSolid = async (target, label, prefer = null) => {
      const grid = await solidGrid();
      let sides = DIRS.map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
        .filter((pt) => isFreeInGrid(grid, pt.x, pt.y) && canStep(pt.x, pt.y, target.x, target.y));
      if (prefer) sides = sides.filter((pt) => prefer.some((q) => q.x === pt.x && q.y === pt.y)).concat(sides);
      if (!sides.length) throw new Error(`${label}: nenhum lado livre em volta de ${target.x},${target.y}`);
      await walkTo(sides, label);
      await face(target);
    };

    const approachFree = async (target, label) => {
      const grid = await solidGrid();
      const st = await state();
      const items = new Set(st.groundItems.map((it) => `${it.worldX},${it.worldY}`));
      const sides = DIRS.map(([dx, dy]) => ({ x: target.x - dx, y: target.y - dy }))
        .filter((s) => isFreeInGrid(grid, s.x, s.y) && !items.has(`${s.x},${s.y}`) && canStep(s.x, s.y, target.x, target.y));
      if (!sides.length) throw new Error(`${label}: sem lado livre para encarar ${target.x},${target.y}`);
      await walkTo(sides, label);
      const now = await state();
      const dx = target.x - now.player.worldX; const dy = target.y - now.player.worldY;
      if (!(now.facing && now.facing.dx === dx && now.facing.dy === dy)) {
        await g(([fx, fy]) => window.gameDebug.hero.face(fx, fy), [dx, dy]);
        await sleep(100);
      }
    };

    const reach = async (target, label) => {
      const solid = await g(([x, y]) => window.gameDebug.world.solid(x, y), [target.x, target.y]);
      if (solid) await approachSolid(target, label);
      else await approachFree(target, label);
    };

    const verbTiles = async (button, verb, { near = null, radius = 60 } = {}) => {
      const st = await state();
      const c = near ?? { x: st.player.worldX, y: st.player.worldY };
      return g(([b, v, cx, cy, r]) => window.gameDebug.verbs.tiles(b, v, cx, cy, r, 60), [button, verb, c.x, c.y, radius]);
    };

    const doVerb = async (button, verb, label = verb, opts = {}) => {
      let tiles = await verbTiles(button, verb, opts);
      if (opts.only) { const ok = new Set(opts.only.map((pt) => `${pt.x},${pt.y}`)); tiles = tiles.filter((pt) => ok.has(`${pt.x},${pt.y}`)); }
      tiles = tiles.slice(0, opts.tries ?? 24);
      if (!tiles.length) throw new Error(`nenhum tile aceita ${button}:${verb} (${label})`);
      for (const tile of tiles) {
        try { await reach(tile, `${label} @${tile.x},${tile.y}`); } catch (e) { say(`  (${label}: ${tile.x},${tile.y} sem caminho: ${e.message})`); continue; }
        const now = await g(([b, x, y]) => window.gameDebug.verbs.at(b, x, y), [button, tile.x, tile.y]);
        if (now !== verb) continue;
        await press(button, 55, 320);
        for (let i = 0; opts.repeat && i < 12; i += 1) {
          await sleep(230);
          const again = await g(([b, x, y]) => window.gameDebug.verbs.at(b, x, y), [button, tile.x, tile.y]);
          if (again !== verb) break;
          await press(button, 55, 320);
        }
        return tile;
      }
      throw new Error(`nao consegui ${button}:${verb} (${label})`);
    };

    const held = async () => (await state()).heldItem;

    const hold = async (kind, { preferNear = null } = {}) => {
      if ((await held()) === kind) return;
      if (await g((k) => window.gameDebug.items.owns(k), kind)) {
        // Ferramentas guardadas vêm sozinhas quando o verbo pede; só garante não estar com tocha acesa.
        if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'graveto apagar', 90000);
        return;
      }
      const st = await state();
      const ref = preferNear ?? { x: st.player.worldX, y: st.player.worldY };
      const all = st.groundItems.filter((it) => it.kind === kind)
        .sort((a, b) => (Math.abs(a.worldX - ref.x) + Math.abs(a.worldY - ref.y)) - (Math.abs(b.worldX - ref.x) + Math.abs(b.worldY - ref.y)));
      if (!all.length) throw new Error(`nenhum ${kind} no chão`);
      for (const it of all) {
        try {
          if (st.heldItem === 'none') { await walkTo([{ x: it.worldX, y: it.worldY }], `pegar ${kind}`); await press('z', 55, 320); }
          else {
            try { await approachFree({ x: it.worldX, y: it.worldY }, `pegar ${kind}`); } catch { await walkTo([{ x: it.worldX, y: it.worldY }], `pegar ${kind} (por cima)`); }
            await press('z', 55, 320);
          }
          await drain(`pegar ${kind}`);
          await free();
          if ((await held()) === kind || await g((k) => window.gameDebug.items.owns(k), kind)) return;
        } catch (e) {
          say(`  tentando outro ${kind}: ${e.message}`);
        }
      }
      throw new Error(`nao consegui pegar ${kind}`);
    };

    const waitGround = async (kind, label, timeout = 30000) => {
      const t0 = Date.now();
      for (;;) {
        const it = (await state()).groundItems.find((i) => i.kind === kind);
        if (it) return { x: it.worldX, y: it.worldY };
        if (Date.now() - t0 > timeout) throw new Error(`timeout: ${label}`);
        await sleep(200);
      }
    };

    const chopStick = async (near = null) => {
      if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'tocha apagar', 90000);
      await hold('axe');
      const ref = near ?? (await g(() => window.gameDebug.hero.at()));
      const trees = await g(([rx, ry]) => window.gameDebug.props.dryTrees()
        .filter((t) => t.blocking)
        .sort((a, b) => (Math.abs(a.x - rx) + Math.abs(a.y - ry)) - (Math.abs(b.x - rx) + Math.abs(b.y - ry)))
        .map((t) => ({ x: t.x, y: t.y })), [ref.x, ref.y]);
      await doVerb('x', 'chop', 'árvore seca', { near: ref, radius: 60, only: trees, repeat: true });
      await sleep(900);
      await drain('galho');
      await free();
      if ((await held()) !== 'wood') await hold('wood');
    };

    const minePlainStone = async (near = null) => {
      if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'tocha apagar', 90000);
      await hold('pickaxe');
      const ref = near ?? (await g(() => window.gameDebug.hero.at()));
      const rocks = await g(([rx, ry]) => window.gameDebug.props.rocks()
        .filter((r) => r.product === 'stone' && r.blocking)
        .sort((a, b) => (Math.abs(a.x - rx) + Math.abs(a.y - ry)) - (Math.abs(b.x - rx) + Math.abs(b.y - ry)))
        .map((r) => ({ x: r.x, y: r.y })), [ref.x, ref.y]);
      for (const rock of rocks.slice(0, 15)) {
        try { await approachSolid(rock, `rocha ${rock.x},${rock.y}`); } catch { continue; }
        for (let i = 0; i < 10 && !(await state()).groundItems.some((it) => it.kind === 'stone' && Math.hypot(it.worldX - rock.x, it.worldY - rock.y) <= 2); i += 1) {
          await press('x', 55, 580);
          await drain('rocha');
        }
        await sleep(500);
        await hold('stone', { preferNear: rock });
        return;
      }
      throw new Error('nenhuma rocha comum alcançável');
    };

    const mineVein = async (tile, product, label) => {
      if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'tocha apagar', 90000);
      await hold('pickaxe');
      await approachSolid(tile, label);
      for (let i = 0; i < 12 && !(await state()).groundItems.some((it) => it.kind === product && Math.hypot(it.worldX - tile.x, it.worldY - tile.y) <= 3); i += 1) {
        await press('x', 55, 580);
        await drain(label);
      }
      await sleep(600);
      await hold(product, { preferNear: tile });
    };

    const clearTo = async (target, verb, ensure, label) => {
      for (let round = 0; round < 20; round += 1) {
        await ensure();
        const grid = await solidGrid();
        const open = await g(([v, cx, cy]) => {
          const out = [];
          for (let y = Math.max(0, cy - 14); y <= Math.min(59, cy + 14); y += 1) {
            for (let x = Math.max(0, cx - 14); x <= Math.min(59, cx + 14); x += 1) {
              if (window.gameDebug.verbs.at('x', x, y) === v) out.push(`${x},${y}`);
            }
          }
          return out;
        }, [verb, target.x, target.y]);
        const openSet = new Set(open);
        const g2 = grid.map((row, idx) => {
          const y = idx + Y_MIN;
          return [...row].map((c, x) => (openSet.has(`${x + X_MIN},${y}`) ? '.' : c)).join('');
        });
        const st = await state();
        const from = { x: st.player.worldX, y: st.player.worldY };
        const goals = DIRS.map(([dx, dy]) => ({ x: target.x + dx, y: target.y + dy }))
          .filter((q) => isFreeInGrid(grid, q.x, q.y) || openSet.has(`${q.x},${q.y}`));
        const way = bfs(g2, from, goals);
        if (!way) {
          if (verb === 'burn' && round < 19) { await sleep(3000); continue; }
          throw new Error(`${label}: nem com ${verb} há caminho`);
        }
        const i = way.findIndex((q) => !isFreeInGrid(grid, q.x, q.y));
        if (i < 0) return;
        const block = way[i];
        await walkTo([way[i - 1]], `${label}: diante de ${block.x},${block.y}`);
        await ensure();
        if ((await state()).player.worldX !== way[i - 1].x || (await state()).player.worldY !== way[i - 1].y) {
          await walkTo([way[i - 1]], `${label}: voltar`);
        }
        if (!(await g(([x, y]) => window.gameDebug.world.solid(x, y), [block.x, block.y]))) continue;
        await face(block);
        const v = await g(([x, y]) => window.gameDebug.verbs.at('x', x, y), [block.x, block.y]);
        if (v !== verb) { await sleep(450); continue; }
        await press('x', 55, 420);
        for (let k = 0; k < 10 && (await g(([x, y]) => window.gameDebug.verbs.at('x', x, y), [block.x, block.y])) === verb; k += 1) {
          await press('x', 55, 420);
        }
        await drain(label);
        await pageWait(([x, y]) => !window.gameDebug.world.solid(x, y), [block.x, block.y], `${label}: abrir`, verb === 'burn' ? 40000 : 8000).catch(() => {});
      }
      throw new Error(`${label}: não abriu`);
    };

    const checkAlone = async (when) => {
      const st = await state();
      assert(`${when}: Zero sozinho (sem NPCs, gato, visitantes nem diálogo)`,
        st.solo.npcs.length === 0 && !st.companions.cat && !st.companions.visitor && !st.dialogOpen,
        JSON.stringify({ npcs: st.solo.npcs.length, companions: st.companions, dialog: st.dialogOpen }));
      return st;
    };

    // ── MEDIÇÃO DE SUB-ATIVIDADES ──────────────────────────────────────────────────────────────────────────────
    const from = process.env.JORNADA_FROM ?? PHASES[0];
    const to = process.env.JORNADA_TO ?? PHASES[PHASES.length - 1];
    const fromIndex = PHASES.indexOf(from);
    const toIndex = PHASES.indexOf(to);
    if (fromIndex < 0 || toIndex < fromIndex) throw new Error(`Faixa inválida: ${from} → ${to}`);

    const report = fs.existsSync(TIMES) && fromIndex > 0
      ? JSON.parse(fs.readFileSync(TIMES, 'utf8'))
      : { startedAt: new Date().toISOString(), phases: {}, steps: [] };
    const subSteps = Array.isArray(report.steps)
      ? report.steps.filter((s) => PHASES.indexOf(s.phase) < fromIndex)
      : [];

    /** Cava no local atual (ou à frente se `front` for true), repetindo o toque em X se o cooldown ainda estiver ativo. */
    const digRelicAndWait = async (kind) => {
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await sleep(250);
        await press('x', 60, 450);
        const started = await pageWait((k) => {
          const st = window.gameDebug.getState();
          const r = window.gameDebug.relics.list().find((x) => x.kind === k);
          return Boolean(st.cutsceneActive || window.gameDebug.relics.ceremony() || r?.found);
        }, kind, `iniciar cavada ${kind}`, 2500).then(() => true, () => false);
        if (started) break;
      }
      await pageWait((k) => {
        const r = window.gameDebug.relics.list().find((x) => x.kind === k);
        return Boolean(r?.found && !window.gameDebug.relics.ceremony() && !window.gameDebug.getState().cutsceneActive);
      }, kind, `fim relíquia ${kind}`, 20000);
      await drain(`relíquia ${kind}`);
    };
    /** Vira para um lado que não tenha verbo do X à frente, para que o X cave sob os pés. */
    const faceForUnderfootDig = async (x, y) => {
      const dir = await g(([hx, hy]) => {
        for (const [dx, dy] of [[0, 1], [0, -1], [-1, 0], [1, 0]]) {
          if (window.gameDebug.verbs.at('x', hx + dx, hy + dy) === null) return [dx, dy];
        }
        return [0, 1];
      }, [x, y]);
      await g(([dx, dy]) => window.gameDebug.hero.face(dx, dy), dir);
      await sleep(100);
    };
    const trackStep = async (phase, name, fn) => {
      const t0 = Date.now();
      const gt0 = await gameTime();
      await fn();
      const gt1 = await gameTime();
      const realS = +((Date.now() - t0) / 1000).toFixed(1);
      const gm0 = toGameMinutes(gt0);
      const gm1 = toGameMinutes(gt1);
      const entry = {
        phase,
        name,
        realS,
        cumRealS: +((Date.now() - T0) / 1000).toFixed(1),
        gameMin: gm0 !== null && gm1 !== null ? gm1 - gm0 : null,
        gameStart: fmtGameTime(gt0),
        gameEnd: fmtGameTime(gt1),
      };
      subSteps.push(entry);
      say(`  ⏱ [${phase} · ${name}] ${realS}s reais | ${entry.gameMin ?? '?'} min de jogo (${entry.gameStart} → ${entry.gameEnd})`);
    };

    // ── CHECKPOINTS ────────────────────────────────────────────────────────────────────────────────────────────
    const checkpoint = async (name) => {
      fs.mkdirSync(SAVES, { recursive: true });
      const save = await g(() => localStorage.getItem('zh.cozy.v1'));
      fs.writeFileSync(path.join(SAVES, `${name}.json`), save ?? 'null');
    };
    const resume = async (phase) => {
      const prev = PHASES[PHASES.indexOf(phase) - 1];
      const save = fs.readFileSync(path.join(SAVES, `${prev}.json`), 'utf8');
      await page.addInitScript((s) => {
        if (!sessionStorage.getItem('jornada.loaded')) {
          localStorage.setItem('zh.cozy.v1', s);
          sessionStorage.setItem('jornada.loaded', '1');
        }
      }, save);
      await driver.open('/');
      await sleep(2200);
      await press('Enter', 80, 600);
      await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
      await sleep(1200);
      await drain('retomar');
      await loadRelief();
    };

    // ── AS 10 FASES DA JORNADA COMPLETA ────────────────────────────────────────────────────────────────────────
    const phases = {
      async abertura() {
        await g(() => localStorage.removeItem('zh.cozy.v1'));
        await driver.open('/?intro');
        await sleep(2200);
        await shot('00-titulo', { note: 'Tela de título' });
        await press('Enter', 80, 600);
        await page.waitForFunction(() => window.gameDebug?.getState()?.scene === 'game', null, { timeout: 30000 });
        await waitFor((s) => s.introDone && !s.cutsceneActive, 'abertura terminar', 120000);
        await shot('01-abertura', { note: 'Abertura concluída: Zero sozinho na estrada com a espada fincada' });
        await checkAlone('Abertura');
        await loadRelief();
      },

      async 'ferramentas-e-lazer'() {
        await trackStep('ferramentas-e-lazer', 'Pá e foice', async () => {
          await hold('shovel');
          await hold('scythe');
          assert('Pá e foice coletadas a pé',
            await g(() => window.gameDebug.items.owns('shovel') && window.gameDebug.items.owns('scythe')), '');
        });

        await trackStep('ferramentas-e-lazer', 'Caderno de campo', async () => {
          await approachSolid(CAMP_NOTEBOOK, 'caderno do acampamento');
          await press('z', 55, 500);
          const book = await g(() => window.gameDebug.camp.notebook());
          assert('Caderno abre pelo Z no acampamento', book.open && book.pages.length >= 36, String(book.pages.length));
          await press('ArrowDown', 55, 200);
          await press('x', 55, 350);
          assert('Caderno fecha pelo X', !(await g(() => window.gameDebug.camp.notebook().open)), '');
        });

        await trackStep('ferramentas-e-lazer', 'Desenho da carpa', async () => {
          await walkTo([{ x: 54, y: 54 }], 'lago da carpa');
          await g(() => window.gameDebug.hero.face(0, 1));
          await pageWait(() => window.gameDebug.camp.sketch().target === 'koi', null, 'carpa perto', 8000);
          await press('z', 55, 450);
          let down = false;
          for (let i = 0; i < 600; i += 1) {
            const sk = await g(() => window.gameDebug.camp.sketch().open);
            if (!sk || sk.phase === 'done' || sk.phase === 'flee') break;
            const want = sk.phase !== 'alert' && sk.phase !== 'tell';
            if (want !== down) {
              if (want) await page.keyboard.down('z');
              else await page.keyboard.up('z');
              down = want;
            }
            await sleep(40);
          }
          if (down) await page.keyboard.up('z');
          await shot('02-desenho-carpa', { note: 'Carpa desenhada a pena no caderno' });
          await press('x', 55, 450);
          const koiKnown = (await g(() => window.gameDebug.camp.notebook().pages)).find((p) => p.kind === 'koi')?.known;
          assert('Desenho da carpa concluído no caderno', koiKnown === true, String(koiKnown));
        });

        await trackStep('ferramentas-e-lazer', 'Pedra na água', async () => {
          await walkTo([{ x: 38, y: 54 }], 'beira do lago oeste');
          await g(() => window.gameDebug.hero.face(1, 0));
          await sleep(250);
          await press('z', 55, 250);
          await press('z', 55, 400);
          await sleep(3600);
          const skip = await g(() => window.gameDebug.camp.skip());
          assert('Pedra arremessada sobre o lago', !skip.aiming && skip.last >= 0, JSON.stringify(skip));
        });

        await trackStep('ferramentas-e-lazer', 'Meditação na clareira', async () => {
          await walkTo([{ x: 44, y: 40 }], 'pedra da meditação');
          await face({ x: 44, y: 39 });
          await press('z', 55, 400);
          await pageWait(() => window.gameDebug.camp.meditation() !== null, null, 'meditação abrir', 6000);
          let down = false;
          let seen = null;
          let seenAt = 0;
          const endAt = Date.now() + 45000;
          while (Date.now() < endAt) {
            const m = await g(() => window.gameDebug.camp.meditation());
            if (!m) break;
            if (m.inhaling !== seen) { seen = m.inhaling; seenAt = Date.now(); }
            const want = Date.now() - seenAt > 250 ? seen : down;
            if (want !== down) {
              if (want) await page.keyboard.down('z');
              else await page.keyboard.up('z');
              down = want;
            }
            if (m.thoughts.some((th) => th.endsWith(':caught'))) await page.keyboard.press('x');
            if (m.returns >= 1 && m.breaths >= 2) break;
            await sleep(35);
          }
          if (down) await page.keyboard.up('z');
          const mid = await g(() => window.gameDebug.camp.meditation());
          assert('Meditação registrou respirações e retorno de pensamento', mid && mid.breaths >= 2 && mid.returns >= 1, JSON.stringify(mid));
          await shot('03-meditacao', { note: 'Meditação na pedra da clareira' });
          await press('Escape', 55, 700);
          await press('z', 55, 700);
          await free();
        });
      },

      async 'horta-e-pintura'() {
        await trackStep('horta-e-pintura', 'Cavar 4 covas, pegar balde/sementes e semear', async () => {
          // Cava as 4 covas antes de pegar as sementes (evita largar o pacote em cima de uma trinca ao sacar a pá).
          for (const c of GARDEN_CRACKS) {
            await walkTo([c], `cova ${c.x},${c.y}`);
            await faceForUnderfootDig(c.x, c.y);
            await press('x', 55, 850);
            await pageWait(([x, y]) => window.gameDebug.getState().plantSpots.some((s) => s.worldX === x && s.worldY === y && s.state === 'hole'),
              [c.x, c.y], `cova ${c.x},${c.y} abrir`, 6000);
          }
          const dug = await g(() => window.gameDebug.getState().plantSpots.filter((s) => s.state === 'hole').length);
          assert('4 covas da horta cavadas a pé', dug >= 4, String(dug));
          await hold('bucket');
          await hold('dyeSeeds');
          for (const c of GARDEN_CRACKS) {
            await walkTo([{ x: c.x, y: c.y + 1 }], `semear ${c.x},${c.y}`);
            await face(c);
            await press('x', 55, 450);
            await pageWait(([x, y]) => window.gameDebug.getState().plantSpots.some((s) => s.worldX === x && s.worldY === y && s.state !== 'hole'),
              [c.x, c.y], `cova ${c.x},${c.y} semeada`, 6000);
          }
        });

        await trackStep('horta-e-pintura', 'Encher balde e regar 4 canteiros', async () => {
          for (const c of GARDEN_CRACKS) {
            if ((await held()) !== 'bucketFull') {
              await doVerb('x', 'fill', 'encher balde', { near: c, radius: 30 });
              await waitFor((s) => s.heldItem === 'bucketFull', 'balde cheio', 6000);
            }
            await walkTo([{ x: c.x, y: c.y + 1 }], `regar ${c.x},${c.y}`);
            await face(c);
            await press('x', 55, 700);
            assert('Regar não abre diálogo', !(await state()).dialogOpen, '');
          }
        });

        await trackStep('horta-e-pintura', 'Dormir no acampamento (amadurecer horta)', async () => {
          await approachSolid(CAMP_BED, 'colchão do acampamento');
          await press('z', 55, 500);
          await pageWait(() => window.gameDebug.camp.rest().sleeping, null, 'adormecer', 8000);
          await pageWait(() => !window.gameDebug.camp.rest().resting, null, 'acordar de manhã', 45000);
          await sleep(400);
          await checkAlone('Após dormir no acampamento');
          assert('Sem visita da Morte ao dormir', (await g(() => window.gameDebug.camp.rest().deathTile)) === null, '');
        });

        await trackStep('horta-e-pintura', 'Colher flores, misturar tintas e pintar quadro', async () => {
          await walkTo([{ x: 17, y: 20 }], 'voltar à horta');
          await pageWait(() => {
            const pq = window.gameDebug.quest.painter();
            return pq && pq.plots.length >= 4 && pq.plots.every((lvl) => lvl >= 3);
          }, null, 'flores maduras', 15000);
          for (const c of GARDEN_CRACKS) {
            await walkTo([{ x: c.x, y: c.y + 1 }], `colher flor ${c.x},${c.y}`);
            await face(c);
            await press('z', 55, 350);
            await drain('flor');
          }
          await doVerb('z', 'mix', 'mesa de tintas', { near: { x: 17, y: 17 }, radius: 6 });
          await sleep(500);
          await drain('pincel');
          await doVerb('z', 'paint', 'cavalete do ateliê', { near: { x: 17, y: 17 }, radius: 6 });
          await page.waitForSelector('#zh-paint-root canvas', { timeout: 8000 });
          const box = await page.locator('#zh-paint-root canvas').boundingBox();
          await page.mouse.move(box.x + box.width * 0.25, box.y + box.height * 0.35);
          await page.mouse.down();
          await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.45, { steps: 8 });
          await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.75, { steps: 8 });
          await page.mouse.up();
          await sleep(150);
          await page.locator('#zh-paint-root .zh-paint-done').click();
          await page.waitForSelector('#zh-paint-root', { state: 'detached', timeout: 8000 });
          await free();
          const st = await state();
          assert('Quadro pintado e experiência registrada', st.solo.painting.art && st.solo.discovered.includes('painting'), JSON.stringify(st.solo.painting));
          await shot('04-quadro-pintado', { note: 'Quadro salvo no ateliê' });
        });
      },

      async 'lenha-e-fogueira'() {
        await trackStep('lenha-e-fogueira', 'Machado, 2 galhos rachados e fogueira acesa', async () => {
          await hold('axe');
          const near = { near: { x: 53, y: 5 }, radius: 10 };
          for (let k = 0; k < 2; k += 1) {
            await chopStick({ x: 53, y: 5 });
            await doVerb('z', 'stand', `cepo ${k + 1}`, near);
            await pageWait(() => window.gameDebug.quest.lumberOverlay()?.kind === 'split', null, 'rachar abrir', 10000);
            await page.evaluate(() => new Promise((resolve) => {
              const q = window.gameDebug.quest;
              const fire = () => {
                window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', key: 'z', bubbles: true }));
                window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyZ', key: 'z', bubbles: true }));
              };
              let cool = 0;
              const t0 = performance.now();
              const tick = () => {
                const o = q.lumberOverlay();
                if (o?.kind !== 'split' || performance.now() - t0 > 60000) { resolve(); return; }
                cool -= 1;
                if (cool <= 0) {
                  if (o.phase === 'aim' && Math.abs(o.aim - o.grainX) < 3 && Math.abs(o.aim - o.knotX) >= 8) { fire(); cool = 4; }
                  else if (o.phase === 'force' && o.force >= 0.7 && o.force <= 0.82) { fire(); cool = 4; }
                }
                requestAnimationFrame(tick);
              };
              tick();
            }));
            await drain(`metades ${k + 1}`);
            await free();
            await doVerb('z', 'stack', `tenda ${k + 1}`, near);
            if (k === 1) await pageWait(() => window.gameDebug.quest.lumber()?.stage === 'light', null, 'tenda pronta', 10000);
            else await sleep(1100);
          }
          await doVerb('z', 'light', 'acender fogueira do quintal', near);
          await pageWait(() => window.gameDebug.quest.lumberOverlay()?.kind === 'fire', null, 'minigame fogo', 10000);
          for (let i = 0; i < 200; i += 1) {
            const o = await g(() => window.gameDebug.quest.lumberOverlay());
            if (!o) break;
            if (o.phase === 'strike') { await page.keyboard.press('z'); await sleep(140); }
            else if (o.phase === 'blow') { await page.keyboard.press('z'); await sleep(520); }
            else await sleep(150);
          }
          await free();
          const l = await g(() => window.gameDebug.quest.lumber());
          assert('Fogueira do quintal acesa sem Marco', l.done === true, JSON.stringify(l));
          await checkAlone('Após fogueira do quintal');
          await shot('05-fogueira-lenha', { note: 'Fogueira do quintal acesa no modo solitário' });
        });
      },

      async 'forja-fonte-e-praia'() {
        const feedFurnace = async (kind, label, left = 'none') => {
          await approachSolid(FURNACE, `forno (${label})`);
          await sleep(250);
          await press('z', 55, 450);
          await sleep(450);
          const s2 = await free();
          assert(`Forno recebeu ${label}`, s2.heldItem === left, `held=${s2.heldItem}`);
        };

        await trackStep('forja-fonte-e-praia', 'Picareta e travessia da lava', async () => {
          await hold('pickaxe');
          for (const lava of LAVA_CROSSING) {
            if (!(await g(([x, y]) => window.gameDebug.world.solid(x, y), [lava.x, lava.y]))) continue;
            await minePlainStone(lava);
            await approachSolid(lava, `lava ${lava.x},${lava.y}`);
            await press('x', 55, 380);
            await pageWait(([x, y]) => !window.gameDebug.world.solid(x, y), [lava.x, lava.y], 'pedra assentar na lava', 10000);
          }
        });

        await trackStep('forja-fonte-e-praia', 'Fonte termal na gruta', async () => {
          await walkTo([{ x: 5, y: -1 }], 'beira da fonte termal');
          await face({ x: 5, y: -2 });
          await press('z', 55, 3200);
          const s = await g(() => window.gameDebug.beach.spring());
          assert('Zero entrou na fonte termal a pé', s.soaking === true, JSON.stringify(s));
          await shot('06-fonte-termal', { note: 'Descanso na fonte termal atrás das minas' });
          await press('ArrowDown', 55, 2200);
          await free();
        });

        await trackStep('forja-fonte-e-praia', 'Carvão, minério e barra na bigorna', async () => {
          await mineVein(COAL, 'charcoal', 'veio de carvão');
          await feedFurnace('charcoal', 'carvão');
          await sleep(1800);
          await mineVein(VEIN, 'ore', 'veio de minério');
          await feedFurnace('ore', 'minério');
          await waitGround('bloom', 'esponja sair do forno', 35000);
          await drain('esponja');
          await hold('bloom', { preferNear: FURNACE });
          const anvil = await g(() => { const a = window.gameDebug.props.altars()[0]; return { x: a.x, y: a.y }; });
          await approachSolid(anvil, 'bigorna');
          await press('z', 55, 450);
          const onAnvil = () => g(() => window.gameDebug.props.altars()[0]?.carrying);
          for (let i = 0; i < 10 && (await onAnvil()) === 'bloom'; i += 1) await press('x', 55, 680);
          await pageWait(() => window.gameDebug.quest.astronomer()?.stage === 'glass', null, 'tripé montado', 15000);
          await free();
          assert('Ferro forjado e tripé montado sem Thea', (await g(() => window.gameDebug.quest.astronomer()?.stage)) === 'glass', '');
        });

        await trackStep('forja-fonte-e-praia', 'Praia do Norte a pé (guarda-sol, relíquia e areia)', async () => {
          // Caminhada 100% a pé pela trilha da serra (42,4 → 41,-5 → 45,-11) até a praia do norte!
          await walkTo([{ x: 41, y: -14 }], 'guarda-sol da praia do norte');
          await face({ x: 41, y: -15 });
          await press('z', 55, 3200);
          assert('Sentado no guarda-sol olhando o mar', (await g(() => window.gameDebug.beach.watching())) === true, '');
          await shot('07-praia-guarda-sol', { note: 'Chegada a pé à Praia do Norte e descanso no guarda-sol' });
          await press('ArrowDown', 55, 2200);
          await free();

          // Relíquia escondida na areia (nomadPostcard em 15,-15)
          const card = (await g(() => window.gameDebug.relics.list())).find((r) => r.kind === 'nomadPostcard');
          if (card && !card.found) {
            await walkTo([{ x: card.x, y: card.y }], 'cartão-postal na areia');
            await faceForUnderfootDig(card.x, card.y);
            await press('x', 55, 500);
            await pageWait(() => window.gameDebug.relics.ceremony(), null, 'cerimônia cartão', 8000).catch(() => {});
            await pageWait(() => !window.gameDebug.relics.ceremony() && !window.gameDebug.getState().cutsceneActive, null, 'fim cerimônia cartão', 15000);
            await drain('cartão');
          }

          // Recolher areia com o balde de um montinho da praia
          const mound = (await g(() => window.gameDebug.beach.mounds())).list.find((m) => m.standing);
          assert('Montinho de areia em pé na praia', Boolean(mound), '');
          await approachSolid({ x: mound.x, y: mound.y }, 'montinho de areia');
          await press('x', 55, 800);
          await drain('balde de areia');
          assert('Balde de areia coletado a pé na praia', (await held()) === 'bucketSand', await held());
        });

        await trackStep('forja-fonte-e-praia', 'Voltar da praia, fundir areia + cinza e fazer vidro', async () => {
          await feedFurnace('bucketSand', 'areia da praia', 'bucket');
          const ash = await g(() => window.gameDebug.quest.astronomer()?.ashTile);
          assert('Monte de cinza disponível', Boolean(ash), JSON.stringify(ash));
          await approachSolid(ash, 'cinza');
          await press('z', 55, 400);
          await drain('cinza');
          await feedFurnace('ash', 'cinza');
          await waitGround('glass', 'vidro sair do forno', 35000);
          await drain('vidro');
          await hold('glass', { preferNear: FURNACE });
          assert('Vidro pronto nas mãos', (await held()) === 'glass', await held());
        });
      },

      async 'telescopio-e-ceu'() {
        await trackStep('telescopio-e-ceu', 'Polir lente e instalar telescópio no mirante', async () => {
          await doVerb('z', 'polish', 'polir lente no tripé', { near: { x: 41, y: 5 }, radius: 8 });
          await pageWait(() => window.gameDebug.quest.astronomerOverlay()?.kind === 'lens', null, 'polimento abrir', 8000);
          const box = await g(() => {
            const r = window.gameDebug.quest.astronomerOverlay().box;
            return { x: r.left, y: r.top, s: r.width / 200 };
          });
          const lensPt = (px, py) => ({ x: box.x + px * box.s, y: box.y + py * box.s });
          const start = lensPt(100, 72);
          await page.mouse.move(start.x, start.y);
          await page.mouse.down();
          for (let i = 0; i < 2400; i += 1) {
            const live = await g(() => {
              const o = window.gameDebug.quest.astronomerOverlay();
              return o?.kind === 'lens' ? { phase: o.phase, left: o.remaining } : null;
            });
            if (!live || live.phase === 'shine') break;
            const radius = 8 + ((i * 0.9) % 46);
            const pt = lensPt(100 + Math.cos(i * 0.5) * radius, 72 + Math.sin(i * 0.5) * radius);
            await page.mouse.move(pt.x, pt.y);
            await sleep(8);
          }
          await page.mouse.up();
          await pageWait(() => !window.gameDebug.quest.astronomer()?.overlayOpen, null, 'polimento fechar', 10000);
          await drain('telescópio');
          await free();
          assert('Telescópio montado nas costas', (await held()) === 'telescope', await held());

          await approachSolid(TELESCOPE_SPOT, 'marco do mirante');
          await press('z', 55, 650);
          assert('Telescópio instalado no mirante', (await g(() => window.gameDebug.quest.astronomer()?.stage)) === 'night', '');
          await shot('08-telescopio-instalado', { note: 'Telescópio construído e instalado no mirante' });
        });

        await trackStep('telescopio-e-ceu', 'Aguardar anoitecer e observar os 4 astros', async () => {
          // Se for dia, descansa na fogueira mais próxima para esperar a noite (sem manipular relógio!).
          const isGoodNight = async () => {
            const gt = await gameTime();
            return gt && (gt.phase >= 0.80 || gt.phase < 0.12);
          };
          if (!(await isGoodNight())) {
            const fire = await g(() => {
              const hero = window.gameDebug.hero.at();
              return window.gameDebug.props.campfires()
                .filter((f) => !window.gameDebug.world.solid(f.x, f.y + 1))
                .sort((a, b) => (Math.abs(a.x - hero.x) + Math.abs(a.y - hero.y)) - (Math.abs(b.x - hero.x) + Math.abs(b.y - hero.y)))[0];
            });
            await approachSolid({ x: fire.x, y: fire.y }, 'fogueira para esperar a noite');
            if (!(await g(([x, y]) => window.gameDebug.camp.campfire(x, y)?.lit === true, [fire.x, fire.y]))) {
              await press('z', 55, 500);
            }
            await press('z', 55, 450);
            await waitFor((s) => s.resting, 'sentar na fogueira', 8000);
            await pageWait(() => {
              const gt = window.gameTime.get();
              return gt.phase >= 0.80 || gt.phase < 0.12;
            }, null, 'anoitecer na fogueira', 90000);
            await press('ArrowLeft', 55, 400);
            await free();
          }

          await approachSolid(TELESCOPE_SPOT, 'telescópio à noite');
          await press('z', 55, 500);
          await pageWait(() => window.gameDebug.quest.astronomerOverlay()?.kind === 'sky', null, 'ocular abrir', 10000);
          const POS = { moon: { x: 92, y: 212 }, pleiades: { x: 342, y: 236 }, jupiter: { x: 372, y: 66 }, saturn: { x: 66, y: 54 } };
          const aim = () => g(() => {
            const o = window.gameDebug.quest.astronomerOverlay();
            return o ? { x: o.aim.x, y: o.aim.y } : null;
          });
          const holdKey = async (key, done) => {
            await page.keyboard.down(key);
            for (let i = 0; i < 400 && !(await done()); i += 1) await sleep(16);
            await page.keyboard.up(key);
          };
          for (const target of ['saturn', 'moon', 'pleiades', 'jupiter']) {
            const pos = POS[target];
            let a = await aim();
            if (a && Math.abs(a.x - pos.x) > 5) await holdKey(a.x < pos.x ? 'ArrowRight' : 'ArrowLeft', async () => { const cur = await aim(); return !cur || Math.abs(cur.x - pos.x) <= 5; });
            a = await aim();
            if (a && Math.abs(a.y - pos.y) > 5) await holdKey(a.y < pos.y ? 'ArrowDown' : 'ArrowUp', async () => { const cur = await aim(); return !cur || Math.abs(cur.y - pos.y) <= 5; });
            await pageWait((id) => window.gameDebug.quest.astronomerOverlay()?.reading === id, target, `ficha ${target}`, 10000);
            await sleep(450);
            if (target === 'saturn') await shot('09-ocular-saturno', { note: 'Observando Saturno na ocular' });
            for (let k = 0; k < 12 && (await g(() => window.gameDebug.quest.astronomerOverlay()?.reading !== null)); k += 1) {
              await press('z', 55, 450);
            }
            await pageWait(() => window.gameDebug.quest.astronomerOverlay()?.reading === null, null, `fechar ficha ${target}`, 6000);
          }
          await press('Escape', 55, 400);
          await pageWait(() => window.gameDebug.quest.astronomerOverlay() === null, null, 'ocular fechar', 8000);
          await free();
          const st = await state();
          assert('Todos os 4 astros observados sem visitas',
            ['saturn', 'moon', 'pleiades', 'jupiter'].every((t) => st.solo.sky.found.includes(t)),
            JSON.stringify(st.solo.sky.found));
          await checkAlone('Após observação do céu');
        });
      },

      async 'bosque-e-cesta'() {
        const forageOverlay = async (kind) => {
          await pageWait(() => window.gameDebug.forage.overlay()?.stage === 'aim', null, `faca (${kind})`, 10000);
          await page.evaluate(() => new Promise((resolve) => {
            const fire = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'KeyZ', key: 'z', bubbles: true }));
            const tick = () => {
              const o = window.gameDebug.forage.overlay();
              if (o?.stage !== 'aim') { resolve(); return; }
              const mid = (o.zoneTop + o.zoneBottom) / 2;
              if (Math.abs(o.knifeY - mid) < (o.zoneBottom - o.zoneTop) * 0.3) { fire('keydown'); fire('keyup'); }
              requestAnimationFrame(tick);
            };
            tick();
          }));
          await pageWait(() => window.gameDebug.forage.overlay()?.stage === 'clean', null, `bucha (${kind})`, 8000);
          await sleep(250);
          const toScreen = (x, y) => g(([ax, ay]) => {
            const p = window.gameDebug.forage.overlay().page;
            return { x: p.originX + ax * p.unit, y: p.originY + ay * p.unit };
          }, [x, y]);
          const nextDirt = () => g(() => {
            const o = window.gameDebug.forage.overlay();
            return o?.stage === 'clean' ? o.nextDirt : null;
          });
          let d = await nextDirt();
          if (d) {
            const start = await toScreen(d.x, d.y);
            await page.mouse.move(start.x, start.y);
            await page.mouse.down();
            for (let i = 0; i < 400 && d; i += 1) {
              const pt = await toScreen(d.x + 0.5, d.y + 0.5);
              await page.mouse.move(pt.x, pt.y, { steps: 2 });
              d = await nextDirt();
            }
            await page.mouse.up();
          }
          await pageWait(() => window.gameDebug.forage.overlay()?.stage === 'note', null, `ficha (${kind})`, 12000);
          if (kind === 'porcini') await shot('10-colheita-porcini', { note: 'Minigame da colheita de cogumelo' });
          for (let i = 0; i < 30 && !(await g(() => window.gameDebug.forage.overlay() === null)); i += 1) await press('z', 50, 420);
          await pageWait(() => window.gameDebug.forage.overlay() === null, null, 'fechar colheita', 8000);
          await drain(`colheita ${kind}`);
        };

        const spotOf = async (kind) => {
          const it = (await state()).groundItems.find((i) => i.kind === kind);
          return it ? { x: it.worldX, y: it.worldY } : null;
        };

        const harvest = async (kind) => {
          const at = await spotOf(kind);
          if (!at) return false;
          if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'tocha apagar', 90000);
          await hold('knife');
          await approachSolid(at, `cogumelo ${kind}`);
          const zHarvests = (await g(([x, y]) => window.gameDebug.verbs.at('z', x, y), [at.x, at.y])) === 'harvest';
          await press(zHarvests ? 'z' : 'x', 55, 280);
          await forageOverlay(kind);
          await free();
          return true;
        };

        await trackStep('bosque-e-cesta', 'Faca e colheita das espécies do vale', async () => {
          await hold('knife');
          await harvest('porcini');
          await harvest('oyster');
          const puff = await spotOf('puffball');
          if (puff) {
            await clearTo(puff, 'mow', () => hold('scythe'), 'mato do puffball');
            await harvest('puffball');
          }
          const morel = await spotOf('morel');
          if (morel) {
            await clearTo(morel, 'bridge', async () => { if ((await held()) !== 'wood') await chopStick(morel); }, 'ponte do morel');
            await harvest('morel');
          }
          const ink = await spotOf('inkCap');
          if (ink) {
            await clearTo(ink, 'burn', async () => {
              const st = await state();
              if (st.heldItem === 'wood' && st.heldOnFire) return;
              if (st.heldItem !== 'wood') await chopStick(ink);
              // Acende na fogueira acesa mais próxima ou na lava
              const lightTargets = await verbTiles('x', 'light', { radius: 60 });
              if (!lightTargets.length) {
                const fire = await g(() => window.gameDebug.props.campfires()[0]);
                await approachSolid({ x: fire.x, y: fire.y }, 'acender fogueira para tocha');
                await press('z', 55, 500);
              }
              await doVerb('x', 'light', 'acender graveto', { radius: 60 });
              await waitFor((s) => s.heldOnFire, 'graveto acender', 6000);
            }, 'arbustos do inkCap');
            await harvest('inkCap');
          }
          const chant = await spotOf('chanterelle');
          if (chant) {
            await clearTo(chant, 'cover', async () => { if ((await held()) !== 'stone') await minePlainStone(chant); }, 'lava do chanterelle');
            await harvest('chanterelle');
          }
          const fly = await spotOf('flyAgaric');
          if (fly) {
            await clearTo({ x: 2, y: 1 }, 'cover', async () => { if ((await held()) !== 'stone') await minePlainStone({ x: 2, y: 1 }); }, 'lava do flyAgaric');
            await clearTo(fly, 'chop', () => hold('axe'), 'arbusto do flyAgaric');
            await harvest('flyAgaric');
          }
          const jack = await spotOf('jackOLantern');
          if (jack) {
            try { await harvest('jackOLantern'); } catch (e) { say(`  jackOLantern opcional ignorado: ${e.message}`); }
          }
          const basketLen = (await state()).solo.basket.length;
          assert('Cogumelos colhidos e guardados na cesta', basketLen >= 7, String(basketLen));
        });

        await trackStep('bosque-e-cesta', 'Preparar chá e assado na cesta ao lado do fogo', async () => {
          if ((await state()).heldOnFire) await waitFor((s) => !s.heldOnFire, 'tocha apagar', 90000);
          await approachSolid(CAMP_FIRE, 'fogueira do acampamento');
          if (!(await g(([x, y]) => window.gameDebug.camp.campfire(x, y)?.lit === true, [CAMP_FIRE.x, CAMP_FIRE.y]))) {
            await press('z', 55, 450);
          }
          const openBasket = async () => {
            await pageWait(() => !window.gameDebug.camp.build().paused, null, 'cena ativa', 5000);
            await page.keyboard.press('Escape');
            await page.waitForSelector('#zh-pause-root', { timeout: 5000 });
            await page.locator('#zh-pause-root .zh-pause-btn', { hasText: /Cesta|Basket/i }).click();
            await page.waitForSelector('dialog[data-zh-ui]', { timeout: 5000 });
            await sleep(150);
          };
          for (const [label, regex, flag] of [['chá', /Chá|Tea/i, 'tea'], ['assar', /Assar|Roast/i, 'roast']]) {
            await openBasket();
            page.once('dialog', (d) => d.accept());
            await page.locator('dialog[data-zh-ui] button', { hasText: regex }).first().click();
            await sleep(350);
            assert(`Preparo de ${label} registrado`, (await state()).solo.discovered.includes(flag), label);
          }
        });
      },

      async reliquias() {
        await trackStep('reliquias', 'Escavar todas as relíquias enterradas do vale', async () => {
          await hold('shovel');
          for (let guard = 0; guard < 25; guard += 1) {
            const hero = await g(() => window.gameDebug.hero.at());
            const remaining = (await g(() => window.gameDebug.relics.list()))
              .filter((r) => !r.found)
              .sort((a, b) => (Math.abs(a.x - hero.x) + Math.abs(a.y - hero.y)) - (Math.abs(b.x - hero.x) + Math.abs(b.y - hero.y)));
            if (!remaining.length) break;
            const r = remaining[0];
            // Se algum item largado no chão estiver em cima da trinca (ex.: graveto em 11,38), apanha primeiro.
            const blockingItem = await g(([x, y]) => window.gameDebug.items.kindAt(x, y), [r.x, r.y]);
            if (blockingItem) {
              say(`  retirando ${blockingItem} de cima da trinca ${r.kind} (${r.x},${r.y})`);
              await walkTo([{ x: r.x, y: r.y }], `limpar trinca ${r.kind}`);
              await press('z', 55, 350);
              await drain(`limpar ${blockingItem}`);
              // Dá um passo ao lado para que a pá não devolva o item exatamente sobre a trinca.
              const side = await g(([x, y]) => {
                for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
                  if (!window.gameDebug.world.solid(x + dx, y + dy)) return { x: x + dx, y: y + dy };
                }
                return null;
              }, [r.x, r.y]);
              if (side) {
                await walkTo([side], `afastar de ${r.kind}`);
                await face({ x: r.x, y: r.y });
                await digRelicAndWait(r.kind);
                say(`  ✓ relíquia ${r.kind} encontrada (de frente)`);
                continue;
              }
            }
            try {
              await walkTo([{ x: r.x, y: r.y }], `relíquia ${r.kind}`);
              await faceForUnderfootDig(r.x, r.y);
            } catch {
              await approachSolid({ x: r.x, y: r.y }, `relíquia ${r.kind}`);
            }
            await digRelicAndWait(r.kind);
            say(`  ✓ relíquia ${r.kind} encontrada`);
          }
          const foundCount = (await g(() => window.gameDebug.relics.list())).filter((r) => r.found).length;
          assert('Todas as 11 relíquias enterradas foram encontradas', foundCount === 11, String(foundCount));
          await shot('11-reliquias', { note: 'Todas as 11 relíquias escavadas pelo vale e pela praia' });
        });
      },

      async 'acampamento-coleta'() {
        const deposit = async (kind) => {
          await approachSolid(CAMP_BENCH, `guardar ${kind} na bancada`, [{ x: 54, y: 45 }]);
          await press('x', 55, 380);
          await free();
        };

        await trackStep('acampamento-coleta', 'Coletar e guardar materiais na bancada (9 gravetos, 6 pedras, 3 carvões, 1 minério)', async () => {
          const need = async () => {
            const st = (await g(() => window.gameDebug.camp.home())).stock;
            return {
              wood: Math.max(0, 9 - st.wood),
              stone: Math.max(0, 6 - st.stone),
              charcoal: Math.max(0, 3 - st.charcoal),
              ore: Math.max(0, 1 - st.ore),
            };
          };
          let rem = await need();
          for (let i = 0; i < rem.wood; i += 1) { await chopStick({ x: 54, y: 45 }); await deposit('wood'); }
          say(`  bancada após gravetos: ${JSON.stringify((await g(() => window.gameDebug.camp.home())).stock)}`);
          rem = await need();
          for (let i = 0; i < rem.stone; i += 1) { await minePlainStone({ x: 54, y: 45 }); await deposit('stone'); }
          say(`  bancada após pedras: ${JSON.stringify((await g(() => window.gameDebug.camp.home())).stock)}`);
          rem = await need();
          if (rem.charcoal > 0 || rem.ore > 0) {
            for (const lava of LAVA_CROSSING) {
              if (!(await g(([x, y]) => window.gameDebug.world.solid(x, y), [lava.x, lava.y]))) continue;
              await minePlainStone(lava);
              await approachSolid(lava, `lava ${lava.x},${lava.y}`);
              await press('x', 55, 380);
              await pageWait(([x, y]) => !window.gameDebug.world.solid(x, y), [lava.x, lava.y], 'pedra assentar na lava', 10000);
            }
          }
          for (let i = 0; i < rem.charcoal; i += 1) { await mineVein(COAL, 'charcoal', 'carvão p/ bancada'); await deposit('charcoal'); }
          rem = await need();
          for (let i = 0; i < rem.ore; i += 1) { await mineVein(VEIN, 'ore', 'minério p/ bancada'); await deposit('ore'); }
          const stock = (await g(() => window.gameDebug.camp.home())).stock;
          say(`  bancada final: ${JSON.stringify(stock)}`);
          assert('Estoque completo na bancada coletado a pé',
            stock.wood >= 9 && stock.stone >= 6 && stock.charcoal >= 3 && stock.ore >= 1, JSON.stringify(stock));
        });
      },

      async 'acampamento-construcao'() {
        await trackStep('acampamento-construcao', 'Cortar mato e construir todas as 12 peças (8 construções + 4 lembranças)', async () => {
          await hold('scythe');
          for (const [sx, sy, tx, ty] of [[55, 48, 56, 48], [57, 48, 57, 47]]) {
            try {
              await walkTo([{ x: sx, y: sy }], `cortar mato ${tx},${ty}`);
              await face({ x: tx, y: ty });
              await press('x', 55, 700);
            } catch { /* já cortado */ }
          }
          await approachSolid(CAMP_BENCH, 'abrir bancada', [{ x: 54, y: 45 }]);
          await press('z', 55, 300);
          await pageWait(() => window.gameDebug.camp.build().open, null, 'bancada abrir', 10000);
          await sleep(300);
          const order = [
            ['log', [52, 49]], ['sign', [55, 50]], ['tub', [55, 47]], ['sundial', [53, 45]],
            ['cairn', [52, 45]], ['lantern', [53, 50]], ['flowerPot', [52, 50]], ['windChime', [56, 48]],
            ['rack', [55, 48]], ['easel', [55, 49]], ['woodpile', [51, 49]], ['chart', [51, 47]],
          ];
          for (const [kind, want] of order) {
            await page.locator(`.zh-build-card[data-kind="${kind}"]`).click();
            await sleep(180);
            const cells = (await g(() => window.gameDebug.camp.build())).cells;
            const pick = cells.find((c) => c.x === want[0] && c.y === want[1] && c.state === 'free')
              ?? cells.filter((c) => c.state === 'free').sort((a, b) => Math.hypot(a.x - 53.5, a.y - 48) - Math.hypot(b.x - 53.5, b.y - 48))[0];
            assert(`Tile livre para ${kind}`, Boolean(pick), kind);
            const px = await g(([x, y]) => window.gameDebug.camp.buildTilePx(x, y), [pick.x, pick.y]);
            await page.mouse.click(px.x, px.y);
            await sleep(220);
          }
          await press('Escape', 55, 500);
          await pageWait(() => !window.gameDebug.camp.build().open, null, 'bancada fechar', 10000);
          const placed = (await g(() => window.gameDebug.valley.pieces())).length;
          assert('Todas as 12 peças posicionadas no acampamento', placed === 12, String(placed));
        });

        await trackStep('acampamento-construcao', 'Tingir capa/manta, nomear placa e abrir caderno', async () => {
          const tub = (await g(() => window.gameDebug.valley.pieces())).find((p) => p.kind === 'tub');
          await approachSolid({ x: tub.x, y: tub.y }, 'tina de tingir');
          await press('z', 55, 600);
          for (let i = 0; i < 4; i += 1) await press('ArrowRight', 55, 140);
          await press('z', 55, 400);
          await press('ArrowDown', 55, 140);
          await press('ArrowRight', 55, 140);
          await press('ArrowRight', 55, 140);
          await press('z', 55, 400);
          await press('x', 55, 450);

          const sign = (await g(() => window.gameDebug.valley.pieces())).find((p) => p.kind === 'sign');
          await approachSolid({ x: sign.x, y: sign.y }, 'placa do acampamento');
          await press('z', 55, 600);
          await page.keyboard.type('Vale Solitário', { delay: 25 });
          await press('Enter', 55, 500);

          const h = await g(() => window.gameDebug.camp.home());
          assert('Acampamento tingido e batizado', h.name === 'Vale Solitário' && h.cape === 'garanca', JSON.stringify({ name: h.name, cape: h.cape, blanket: h.blanket }));
          await shot('12-acampamento-completo', { note: 'Acampamento com todas as 12 peças, capa tingida e placa batizada' });

          await approachSolid(CAMP_NOTEBOOK, 'caderno final');
          await press('z', 55, 500);
          const book = await g(() => window.gameDebug.camp.notebook());
          const known = book.pages.filter((p) => p.known).length;
          say(`  caderno de campo: ${known}/${book.pages.length} páginas conhecidas`);
          await shot('13-caderno-cheio', { note: `Caderno de campo: ${known}/${book.pages.length} páginas` });
          await press('x', 55, 350);
        });
      },

      async 'chave-jardim-e-fim'() {
        await trackStep('chave-jardim-e-fim', 'Confirmar chave enterrada, escavar (29,43) e abrir portão', async () => {
          const pre = await g(() => ({
            ownsKey: window.gameDebug.items.owns('key'),
            atSpot: window.gameDebug.relics.at(29, 43),
            rockWest: window.gameDebug.world.solid(28, 43),
            gateOpen: window.gameDebug.getState().ending.gateOpen,
          }));
          assert('Mesmo após TODAS as atividades, a chave segue enterrada em (29,43) e o portão fechado',
            !pre.ownsKey && !pre.gateOpen && pre.atSpot.buried === 'key' && pre.rockWest, JSON.stringify(pre));

          await hold('shovel');
          await walkTo([{ x: 29, y: 43 }], 'ponto da chave');
          await faceForUnderfootDig(29, 43);
          for (let attempt = 0; attempt < 5; attempt += 1) {
            await sleep(250);
            await press('x', 60, 450);
            const ok = await pageWait(() => {
              const s = window.gameDebug.getState();
              return Boolean(s.solo.arc.gardenKey || s.cutsceneActive);
            }, null, 'iniciar cavada chave', 2500).then(() => true, () => false);
            if (ok) break;
          }
          await waitFor((s) => s.solo.arc.gardenKey, 'chave escavada', 60000);
          await drain('chave');
          assert('Chave escavada e na mão', (await state()).inventory.some((i) => i.kind === 'key'), '');
          await approachSolid({ x: 30, y: 35 }, 'portão do Jardim Alto');
          for (let attempt = 0; attempt < 4; attempt += 1) {
            await press('z', 60, 500);
            const ok = await pageWait(() => {
              const s = window.gameDebug.getState();
              return Boolean(s.ending.gateOpen || s.cutsceneActive);
            }, null, 'iniciar abertura portão', 2500).then(() => true, () => false);
            if (ok) break;
          }
          await waitFor((s) => s.ending.gateOpen && !s.cutsceneActive, 'portão abrir', 90000);
          await shot('14-portao-aberto', { note: 'Portão do Jardim Alto aberto com a chave escavada' });
        });

        await trackStep('chave-jardim-e-fim', 'Subir Jardim Alto, névoa, fogueira final e marshmallow', async () => {
          const hearth = await g(() => { const h = window.gameDebug.props.hearths()[0]; return h ? { x: h.x, y: h.y } : null; });
          assert('Fogueira do cume existe', Boolean(hearth), '');
          try { await approachSolid(hearth, 'fogueira do cume'); } catch { await drain('névoa', 200); await approachSolid(hearth, 'fogueira do cume'); }
          await drain('névoa', 200);
          await free();
          assert('Vento dissipou a névoa', await g(() => window.gameDebug.valley.gardenMist() === null), '');
          await approachSolid(hearth, 'acender fogueira final');
          await press('z', 55, 500);
          await drain('acender fogueira final', 200);
          await free();
          assert('Fogueira final acesa', (await state()).ending.hearthLit === true, '');
          await shot('15-fogueira-cume', { note: 'Fogueira final acesa no cume do Jardim Alto' });
          await approachSolid(hearth, 'assar marshmallow');
          await press('z', 55, 500);
          await pageWait(() => Boolean(document.querySelector('.zh-credits')), null, 'créditos aparecerem', 60000);
          await shot('16-creditos-epigrafe', { note: 'Tela final e epígrafe' });
        });

        await trackStep('chave-jardim-e-fim', 'Créditos solo e manhã seguinte no acampamento', async () => {
          const roll = await g(() => [...document.querySelectorAll('.zh-credits-roll > [aria-label]')].map((r) => r.getAttribute('aria-label')));
          assert('Créditos solo não citam moradores antigos',
            !['Shui', 'Sisi', 'Marco', 'Thea', 'Sati'].some((n) => roll.some((line) => line?.includes(n))),
            JSON.stringify(roll));

          // Aguarda os créditos terminarem naturalmente e acordar no acampamento (MorningAfter)
          const asleep = () => g(() => (window.gameDebug?.getState()?.scene === 'game' ? window.gameDebug.camp.rest().sleeping : false));
          const morning = () => g(() => (window.gameDebug?.getState()?.scene === 'game' ? window.gameDebug.camp.morning() : null));
          const tCredits = Date.now();
          while (Date.now() - tCredits < 120000) {
            if (await asleep()) break;
            await sleep(400);
          }
          assert('Créditos levam ao Zero dormindo no colchão do acampamento', await asleep(), '');
          await sleep(3000);
          await shot('17-manha-dormindo', { note: 'Manhã seguinte: dormindo no colchão do acampamento' });
          const tWake = Date.now();
          while (Date.now() - tWake < 45000) {
            if ((await morning())?.note === true) break;
            await sleep(300);
          }
          assert('Bilhete de pós-créditos apareceu de manhã', (await morning())?.note === true, '');
          await shot('18-manha-bilhete', { note: 'Bilhete da manhã seguinte no acampamento' });
          await press('z', 55, 600);
          await free();
          await checkAlone('Manhã seguinte livre');
          const save = await g(() => JSON.parse(localStorage.getItem('zh.cozy.v1') ?? 'null'));
          assert('Save marca endingSeen=true e jogo segue aberto', save?.endingSeen === true, JSON.stringify({ endingSeen: save?.endingSeen }));
          await shot('19-manha-livre', { note: 'Vale aberto na manhã seguinte após o final' });
        });
      },
    };

    // ── ORQUESTRAÇÃO E CRONÔMETRO ──────────────────────────────────────────────────────────────────────────────
    if (fromIndex > 0) await resume(from);

    for (const name of PHASES.slice(fromIndex, toIndex + 1)) {
      say(`══ fase: ${name} ══`);
      const t0 = Date.now();
      const gt0 = await gameTime();
      await phases[name]();
      const gt1 = await gameTime();
      const gm0 = toGameMinutes(gt0);
      const gm1 = toGameMinutes(gt1);
      const book = await g(() => {
        const b = window.gameDebug?.camp?.notebook?.();
        return b ? { known: b.pages.filter((p) => p.known).length, total: b.pages.length } : null;
      }).catch(() => null);
      const realS = +((Date.now() - t0) / 1000).toFixed(1);
      const cumRealS = +((Date.now() - T0) / 1000).toFixed(1);
      report.phases[name] = {
        realS,
        cumRealS,
        gameMin: gm0 !== null && gm1 !== null ? gm1 - gm0 : null,
        gameStart: fmtGameTime(gt0),
        gameEnd: fmtGameTime(gt1),
        notebook: book,
        finishedAt: new Date().toISOString(),
      };
      report.steps = subSteps;
      report.totalRealS = +(Object.values(report.phases).reduce((acc, p) => acc + p.realS, 0)).toFixed(1);
      report.totalGameMin = Object.values(report.phases).reduce((acc, p) => acc + (p.gameMin ?? 0), 0);
      fs.mkdirSync(path.dirname(TIMES), { recursive: true });
      fs.writeFileSync(TIMES, JSON.stringify(report, null, 2));
      say(`⏱ FASE ${name}: ${realS}s reais (acum. ${cumRealS}s) | ${report.phases[name].gameMin ?? '?'} min de jogo (${fmtGameTime(gt0)} → ${fmtGameTime(gt1)}) | caderno ${book ? `${book.known}/${book.total}` : '?'}`);
      await checkpoint(name);
    }

    say(`🏁 TOTAL: ${report.totalRealS}s reais (${(report.totalRealS / 60).toFixed(1)} min) | ${report.totalGameMin} min de jogo (${(report.totalGameMin / 1440).toFixed(2)} dias)`);
    assert('Sem erros no console durante toda a jornada', driver.consoleErrors.length === 0, driver.consoleErrors.slice(0, 3).join(' | '));
  },
};

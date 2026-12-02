// main.js — bootstrap, game loop and reproducible screenshot scenes.
// ?shot=<name>&seed=1 sets up a fixed scene for screenshots:
//   start   — title screen over a lush demo garden
//   plant   — early play: first seeds in, a few sprouts, watering can ready
//   grow    — mid-game: every bed full, crops at all five growth stages
//   harvest — late season: many ripe crops, a full harvest basket
// In shot mode the day clock is paused so the scene never changes under
// the camera. ?test=1 runs a scripted play-through and prints the result
// into #testlog for headless checking.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGame();
let shotMode = false;

// Small deterministic RNG so screenshot scenes are reproducible.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Points that land a crop exactly on the requested stage (0-4).
function pointsForStage(crop, stage) {
  const need = cropPointsNeeded(crop);
  if (stage <= 0) return 0;
  if (stage === 1) return Math.max(1, Math.round(need * 0.2));
  if (stage === 2) return Math.round(need * 0.5);
  if (stage === 3) return Math.round(need * 0.8);
  return need;
}

function setupShot(name) {
  shotMode = true;
  const rng = mulberry32(1);
  const s = newGame();
  s.mouseX = 640;
  s.mouseY = 300;
  if (name === 'start') {
    s.screen = 'title';
    s.day = 1;
  } else if (name === 'plant') {
    s.screen = 'playing';
    s.day = 2;
    s.dayMs = 8000;
    s.tool = 'water';
    const plan = [
      ['tomato', 0], ['carrot', 1], ['tomato', 0], ['sunflower', 1],
      ['carrot', 0], ['pumpkin', 1], ['tomato', 1], ['carrot', 0],
    ];
    for (let i = 0; i < plan.length; i++) {
      const crop = cropById(plan[i][0]);
      s.plots[i] = { crop: crop.id, points: pointsForStage(crop, plan[i][1]), watered: i % 2 === 0 };
      s.seeds[CROPS.indexOf(crop)]--;
      s.plantedTotal++;
    }
    s.wateredTotal = 4;
    s.message = 'Tomato planted! Water it to grow twice as fast.';
    s.messageUntil = performance.now() + 60000;
  } else if (name === 'grow') {
    s.screen = 'playing';
    s.day = 12;
    s.dayMs = 12000;
    s.tool = 'water';
    s.coins = 34;
    s.totalEarned = 122;
    s.harvestedTotal = 19;
    s.harvest = { tomato: 5, carrot: 8, pumpkin: 2, sunflower: 4 };
    const stages = [4, 3, 2, 1, 3, 4, 2, 3, 4, 1, 2, 3, 4, 2, 3, 1, 4, 3, 2, 4, 1, 3, 2, 4];
    for (let i = 0; i < PLOT_COUNT; i++) {
      const crop = CROPS[Math.floor(rng() * CROPS.length)];
      s.plots[i] = { crop: crop.id, points: pointsForStage(crop, stages[i]), watered: i % 2 === 0 };
      s.plantedTotal++;
    }
    s.wateredTotal = 12;
    s.message = 'Watered! This crop grows twice as fast tonight.';
    s.messageUntil = performance.now() + 60000;
  } else if (name === 'harvest') {
    s.screen = 'playing';
    s.day = 28;
    s.dayMs = 15000;
    s.tool = 'harvest';
    s.coins = 86;
    s.totalEarned = 327;
    s.harvestedTotal = 49;
    s.harvest = { tomato: 14, carrot: 18, pumpkin: 6, sunflower: 11 };
    const stages = [4, 4, 3, 4, 3, 4, 4, 3, 4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 3, 4, 4, 3, 4, 4];
    for (let i = 0; i < PLOT_COUNT; i++) {
      const crop = CROPS[Math.floor(rng() * CROPS.length)];
      s.plots[i] = { crop: crop.id, points: pointsForStage(crop, stages[i]), watered: false };
      s.plantedTotal++;
    }
    s.message = 'Harvested Sunflower for 9 coins!';
    s.messageUntil = performance.now() + 60000;
  } else {
    s.screen = 'playing';
  }
  return s;
}

// Scripted play-through for headless checking (?test=1).
function runSelfTest() {
  const log = [];
  function check(name, ok) { log.push((ok ? 'PASS' : 'FAIL') + ' ' + name); }
  const t = newGame();
  check('starts on title screen', t.screen === 'title');
  t.screen = 'playing';
  selectSeedTool(t, 0);
  check('plant tomato uses one seed', plantAt(t, 0, 0) && t.plots[0].crop === 'tomato' && t.seeds[0] === 5);
  check('cannot plant on occupied plot', !plantAt(t, 0, 0));
  check('water marks plot watered', waterAt(t, 0, 0) && t.plots[0].watered === true);
  check('cannot water twice in one day', !waterAt(t, 0, 0));
  check('unripe crop cannot be harvested', harvestAt(t, 0, 0) === 0);
  for (let d = 0; d < 6; d++) advanceDay(t);
  check('day advanced to 7', t.day === 7);
  check('watered tomato is ripe after 6 days', cropIsReady(cropById('tomato'), t.plots[0].points));
  const coinsBefore = t.coins;
  check('harvest pays 6 coins', harvestAt(t, 0, 0) === 6 && t.coins === coinsBefore + 6);
  check('harvested plot is empty', t.plots[0].crop === null);
  check('buy seed costs 2 coins', buySeed(t, 1, 0) && t.coins === coinsBefore + 4 && t.seeds[1] === 7);
  while (t.screen !== 'summary') advanceDay(t);
  check('season ends after day 30', t.day === 31 && t.screen === 'summary');
  restartGame(t);
  check('restart starts a fresh season', t.screen === 'playing' && t.day === 1 && t.coins === 10);
  const passed = log.filter((l) => l.indexOf('PASS') === 0).length;
  const out = log.join('\n') + '\n' + passed + '/' + log.length + ' checks passed';
  const el = document.getElementById('testlog');
  el.style.display = 'block';
  el.textContent = out;
  document.title = 'SELFTEST ' + passed + '/' + log.length;
  return out;
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) state = setupShot(shot);
if (params.get('test') === '1') runSelfTest();

attachInput(canvas, state);
window.__sunnyAcres = state; // handy for debugging in the console

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(100, now - lastTime);
  lastTime = now;
  if (state.screen === 'playing' && !shotMode) {
    state.dayMs += dt;
    if (state.dayMs >= DAY_LENGTH_MS) advanceDay(state);
  }
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

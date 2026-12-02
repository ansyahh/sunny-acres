// state.js — game state and rules for Sunny Acres.
// One season of Spring, 30 days. A day lasts 20 seconds of real time.
// Crops grow at the end of each day: watered plots grow twice as fast.
// Water and soil carry between days: a plot stays watered until the day
// ends, so watering is a daily choice, and coins earned by harvesting buy
// the next round of seeds.

const COLS = 6;
const ROWS = 4;
const PLOT_COUNT = COLS * ROWS;
const DAY_LENGTH_MS = 20000;
const SEASON_DAYS = 30;
const SEASON_NAME = 'Spring';
const START_COINS = 10;
const START_SEEDS = 6;

function emptyPlot() {
  return { crop: null, points: 0, watered: false };
}

function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  return {
    screen: 'title',          // 'title' | 'playing' | 'summary'
    day: 1,
    dayMs: 0,                 // milliseconds into the current day
    coins: START_COINS,
    totalEarned: 0,
    harvestedTotal: 0,
    plantedTotal: 0,
    wateredTotal: 0,
    tool: 'water',            // 'water' | 'harvest' | 'seed:<index>'
    selectedSeed: 0,
    seeds: [START_SEEDS, START_SEEDS, START_SEEDS, START_SEEDS],
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, sunflower: 0 },
    plots: plots,
    hover: -1,                // plot index under the mouse, -1 = none
    mouseX: 640,
    mouseY: 360,
    message: '',
    messageUntil: 0,
    muted: false,
    seasonOver: false,
  };
}

function setMessage(state, text, nowMs) {
  state.message = text;
  state.messageUntil = nowMs + 2200;
}

// Plant the selected seed in an empty plot. Returns true on success.
function plantAt(state, index, nowMs) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return false;
  const seedIndex = state.selectedSeed;
  if (state.seeds[seedIndex] <= 0) {
    setMessage(state, 'Out of ' + CROPS[seedIndex].name + ' seeds — click the seed row to buy more (2 coins).', nowMs);
    soundError();
    return false;
  }
  state.seeds[seedIndex]--;
  plot.crop = CROPS[seedIndex].id;
  plot.points = 0;
  plot.watered = false;
  state.plantedTotal++;
  setMessage(state, CROPS[seedIndex].name + ' planted! Water it to grow twice as fast.', nowMs);
  soundPlant();
  return true;
}

// Water a planted plot. Returns true on success.
function waterAt(state, index, nowMs) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  if (plot.watered) {
    setMessage(state, 'Already watered today — it will grow twice as fast tonight.', nowMs);
    return false;
  }
  plot.watered = true;
  state.wateredTotal++;
  setMessage(state, 'Watered! This crop grows twice as fast tonight.', nowMs);
  soundWater();
  return true;
}

// Harvest a ripe crop. Returns the coins earned, or 0.
function harvestAt(state, index, nowMs) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return false;
  const crop = cropById(plot.crop);
  if (!cropIsReady(crop, plot.points)) {
    setMessage(state, crop.name + ' is ' + STAGE_NAMES[cropStage(crop, plot.points)] + ' — not ready yet. Water it!', nowMs);
    soundError();
    return 0;
  }
  state.harvest[crop.id]++;
  state.harvestedTotal++;
  state.coins += crop.value;
  state.totalEarned += crop.value;
  state.plots[index] = emptyPlot();
  setMessage(state, 'Harvested ' + crop.name + ' for ' + crop.value + ' coins!', nowMs);
  soundHarvest();
  return crop.value;
}

// Buy one seed of the given type for 2 coins. Returns true on success.
function buySeed(state, seedIndex, nowMs) {
  const crop = CROPS[seedIndex];
  if (state.coins < crop.seedCost) {
    setMessage(state, 'Not enough coins for a ' + crop.name + ' seed (' + crop.seedCost + ' coins).', nowMs);
    soundError();
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[seedIndex]++;
  state.selectedSeed = seedIndex;
  state.tool = 'seed:' + seedIndex;
  setMessage(state, 'Bought a ' + crop.name + ' seed for ' + crop.seedCost + ' coins.', nowMs);
  soundBuy();
  return true;
}

// Apply the currently selected tool to a plot.
function useToolOnPlot(state, index, nowMs) {
  const plot = state.plots[index];
  if (!plot) return;
  // A ripe crop is always harvested on click, whatever the tool is —
  // harvesting is the payoff, and it should never be blocked by the tool.
  if (plot.crop) {
    const crop = cropById(plot.crop);
    if (cropIsReady(crop, plot.points)) {
      harvestAt(state, index, nowMs);
      return;
    }
  }
  if (state.tool === 'water') {
    waterAt(state, index, nowMs);
  } else if (state.tool === 'harvest') {
    harvestAt(state, index, nowMs);
  } else if (state.tool.indexOf('seed:') === 0) {
    plantAt(state, index, nowMs);
  }
}

// End the current day: crops grow (watered = double), soil dries, day advances.
function advanceDay(state) {
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    if (plot.crop) {
      const crop = cropById(plot.crop);
      plot.points += plot.watered ? 2 : 1;
      if (plot.points > cropPointsNeeded(crop)) plot.points = cropPointsNeeded(crop);
      plot.watered = false;
    }
  }
  state.day++;
  state.dayMs = 0;
  if (state.day > SEASON_DAYS) {
    state.screen = 'summary';
    state.seasonOver = true;
    soundSeason();
  } else {
    soundDay();
  }
}

// Fraction of the current day that has passed (0..1).
function dayProgress(state) {
  return Math.min(1, state.dayMs / DAY_LENGTH_MS);
}

// How many plots currently hold a ripe crop.
function ripeCount(state) {
  let n = 0;
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    if (plot.crop) {
      const crop = cropById(plot.crop);
      if (cropIsReady(crop, plot.points)) n++;
    }
  }
  return n;
}

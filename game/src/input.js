// input.js — keyboard and mouse for Sunny Acres.
// Mouse: click a bed to use the current tool; click a seed row to buy that
// seed (and select it); click the tool rows to switch tools. Keyboard:
// 1-4 pick a seed, Q/W the watering can, H harvest mode, R restart,
// Enter/Space start, M mute. Clicking a ripe crop always harvests it.

function canvasPos(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function plotAtPoint(x, y) {
  for (let i = 0; i < PLOT_COUNT; i++) {
    const r = plotRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function seedRowAtPoint(x, y) {
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function toolRowAtPoint(x, y) {
  for (let i = 0; i < 3; i++) {
    const r = toolRowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function selectSeedTool(state, index) {
  state.selectedSeed = index;
  state.tool = 'seed:' + index;
}

function handleCanvasClick(state, x, y, nowMs) {
  if (state.screen === 'title') {
    state.screen = 'playing';
    ensureAudio();
    return;
  }
  if (state.screen === 'summary') {
    restartGame(state);
    return;
  }
  const toolRow = toolRowAtPoint(x, y);
  if (toolRow === 0) { state.tool = 'water'; soundBuy(); return; }
  if (toolRow === 1) { state.tool = 'harvest'; soundBuy(); return; }
  if (toolRow === 2) { selectSeedTool(state, state.selectedSeed); soundBuy(); return; }
  const seedRow = seedRowAtPoint(x, y);
  if (seedRow !== -1) {
    buySeed(state, seedRow, nowMs);
    return;
  }
  const plot = plotAtPoint(x, y);
  if (plot !== -1) useToolOnPlot(state, plot, nowMs);
}

function handleKey(state, key, nowMs) {
  const k = key.toLowerCase();
  if (k === 'm') {
    state.muted = !state.muted;
    audioMuted = state.muted;
    setMessage(state, state.muted ? 'Sound muted.' : 'Sound on.', nowMs);
    return;
  }
  if (state.screen === 'title') {
    if (k === 'enter' || k === ' ') {
      state.screen = 'playing';
      ensureAudio();
    }
    return;
  }
  if (state.screen === 'summary') {
    if (k === 'r' || k === 'enter' || k === ' ') restartGame(state);
    return;
  }
  if (k === 'r') { restartGame(state); return; }
  if (k === 'q' || k === 'w') { state.tool = 'water'; return; }
  if (k === 'h') { state.tool = 'harvest'; return; }
  for (let i = 0; i < CROPS.length; i++) {
    if (k === CROPS[i].key) { selectSeedTool(state, i); return; }
  }
}

function restartGame(state) {
  const fresh = newGame();
  fresh.muted = state.muted;
  fresh.screen = 'playing';
  Object.keys(fresh).forEach((key) => { state[key] = fresh[key]; });
  setMessage(state, 'A new season begins — plant something!', performance.now());
}

function attachInput(canvas, state) {
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPos(canvas, event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.hover = state.screen === 'playing' ? plotAtPoint(p.x, p.y) : -1;
  });
  canvas.addEventListener('mouseleave', () => {
    state.hover = -1;
    state.mouseX = -100;
    state.mouseY = -100;
  });
  canvas.addEventListener('click', (event) => {
    const p = canvasPos(canvas, event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    handleCanvasClick(state, p.x, p.y, performance.now());
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' ) event.preventDefault();
    handleKey(state, event.key, performance.now());
  });
}

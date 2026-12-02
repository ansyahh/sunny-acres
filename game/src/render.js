// render.js — every pixel of Sunny Acres, drawn on one canvas.
// Layout (1280 x 720): a top bar with the season calendar and coins, a
// left sidebar with the tools, seed inventory and harvest inventory, the
// garden beds in the middle, a path with the gardener holding the watering
// can along the bottom, and a controls strip at the very bottom. The title
// and end-of-season screens are overlays drawn on top of the same garden.

const CANVAS_W = 1280;
const CANVAS_H = 720;
const TOP_H = 64;
const SIDE_X = 8;
const SIDE_W = 200;
const GARDEN_X = 224;
const GARDEN_Y = 88;
const PLOT_W = 160;
const PLOT_H = 112;
const PLOT_GAP = 12;
const PATH_Y = 584;
const HELP_Y = 664;

// Sidebar section geometry (shared with input.js hit-testing).
const TOOL_ROWS_Y = 104;   // 3 tool rows, 30px each, starting here
const SEED_ROWS_Y = 238;   // 4 seed rows, 40px each, starting here
const SEED_ROW_H = 40;

function plotRect(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

function seedRowRect(index) {
  return { x: SIDE_X + 8, y: SEED_ROWS_Y + index * SEED_ROW_H, w: SIDE_W - 16, h: SEED_ROW_H - 4 };
}

function toolRowRect(index) {
  return { x: SIDE_X + 8, y: TOOL_ROWS_Y + index * 30, w: SIDE_W - 16, h: 26 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx, str, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = (weight || 'normal') + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// --- background ------------------------------------------------------------

function drawBackground(ctx, state) {
  // Grass.
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, '#8fce6a');
  g.addColorStop(1, '#5da244');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Picket fence along the top of the garden.
  ctx.fillStyle = '#f3e2c0';
  for (let x = GARDEN_X; x < GARDEN_X + 6 * (PLOT_W + PLOT_GAP); x += 26) {
    ctx.fillRect(x, GARDEN_Y - 26, 14, 26);
    ctx.beginPath();
    ctx.moveTo(x, GARDEN_Y - 26);
    ctx.lineTo(x + 7, GARDEN_Y - 34);
    ctx.lineTo(x + 14, GARDEN_Y - 26);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(GARDEN_X - 8, GARDEN_Y - 18, 6 * (PLOT_W + PLOT_GAP) + 16, 5);
  // A few tufts of grass and flowers scattered on the lawn.
  ctx.fillStyle = '#4c8a38';
  const tufts = [[240, 620], [1150, 600], [700, 640], [980, 630], [420, 645]];
  for (let i = 0; i < tufts.length; i++) {
    ctx.beginPath();
    ctx.arc(tufts[i][0], tufts[i][1], 4, 0, Math.PI * 2);
    ctx.arc(tufts[i][0] + 8, tufts[i][1], 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const flowers = [[1200, 640, '#ff7eb6'], [360, 650, '#ffffff'], [880, 648, '#ff7eb6'], [520, 636, '#ffd23e']];
  for (let i = 0; i < flowers.length; i++) {
    ctx.fillStyle = flowers[i][2];
    ctx.beginPath();
    ctx.arc(flowers[i][0], flowers[i][1], 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3f9e4d';
    ctx.fillRect(flowers[i][0] - 1, flowers[i][1], 2, 8);
  }
}

// --- top bar: title, season calendar, coins --------------------------------

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2e6b34';
  ctx.fillRect(0, 0, CANVAS_W, TOP_H);
  ctx.fillStyle = '#1e4a24';
  ctx.fillRect(0, TOP_H - 4, CANVAS_W, 4);
  // Sun icon + title.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(34, 30, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(34 + Math.cos(a) * 17, 30 + Math.sin(a) * 17);
    ctx.lineTo(34 + Math.cos(a) * 22, 30 + Math.sin(a) * 22);
    ctx.stroke();
  }
  text(ctx, 'SUNNY ACRES', 58, 24, 24, '#fff8e1', 'bold');
  text(ctx, 'Kebun Mentari', 58, 47, 12, '#cde8b0', 'normal');
  // Season calendar: name + day, then a cell for every day of the season.
  const calX = 400;
  const calW = 30 * 13 + 29 * 2;
  text(ctx, SEASON_NAME + '  —  Day ' + Math.min(state.day, SEASON_DAYS) + ' of ' + SEASON_DAYS, calX, 14, 14, '#fff8e1', 'bold');
  for (let d = 1; d <= SEASON_DAYS; d++) {
    const cx = calX + (d - 1) * 15;
    const cy = 30;
    if (d < state.day) {
      ctx.fillStyle = '#7cc46a';
    } else if (d === state.day) {
      ctx.fillStyle = '#ffd23e';
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.35;
    }
    roundRect(ctx, cx, cy - 7, 13, 14, 3);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (d === state.day) {
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  text(ctx, 'Season', calX + calW + 12, 30, 12, '#cde8b0', 'normal');
  // Day progress bar under the calendar cells.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, calX, 50, calW, 7, 3);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, calX, 50, Math.max(4, calW * dayProgress(state)), 7, 3);
  ctx.fill();
  text(ctx, 'Day ends', calX + calW + 12, 53, 11, '#cde8b0', 'normal');
  // Coins and harvest totals, right side.
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(1010, 24, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b8860b';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('C', 1010, 25);
  text(ctx, 'Coins: ' + state.coins, 1028, 24, 22, '#fff8e1', 'bold');
  text(ctx, 'Harvested: ' + state.harvestedTotal + ' crops  •  Earned: ' + state.totalEarned + ' coins', 998, 48, 13, '#cde8b0', 'normal');
}

// --- sidebar: tools, seed inventory, harvest inventory ---------------------

function drawSidebar(ctx, state) {
  panel(ctx, SIDE_X, TOP_H + 8, SIDE_W, PATH_Y - TOP_H - 16, '#f7ead0', '#c9a86a');
  // Tools.
  text(ctx, 'TOOLS', SIDE_X + 14, 88, 13, '#6b4423', 'bold');
  const tools = [
    { label: 'Watering can  (Q)', key: 'water' },
    { label: 'Harvest  (H)', key: 'harvest' },
    { label: 'Seeds  (1-4)', key: 'seed' },
  ];
  for (let i = 0; i < tools.length; i++) {
    const r = toolRowRect(i);
    const active = (i === 0 && state.tool === 'water') ||
      (i === 1 && state.tool === 'harvest') ||
      (i === 2 && state.tool.indexOf('seed:') === 0);
    roundRect(ctx, r.x, r.y, r.w, r.h, active ? '#ffd23e' : '#fff8e1', '#c9a86a');
    ctx.fill();
    text(ctx, tools[i].label, r.x + 10, r.y + 13, 13, '#4a3220', active ? 'bold' : 'normal');
  }
  text(ctx, 'Current tool:', SIDE_X + 14, 200, 12, '#6b4423', 'normal');
  const toolName = state.tool === 'water' ? 'Watering can'
    : state.tool === 'harvest' ? 'Harvest'
    : CROPS[state.selectedSeed].name + ' seeds';
  text(ctx, toolName, SIDE_X + 14, 218, 14, '#2e6b34', 'bold');
  // Seed inventory.
  text(ctx, 'SEED INVENTORY', SIDE_X + 14, 236, 13, '#6b4423', 'bold');
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    const selected = state.selectedSeed === i && state.tool.indexOf('seed:') === 0;
    roundRect(ctx, r.x, r.y, r.w, r.h, selected ? '#d8f0c0' : '#fff8e1', '#c9a86a');
    ctx.fill();
    ctx.fillStyle = CROPS[i].colour;
    ctx.beginPath();
    ctx.arc(r.x + 16, r.y + 18, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, CROPS[i].name, r.x + 30, r.y + 13, 13, '#4a3220', 'bold');
    text(ctx, CROPS[i].blurb + '  •  ' + CROPS[i].days + ' days  •  ' + CROPS[i].value + 'c', r.x + 30, r.y + 29, 10, '#8a6a45', 'normal');
    text(ctx, 'x' + state.seeds[i], r.x + r.w - 56, r.y + 18, 16, '#2e6b34', 'bold');
    text(ctx, '[' + CROPS[i].key + ']', r.x + r.w - 8, r.y + 18, 10, '#8a6a45', 'normal', 'right');
  }
  text(ctx, 'Click a seed row to buy one (2 coins).', SIDE_X + 14, SEED_ROWS_Y + 4 * SEED_ROW_H + 8, 11, '#8a6a45', 'normal');
  // Harvest inventory.
  text(ctx, 'HARVEST INVENTORY', SIDE_X + 14, 424, 13, '#6b4423', 'bold');
  for (let i = 0; i < CROPS.length; i++) {
    const y = 446 + i * 24;
    ctx.fillStyle = CROPS[i].colour;
    ctx.beginPath();
    ctx.arc(SIDE_X + 22, y, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, CROPS[i].name, SIDE_X + 34, y, 13, '#4a3220', 'normal');
    text(ctx, 'x' + state.harvest[CROPS[i].id] + '  (' + (state.harvest[CROPS[i].id] * CROPS[i].value) + 'c)', SIDE_X + SIDE_W - 14, y, 13, '#2e6b34', 'bold', 'right');
  }
  text(ctx, 'Watered crops grow 2x faster.', SIDE_X + 14, 540, 11, '#8a6a45', 'normal');
  text(ctx, 'Pumpkins pay most — plant early!', SIDE_X + 14, 556, 11, '#8a6a45', 'normal');
}

// --- garden beds -----------------------------------------------------------

function drawGarden(ctx, state, nowMs) {
  for (let i = 0; i < PLOT_COUNT; i++) {
    const r = plotRect(i);
    const plot = state.plots[i];
    const hovered = state.hover === i && state.screen === 'playing';
    // Soil: darker and moist when watered.
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fillStyle = plot.watered ? '#5f3a1e' : '#8a5a32';
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffd23e' : '#6b4423';
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.stroke();
    // Soil furrows.
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(r.x + 10, r.y + (r.h / 3) * f);
      ctx.lineTo(r.x + r.w - 10, r.y + (r.h / 3) * f);
      ctx.stroke();
    }
    // Water droplets on moist soil.
    if (plot.watered) {
      ctx.fillStyle = '#7ec8f0';
      const drops = [[r.x + 22, r.y + 16], [r.x + r.w - 26, r.y + 22], [r.x + 34, r.y + r.h - 18], [r.x + r.w - 40, r.y + r.h - 14]];
      for (let d = 0; d < drops.length; d++) {
        ctx.beginPath();
        ctx.arc(drops[d][0], drops[d][1], 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      const stage = cropStage(crop, plot.points);
      const ready = stage === 4;
      // Ripe crops glow gold so they are easy to spot.
      if (ready) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.25 * Math.sin(nowMs / 220);
        ctx.strokeStyle = '#ffd23e';
        ctx.lineWidth = 4;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 9);
        ctx.stroke();
        ctx.restore();
      }
      drawPlant(ctx, crop, stage, r.x + r.w / 2, r.y + r.h - 26, 1);
      text(ctx, crop.name + ' · ' + STAGE_NAMES[stage], r.x + r.w / 2, r.y + r.h - 10, 12, '#fff8e1', ready ? 'bold' : 'normal', 'center');
      if (ready) text(ctx, 'READY — click to harvest!', r.x + r.w / 2, r.y + 16, 11, '#ffd23e', 'bold', 'center');
      if (plot.watered && stage < 4) text(ctx, 'watered ×2', r.x + r.w / 2, r.y + 16, 11, '#bfe8ff', 'bold', 'center');
    } else {
      text(ctx, 'empty bed', r.x + r.w / 2, r.y + r.h / 2 - 6, 12, 'rgba(255,248,225,0.55)', 'normal', 'center');
      text(ctx, 'click to plant', r.x + r.w / 2, r.y + r.h / 2 + 12, 11, 'rgba(255,248,225,0.45)', 'normal', 'center');
    }
  }
}

// --- gardener with the watering can ----------------------------------------

function drawGardener(ctx, state, nowMs) {
  const baseX = 330;
  const baseY = 652;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(baseX, baseY + 2, 52, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs and boots.
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(baseX - 16, baseY - 34, 12, 30);
  ctx.fillRect(baseX + 4, baseY - 34, 12, 30);
  ctx.fillStyle = '#3d2c1c';
  ctx.fillRect(baseX - 18, baseY - 6, 16, 7);
  ctx.fillRect(baseX + 2, baseY - 6, 16, 7);
  // Overalls.
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, baseX - 20, baseY - 72, 40, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(baseX - 20, baseY - 72, 40, 6);
  // Arms: right arm reaches out to the watering can.
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX - 18, baseY - 62);
  ctx.lineTo(baseX - 34, baseY - 40);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(baseX + 18, baseY - 62);
  ctx.lineTo(baseX + 44, baseY - 46);
  ctx.stroke();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(baseX, baseY - 84, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.ellipse(baseX, baseY - 92, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(baseX, baseY - 94, 11, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#2e7d32';
  ctx.fillRect(baseX - 11, baseY - 96, 22, 3);
  // The watering can, held in the gardener's hand.
  const canX = baseX + 56;
  const canY = baseY - 44;
  ctx.fillStyle = '#3d8fd1';
  roundRect(ctx, canX, canY - 12, 30, 24, 5);
  ctx.fill();
  ctx.fillStyle = '#2f6da8';
  ctx.fillRect(canX + 4, canY - 16, 22, 6);
  ctx.strokeStyle = '#2f6da8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(canX + 30, canY - 6);
  ctx.lineTo(canX + 46, canY + 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(canX, canY - 4);
  ctx.lineTo(canX - 10, canY - 14);
  ctx.stroke();
  // Droplets falling from the spout when the can is the active tool.
  if (state.tool === 'water' && state.screen === 'playing') {
    ctx.fillStyle = '#7ec8f0';
    for (let d = 0; d < 3; d++) {
      const dy = ((nowMs / 9 + d * 14) % 34);
      ctx.beginPath();
      ctx.arc(canX + 48 + d * 2, canY + 6 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // A basket of the harvest so far, beside her.
  const basketX = baseX + 130;
  ctx.fillStyle = '#a4713a';
  ctx.beginPath();
  ctx.moveTo(basketX - 22, baseY - 18);
  ctx.lineTo(basketX + 22, baseY - 18);
  ctx.lineTo(basketX + 16, baseY);
  ctx.lineTo(basketX - 16, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e2452e';
  ctx.beginPath();
  ctx.arc(basketX - 8, baseY - 20, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffc93c';
  ctx.beginPath();
  ctx.arc(basketX + 6, baseY - 22, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5821f';
  ctx.beginPath();
  ctx.arc(basketX + 14, baseY - 18, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'harvest basket', basketX, baseY - 34, 11, '#1e4a24', 'normal', 'center');
  // Ripe-crop hint on the path.
  const ripe = ripeCount(state);
  if (state.screen === 'playing' && ripe > 0) {
    text(ctx, ripe + ' crop' + (ripe === 1 ? '' : 's') + ' ready to harvest!', 760, 604, 15, '#fff8e1', 'bold', 'center');
  } else if (state.screen === 'playing') {
    text(ctx, 'Plant seeds, water them daily, harvest when ripe.', 760, 604, 14, '#e8f5d8', 'normal', 'center');
  }
}

// --- bottom help strip -----------------------------------------------------

function drawHelpBar(ctx, state) {
  ctx.fillStyle = '#2e6b34';
  ctx.fillRect(0, HELP_Y, CANVAS_W, CANVAS_H - HELP_Y);
  const help = '1-4 select seeds   •   Q watering can   •   H harvest mode   •   Click a bed to use the tool   •   Click a seed row to buy seeds (2 coins)   •   R restart   •   M mute';
  text(ctx, help, CANVAS_W / 2, HELP_Y + 28, 14, '#fff8e1', 'normal', 'center');
  if (state.message && performance.now() < state.messageUntil) {
    const w = Math.min(760, 16 + state.message.length * 7.2);
    panel(ctx, (CANVAS_W - w) / 2, HELP_Y - 34, w, 26, 'rgba(30,74,36,0.92)', '#ffd23e');
    text(ctx, state.message, CANVAS_W / 2, HELP_Y - 21, 13, '#fff8e1', 'normal', 'center');
  }
}

// --- custom cursor: the tool in hand ---------------------------------------

function drawCursor(ctx, state) {
  const x = state.mouseX;
  const y = state.mouseY;
  if (x < 0 || y < 0 || state.screen !== 'playing') return;
  ctx.save();
  ctx.translate(x, y);
  if (state.tool === 'water') {
    // A watering can follows the mouse.
    ctx.fillStyle = '#3d8fd1';
    roundRect(ctx, -6, -8, 26, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#2f6da8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, -2);
    ctx.lineTo(34, 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(-14, -10);
    ctx.stroke();
    ctx.fillStyle = '#7ec8f0';
    ctx.beginPath();
    ctx.arc(36, 10, 2.5, 0, Math.PI * 2);
    ctx.arc(40, 16, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.tool.indexOf('seed:') === 0) {
    ctx.fillStyle = '#c9a86a';
    roundRect(ctx, -10, -12, 20, 24, 3);
    ctx.fill();
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = CROPS[state.selectedSeed].colour;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Harvest: a little basket.
    ctx.fillStyle = '#a4713a';
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(14, -4);
    ctx.lineTo(10, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -4, 9, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// --- overlays ---------------------------------------------------------------

// A fixed lush garden shown behind the title screen.
function drawTitleBackdrop(ctx, nowMs) {
  const demo = [
    ['tomato', 4], ['carrot', 4], ['pumpkin', 3], ['sunflower', 4],
    ['tomato', 3], ['carrot', 2], ['pumpkin', 2], ['sunflower', 3],
    ['tomato', 2], ['carrot', 3], ['pumpkin', 4], ['sunflower', 2],
    ['tomato', 1], ['carrot', 1], ['pumpkin', 1], ['sunflower', 1],
    ['tomato', 4], ['carrot', 3], ['pumpkin', 3], ['sunflower', 4],
    ['tomato', 3], ['carrot', 4], ['pumpkin', 2], ['sunflower', 3],
  ];
  const fake = { plots: [], hover: -1, screen: 'playing' };
  for (let i = 0; i < PLOT_COUNT; i++) {
    const need = cropPointsNeeded(cropById(demo[i][0]));
    fake.plots.push({ crop: demo[i][0], points: Math.round(need * demo[i][1] / 4), watered: i % 3 === 0 });
  }
  drawGarden(ctx, fake, nowMs);
}

function drawTitleOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 50, 24, 0.72)';
  ctx.fillRect(0, TOP_H, CANVAS_W, PATH_Y - TOP_H);
  panel(ctx, 290, 110, 700, 400, 'rgba(247,234,208,0.97)', '#c9a86a');
  text(ctx, 'SUNNY ACRES', 640, 158, 52, '#2e6b34', 'bold', 'center');
  text(ctx, 'Kebun Mentari — a little gardening game', 640, 196, 18, '#6b4423', 'normal', 'center');
  const lines = [
    'Grow a garden through one season of Spring — 30 days, 20 seconds a day.',
    'Plant seeds (1-4), water them with the can (Q) so they grow twice as fast,',
    'and harvest ripe crops (click them) for coins. Carrots are quick,',
    'pumpkins pay best — but only if the season lasts long enough.',
    '',
    'Every bed shows its crop and growth stage. Watered soil stays moist',
    'until the day ends. Spend coins on more seeds and fill every bed!',
  ];
  for (let i = 0; i < lines.length; i++) {
    text(ctx, lines[i], 640, 236 + i * 24, 15, '#4a3220', 'normal', 'center');
  }
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(performance.now() / 400);
  text(ctx, 'Press ENTER or click to start', 640, 448, 20, '#2e6b34', 'bold', 'center');
  ctx.restore();
  text(ctx, 'Keyboard + mouse  •  Sound on (M to mute)', 640, 482, 13, '#8a6a45', 'normal', 'center');
}

function drawSummaryOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(20, 50, 24, 0.72)';
  ctx.fillRect(0, TOP_H, CANVAS_W, PATH_Y - TOP_H);
  panel(ctx, 340, 120, 600, 380, 'rgba(247,234,208,0.97)', '#c9a86a');
  text(ctx, 'Season Complete!', 640, 168, 40, '#2e6b34', 'bold', 'center');
  text(ctx, 'Spring is over — here is your harvest.', 640, 204, 16, '#6b4423', 'normal', 'center');
  const rows = [
    ['Coins earned', state.totalEarned + ' coins'],
    ['Coins in pocket', state.coins + ' coins'],
    ['Crops harvested', state.harvestedTotal + ''],
    ['Seeds planted', state.plantedTotal + ''],
    ['Times watered', state.wateredTotal + ''],
  ];
  for (let i = 0; i < rows.length; i++) {
    const y = 244 + i * 30;
    text(ctx, rows[i][0], 420, y, 16, '#4a3220', 'normal');
    text(ctx, rows[i][1], 860, y, 16, '#2e6b34', 'bold', 'right');
  }
  let best = null;
  let bestN = 0;
  for (let i = 0; i < CROPS.length; i++) {
    if (state.harvest[CROPS[i].id] > bestN) { bestN = state.harvest[CROPS[i].id]; best = CROPS[i]; }
  }
  if (best) text(ctx, 'Best crop: ' + best.name + ' × ' + bestN, 640, 404, 16, '#6b4423', 'bold', 'center');
  ctx.save();
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(performance.now() / 400);
  text(ctx, 'Press R or click to play again', 640, 452, 20, '#2e6b34', 'bold', 'center');
  ctx.restore();
}

// --- main draw --------------------------------------------------------------

function draw(ctx, state, nowMs) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawBackground(ctx, state);
  drawTopBar(ctx, state);
  drawSidebar(ctx, state);
  if (state.screen === 'title') {
    drawTitleBackdrop(ctx, nowMs);
  } else {
    drawGarden(ctx, state, nowMs);
  }
  drawGardener(ctx, state, nowMs);
  drawHelpBar(ctx, state);
  if (state.screen === 'title') drawTitleOverlay(ctx, state);
  if (state.screen === 'summary') drawSummaryOverlay(ctx, state);
  drawCursor(ctx, state);
}

// crops.js — the crop catalogue for Sunny Acres.
// Every crop is an original design: its own grow time, value, colour and
// look at each of the five growth stages (seed, sprout, growing, bushy, ready).
// Growth is measured in points: a crop needs days * 2 points to ripen.
// Each new day adds 1 point, or 2 when the plot was watered the day before,
// so watering really does pay off and different crops pay off on different
// schedules — the core planting choice of the game.

const CROPS = [
  { id: 'tomato',    name: 'Tomato',    key: '1', colour: '#e2452e', leaf: '#3f9e4d', days: 3, value: 6,  seedCost: 2, blurb: 'Fast and fruity' },
  { id: 'carrot',    name: 'Carrot',    key: '2', colour: '#f5821f', leaf: '#57b25e', days: 2, value: 4,  seedCost: 2, blurb: 'Quickest earner' },
  { id: 'pumpkin',   name: 'Pumpkin',   key: '3', colour: '#ff8c1a', leaf: '#2f7d3a', days: 5, value: 12, seedCost: 2, blurb: 'Slow but rich' },
  { id: 'sunflower', name: 'Sunflower', key: '4', colour: '#ffc93c', leaf: '#4c9a4f', days: 4, value: 9,  seedCost: 2, blurb: 'Tall and sunny' },
];

const STAGE_NAMES = ['Seed', 'Sprout', 'Growing', 'Bushy', 'Ready'];
const STAGE_COUNT = 5;

function cropById(id) {
  for (let i = 0; i < CROPS.length; i++) if (CROPS[i].id === id) return CROPS[i];
  return null;
}

function cropPointsNeeded(crop) {
  return crop.days * 2;
}

// Stage from growth points: 0 seed, 1 sprout, 2 growing, 3 bushy, 4 ready.
function cropStage(crop, points) {
  if (points <= 0) return 0;
  const need = cropPointsNeeded(crop);
  if (points >= need) return 4;
  const f = points / need;
  if (f >= 0.66) return 3;
  if (f >= 0.36) return 2;
  return 1;
}

function cropIsReady(crop, points) {
  return points >= cropPointsNeeded(crop);
}

// --- drawing helpers -------------------------------------------------------

function drawLeaf(ctx, x, y, rx, ry, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStem(ctx, x, yBase, height, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width || 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, yBase);
  ctx.lineTo(x, yBase - height);
  ctx.stroke();
}

// Draw one plant of the given crop and stage.
// (cx, baseY) is the centre of the plot's soil line; s scales the plant.
function drawPlant(ctx, crop, stage, cx, baseY, s) {
  if (stage === 0) {
    // Seeds: three little dots pressed into the soil.
    ctx.fillStyle = '#5a3a22';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(cx + i * 9 * s, baseY - 4 * s, 3 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: a short stem with two baby leaves.
    drawStem(ctx, cx, baseY, 14 * s, crop.leaf, 3);
    drawLeaf(ctx, cx - 7 * s, baseY - 12 * s, 7 * s, 3.5 * s, -0.6, crop.leaf);
    drawLeaf(ctx, cx + 7 * s, baseY - 12 * s, 7 * s, 3.5 * s, 0.6, crop.leaf);
    return;
  }
  if (stage === 2) {
    // Growing: taller stem, a few leaves, still no fruit.
    drawStem(ctx, cx, baseY, 30 * s, crop.leaf, 3.5);
    drawLeaf(ctx, cx - 10 * s, baseY - 14 * s, 9 * s, 4 * s, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 10 * s, baseY - 20 * s, 9 * s, 4 * s, 0.7, crop.leaf);
    drawLeaf(ctx, cx - 6 * s, baseY - 28 * s, 8 * s, 4 * s, -0.4, crop.leaf);
    return;
  }
  if (stage === 3) {
    // Bushy: a full leafy bush, fruit not out yet.
    drawStem(ctx, cx, baseY, 26 * s, crop.leaf, 4);
    const leafCol = crop.leaf;
    drawLeaf(ctx, cx - 16 * s, baseY - 16 * s, 13 * s, 7 * s, -0.5, leafCol);
    drawLeaf(ctx, cx + 16 * s, baseY - 16 * s, 13 * s, 7 * s, 0.5, leafCol);
    drawLeaf(ctx, cx, baseY - 30 * s, 14 * s, 7 * s, 0, leafCol);
    drawLeaf(ctx, cx - 8 * s, baseY - 24 * s, 11 * s, 6 * s, -0.9, leafCol);
    drawLeaf(ctx, cx + 8 * s, baseY - 24 * s, 11 * s, 6 * s, 0.9, leafCol);
    return;
  }
  // Stage 4 — ripe, drawn differently for every crop.
  if (crop.id === 'tomato') {
    drawStem(ctx, cx, baseY, 26 * s, crop.leaf, 4);
    drawLeaf(ctx, cx - 15 * s, baseY - 14 * s, 12 * s, 6 * s, -0.5, crop.leaf);
    drawLeaf(ctx, cx + 15 * s, baseY - 14 * s, 12 * s, 6 * s, 0.5, crop.leaf);
    drawLeaf(ctx, cx, baseY - 28 * s, 13 * s, 6 * s, 0, crop.leaf);
    ctx.fillStyle = crop.colour;
    const fruit = [[-11, -20], [10, -24], [0, -12]];
    for (let i = 0; i < fruit.length; i++) {
      ctx.beginPath();
      ctx.arc(cx + fruit[i][0] * s, baseY + fruit[i][1] * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff8a70';
      ctx.beginPath();
      ctx.arc(cx + (fruit[i][0] - 2) * s, baseY + (fruit[i][1] - 2) * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.colour;
    }
  } else if (crop.id === 'carrot') {
    // Carrot tops above the soil, orange shoulders poking out of it.
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.ellipse(cx - 9 * s, baseY - 2 * s, 6 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 9 * s, baseY - 2 * s, 6 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx, baseY - 3 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    drawStem(ctx, cx - 9 * s, baseY - 4 * s, 26 * s, crop.leaf, 3);
    drawStem(ctx, cx + 9 * s, baseY - 4 * s, 28 * s, crop.leaf, 3);
    drawStem(ctx, cx, baseY - 6 * s, 32 * s, crop.leaf, 3);
    drawLeaf(ctx, cx - 13 * s, baseY - 26 * s, 8 * s, 3.5 * s, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 13 * s, baseY - 28 * s, 8 * s, 3.5 * s, 0.7, crop.leaf);
    drawLeaf(ctx, cx, baseY - 34 * s, 8 * s, 3.5 * s, 0, crop.leaf);
  } else if (crop.id === 'pumpkin') {
    // One big ribbed pumpkin on a low vine.
    drawStem(ctx, cx - 18 * s, baseY, 8 * s, crop.leaf, 3);
    drawLeaf(ctx, cx - 24 * s, baseY - 8 * s, 10 * s, 5 * s, -0.6, crop.leaf);
    drawLeaf(ctx, cx + 22 * s, baseY - 6 * s, 9 * s, 5 * s, 0.6, crop.leaf);
    ctx.fillStyle = crop.colour;
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 16 * s, 20 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d96f00';
    ctx.lineWidth = 2 * s;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 16 * s, (10 + Math.abs(i) * 5) * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2f7d3a';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY - 30 * s);
    ctx.lineTo(cx + 3 * s, baseY - 38 * s);
    ctx.stroke();
  } else if (crop.id === 'sunflower') {
    // Tall stem, one big yellow face with a brown centre.
    drawStem(ctx, cx, baseY, 52 * s, crop.leaf, 4);
    drawLeaf(ctx, cx - 11 * s, baseY - 20 * s, 10 * s, 5 * s, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 11 * s, baseY - 32 * s, 10 * s, 5 * s, 0.7, crop.leaf);
    const hy = baseY - 60 * s;
    ctx.fillStyle = crop.colour;
    for (let p = 0; p < 10; p++) {
      const a = (p / 10) * Math.PI * 2;
      const px = cx + Math.cos(a) * 15 * s;
      const py = hy + Math.sin(a) * 15 * s;
      ctx.beginPath();
      ctx.ellipse(px, py, 7 * s, 4 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(cx, hy, 10 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2e';
    ctx.beginPath();
    ctx.arc(cx - 3 * s, hy - 3 * s, 3 * s, 0, Math.PI * 2);
    ctx.arc(cx + 4 * s, hy + 3 * s, 2.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

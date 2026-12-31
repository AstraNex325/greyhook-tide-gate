// renderSheet.js — drawing the ferry hall and the sheet from above.
// Bright cream hall, pale blue ice, big amber and teal stones, thick brush
// trails. Hall dressing (arched windows, lamps, benches, sleeping
// passengers) frames the sheet without covering it.

import { COLOURS, ICE, PANEL, SHEET, TEAMS, TITLE_BAR } from './config.js';
import { ferryGateFogPercent } from './ferryGateClock.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawText(ctx, text, x, y, size, colour, weight, align) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 600} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function drawTitleBar(ctx, state) {
  ctx.fillStyle = COLOURS.deepTeal;
  ctx.fillRect(TITLE_BAR.x, TITLE_BAR.y, TITLE_BAR.w, TITLE_BAR.h);
  ctx.fillStyle = COLOURS.brass;
  ctx.fillRect(0, TITLE_BAR.h - 3, TITLE_BAR.w, 3);
  drawText(ctx, 'GREYHOOK FERRY HALL', 24, 24, 25, '#fff6df', 800);
  drawText(ctx, 'night-shift dockers vs the harbourmaster\u2019s four',
    352, 25, 17, '#cfe8e4', 600);
  const fog = ferryGateFogPercent(state.gate);
  drawText(ctx, `END ${state.end} OF 6   HAMMER: ${TEAMS[state.hammer].short}`
    + `   SCORE ${state.score.amber} - ${state.score.teal}   FOG ${fog}%`,
  1256, 24, 18, '#ffe9b8', 800, 'right');
}

function drawHallFrame(ctx, state) {
  ctx.fillStyle = COLOURS.cream;
  ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  // Arched windows along the top wall.
  for (let i = 0; i < 6; i += 1) {
    const x = 70 + i * 132;
    ctx.fillStyle = '#dceef5';
    ctx.strokeStyle = '#b08d57';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, 138);
    ctx.lineTo(x, 96);
    ctx.arc(x + 34, 96, 34, Math.PI, 0);
    ctx.lineTo(x + 68, 138);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + 34, 64);
    ctx.lineTo(x + 34, 138);
    ctx.moveTo(x, 104);
    ctx.lineTo(x + 68, 104);
    ctx.strokeStyle = 'rgba(176,141,87,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  drawText(ctx, 'GREYHOOK FERRY TERMINAL - EST. 1911', 446, 141, 13,
    '#8a6d3b', 700, 'center');
  // Hanging brass lamps.
  for (let i = 0; i < 4; i += 1) {
    const x = 160 + i * 190;
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 58);
    ctx.lineTo(x, 92);
    ctx.stroke();
    const glow = ctx.createRadialGradient(x, 104, 2, x, 104, 34);
    glow.addColorStop(0, 'rgba(255,214,120,0.85)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, 104, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOURS.brass;
    ctx.beginPath();
    ctx.arc(x, 100, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // Benches with sleeping passengers along the bottom wall.
  for (let i = 0; i < 3; i += 1) {
    const x = 80 + i * 260;
    ctx.fillStyle = '#a9743f';
    roundRect(ctx, x, 738, 210, 16, 6);
    ctx.fill();
    ctx.fillRect(x + 14, 754, 10, 18);
    ctx.fillRect(x + 186, 754, 10, 18);
    ctx.fillStyle = i % 2 ? '#5b7a8c' : '#8c5b6e';
    roundRect(ctx, x + 30, 722, 92, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#e8c39a';
    ctx.beginPath();
    ctx.arc(x + 132, 730, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3c4a52';
    ctx.beginPath();
    ctx.arc(x + 132, 725, 10, Math.PI, 0);
    ctx.fill();
  }
  drawText(ctx, 'last ferry held by fog - passengers asleep on the benches',
    446, 716, 14, COLOURS.muted, 600, 'center');
  void state;
}

function drawIce(ctx, state) {
  const grad = ctx.createLinearGradient(ICE.left, ICE.top, ICE.right, ICE.bottom);
  grad.addColorStop(0, COLOURS.iceLight);
  grad.addColorStop(0.55, COLOURS.iceMid);
  grad.addColorStop(1, '#dceffb');
  ctx.fillStyle = grad;
  roundRect(ctx, ICE.left, ICE.top, ICE.right - ICE.left, ICE.bottom - ICE.top, 18);
  ctx.fill();
  ctx.strokeStyle = '#7fb6d4';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Pebble speckle, deterministic so screenshots are stable.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  let seed = 12345;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let i = 0; i < 260; i += 1) {
    const x = ICE.left + 12 + rand() * (ICE.right - ICE.left - 24);
    const y = ICE.top + 10 + rand() * (ICE.bottom - ICE.top - 20);
    ctx.beginPath();
    ctx.arc(x, y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Centre line and side lines.
  ctx.strokeStyle = 'rgba(47,127,196,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(ICE.left + 10, ICE.centreY);
  ctx.lineTo(ICE.right - 10, ICE.centreY);
  ctx.stroke();
  ctx.setLineDash([]);
  // Hog line, tee line, back line.
  const lines = [
    { x: ICE.hogLineX, label: 'HOG LINE', colour: COLOURS.red },
    { x: ICE.teeLineX, label: 'TEE LINE', colour: '#2f7fc4' },
    { x: ICE.backLineX, label: 'BACK LINE', colour: '#2f7fc4' },
  ];
  for (const line of lines) {
    ctx.strokeStyle = line.colour;
    ctx.lineWidth = line.label === 'HOG LINE' ? 5 : 3;
    ctx.beginPath();
    ctx.moveTo(line.x, ICE.top + 8);
    ctx.lineTo(line.x, ICE.bottom - 8);
    ctx.stroke();
    drawText(ctx, line.label, line.label === 'BACK LINE' ? line.x - 34 : line.x, ICE.top + 24, 14, line.colour, 800, 'center');
  }
  // Hack.
  ctx.fillStyle = '#5b4632';
  roundRect(ctx, ICE.hackX - 26, ICE.centreY - 8, 52, 16, 6);
  ctx.fill();
  drawText(ctx, 'HACK', ICE.hackX, ICE.centreY + 34, 14, '#5b4632', 800, 'center');
  drawHouse(ctx);
  void state;
}

function drawHouse(ctx) {
  const rings = [
    { r: ICE.houseRadius, colour: COLOURS.houseBlue },
    { r: ICE.houseRadius * 0.72, colour: COLOURS.houseWhite },
    { r: ICE.houseRadius * 0.46, colour: COLOURS.houseRed },
    { r: ICE.houseRadius * 0.2, colour: COLOURS.houseWhite },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.colour;
    ctx.beginPath();
    ctx.arc(ICE.houseX, ICE.houseY, ring.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(23,50,63,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.fillStyle = COLOURS.deepTeal;
  ctx.beginPath();
  ctx.arc(ICE.houseX, ICE.houseY, 7, 0, Math.PI * 2);
  ctx.fill();
  drawText(ctx, 'HOUSE', ICE.houseX, ICE.houseY - ICE.houseRadius - 18, 17,
    COLOURS.deepTeal, 800, 'center');
  drawText(ctx, 'button', ICE.houseX + 44, ICE.houseY + 4, 14,
    COLOURS.deepTeal, 700);
}

export function drawBrushTrail(ctx, state) {
  for (const trail of state.brushTrails) {
    ctx.strokeStyle = trail.colour;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    trail.points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    // Bristle stripes across the trail.
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    for (let i = 1; i < trail.points.length; i += 1) {
      const p = trail.points[i];
      ctx.beginPath();
      ctx.moveTo(p.x - 3, p.y - 9);
      ctx.lineTo(p.x + 3, p.y + 9);
      ctx.stroke();
    }
  }
  // Live sweeping: two brooms working ahead of the moving stone.
  if (state.sweeping && state.activeStone && state.activeStone.moving) {
    drawSweepers(ctx, state.activeStone);
  }
}

export function drawSweepers(ctx, stone) {
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  for (const side of [-1, 1]) {
    const bx = stone.x + ux * 44 - uy * side * 20;
    const by = stone.y + uy * 44 + ux * side * 20;
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - ux * 52 - uy * side * 26, by - uy * 52 + ux * side * 26);
    ctx.stroke();
    ctx.fillStyle = side < 0 ? '#e8890c' : '#0e7c86';
    roundRect(ctx, bx - 16, by - 8, 32, 16, 5);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(bx + i * 6, by + 6);
      ctx.lineTo(bx + i * 6 - ux * 8, by + 14);
      ctx.stroke();
    }
  }
  drawText(ctx, 'SWEEPING', stone.x, stone.y - 52, 16, COLOURS.warn, 800, 'center');
}

export function drawStone(ctx, stone, highlighted) {
  if (!stone.inPlay) return;
  const team = TEAMS[stone.team];
  ctx.fillStyle = 'rgba(23,50,63,0.22)';
  ctx.beginPath();
  ctx.ellipse(stone.x + 4, stone.y + 7, ICE.stoneRadius, ICE.stoneRadius * 0.72,
    0, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(
    stone.x - 7, stone.y - 8, 3, stone.x, stone.y, ICE.stoneRadius,
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, '#d9e4e8');
  grad.addColorStop(1, '#93a7b1');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, ICE.stoneRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = highlighted ? COLOURS.brass : '#5d707a';
  ctx.lineWidth = highlighted ? 5 : 3;
  ctx.stroke();
  ctx.fillStyle = team.colour;
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, ICE.stoneRadius * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Handle.
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.spin || 0);
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(10, 0);
  ctx.stroke();
  ctx.fillStyle = team.light;
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawStones(ctx, state) {
  const counting = state.liveCount ? state.liveCount.counting : [];
  for (const stone of state.stones) {
    drawStone(ctx, stone, counting.includes(stone));
  }
  if (state.aimStone && state.phase === 'aim') {
    drawStone(ctx, state.aimStone, true);
  }
}

export function drawAimGuide(ctx, state) {
  if (state.phase !== 'aim') return;
  const aim = state.aim;
  const startX = ICE.hackX;
  const startY = ICE.centreY;
  const length = 190 + aim.power * 430;
  ctx.strokeStyle = 'rgba(179,92,0,0.85)';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 9]);
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  // Curved preview: the line bends with the chosen handle.
  const steps = 24;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const x = startX + Math.cos(aim.angle) * length * t;
    const y = startY + Math.sin(aim.angle) * length * t
      + aim.curl * 74 * t * t;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const endX = startX + Math.cos(aim.angle) * length;
  const endY = startY + Math.sin(aim.angle) * length + aim.curl * 74;
  ctx.fillStyle = COLOURS.warn;
  ctx.beginPath();
  ctx.arc(endX, endY, 9, 0, Math.PI * 2);
  ctx.fill();
  drawText(ctx, 'aim line bends with curl', endX - 60, endY - 34, 14,
    COLOURS.warn, 700, 'center');
}

export function drawFog(ctx, state) {
  const fog = ferryGateFogPercent(state.gate);
  if (fog < 22) return;
  const alpha = Math.min(0.5, (fog - 18) / 160);
  ctx.fillStyle = `rgba(240,247,250,${alpha})`;
  ctx.fillRect(SHEET.x + 4, SHEET.y + 4, SHEET.w - 8, SHEET.h - 8);
  // Drifting fog banks, heavier toward the gate (right side).
  for (let i = 0; i < 7; i += 1) {
    const x = 300 + i * 82 + Math.sin(state.time * 0.4 + i) * 14;
    const y = 210 + (i % 3) * 170;
    const r = 90 + i * 12;
    const grad = ctx.createRadialGradient(x, y, 8, x, y, r);
    grad.addColorStop(0, `rgba(255,255,255,${alpha + 0.12})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (fog >= 55 && (state.phase === 'sliding' || state.phase === 'aim')) {
    ctx.fillStyle = 'rgba(179,38,30,0.92)';
    roundRect(ctx, 250, 108, 392, 34, 8);
    ctx.fill();
    drawText(ctx, `TIDE FOG ${fog}% - ICE RUNNING SLOW`, 446, 126, 18,
      '#ffffff', 800, 'center');
  }
}

export function drawSheet(ctx, state) {
  ctx.fillStyle = '#e9dfc9';
  ctx.fillRect(0, 0, 1280, 800);
  drawHallFrame(ctx, state);
  drawIce(ctx, state);
  drawBrushTrail(ctx, state);
  drawAimGuide(ctx, state);
  drawStones(ctx, state);
  drawFog(ctx, state);
  drawTitleBar(ctx, state);
  void PANEL;
}

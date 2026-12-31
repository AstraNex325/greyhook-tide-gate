// input.js — keyboard and mouse for the dockers' skip.
// Mouse aims, W/S set weight, A/D set curl, SPACE throws, holding S or the
// mouse button sweeps, 1/2/3 answer the choice cards, R restarts.

import { ICE, clamp } from './config.js';

export function createInput(canvas, handlers) {
  const input = {
    keys: new Set(),
    mouseDown: false,
    mouseX: ICE.houseX,
    mouseY: ICE.centreY,
    sweeping: false,
  };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    handlers.onAimPoint(p.x, p.y);
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event);
    input.mouseDown = true;
    handlers.onPress(p.x, p.y);
  });
  window.addEventListener('mouseup', () => {
    input.mouseDown = false;
  });
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (!input.keys.has(key)) handlers.onKey(key);
    input.keys.add(key);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });

  input.isSweeping = () => input.keys.has('s') || input.mouseDown;
  input.aimAdjust = (dt) => {
    const adjust = { angle: 0, power: 0, curl: 0 };
    if (input.keys.has('arrowup')) adjust.angle -= 0.35 * dt;
    if (input.keys.has('arrowdown')) adjust.angle += 0.35 * dt;
    if (input.keys.has('w')) adjust.power += 0.45 * dt;
    if (input.keys.has('s')) adjust.power -= 0.45 * dt;
    if (input.keys.has('a')) adjust.curl -= 1.4 * dt;
    if (input.keys.has('d')) adjust.curl += 1.4 * dt;
    return adjust;
  };
  return input;
}

export function aimFromPoint(aim, x, y) {
  const angle = Math.atan2(y - ICE.centreY, Math.max(60, x - ICE.hackX));
  aim.angle = clamp(angle, -0.42, 0.42);
  return aim;
}

export function weightLabelForPower(power) {
  if (power < 0.34) return 'guard weight';
  if (power < 0.55) return 'draw weight';
  if (power < 0.72) return 'raise weight';
  if (power < 0.9) return 'takeout weight';
  return 'peel weight';
}

export function powerToSpeed(power) {
  return 250 + power * 330;
}

export function callNameForPower(power, decisionChoice) {
  if (decisionChoice === 'guard') return 'guard call';
  if (decisionChoice === 'takeout') return 'takeout call';
  if (power < 0.34) return 'guard';
  if (power < 0.55) return 'draw';
  if (power < 0.72) return 'raise';
  if (power < 0.9) return 'takeout';
  return 'peel';
}

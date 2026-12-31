// physics.js — stone sliding, curl, sweeping, collisions, hog line.
// Friction is the product of three named causes: base pebble friction,
// ferryGateIceSlowdown (fog), and the ice-care friction scale. Sweeping
// lowers friction ahead of the stone and straightens its line, scaled by
// how much crew stamina is left.

import { ICE, clamp, distance } from './config.js';
import { ferryGateIceSlowdown } from './ferryGateClock.js';
import { tideFogSweepEffectiveness } from './tideFogStaminaCost.js';

export const BASE_FRICTION = 118; // px per second squared on clean ice
export const STOP_SPEED = 7;

let nextStoneId = 1;

export function createStone(team, x, y) {
  const stone = {
    id: nextStoneId,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    curl: 0,
    moving: false,
    inPlay: true,
    thrown: false,
    crossedHog: false,
    swept: false,
    spin: 0,
    trail: [],
  };
  nextStoneId += 1;
  return stone;
}

export function resetStoneIds() {
  nextStoneId = 1;
}

export function launchStone(stone, angle, speed, curl) {
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.curl = curl;
  stone.moving = true;
  stone.thrown = true;
  stone.crossedHog = false;
  stone.swept = false;
  stone.trail = [{ x: stone.x, y: stone.y }];
  return stone;
}

export function stoneSpeed(stone) {
  return Math.hypot(stone.vx, stone.vy);
}

export function effectiveFriction(state) {
  return BASE_FRICTION
    * ferryGateIceSlowdown(state.gate)
    * state.ice.frictionScale;
}

// One physics step for every moving stone. Returns events worth logging:
// collisions, hog-line faults, stones leaving the sheet.
export function stepPhysics(state, dt, sweeping) {
  const events = [];
  const friction = effectiveFriction(state);
  const sweepPower = sweeping ? tideFogSweepEffectiveness(state.stamina) : 0;

  for (const stone of state.stones) {
    if (!stone.moving || !stone.inPlay) continue;
    const speed = stoneSpeed(stone);
    if (speed <= 0) {
      stone.moving = false;
      continue;
    }
    const ux = stone.vx / speed;
    const uy = stone.vy / speed;

    // Curl: lateral acceleration grows as the stone slows, the way a
    // real handle bites late. Sweeping straightens the line.
    const curlAccel = stone.curl * 26 * state.ice.curlScale
      * clamp(180 / Math.max(speed, 60), 0.4, 2.2)
      * (1 - sweepPower * 0.55);
    stone.vx += -uy * curlAccel * dt;
    stone.vy += ux * curlAccel * dt;

    const drag = friction * (1 - sweepPower * 0.38);
    const newSpeed = Math.max(0, speed - drag * dt);
    if (newSpeed <= STOP_SPEED) {
      stone.vx = 0;
      stone.vy = 0;
      stone.moving = false;
    } else {
      const scale = newSpeed / speed;
      stone.vx *= scale;
      stone.vy *= scale;
    }

    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.spin += (stone.curl * 2 + speed * 0.01) * dt;
    if (sweeping && stone.moving) stone.swept = true;
    if (stone.trail.length === 0
      || distance(stone.x, stone.y, stone.trail[stone.trail.length - 1].x,
        stone.trail[stone.trail.length - 1].y) > 14) {
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 90) stone.trail.shift();
    }

    if (!stone.crossedHog && stone.x > ICE.hogLineX) {
      stone.crossedHog = true;
      events.push({ type: 'hog-crossed', stone });
    }
    if (stone.y < ICE.top + ICE.stoneRadius
      || stone.y > ICE.bottom - ICE.stoneRadius
      || stone.x > ICE.right - 6) {
      stone.inPlay = false;
      stone.moving = false;
      stone.vx = 0;
      stone.vy = 0;
      events.push({ type: 'out-of-play', stone });
    }
  }

  // Stone-on-stone: equal mass elastic collision along the centre line,
  // with a little energy loss so takeouts feel heavy, not billiard-bright.
  for (let i = 0; i < state.stones.length; i += 1) {
    for (let j = i + 1; j < state.stones.length; j += 1) {
      const a = state.stones[i];
      const b = state.stones[j];
      if (!a.inPlay || !b.inPlay) continue;
      if (!a.moving && !b.moving) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = ICE.stoneRadius * 2;
      if (dist <= 0 || dist >= minDist) continue;
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (minDist - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const aNormal = a.vx * nx + a.vy * ny;
      const bNormal = b.vx * nx + b.vy * ny;
      const impulse = (bNormal - aNormal) * 0.92;
      a.vx += impulse * nx;
      a.vy += impulse * ny;
      b.vx -= impulse * nx;
      b.vy -= impulse * ny;
      a.moving = stoneSpeed(a) > STOP_SPEED;
      b.moving = stoneSpeed(b) > STOP_SPEED;
      if (b.moving) b.thrown = true;
      events.push({ type: 'collision', a, b, force: Math.abs(impulse) });
    }
  }
  return events;
}

export function anyStoneMoving(state) {
  return state.stones.some((s) => s.moving && s.inPlay);
}

// Hog line rule: a thrown stone that stops short of the hog line without
// touching another stone is removed from play.
export function applyHogLineRule(state, thrownStone) {
  if (!thrownStone || !thrownStone.inPlay) return false;
  if (thrownStone.crossedHog) return false;
  const touched = state.stones.some((s) => s !== thrownStone && s.inPlay
    && distance(s.x, s.y, thrownStone.x, thrownStone.y) < ICE.stoneRadius * 2 + 4);
  if (touched) return false;
  thrownStone.inPlay = false;
  return true;
}

export function stoneDistanceToButton(stone) {
  return distance(stone.x, stone.y, ICE.houseX, ICE.houseY);
}

export function inHouse(stone) {
  return stone.inPlay
    && stoneDistanceToButton(stone) <= ICE.houseRadius + ICE.stoneRadius;
}

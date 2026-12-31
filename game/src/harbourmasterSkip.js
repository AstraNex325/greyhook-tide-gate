// harbourmasterSkip.js — Harbourmaster Venn calls the teal game.
// She reads the house the way she reads a tide table: if a docker stone
// counts, she takes it out; if her own stone counts, she guards it; on an
// empty house she draws to the button. Fog makes her calls heavier too,
// because she throws through the same slowing ice.

import { ICE, clamp } from './config.js';
import { ferryGateIceSlowdown } from './ferryGateClock.js';
import { inHouse, stoneDistanceToButton } from './physics.js';
import { liveCount } from './scoring.js';

export const VENN_CALLS = {
  draw: 'Venn draws to the button.',
  guard: 'Venn lays a guard over her stone.',
  takeout: 'Venn calls takeout weight.',
  freeze: 'Venn freezes onto the docker stone.',
  blank: 'Venn peels to blank the end.',
};

function speedForDistance(state, targetX, extra) {
  const distancePx = Math.max(120, targetX - ICE.hackX);
  const friction = 118 * ferryGateIceSlowdown(state.gate) * state.ice.frictionScale;
  const base = Math.sqrt(2 * friction * distancePx);
  return base * (extra || 1);
}

export function harbourmasterSkipPlan(state, rng) {
  const random = rng || Math.random;
  const count = liveCount(state);
  const tealStonesLeft = state.stonesLeft.teal;
  const lastStone = tealStonesLeft === 1;
  const jitterY = (random() - 0.5) * 26;
  const jitterSpeed = 0.97 + random() * 0.06;

  if (count && count.team === 'amber') {
    const target = count.bestStone;
    return {
      call: 'takeout',
      callText: VENN_CALLS.takeout,
      targetX: target.x,
      targetY: target.y + jitterY * 0.4,
      speed: speedForDistance(state, target.x, 1.34) * jitterSpeed,
      curl: (random() - 0.5) * 0.5,
    };
  }
  if (count && count.team === 'teal' && !lastStone) {
    return {
      call: 'guard',
      callText: VENN_CALLS.guard,
      targetX: ICE.houseX - ICE.houseRadius - 46,
      targetY: count.bestStone.y + jitterY,
      speed: speedForDistance(state, ICE.houseX - ICE.houseRadius - 46, 1) * jitterSpeed,
      curl: (random() - 0.5) * 0.8,
    };
  }
  if (count && count.team === 'teal' && lastStone
    && state.score.teal < state.score.amber) {
    return {
      call: 'draw',
      callText: 'Venn draws for a second point.',
      targetX: ICE.houseX + 18,
      targetY: ICE.houseY + jitterY,
      speed: speedForDistance(state, ICE.houseX + 18, 1) * jitterSpeed,
      curl: (random() - 0.5) * 0.9,
    };
  }
  const guardInWay = state.stones.some((s) => s.inPlay && s.team === 'amber'
    && s.x > ICE.hogLineX && s.x < ICE.houseX - ICE.houseRadius
    && Math.abs(s.y - ICE.houseY) < 70);
  if (guardInWay && random() < 0.55) {
    const guard = state.stones.find((s) => s.inPlay && s.team === 'amber'
      && s.x < ICE.houseX - ICE.houseRadius);
    return {
      call: 'takeout',
      callText: 'Venn peels the docker guard.',
      targetX: guard.x,
      targetY: guard.y,
      speed: speedForDistance(state, guard.x, 1.3) * jitterSpeed,
      curl: (random() - 0.5) * 0.4,
    };
  }
  const offset = (random() - 0.5) * 90;
  return {
    call: 'draw',
    callText: VENN_CALLS.draw,
    targetX: ICE.houseX + offset * 0.4,
    targetY: ICE.houseY + offset + jitterY,
    speed: speedForDistance(state, ICE.houseX, 1) * jitterSpeed,
    curl: clamp(offset / 90, -1, 1),
  };
}

export function harbourmasterSkipAngle(plan) {
  return Math.atan2(plan.targetY - ICE.centreY, plan.targetX - ICE.hackX);
}

export function harbourmasterMood(state) {
  const diff = state.score.teal - state.score.amber;
  if (diff >= 3) return 'Venn is humming a harbour shanty.';
  if (diff >= 1) return 'Venn chalks the score with care.';
  if (diff === 0) return 'Venn studies the tide table.';
  if (diff >= -2) return 'Venn has stopped smiling.';
  return 'Venn is arguing with the fog.';
}

export function houseSituationText(state) {
  const count = liveCount(state);
  const inHouseCount = state.stones.filter((s) => inHouse(s)).length;
  if (!count) {
    return inHouseCount === 0
      ? 'House is empty. First stone sets the terms.'
      : 'Stones in the house, none counting yet.';
  }
  const best = Math.round(stoneDistanceToButton(count.bestStone));
  return `${count.team === 'amber' ? 'Dockers' : 'Harbour'} count `
    + `${count.count}, best stone ${best} from button.`;
}

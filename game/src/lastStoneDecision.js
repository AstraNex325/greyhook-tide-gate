// lastStoneDecision.js — the skip's call before the last docker stone of
// a key end: GUARD the button or throw TAKEOUT weight. Both cards print
// their price in fog, stamina, gate minutes and score consequence, and
// choosing one really moves those numbers before the stone is thrown.

import { clamp } from './config.js';
import { ferryGateFogPercent, ferryGateSpend } from './ferryGateClock.js';
import { staminaRest, staminaSpendFlat } from './tideFogStaminaCost.js';

export function lastStoneDecisionShouldOffer(state) {
  if (state.turnTeam !== 'amber') return false;
  if (state.stonesLeft.amber !== 1) return false;
  if (state.decisionTakenThisEnd) return false;
  const closeScore = Math.abs(state.score.amber - state.score.teal) <= 2;
  const lateEnd = state.end >= 3;
  const houseContested = state.stones.some((s) => s.inPlay && s.team === 'teal');
  return lateEnd && (closeScore || houseContested);
}

export function lastStoneDecisionCards(state) {
  const fog = ferryGateFogPercent(state.gate);
  const counting = state.liveCount;
  const guard = {
    id: 'guard',
    key: '1',
    title: 'GUARD THE BUTTON',
    verb: 'Draw behind cover',
    lines: [
      'Lay a guard short of the house and',
      'draw the count safe behind it.',
      `Fog now ${fog}%: guard line stays readable.`,
      'Stamina: crew rests, +12 stamina.',
      'Gate: careful play costs 4 minutes.',
      counting && counting.team === 'amber'
        ? `Score: protect your ${counting.count} counting.`
        : 'Score: steal the end quietly, no heroics.',
    ],
    staminaDelta: 12,
    gateMinutes: 4,
    powerScale: 0.94,
    curlBonus: 0.25,
    aimMode: 'guard',
  };
  const takeout = {
    id: 'takeout',
    key: '2',
    title: 'TAKEOUT WEIGHT',
    verb: 'Clear the house hard',
    lines: [
      'Throw heavy at the teal stone and',
      'roll the shooter to the button.',
      `Fog now ${fog}%: heavy ice, heavy arms.`,
      'Stamina: full sweep crew, -18 stamina.',
      'Gate: the argument costs 8 minutes.',
      counting && counting.team === 'teal'
        ? `Score: erase their ${counting.count}, swing the end.`
        : 'Score: blank them and keep the hammer.',
    ],
    staminaDelta: -18,
    gateMinutes: 8,
    powerScale: 1.16,
    curlBonus: -0.1,
    aimMode: 'takeout',
  };
  return [guard, takeout];
}

export function lastStoneDecisionApply(state, choiceId) {
  const cards = lastStoneDecisionCards(state);
  const card = cards.find((c) => c.id === choiceId) || cards[0];
  const before = {
    stamina: state.stamina.value,
    gate: state.gate.minutesLeft,
    fog: ferryGateFogPercent(state.gate),
  };
  if (card.staminaDelta >= 0) {
    staminaRest(state.stamina, card.staminaDelta, 'guard decision rest');
  } else {
    staminaSpendFlat(state.stamina, -card.staminaDelta, 'takeout decision effort');
  }
  ferryGateSpend(state.gate, card.gateMinutes, `decision:${card.id}`);
  state.decisionTakenThisEnd = true;
  state.decisionChoice = card.id;
  state.aim.power = clamp(state.aim.power * card.powerScale, 0.15, 1);
  state.aim.curl = clamp(state.aim.curl + card.curlBonus, -1, 1);
  const after = {
    stamina: state.stamina.value,
    gate: state.gate.minutesLeft,
    fog: ferryGateFogPercent(state.gate),
  };
  const record = { choice: card.id, title: card.title, before, after, card };
  state.decisionLog.push(record);
  return record;
}

export function lastStoneDecisionSummary(state) {
  if (!state.decisionLog.length) return ['No last-stone call made yet.'];
  return state.decisionLog.map((r) => {
    const dStam = Math.round(r.after.stamina - r.before.stamina);
    const dGate = Math.round(r.before.gate - r.after.gate);
    const sign = dStam >= 0 ? `+${dStam}` : `${dStam}`;
    return `${r.title}: stamina ${sign}, gate -${dGate} min.`;
  });
}

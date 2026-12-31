// iceCareChoice.js — between ends the crew tends the hall sheet.
// Three real choices: scrape the frost (faster, straighter ice), re-pebble
// (more curl, slower), or open the gate vents (fog drops, gate minutes
// return, but the pebble suffers). Each one changes next end's physics.

import { ferryGateVent } from './ferryGateClock.js';
import { staminaRest } from './tideFogStaminaCost.js';

export function createIceCondition() {
  return {
    frictionScale: 1,
    curlScale: 1,
    label: 'Fresh pebble, honest ice',
    history: [],
  };
}

export function iceCareOptions(state) {
  return [
    {
      id: 'scrape',
      key: '1',
      title: 'SCRAPE THE FROST',
      lines: [
        'Mara scrapes the frost skin off',
        'the sheet with the wide blade.',
        'Next end: ice 12% faster,',
        'stones curl 15% less.',
        'Crew works: no stamina back.',
      ],
      frictionScale: 0.88,
      curlScale: 0.85,
      gateBonus: 0,
      staminaDelta: 0,
      label: 'Scraped clean, quick and straight',
    },
    {
      id: 'pebble',
      key: '2',
      title: 'RE-PEBBLE THE SHEET',
      lines: [
        'June mists warm water over the',
        'sheet and lets it freeze bumpy.',
        'Next end: ice 8% slower,',
        'stones curl 30% more.',
        'Crew rests a little: +8 stamina.',
      ],
      frictionScale: 1.08,
      curlScale: 1.3,
      gateBonus: 0,
      staminaDelta: 8,
      label: 'Fresh pebble, big curl',
    },
    {
      id: 'vent',
      key: '3',
      title: 'OPEN THE GATE VENTS',
      lines: [
        'Piotr cracks the gate vents and',
        'the fog sighs out over the harbour.',
        'Gate: +10 minutes, fog falls.',
        'Next end: ice 6% rougher,',
        'crew breathes: +14 stamina.',
      ],
      frictionScale: 1.06,
      curlScale: 1,
      gateBonus: 10,
      staminaDelta: 14,
      label: 'Vented hall, rough but clear',
    },
  ];
}

export function iceCareApply(state, choiceId) {
  const option = iceCareOptions(state).find((o) => o.id === choiceId)
    || iceCareOptions(state)[0];
  state.ice.frictionScale = option.frictionScale;
  state.ice.curlScale = option.curlScale;
  state.ice.label = option.label;
  if (option.gateBonus > 0) ferryGateVent(state.gate, option.gateBonus);
  if (option.staminaDelta > 0) {
    staminaRest(state.stamina, option.staminaDelta, `ice care ${option.id}`);
  }
  const record = {
    afterEnd: state.end,
    choice: option.id,
    title: option.title,
    frictionScale: option.frictionScale,
    curlScale: option.curlScale,
    gateBonus: option.gateBonus,
  };
  state.ice.history.push(record);
  return record;
}

export function iceCarePanelLines(state) {
  return [
    `Ice now: ${state.ice.label}.`,
    `Friction x${state.ice.frictionScale.toFixed(2)}, `
      + `curl x${state.ice.curlScale.toFixed(2)}.`,
  ];
}

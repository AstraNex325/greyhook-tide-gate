// tideFogStaminaCost.js — sweeping is priced by the fog.
// Damp air makes brooms drag and lungs burn: the thicker the tide fog, the
// more stamina each second of sweeping costs the dockers. The panel states
// the cause in a full sentence so the player can plan around it, and the
// price is charged for real in the main loop while S or the mouse is held.

import { clamp } from './config.js';

export const STAMINA_BANDS = [
  { id: 'fresh', label: 'Fresh arms', min: 70, note: 'Brooms fly, line calls are crisp.' },
  { id: 'working', label: 'Working hard', min: 45, note: 'Sweeping still bends the line.' },
  { id: 'tired', label: 'Tired crew', min: 22, note: 'Sweeping helps half as much.' },
  { id: 'spent', label: 'Spent crew', min: 0, note: 'Brooms barely move the frost.' },
];

export function createStamina(start) {
  return { value: start, start, spentTotal: 0, restedTotal: 0, sweepSeconds: 0 };
}

// The interlock: fog percent -> stamina price multiplier.
// Fog 71% gives about +40%, matching the sentence shown on the panel.
export function tideFogStaminaCost(fogPercent) {
  const extra = Math.round(clamp(fogPercent, 0, 100) * 0.56);
  return {
    fog: fogPercent,
    extraPercent: extra,
    multiplier: 1 + extra / 100,
    sentence: `Fog ${fogPercent}% -> sweeping costs +${extra}% stamina.`,
  };
}

export function tideFogSweepRatePerSecond(fogPercent) {
  const base = 7.5;
  return base * tideFogStaminaCost(fogPercent).multiplier;
}

export function tideFogChargeSweeping(stamina, fogPercent, seconds) {
  const rate = tideFogSweepRatePerSecond(fogPercent);
  const cost = rate * seconds;
  const paid = Math.min(stamina.value, cost);
  stamina.value = clamp(stamina.value - cost, 0, stamina.start);
  stamina.spentTotal += paid;
  stamina.sweepSeconds += seconds;
  return { cost, paid, rate, empty: stamina.value <= 0 };
}

export function tideFogSweepEffectiveness(stamina) {
  if (stamina.value >= 70) return 1;
  if (stamina.value >= 45) return 0.85;
  if (stamina.value >= 22) return 0.55;
  if (stamina.value > 0) return 0.3;
  return 0.12;
}

export function staminaBand(stamina) {
  for (const band of STAMINA_BANDS) {
    if (stamina.value >= band.min) return band;
  }
  return STAMINA_BANDS[STAMINA_BANDS.length - 1];
}

export function staminaRest(stamina, amount, reason) {
  const before = stamina.value;
  stamina.value = clamp(stamina.value + amount, 0, stamina.start);
  stamina.restedTotal += stamina.value - before;
  return { reason, gained: stamina.value - before, value: stamina.value };
}

export function staminaSpendFlat(stamina, amount, reason) {
  const before = stamina.value;
  stamina.value = clamp(stamina.value - amount, 0, stamina.start);
  stamina.spentTotal += before - stamina.value;
  return { reason, spent: before - stamina.value, value: stamina.value };
}

export function staminaPanelLines(stamina, fogPercent) {
  const price = tideFogStaminaCost(fogPercent);
  const band = staminaBand(stamina);
  const rate = tideFogSweepRatePerSecond(fogPercent);
  return [
    `Crew stamina: ${Math.round(stamina.value)} / ${stamina.start}`,
    price.sentence,
    `That is ${rate.toFixed(1)} stamina per second`,
    'of sweeping, charged while you hold S.',
    `${band.label}: ${band.note}`,
  ];
}

export function staminaForecast(stamina, fogPercent, plannedSeconds) {
  const rate = tideFogSweepRatePerSecond(fogPercent);
  const cost = rate * plannedSeconds;
  return {
    plannedSeconds,
    cost: Math.round(cost * 10) / 10,
    remaining: Math.round(clamp(stamina.value - cost, 0, stamina.start)),
    affordable: stamina.value >= cost,
  };
}

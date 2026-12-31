// ferryGateClock.js — the tide gate over the east glass is the match clock.
// Every end the gate chain winds in; as the gap narrows, harbour fog pours
// through the hall, the ice skins over slower, and sweeping costs more.
// The clock is not decoration: fogPercent feeds friction in physics.js and
// the stamina price in tideFogStaminaCost.js, and the gate result is read
// out on the settlement screen.

import { clamp, formatGate } from './config.js';

export const GATE_PHASES = [
  { id: 'open', label: 'Gate wide open', maxFog: 18, note: 'Clear hall air, fast ice.' },
  { id: 'narrowing', label: 'Gate narrowing', maxFog: 38, note: 'First fog threads the lamps.' },
  { id: 'half', label: 'Gate half shut', maxFog: 58, note: 'Fog pools over the house.' },
  { id: 'nearly', label: 'Gate nearly shut', maxFog: 78, note: 'The far glass is white.' },
  { id: 'sealed', label: 'Gate sealed', maxFog: 100, note: 'Fog sits on the sheet.' },
];

export function createFerryGateClock(startMinutes) {
  return {
    minutesLeft: startMinutes,
    startMinutes,
    endsElapsed: 0,
    bonusMinutes: 0,
    spentMinutes: 0,
    vented: 0,
    history: [],
  };
}

// Fog rises as the gate closes: a smooth curve so early ends stay readable
// and the last two ends genuinely change how stones run.
export function ferryGateFogPercent(clock) {
  const closed = 1 - clamp(clock.minutesLeft / clock.startMinutes, 0, 1);
  const curved = Math.pow(closed, 1.35);
  return Math.round(clamp(6 + curved * 88, 4, 96));
}

export function ferryGatePhase(clock) {
  const fog = ferryGateFogPercent(clock);
  for (const phase of GATE_PHASES) {
    if (fog <= phase.maxFog) return phase;
  }
  return GATE_PHASES[GATE_PHASES.length - 1];
}

// Ice friction multiplier from fog: at 90% fog the sheet runs about a
// third slower, so draw weight must be thrown firmer late in the match.
export function ferryGateIceSlowdown(clock) {
  const fog = ferryGateFogPercent(clock);
  return 1 + (fog / 100) * 0.42;
}

export function ferryGateAdvanceEnd(clock, endNumber) {
  const cost = 13 + endNumber * 2;
  clock.minutesLeft = Math.max(0, clock.minutesLeft - cost);
  clock.spentMinutes += cost;
  clock.endsElapsed += 1;
  clock.history.push({
    event: 'end',
    end: endNumber,
    cost,
    minutesLeft: clock.minutesLeft,
    fog: ferryGateFogPercent(clock),
  });
  return cost;
}

export function ferryGateSpend(clock, minutes, reason) {
  const spent = Math.min(clock.minutesLeft, Math.max(0, minutes));
  clock.minutesLeft -= spent;
  clock.spentMinutes += spent;
  clock.history.push({
    event: reason,
    cost: spent,
    minutesLeft: clock.minutesLeft,
    fog: ferryGateFogPercent(clock),
  });
  return spent;
}

export function ferryGateVent(clock, minutes) {
  clock.minutesLeft += minutes;
  clock.bonusMinutes += minutes;
  clock.vented += 1;
  clock.history.push({
    event: 'vent',
    cost: -minutes,
    minutesLeft: clock.minutesLeft,
    fog: ferryGateFogPercent(clock),
  });
  return clock.minutesLeft;
}

export function ferryGateReadout(clock) {
  const fog = ferryGateFogPercent(clock);
  const phase = ferryGatePhase(clock);
  return {
    minutesLeft: clock.minutesLeft,
    clockText: formatGate(clock.minutesLeft),
    fog,
    phase: phase.label,
    phaseNote: phase.note,
    slowdownPercent: Math.round((ferryGateIceSlowdown(clock) - 1) * 100),
    sealed: clock.minutesLeft <= 0,
  };
}

export function ferryGateHudLines(clock) {
  const r = ferryGateReadout(clock);
  return [
    `TIDE GATE: ${r.clockText} left`,
    `${r.phase} - fog ${r.fog}%`,
    `Fog slows the ice by ${r.slowdownPercent}%.`,
    r.phaseNote,
  ];
}

export function ferryGateSettlement(clock, winnerName) {
  const r = ferryGateReadout(clock);
  if (r.sealed) {
    return {
      headline: 'The gate sealed in fog',
      lines: [
        'The chain ran out before the last stone settled.',
        'The hall crew chalked the result by lamplight.',
        `${winnerName} take the night, gate or no gate.`,
      ],
    };
  }
  if (r.minutesLeft <= 18) {
    return {
      headline: 'Out through the last gap',
      lines: [
        `Only ${r.clockText} of gate remained at the end.`,
        'Dockers slipped the stones out under the chain.',
        `${winnerName} win with fog at ${r.fog}%.`,
      ],
    };
  }
  return {
    headline: 'The gate still stands open',
    lines: [
      `${r.clockText} of tide gate to spare.`,
      'Tea in the ticket office, then the walk home.',
      `${winnerName} win with fog at ${r.fog}%.`,
    ],
  };
}

export function ferryGateForecast(clock, endsRemaining) {
  const rows = [];
  let minutes = clock.minutesLeft;
  for (let i = 1; i <= endsRemaining; i += 1) {
    const cost = 13 + (clock.endsElapsed + i) * 2;
    minutes = Math.max(0, minutes - cost);
    const probe = { ...clock, minutesLeft: minutes };
    rows.push({
      endsAhead: i,
      minutesLeft: minutes,
      fog: ferryGateFogPercent(probe),
      phase: ferryGatePhase(probe).label,
    });
  }
  return rows;
}

// scoring.js — house counting, hammer and blank-end rules, shotRecorder.
// Only the team with the stone closest to the button scores, one point per
// stone closer than the opponent's best. A blank end keeps the hammer.

import { TEAMS, otherTeam } from './config.js';
import { inHouse, stoneDistanceToButton } from './physics.js';

export function liveCount(state) {
  const inPlay = state.stones.filter((s) => inHouse(s));
  if (!inPlay.length) return null;
  const sorted = [...inPlay].sort(
    (a, b) => stoneDistanceToButton(a) - stoneDistanceToButton(b),
  );
  const best = sorted[0];
  const opponentBest = sorted.find((s) => s.team !== best.team);
  const limit = opponentBest ? stoneDistanceToButton(opponentBest) : Infinity;
  const count = sorted.filter(
    (s) => s.team === best.team && stoneDistanceToButton(s) < limit,
  ).length;
  return {
    team: best.team,
    count,
    bestStone: best,
    bestDistance: stoneDistanceToButton(best),
    counting: sorted.filter(
      (s) => s.team === best.team && stoneDistanceToButton(s) < limit,
    ),
  };
}

export function scoreEnd(state) {
  const result = liveCount(state);
  if (!result) {
    return {
      team: null,
      points: 0,
      blank: true,
      hammerNext: state.hammer,
      text: 'Blank end. Nobody counts, hammer stays.',
    };
  }
  const hammerNext = otherTeam(result.team);
  return {
    team: result.team,
    points: result.count,
    blank: false,
    hammerNext,
    text: `${TEAMS[result.team].short} score ${result.count}. `
      + `Hammer passes to ${TEAMS[hammerNext].short}.`,
  };
}

export function matchWinner(state) {
  if (state.score.amber === state.score.teal) return null;
  return state.score.amber > state.score.teal ? 'amber' : 'teal';
}

export function scoreboardRows(state) {
  const rows = [];
  for (let end = 1; end <= 6; end += 1) {
    const record = state.endScores.find((r) => r.end === end);
    rows.push({
      end,
      amber: record ? record.amber : null,
      teal: record ? record.teal : null,
      hammer: record ? record.hammer : (end === state.end ? state.hammer : null),
    });
  }
  return rows;
}

// shotRecorder: every thrown stone is written down with its call, weight,
// result and the fog it was thrown through, like the chalk book by the hack.
export function createShotRecorder() {
  return { shots: [], nextNumber: 1 };
}

export function shotRecorderRecord(recorder, entry) {
  const shot = {
    number: recorder.nextNumber,
    end: entry.end,
    team: entry.team,
    call: entry.call,
    weight: entry.weight,
    curl: entry.curl,
    fog: entry.fog,
    swept: Boolean(entry.swept),
    result: entry.result || 'thrown',
    distanceToButton: entry.distanceToButton ?? null,
  };
  recorder.nextNumber += 1;
  recorder.shots.push(shot);
  return shot;
}

export function shotRecorderUpdate(recorder, number, patch) {
  const shot = recorder.shots.find((s) => s.number === number);
  if (shot) Object.assign(shot, patch);
  return shot;
}

export function shotRecorderRecent(recorder, count) {
  return recorder.shots.slice(-count).reverse();
}

export function shotRecorderLines(recorder, count) {
  const recent = shotRecorderRecent(recorder, count);
  if (!recent.length) return ['Shot book is empty. Throw the first stone.'];
  return recent.map((s) => {
    const team = TEAMS[s.team].short;
    const dist = s.distanceToButton === null
      ? ''
      : `, ${Math.round(s.distanceToButton)} from button`;
    return `#${s.number} E${s.end} ${team}: ${s.call}${dist}.`;
  });
}

export function shotRecorderSummary(recorder) {
  const byTeam = { amber: 0, teal: 0 };
  let swept = 0;
  for (const shot of recorder.shots) {
    byTeam[shot.team] += 1;
    if (shot.swept) swept += 1;
  }
  return { total: recorder.shots.length, byTeam, swept };
}

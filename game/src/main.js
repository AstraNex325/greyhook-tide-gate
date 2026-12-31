// main.js — GREYHOOK FERRY HALL match flow.
// Six ends, four stones a side, hammer and blank ends, Harbourmaster Venn
// throwing teal, the ferryGateClock thickening fog, tideFogStaminaCost
// pricing every sweep, lastStoneDecision before the key last stone, and
// iceCareChoice between ends. Deterministic ?shot=N scenes stage the four
// screenshots from the same live state the game itself uses.

import { ICE, MATCH, TEAMS, clamp, otherTeam } from './config.js';
import {
  createFerryGateClock, ferryGateAdvanceEnd, ferryGateFogPercent,
} from './ferryGateClock.js';
import {
  createStamina, tideFogChargeSweeping,
} from './tideFogStaminaCost.js';
import {
  lastStoneDecisionApply, lastStoneDecisionShouldOffer,
} from './lastStoneDecision.js';
import { createIceCondition, iceCareApply } from './iceCareChoice.js';
import {
  anyStoneMoving, applyHogLineRule, createStone, launchStone,
  resetStoneIds, stepPhysics, stoneDistanceToButton,
} from './physics.js';
import {
  createShotRecorder, liveCount, matchWinner, scoreEnd,
  shotRecorderRecord, shotRecorderUpdate,
} from './scoring.js';
import {
  harbourmasterSkipAngle, harbourmasterSkipPlan,
} from './harbourmasterSkip.js';
import { drawSheet } from './renderSheet.js';
import {
  drawDecisionOverlay, drawIceCareOverlay, drawPanel,
  drawSettlementOverlay, drawStartOverlay,
} from './renderHud.js';
import {
  aimFromPoint, callNameForPower, createInput, powerToSpeed,
  weightLabelForPower,
} from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createMatch() {
  resetStoneIds();
  const state = {
    phase: 'start',
    phaseLabel: 'AT THE HACK',
    time: 0,
    end: 1,
    hammer: MATCH.firstHammer,
    score: { amber: 0, teal: 0 },
    endScores: [],
    stones: [],
    stonesLeft: { amber: MATCH.stonesPerTeam, teal: MATCH.stonesPerTeam },
    turnTeam: otherTeam(MATCH.firstHammer),
    gate: createFerryGateClock(MATCH.gateStartMinutes),
    stamina: createStamina(MATCH.staminaStart),
    ice: createIceCondition(),
    recorder: createShotRecorder(),
    aim: { angle: 0, power: 0.46, curl: 0.2, weightLabel: 'draw weight' },
    aimStone: null,
    activeStone: null,
    activeShotNumber: null,
    sweeping: false,
    brushTrails: [],
    liveCount: null,
    decisionTakenThisEnd: false,
    decisionChoice: null,
    decisionLog: [],
    messageLines: ['Welcome to the ferry hall.'],
    winner: null,
    aiTimer: 0,
    fogNow: 6,
    lastEvent: '',
  };
  state.fogNow = ferryGateFogPercent(state.gate);
  return state;
}

let state = createMatch();
let input = null;

function setPhase(phase, label) {
  state.phase = phase;
  state.phaseLabel = label;
}

function refreshLiveCount() {
  state.liveCount = liveCount(state);
  state.fogNow = ferryGateFogPercent(state.gate);
}

function prepareAimStone() {
  state.aimStone = createStone('amber', ICE.hackX, ICE.centreY);
  state.aimStone.inPlay = true;
}

function beginEnd() {
  state.stones = [];
  state.brushTrails = [];
  state.stonesLeft = { amber: MATCH.stonesPerTeam, teal: MATCH.stonesPerTeam };
  state.turnTeam = otherTeam(state.hammer);
  state.decisionTakenThisEnd = false;
  state.decisionChoice = null;
  state.activeStone = null;
  refreshLiveCount();
  advanceTurn();
}

function advanceTurn() {
  refreshLiveCount();
  const totalLeft = state.stonesLeft.amber + state.stonesLeft.teal;
  if (totalLeft === 0) {
    finishEnd();
    return;
  }
  if (state.stonesLeft[state.turnTeam] === 0) {
    state.turnTeam = otherTeam(state.turnTeam);
  }
  if (state.turnTeam === 'amber') {
    if (lastStoneDecisionShouldOffer(state)) {
      setPhase('decision', 'SKIP\u2019S CALL');
      state.messageLines = ['Last docker stone of the end.',
        'Guard the button or takeout weight?'];
      return;
    }
    prepareAimStone();
    setPhase('aim', 'YOUR THROW');
    state.messageLines = ['Aim, set weight, throw.'];
  } else {
    setPhase('aiWait', 'VENN TO THROW');
    state.aiTimer = 1.1;
    state.messageLines = ['Harbourmaster Venn is reading',
      'the house like a tide table.'];
  }
}

function throwStone(team, angle, speed, curl, call) {
  const stone = team === 'amber' && state.aimStone
    ? state.aimStone
    : createStone(team, ICE.hackX, ICE.centreY);
  stone.x = ICE.hackX;
  stone.y = ICE.centreY;
  stone.inPlay = true;
  launchStone(stone, angle, speed, curl);
  state.stones.push(stone);
  state.aimStone = null;
  state.activeStone = stone;
  state.stonesLeft[team] -= 1;
  const shot = shotRecorderRecord(state.recorder, {
    end: state.end,
    team,
    call,
    weight: Math.round(speed),
    curl,
    fog: ferryGateFogPercent(state.gate),
  });
  state.activeShotNumber = shot.number;
  state.brushTrails.push({
    colour: team === 'amber' ? 'rgba(232,137,12,0.4)' : 'rgba(14,124,134,0.4)',
    points: [{ x: stone.x, y: stone.y }],
  });
  if (state.brushTrails.length > 6) state.brushTrails.shift();
  setPhase('sliding', team === 'amber' ? 'STONE RUNNING' : 'TEAL RUNNING');
}

function throwPlayerStone() {
  const call = callNameForPower(state.aim.power, state.decisionChoice);
  throwStone('amber', state.aim.angle, powerToSpeed(state.aim.power),
    state.aim.curl, call);
  state.decisionChoice = null;
}

function throwAiStone() {
  const plan = harbourmasterSkipPlan(state);
  state.messageLines = [plan.callText];
  throwStone('teal', harbourmasterSkipAngle(plan), plan.speed, plan.curl,
    plan.call);
}

function settleThrownStone() {
  const stone = state.activeStone;
  let result = 'settled';
  if (stone && applyHogLineRule(state, stone)) {
    result = 'hog line fault, removed';
    state.messageLines = ['Hog line fault: the stone',
      'stopped short and is removed.'];
  } else if (stone && !stone.inPlay) {
    result = 'through the house and out';
  } else if (stone) {
    result = `${Math.round(stoneDistanceToButton(stone))} from button`;
  }
  if (state.activeShotNumber) {
    shotRecorderUpdate(state.recorder, state.activeShotNumber, {
      result,
      swept: Boolean(stone && stone.swept),
      distanceToButton: stone && stone.inPlay
        ? stoneDistanceToButton(stone) : null,
    });
  }
  state.activeStone = null;
  state.sweeping = false;
  state.turnTeam = otherTeam(state.turnTeam);
  advanceTurn();
}

function finishEnd() {
  const result = scoreEnd(state);
  if (result.team) state.score[result.team] += result.points;
  state.endScores.push({
    end: state.end,
    amber: result.team === 'amber' ? result.points : 0,
    teal: result.team === 'teal' ? result.points : 0,
    hammer: state.hammer,
    blank: result.blank,
  });
  const gateCost = ferryGateAdvanceEnd(state.gate, state.end);
  state.hammer = result.hammerNext;
  refreshLiveCount();
  if (state.end >= MATCH.ends) {
    state.winner = matchWinner(state);
    setPhase('gameOver', 'FULL TIME');
    state.messageLines = ['The night is decided.'];
    return;
  }
  state.messageLines = [
    result.text,
    `Gate wound in ${gateCost} minutes.`,
    'Now tend the ice for the next end.',
  ];
  setPhase('iceCare', 'ICE CARE');
}

function chooseIceCare(choiceId) {
  const record = iceCareApply(state, choiceId);
  state.end += 1;
  state.messageLines = [`${record.title} done.`,
    `End ${state.end}: ${TEAMS[otherTeam(state.hammer)].short} throw first.`];
  beginEnd();
}

function update(dt) {
  state.time += dt;
  refreshLiveCount();
  if (state.phase === 'aim' && input) {
    const adjust = input.aimAdjust(dt);
    state.aim.angle = clamp(state.aim.angle + adjust.angle, -0.42, 0.42);
    state.aim.power = clamp(state.aim.power + adjust.power, 0.08, 1);
    state.aim.curl = clamp(state.aim.curl + adjust.curl, -1, 1);
    state.aim.weightLabel = weightLabelForPower(state.aim.power);
  }
  if (state.phase === 'aiWait') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) throwAiStone();
  }
  if (state.phase === 'sliding') {
    const wantSweep = input ? input.isSweeping() : false;
    const playerStone = state.activeStone
      && state.activeStone.team === 'amber';
    state.sweeping = Boolean(wantSweep && playerStone
      && state.activeStone.moving);
    if (state.sweeping) {
      tideFogChargeSweeping(state.stamina, state.fogNow, dt);
      const trail = state.brushTrails[state.brushTrails.length - 1];
      if (trail && state.activeStone) {
        trail.points.push({
          x: state.activeStone.x + 30,
          y: state.activeStone.y,
        });
        if (trail.points.length > 60) trail.points.shift();
      }
    }
    const steps = 3;
    for (let i = 0; i < steps; i += 1) {
      stepPhysics(state, dt / steps, state.sweeping);
    }
    if (!anyStoneMoving(state)) settleThrownStone();
  }
}

function render() {
  refreshLiveCount();
  drawSheet(ctx, state);
  drawPanel(ctx, state);
  if (state.phase === 'start') drawStartOverlay(ctx, state);
  if (state.phase === 'decision') drawDecisionOverlay(ctx, state);
  if (state.phase === 'iceCare') drawIceCareOverlay(ctx, state);
  if (state.phase === 'gameOver') drawSettlementOverlay(ctx, state);
}

function onKey(key) {
  if (key === 'r') {
    state = createMatch();
    setPhase('start', 'AT THE HACK');
    return;
  }
  if (state.phase === 'start' && (key === ' ' || key === 'enter')) {
    beginEnd();
    return;
  }
  if (state.phase === 'decision' && (key === '1' || key === '2')) {
    lastStoneDecisionApply(state, key === '1' ? 'guard' : 'takeout');
    prepareAimStone();
    setPhase('aim', 'YOUR THROW');
    return;
  }
  if (state.phase === 'iceCare' && ['1', '2', '3'].includes(key)) {
    chooseIceCare(['scrape', 'pebble', 'vent'][Number(key) - 1]);
    return;
  }
  if (state.phase === 'aim' && key === ' ') throwPlayerStone();
}

function onPress(x, y) {
  void x;
  void y;
  if (state.phase === 'start') beginEnd();
  else if (state.phase === 'aim') throwPlayerStone();
}

input = createInput(canvas, {
  onKey,
  onPress,
  onAimPoint: (x, y) => {
    if (state.phase === 'aim' && x < 884) aimFromPoint(state.aim, x, y);
  },
});

// ---- Deterministic screenshot scenes (?shot=1..4) -------------------------
function placeStone(team, x, y, spin) {
  const stone = createStone(team, x, y);
  stone.thrown = true;
  stone.crossedHog = true;
  stone.spin = spin || 0.4;
  state.stones.push(stone);
  return stone;
}

function stageBase(end, scoreAmber, scoreTeal, gateMinutes, staminaValue) {
  state = createMatch();
  state.end = end;
  state.score = { amber: scoreAmber, teal: scoreTeal };
  state.gate.minutesLeft = gateMinutes;
  state.stamina.value = staminaValue;
  state.endScores = [];
  for (let e = 1; e < end; e += 1) {
    state.endScores.push({
      end: e,
      amber: e % 2 ? 1 : 0,
      teal: e % 2 ? 0 : 1,
      hammer: e % 2 ? 'amber' : 'teal',
      blank: false,
    });
  }
  refreshLiveCount();
}

function stageShot1() {
  stageBase(4, 3, 2, 44, 76);
  state.hammer = 'amber';
  state.stonesLeft = { amber: 2, teal: 2 };
  placeStone('teal', ICE.houseX + 26, ICE.houseY - 34, 0.8);
  placeStone('amber', ICE.houseX - 12, ICE.houseY + 18, 0.2);
  placeStone('teal', ICE.houseX - 96, ICE.houseY + 78, 1.4);
  placeStone('amber', ICE.houseX - 178, ICE.houseY - 58, 2.1);
  state.brushTrails = [{
    colour: 'rgba(232,137,12,0.45)',
    points: [
      { x: 300, y: 470 }, { x: 380, y: 462 }, { x: 460, y: 452 },
      { x: 540, y: 444 }, { x: 610, y: 438 },
    ],
  }, {
    colour: 'rgba(14,124,134,0.4)',
    points: [
      { x: 320, y: 380 }, { x: 430, y: 384 }, { x: 540, y: 390 },
      { x: 640, y: 394 },
    ],
  }];
  shotRecorderRecord(state.recorder, {
    end: 4, team: 'teal', call: 'draw', weight: 350, curl: 0.4, fog: 52,
    result: '42 from button', distanceToButton: 42,
  });
  shotRecorderRecord(state.recorder, {
    end: 4, team: 'amber', call: 'draw', weight: 345, curl: 0.2, fog: 52,
    swept: true, result: '22 from button', distanceToButton: 22,
  });
  state.turnTeam = 'amber';
  prepareAimStone();
  setPhase('aim', 'YOUR THROW');
  refreshLiveCount();
}

function stageShot2() {
  stageBase(5, 4, 4, 30, 58);
  state.hammer = 'amber';
  state.stonesLeft = { amber: 1, teal: 0 };
  placeStone('teal', ICE.houseX + 10, ICE.houseY - 16, 0.7);
  placeStone('teal', ICE.houseX - 58, ICE.houseY + 52, 1.2);
  placeStone('amber', ICE.houseX - 30, ICE.houseY + 66, 0.3);
  placeStone('amber', ICE.houseX - 172, ICE.houseY - 44, 1.9);
  state.brushTrails = [{
    colour: 'rgba(14,124,134,0.4)',
    points: [{ x: 340, y: 400 }, { x: 470, y: 404 }, { x: 600, y: 408 }],
  }];
  shotRecorderRecord(state.recorder, {
    end: 5, team: 'teal', call: 'draw', weight: 352, curl: 0.3, fog: 66,
    result: '19 from button', distanceToButton: 19,
  });
  state.turnTeam = 'amber';
  setPhase('decision', 'SKIP\u2019S CALL');
  refreshLiveCount();
}

function stageShot3() {
  stageBase(6, 5, 4, 16, 44);
  state.hammer = 'teal';
  state.stonesLeft = { amber: 1, teal: 2 };
  placeStone('teal', ICE.houseX + 34, ICE.houseY + 28, 0.9);
  placeStone('amber', ICE.houseX - 66, ICE.houseY - 70, 0.1);
  placeStone('teal', ICE.houseX - 150, ICE.houseY + 96, 1.6);
  const running = placeStone('amber', 470, 452, 0.5);
  running.moving = true;
  running.vx = 150;
  running.vy = -12;
  state.activeStone = running;
  state.sweeping = true;
  state.brushTrails = [{
    colour: 'rgba(232,137,12,0.5)',
    points: [
      { x: 250, y: 486 }, { x: 320, y: 478 }, { x: 390, y: 468 },
      { x: 455, y: 458 }, { x: 510, y: 450 },
    ],
  }];
  shotRecorderRecord(state.recorder, {
    end: 6, team: 'amber', call: 'draw', weight: 360, curl: 0.3, fog: 79,
    swept: true, result: 'running', distanceToButton: null,
  });
  state.turnTeam = 'amber';
  setPhase('sliding', 'STONE RUNNING');
  refreshLiveCount();
}

function stageShot4() {
  stageBase(4, 3, 3, 38, 62);
  state.hammer = 'teal';
  state.stonesLeft = { amber: 0, teal: 0 };
  placeStone('amber', ICE.houseX - 14, ICE.houseY + 10, 0.4);
  placeStone('teal', ICE.houseX + 52, ICE.houseY - 44, 1.1);
  placeStone('amber', ICE.houseX - 104, ICE.houseY + 84, 2.0);
  state.brushTrails = [{
    colour: 'rgba(232,137,12,0.45)',
    points: [{ x: 330, y: 452 }, { x: 470, y: 444 }, { x: 600, y: 436 }],
  }];
  state.messageLines = [
    'Dockers score 1. Hammer passes to Harbour.',
    'Gate wound in 21 minutes. Fog is rising.',
    'Choose how the crew tends the ice.',
  ];
  shotRecorderRecord(state.recorder, {
    end: 4, team: 'amber', call: 'guard call', weight: 330, curl: 0.4,
    fog: 57, swept: true, result: '17 from button', distanceToButton: 17,
  });
  setPhase('iceCare', 'ICE CARE');
  refreshLiveCount();
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam === '1') stageShot1();
else if (shotParam === '2') stageShot2();
else if (shotParam === '3') stageShot3();
else if (shotParam === '4') stageShot4();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (!shotParam) update(dt);
  else state.time += dt;
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

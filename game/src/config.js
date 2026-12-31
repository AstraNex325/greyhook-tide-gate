// config.js — sheet geometry, teams, and the ferry hall roster for GREYHOOK FERRY HALL.
// The sheet runs left to right through the old passenger hall: hack at the west doors,
// house painted over the ticket-office floor at the east end, tide gate beyond the glass.

export const VIEW = { width: 1280, height: 800 };
export const TITLE_BAR = { x: 0, y: 0, w: 1280, h: 46 };
export const PANEL = { x: 884, y: 58, w: 380, h: 726 };
export const SHEET = { x: 24, y: 58, w: 844, h: 726 };

export const ICE = {
  left: 44,
  right: 848,
  top: 150,
  bottom: 700,
  centreY: 425,
  hackX: 118,
  hogLineX: 330,
  teeLineX: 668,
  backLineX: 806,
  houseX: 668,
  houseY: 425,
  houseRadius: 128,
  stoneRadius: 21,
};

export const TEAMS = {
  amber: {
    id: 'amber',
    name: 'NIGHT-SHIFT DOCKERS',
    short: 'DOCKERS',
    colour: '#e8890c',
    dark: '#9a5604',
    light: '#ffd9a0',
    skip: 'You, the night skip',
    crew: ['Mara on the broom', 'Old Fen sweeping', 'Piotr at the hack', 'June calling line'],
  },
  teal: {
    id: 'teal',
    name: "HARBOURMASTER'S FOUR",
    short: 'HARBOUR',
    colour: '#0e7c86',
    dark: '#084f57',
    light: '#b7ecec',
    skip: 'Harbourmaster Venn',
    crew: ['Venn calling', 'Clerk Aldous', 'Signalman Rue', 'Tide-waiter Bo'],
  },
};

export const MATCH = {
  ends: 6,
  stonesPerTeam: 4,
  firstHammer: 'amber',
  gateStartMinutes: 96,
  staminaStart: 100,
};

export const SHOT_WEIGHTS = [
  { id: 'guard', label: 'Guard weight', speed: 292, note: 'Stops short of the house' },
  { id: 'draw', label: 'Draw weight', speed: 348, note: 'Settles on the button' },
  { id: 'raise', label: 'Raise weight', speed: 402, note: 'Nudges a stone deeper' },
  { id: 'takeout', label: 'Takeout weight', speed: 478, note: 'Clears the house hard' },
  { id: 'peel', label: 'Peel weight', speed: 540, note: 'Both stones leave play' },
];

export const HALL_DETAILS = [
  'Arched windows over the waiting benches',
  'Brass lamps still lit for the last ferry',
  'A departures board frozen at 23:40',
  'Rope coils stacked by the west doors',
  'The tide gauge chalked beside the gate',
  'Passengers asleep under folded coats',
  'A kettle steaming in the ticket office',
  'Gulls audible through the roof vents',
];

export const DOCK_LOG_LINES = [
  'Fog horn, two short blasts off the pier.',
  'The gate crew winds the chain one link.',
  'Mara chalks the hog line again.',
  'Venn checks the tide table and smiles.',
  'A bench passenger applauds, half awake.',
  'Frost feathers the east glass.',
  'The kettle clicks off in the office.',
  'June sweeps meltwater toward the drain.',
  'Somewhere a mooring rope creaks.',
  'The departures board ticks, then stops.',
];

export const COLOURS = {
  cream: '#f7efdc',
  paper: '#fffaf0',
  iceLight: '#eaf6fb',
  iceMid: '#cfeaf6',
  iceDeep: '#a8d4ea',
  ink: '#17323f',
  muted: '#4d6a76',
  deepTeal: '#0b3d47',
  brass: '#c9973f',
  red: '#c8433c',
  houseBlue: '#2f7fc4',
  houseWhite: '#ffffff',
  houseRed: '#d84a43',
  fog: 'rgba(235,244,248,0.55)',
  panelBg: '#fff8ea',
  panelEdge: '#d8c39a',
  good: '#1e7d46',
  warn: '#b35c00',
  bad: '#b3261e',
};

export function otherTeam(team) {
  return team === 'amber' ? 'teal' : 'amber';
}

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function distance(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

export function formatGate(minutes) {
  const whole = Math.max(0, Math.round(minutes));
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours <= 0) return `${rest} min`;
  return `${hours} h ${String(rest).padStart(2, '0')} min`;
}

export function endLabel(end) {
  const names = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
  return names[end - 1] || `End ${end}`;
}

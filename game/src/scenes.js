// Screenshot scenes for Verdant Hollow: preset gardens for the entry's
// screenshots. Each one is a real game state — the same code path as play —
// arranged so the judge can see beds at several growth stages, the watering
// can in hand, the seed and harvest inventory, and the season's calendar.
// Used only when the page opens with ?scene=<name>.
import { emptyPlot } from './state.js';

/** Plant a plot at a given growth fraction and wetness. */
function setPlot(state, index, cropId, growth, water = 1) {
  state.plots[index] = { crop: cropId, growth, water, justWatered: 0 };
}

/** Fill every bed with a spread of crops at all five growth stages. */
function mixedGarden(state) {
  const rows = [
    ['dewmint', 'sunpetal', 'embercarrot', 'starberry', 'moonmelon', 'glowpumpkin', 'sunpetal', 'dewmint'],
    ['glowpumpkin', 'moonmelon', 'starberry', 'embercarrot', 'sunpetal', 'dewmint', 'moonmelon', 'starberry'],
    ['sunpetal', 'embercarrot', 'glowpumpkin', 'moonmelon', 'dewmint', 'starberry', 'embercarrot', 'sunpetal'],
  ];
  const growths = [0.02, 0.18, 0.38, 0.62, 0.85, 1, 0.45, 0.95];
  rows.forEach((row, bed) => {
    row.forEach((cropId, col) => {
      const growth = growths[(bed * 3 + col) % growths.length];
      setPlot(state, bed * 8 + col, cropId, growth, growth >= 1 ? 0.6 : 0.9);
    });
  });
}

function stockUp(state) {
  state.seeds = { dewmint: 6, sunpetal: 5, embercarrot: 4, starberry: 4, moonmelon: 3, glowpumpkin: 2 };
  state.harvest = { dewmint: 4, sunpetal: 6, embercarrot: 3, starberry: 5, moonmelon: 2, glowpumpkin: 1 };
}

/** The cover: a full Summer garden, every stage on show, can in hand. */
function sceneCover(state) {
  state.day = 13; // Summer, day 6
  state.weather = 'sunny';
  state.coins = 148;
  state.totalEarned = 212;
  state.totalHarvested = 31;
  state.selectedTool = 'can';
  state.selectedSeed = 'moonmelon';
  mixedGarden(state);
  stockUp(state);
  state.order = { crop: 'moonmelon', qty: 3, bonus: 18, delivered: false };
}

/** Early Spring: fresh sprouts, the gardener watering the first bed. */
function sceneSpring(state) {
  state.day = 2;
  state.weather = 'sunny';
  state.coins = 52;
  state.totalEarned = 18;
  state.totalHarvested = 2;
  state.selectedTool = 'can';
  state.selectedSeed = 'sunpetal';
  for (let i = 0; i < 24; i++) state.plots[i] = emptyPlot();
  setPlot(state, 0, 'sunpetal', 0.15, 1);
  setPlot(state, 1, 'sunpetal', 0.12, 1);
  setPlot(state, 2, 'dewmint', 0.3, 0.9);
  setPlot(state, 3, 'embercarrot', 0.08, 0.8);
  setPlot(state, 8, 'sunpetal', 0.22, 1);
  setPlot(state, 9, 'starberry', 0.05, 0.7);
  setPlot(state, 10, 'dewmint', 0.45, 0.9);
  setPlot(state, 16, 'embercarrot', 0.18, 0.85);
  setPlot(state, 17, 'sunpetal', 0.02, 0.6);
  state.seeds = { dewmint: 5, sunpetal: 4, embercarrot: 3, starberry: 2, moonmelon: 0, glowpumpkin: 0 };
  state.harvest = { dewmint: 2 };
  state.order = { crop: 'sunpetal', qty: 3, bonus: 12, delivered: false };
}

/** A rainy Summer afternoon: rain waters the beds, melons ripening. */
function sceneRain(state) {
  state.day = 11; // Summer, day 4
  state.weather = 'rainy';
  state.coins = 96;
  state.totalEarned = 130;
  state.totalHarvested = 18;
  state.selectedTool = 'basket';
  state.selectedSeed = 'starberry';
  for (let i = 0; i < 24; i++) state.plots[i] = emptyPlot();
  const layout = [
    [0, 'moonmelon', 0.95], [1, 'moonmelon', 0.7], [2, 'starberry', 1], [3, 'starberry', 0.8],
    [4, 'sunpetal', 1], [5, 'sunpetal', 0.55], [6, 'embercarrot', 0.9], [7, 'dewmint', 1],
    [8, 'starberry', 0.4], [9, 'moonmelon', 0.5], [10, 'sunpetal', 0.35], [11, 'embercarrot', 0.6],
    [16, 'moonmelon', 1], [17, 'starberry', 0.9], [18, 'dewmint', 0.65], [19, 'sunpetal', 0.75],
  ];
  for (const [index, cropId, growth] of layout) setPlot(state, index, cropId, growth, 1);
  state.seeds = { dewmint: 4, sunpetal: 3, embercarrot: 2, starberry: 5, moonmelon: 2, glowpumpkin: 1 };
  state.harvest = { starberry: 4, sunpetal: 3, dewmint: 2 };
  state.order = { crop: 'starberry', qty: 4, bonus: 15, delivered: false };
}

/** Golden Autumn: glowpumpkins ripe, the basket full, harvest time. */
function sceneAutumn(state) {
  state.day = 18; // Autumn, day 4
  state.weather = 'sunny';
  state.coins = 231;
  state.totalEarned = 386;
  state.totalHarvested = 54;
  state.selectedTool = 'basket';
  state.selectedSeed = 'glowpumpkin';
  for (let i = 0; i < 24; i++) state.plots[i] = emptyPlot();
  const layout = [
    [0, 'glowpumpkin', 1], [1, 'glowpumpkin', 0.9], [2, 'glowpumpkin', 1], [3, 'moonmelon', 1],
    [4, 'embercarrot', 1], [5, 'embercarrot', 0.75], [6, 'starberry', 1], [7, 'sunpetal', 0.8],
    [8, 'glowpumpkin', 0.65], [9, 'moonmelon', 0.85], [10, 'embercarrot', 1], [11, 'dewmint', 1],
    [16, 'glowpumpkin', 1], [17, 'glowpumpkin', 0.55], [18, 'embercarrot', 0.9], [19, 'starberry', 0.7],
    [20, 'moonmelon', 0.6], [21, 'sunpetal', 1],
  ];
  for (const [index, cropId, growth] of layout) setPlot(state, index, cropId, growth, 0.7);
  state.seeds = { dewmint: 3, sunpetal: 2, embercarrot: 5, starberry: 2, moonmelon: 1, glowpumpkin: 4 };
  state.harvest = { glowpumpkin: 5, embercarrot: 6, moonmelon: 3, starberry: 4, sunpetal: 2, dewmint: 3 };
  state.order = { crop: 'glowpumpkin', qty: 3, bonus: 21, delivered: false };
}

export const SCENES = { cover: sceneCover, spring: sceneSpring, rain: sceneRain, autumn: sceneAutumn };

/** Apply a named scene to a fresh state. Returns false for an unknown name. */
export function applyScene(state, name) {
  const fn = SCENES[name];
  if (!fn) return false;
  fn(state);
  return true;
}

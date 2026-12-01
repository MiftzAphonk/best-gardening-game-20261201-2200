// Game state for Verdant Hollow: seasons, days, weather, coins and the garden.
// One state object owns everything the HUD and the canvas read.
import { CROPS, CROP_IDS, SEASONS, WEATHER } from './crops.js';

export const DAYS_PER_SEASON = 7;
export const PLOTS_PER_BED = 8;
export const BED_COUNT = 3;
export const PLOT_COUNT = PLOTS_PER_BED * BED_COUNT;
export const STARTING_COINS = 40;
export const SAVE_KEY = 'verdant-hollow-save-v1';

/** A fresh garden: a few starter seeds, empty beds, Spring day 1. */
export function newGameState() {
  return {
    coins: STARTING_COINS,
    day: 1, // absolute day, 1-based
    weather: 'sunny',
    seeds: { dewmint: 3, sunpetal: 3, embercarrot: 2, starberry: 0, moonmelon: 0, glowpumpkin: 0 },
    harvest: {},
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    selectedSeed: 'sunpetal',
    selectedTool: 'trowel', // 'trowel' | 'can' | 'basket'
    order: makeOrder(1),
    prices: makePrices(1),
    totalEarned: 0,
    totalHarvested: 0,
    yearComplete: false,
    yearCelebrated: false,
    soundOn: true,
    log: [],
  };
}

export function emptyPlot() {
  return { crop: null, growth: 0, water: 0, justWatered: 0 };
}

/** Season of an absolute day: 7 days per season, cycling Spring, Summer, Autumn, Winter. */
export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

/** Day number inside the current season, 1..7. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** Which year the garden is in (year 1 = days 1..28). */
export function yearOf(day) {
  return Math.floor((day - 1) / (DAYS_PER_SEASON * SEASONS.length)) + 1;
}

/** Small deterministic hash so prices and weather feel stable per day. */
export function hashDay(day, salt) {
  let h = (day * 2654435761 + salt * 40503) >>> 0;
  h ^= h >>> 15; h = (h * 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967295;
}

/** Today's sell prices: base value with a daily wobble of 0.9..1.2. */
export function makePrices(day) {
  const prices = {};
  for (const id of CROP_IDS) {
    const wobble = 0.9 + hashDay(day, id.length * 7 + 3) * 0.3;
    prices[id] = Math.max(1, Math.round(CROPS[id].baseValue * wobble));
  }
  return prices;
}

/** Today's market order: a crop, a quantity and a coin bonus for delivering it. */
export function makeOrder(day) {
  const pick = CROP_IDS[Math.floor(hashDay(day, 99) * CROP_IDS.length)];
  const qty = 2 + Math.floor(hashDay(day, 55) * 3); // 2..4
  const bonus = 8 + Math.floor(hashDay(day, 77) * 14); // 8..21
  return { crop: pick, qty, bonus, delivered: false };
}

/** Roll tomorrow's weather. Rain is a gift: it waters every bed for free. */
export function rollWeather(day) {
  const r = hashDay(day, 1234);
  if (r < 0.18) return 'rainy';
  if (r < 0.28) return 'heatwave';
  if (r < 0.55) return 'cloudy';
  return 'sunny';
}

/**
 * End the day: crops in watered soil grow, soil dries out, rain waters
 * everything, the calendar turns and a new order and prices arrive.
 * Returns a short summary of what happened, for the status bar.
 */
export function endDay(state) {
  const season = seasonOf(state.day);
  const grown = [];
  const withered = [];
  for (const plot of state.plots) {
    if (!plot.crop) continue;
    const crop = CROPS[plot.crop];
    if (plot.water > 0.25) {
      // A watered plant grows one day's worth; a favoured season adds half a day.
      let step = 1 / crop.days;
      if (crop.favoured.includes(season.id)) step *= 1.5;
      const before = plot.growth;
      plot.growth = Math.min(1, plot.growth + step);
      if (plot.growth >= 1 && before < 1) grown.push(crop.name);
    } else if (plot.growth > 0 && plot.growth < 1) {
      withered.push(crop.name);
    }
    // Soil dries; a heatwave dries it twice as fast.
    plot.water = Math.max(0, plot.water - (state.weather === 'heatwave' ? 1 : 0.5));
    plot.justWatered = 0;
  }
  state.day += 1;
  state.weather = rollWeather(state.day);
  if (state.weather === 'rainy') {
    for (const plot of state.plots) plot.water = 1;
  }
  state.prices = makePrices(state.day);
  state.order = makeOrder(state.day);
  const newSeason = seasonOf(state.day);
  if (newSeason.id !== season.id) {
    state.log.push(`A new season begins: ${newSeason.name}!`);
  }
  if (state.day > DAYS_PER_SEASON * SEASONS.length && !state.yearCelebrated) {
    state.yearComplete = true;
    state.yearCelebrated = true;
  }
  const bits = [];
  if (grown.length > 0) bits.push(`${[...new Set(grown)].join(', ')} ripened`);
  if (state.weather === 'rainy') bits.push('rain watered every bed');
  if (state.weather === 'heatwave') bits.push('heatwave dried the soil');
  if (newSeason.id !== season.id) bits.push(`welcome to ${newSeason.name}`);
  return bits.length > 0 ? bits.join(' · ') : 'A quiet night in the garden.';
}

/** Season goal: the coin target for the current season, from the harvest so far. */
export function seasonGoal(state) {
  const season = seasonOf(state.day);
  const targets = { spring: 120, summer: 260, autumn: 420, winter: 520 };
  return { season: season.name, target: targets[season.id], earned: state.totalEarned };
}

/** Save to localStorage; failures (private mode, quota) are ignored silently. */
export function saveGame(state) {
  try {
    const { soundOn, ...rest } = state;
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...rest, soundOn }));
  } catch { /* storage unavailable: the game still plays */ }
}

/** Load a saved garden, or null when there is none or it is corrupt. */
export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.plots) || parsed.plots.length !== PLOT_COUNT) return null;
    return { ...newGameState(), ...parsed };
  } catch {
    return null;
  }
}

export { WEATHER };

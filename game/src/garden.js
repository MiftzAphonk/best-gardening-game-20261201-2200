// Plot actions for Verdant Hollow: plant, water, harvest and uproot.
// Each function answers with { ok, message } so the status bar can say what happened.
import { CROPS, STAGE_NAMES, canPlantInSeason, isFavoured } from './crops.js';
import { seasonOf, emptyPlot } from './state.js';

/** Growth stage of a plot: 0 seed, 1 sprout, 2 growing, 3 blooming, 4 ready. */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  return Math.min(3, Math.floor(plot.growth * 4));
}

export function plotStageName(plot) {
  const stage = plotStage(plot);
  return stage < 0 ? 'Empty bed' : STAGE_NAMES[stage];
}

/** A plot is ready to pick when its crop has fully grown. */
export function plotReady(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

/** Plant the selected seed in an empty plot. Costs one seed from the pouch. */
export function plantSeed(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, message: 'No bed there.' };
  if (plot.crop) return { ok: false, message: 'That bed is already planted.' };
  const crop = CROPS[state.selectedSeed];
  if (!crop) return { ok: false, message: 'Pick a seed packet first.' };
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    return { ok: false, message: `No ${crop.name} seeds left — buy more from the pouch.` };
  }
  const season = seasonOf(state.day);
  if (!canPlantInSeason(crop, season.id)) {
    return { ok: false, message: `${crop.name} will not sprout in ${season.name} — it is too cold.` };
  }
  state.seeds[crop.id] -= 1;
  state.plots[index] = { crop: crop.id, growth: 0, water: 0.35, justWatered: 0 };
  const favoured = isFavoured(crop, season.id);
  return {
    ok: true,
    message: favoured
      ? `Planted ${crop.name} — ${season.name} suits it, it will grow fast!`
      : `Planted ${crop.name}. Water it so it grows overnight.`,
    sound: 'plant',
  };
}

/** Water a planted plot: soil soaks up to full, and the can splashes. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, message: 'No bed there.' };
  if (!plot.crop) return { ok: false, message: 'Nothing planted there to water.' };
  if (plot.water >= 0.99) return { ok: false, message: 'That soil is already soaked.' };
  plot.water = 1;
  plot.justWatered = 1;
  return { ok: true, message: `Watered the ${CROPS[plot.crop].name}. It will grow tonight.`, sound: 'water' };
}

/** Harvest a ripe crop into the basket. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return { ok: false, message: 'No bed there.' };
  if (!plot.crop) return { ok: false, message: 'Nothing planted there.' };
  if (!plotReady(plot)) {
    return { ok: false, message: `${CROPS[plot.crop].name} is ${plotStageName(plot).toLowerCase()} — not ripe yet.` };
  }
  const crop = CROPS[plot.crop];
  const season = seasonOf(state.day);
  // A favoured season gives a bonus fruit.
  const yieldCount = isFavoured(crop, season.id) ? 2 : 1;
  state.harvest[crop.id] = (state.harvest[crop.id] ?? 0) + yieldCount;
  state.totalHarvested += yieldCount;
  state.plots[index] = emptyPlot();
  return {
    ok: true,
    message: yieldCount > 1
      ? `Harvested ${crop.name} ×${yieldCount} — the season smiled on it!`
      : `Harvested ${crop.name}. Into the basket it goes.`,
    sound: 'harvest',
  };
}

/** Uproot whatever grows in a plot, freeing the bed. */
export function uprootPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop) return { ok: false, message: 'Nothing to uproot there.' };
  const name = CROPS[plot.crop].name;
  state.plots[index] = emptyPlot();
  return { ok: true, message: `Uprooted the ${name}. The bed is free again.`, sound: 'uproot' };
}

/** Pick every ripe crop in the garden at once. Returns how many were picked. */
export function harvestAll(state) {
  let count = 0;
  for (let i = 0; i < state.plots.length; i++) {
    if (plotReady(state.plots[i])) {
      harvestPlot(state, i);
      count += 1;
    }
  }
  return count;
}

/** Water every planted plot (used by the rain and by the "water all" helper). */
export function waterAll(state) {
  let count = 0;
  for (const plot of state.plots) {
    if (plot.crop && plot.water < 0.99) { plot.water = 1; count += 1; }
  }
  return count;
}

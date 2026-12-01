// Verdant Hollow — boot, HUD and the game loop. Wires the panels, the canvas
// and the keyboard together, and keeps the DOM in step with the game state.
import { CROPS, CROP_IDS, SEASONS, WEATHER, canPlantInSeason, isFavoured } from './crops.js';
import { newGameState, loadGame, saveGame, seasonOf, dayInSeason, yearOf, endDay, seasonGoal, DAYS_PER_SEASON } from './state.js';
import { plantSeed, waterPlot, harvestPlot, uprootPlot, harvestAll, plotStageName, plotReady } from './garden.js';
import { buySeeds, sellCrop, sellAll, deliverOrder, basketCount, basketValue } from './market.js';
import { drawGarden, plotRect, burstWater, burstSparkle, floatText } from './render.js';
import { bindInput } from './input.js';
import { playSound } from './audio.js';
import { applyScene } from './scenes.js';

const $ = (id) => document.getElementById(id);
const statusEl = $('game-status');
window.addEventListener('error', (event) => {
  statusEl.textContent = `error: ${event.message}`;
});

/* ---------------- state ---------------- */
const params = new URLSearchParams(location.search);
const sceneName = params.get('scene');
let state;
let sceneMode = false;
if (sceneName) {
  state = newGameState();
  sceneMode = applyScene(state, sceneName);
  if (!sceneMode) state = loadGame() ?? newGameState();
} else {
  state = loadGame() ?? newGameState();
}

const canvas = $('garden');
const ctx = canvas.getContext('2d');
const TOOL_NAMES = { trowel: 'Trowel', can: 'Watering Can', basket: 'Harvest Basket' };
const TOOL_ICONS = { trowel: '🌱', can: '💧', basket: '🧺' };

/* ---------------- status line ---------------- */
let statusTimer = 0;
function say(message, sticky = false) {
  $('status-hint').textContent = message;
  window.clearTimeout(statusTimer);
  if (!sticky) {
    statusTimer = window.setTimeout(() => {
      $('status-hint').textContent = defaultHint();
    }, 6000);
  }
}
function defaultHint() {
  if (state.selectedTool === 'can') return 'Click a bed to water it — wet soil grows crops overnight.';
  if (state.selectedTool === 'basket') return 'Click a glowing READY crop to pick it into your basket.';
  const crop = CROPS[state.selectedSeed];
  return `Click an empty bed to plant ${crop ? crop.name : 'seeds'}. Water it so it grows.`;
}
function persist() {
  if (!sceneMode) saveGame(state);
}
function react(result) {
  if (!result) return;
  say(result.message, !result.ok);
  if (result.ok && result.sound) playSound(result.sound, state.soundOn);
  if (!result.ok) playSound('error', state.soundOn);
  renderHUD();
  persist();
}

/* ---------------- actions ---------------- */
const actions = {
  applyTool(index, point) {
    const rect = plotRect(index);
    let result;
    if (state.selectedTool === 'trowel') {
      result = plantSeed(state, index);
      if (result.ok) burstSparkle(rect.cx, rect.cy);
    } else if (state.selectedTool === 'can') {
      result = waterPlot(state, index);
      if (result.ok) burstWater(rect.cx, rect.y + rect.h - 20);
    } else {
      result = harvestPlot(state, index);
      if (result.ok) {
        burstSparkle(rect.cx, rect.cy);
        floatText(rect.cx, rect.cy - 10, '+1 🧺', '#3a5f2c');
      }
    }
    react(result);
  },
  uproot(index) { react(uprootPlot(state, index)); },
  selectTool(tool) {
    state.selectedTool = tool;
    say(`${TOOL_NAMES[tool]} in hand. ${defaultHint()}`, true);
    $('status-tool').textContent = `${TOOL_NAMES[tool]} in hand`;
    renderHUD();
    persist();
  },
  selectSeed(seedId) {
    state.selectedSeed = seedId;
    if (state.selectedTool !== 'trowel') actions.selectTool('trowel');
    say(`Picked ${CROPS[seedId].name} seeds. Click an empty bed to plant.`, true);
    renderHUD();
    persist();
  },
  endDay() {
    const summary = endDay(state);
    playSound('day', state.soundOn);
    say(`Day ${state.day - 1} ends — ${summary}`, true);
    renderHUD();
    persist();
    if (state.yearComplete) showYearModal();
  },
  harvestAll() {
    const count = harvestAll(state);
    if (count === 0) {
      say('Nothing is ripe yet — look for the glowing READY beds.', true);
      playSound('error', state.soundOn);
    } else {
      say(`Picked ${count} ripe crop${count > 1 ? 's' : ''} into the basket.`, true);
      playSound('harvest', state.soundOn);
    }
    renderHUD();
    persist();
  },
};

/* ---------------- HUD ---------------- */
function renderCalendar() {
  const season = seasonOf(state.day);
  $('cal-season-icon').textContent = season.icon;
  $('cal-season').textContent = `${season.name} · Year ${yearOf(state.day)}`;
  $('cal-day-label').textContent = `Day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON}`;
  const weather = WEATHER[state.weather];
  $('cal-weather').textContent = `${weather.icon} ${weather.label}`;
  const days = $('cal-days');
  days.innerHTML = '';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const dot = document.createElement('span');
    dot.className = 'cal-day' + (d < dayInSeason(state.day) ? ' done' : d === dayInSeason(state.day) ? ' today' : '');
    dot.textContent = d;
    days.appendChild(dot);
  }
}

function renderSeeds() {
  const list = $('seed-list');
  list.innerHTML = '';
  const season = seasonOf(state.day);
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'seed-row' + (state.selectedSeed === id ? ' selected' : '');
    const swatch = document.createElement('span');
    swatch.className = 'seed-swatch';
    swatch.style.background = `linear-gradient(135deg, ${crop.fruit}, ${crop.leaf})`;
    const info = document.createElement('div');
    info.className = 'seed-info';
    const nameLine = document.createElement('div');
    nameLine.className = 'seed-name-line';
    const name = document.createElement('span');
    name.className = 'seed-name';
    name.textContent = crop.name;
    const count = document.createElement('span');
    count.className = 'seed-count';
    count.textContent = `×${state.seeds[id] ?? 0}`;
    nameLine.append(name, count);
    const meta = document.createElement('div');
    meta.className = 'seed-meta';
    const bits = [crop.blurb, `${crop.baseValue}c`];
    if (isFavoured(crop, season.id)) bits.push('★ fav');
    if (!canPlantInSeason(crop, season.id)) bits.push('✖ too cold');
    meta.textContent = bits.join(' · ');
    info.append(nameLine, meta);
    const buy = document.createElement('button');
    buy.className = 'seed-buy';
    buy.textContent = `+3 · ${crop.seedCost * 3}c`;
    buy.disabled = state.coins < crop.seedCost * 3;
    buy.title = `Buy 3 ${crop.name} seeds for ${crop.seedCost * 3} coins`;
    buy.addEventListener('click', (event) => {
      event.stopPropagation();
      react(buySeeds(state, id, 3));
    });
    row.append(swatch, info, buy);
    row.addEventListener('click', () => actions.selectSeed(id));
    list.appendChild(row);
  }
}

function renderTools() {
  const list = $('tool-list');
  list.innerHTML = '';
  const keys = { trowel: 'Q', can: 'W', basket: 'E' };
  const blurbs = {
    trowel: 'Plant seeds in empty beds',
    can: 'Water beds so crops grow',
    basket: 'Pick ripe crops',
  };
  for (const tool of ['trowel', 'can', 'basket']) {
    const row = document.createElement('div');
    row.className = 'tool-row' + (state.selectedTool === tool ? ' selected' : '');
    const icon = document.createElement('span');
    icon.className = 'tool-icon';
    icon.textContent = TOOL_ICONS[tool];
    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'tool-name';
    name.textContent = TOOL_NAMES[tool];
    const key = document.createElement('div');
    key.className = 'tool-key';
    key.textContent = `${keys[tool]} · ${blurbs[tool]}`;
    info.append(name, key);
    row.append(icon, info);
    row.addEventListener('click', () => actions.selectTool(tool));
    list.appendChild(row);
  }
}

function renderBasket() {
  const list = $('basket-list');
  list.innerHTML = '';
  let any = false;
  for (const id of CROP_IDS) {
    const have = state.harvest[id] ?? 0;
    if (have <= 0) continue;
    any = true;
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'basket-row';
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = crop.fruit;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = crop.name;
    const count = document.createElement('span');
    count.className = 'count';
    count.textContent = `×${have}`;
    const sell = document.createElement('button');
    sell.className = 'sell-one';
    sell.textContent = `Sell ${have * (state.prices[id] ?? crop.baseValue)}c`;
    sell.addEventListener('click', () => react(sellCrop(state, id, have)));
    row.append(dot, name, count, sell);
    list.appendChild(row);
  }
  if (!any) {
    const note = document.createElement('p');
    note.className = 'empty-note';
    note.textContent = 'Nothing harvested yet — pick a glowing READY crop.';
    list.appendChild(note);
  }
  $('btn-sell-all').disabled = basketCount(state) === 0;
  $('btn-sell-all').textContent = basketCount(state) > 0
    ? `Sell all harvest (${basketValue(state)} coins)`
    : 'Sell all harvest';
}

function renderMarket() {
  const list = $('market-list');
  list.innerHTML = '';
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const price = state.prices[id] ?? crop.baseValue;
    const row = document.createElement('div');
    row.className = 'market-row';
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = crop.fruit;
    const name = document.createElement('span');
    name.className = 'name';
    name.textContent = crop.name;
    const value = document.createElement('span');
    value.className = 'market-price';
    const arrow = price > crop.baseValue ? ' ▲' : price < crop.baseValue ? ' ▼' : '';
    const dir = price > crop.baseValue ? 'up' : price < crop.baseValue ? 'down' : '';
    value.innerHTML = `${price}c<span class="${dir}">${arrow}</span>`;
    row.append(dot, name, value);
    list.appendChild(row);
  }
}

function renderOrder() {
  const box = $('order-box');
  const order = state.order;
  const crop = CROPS[order.crop];
  const have = state.harvest[order.crop] ?? 0;
  box.classList.toggle('done', order.delivered);
  box.innerHTML = '';
  if (order.delivered) {
    box.textContent = `✓ Delivered ${order.qty} × ${crop.name} today — bonus ${order.bonus} coins banked. A new order comes tomorrow.`;
    return;
  }
  const line = document.createElement('div');
  line.innerHTML = `The market wants <b>${order.qty} × ${crop.name}</b> today.`;
  const progress = document.createElement('div');
  progress.className = 'order-progress';
  progress.textContent = `In your basket: ${have}/${order.qty}`;
  const reward = document.createElement('div');
  reward.className = 'order-reward';
  reward.textContent = `Reward: ${order.qty * (state.prices[order.crop] ?? crop.baseValue) + order.bonus} coins (incl. ${order.bonus} bonus)`;
  const btn = document.createElement('button');
  btn.className = 'btn primary wide';
  btn.textContent = 'Deliver order';
  btn.disabled = have < order.qty;
  btn.addEventListener('click', () => react(deliverOrder(state)));
  box.append(line, progress, reward, btn);
}

function renderGoal() {
  const goal = seasonGoal(state);
  $('goal-box').textContent = goal.earned >= goal.target
    ? `${goal.season} goal reached: ${goal.earned}/${goal.target} coins — the garden thrives!`
    : `${goal.season} goal: ${goal.earned}/${goal.target} coins earned — keep planting and selling!`;
}

function renderHUD() {
  $('coins').textContent = state.coins;
  $('status-tool').textContent = `${TOOL_NAMES[state.selectedTool]} in hand`;
  $('status-stats').textContent = `Harvested ${state.totalHarvested} · Earned ${state.totalEarned} coins`;
  $('btn-sound').textContent = state.soundOn ? '🔊' : '🔇';
  renderCalendar();
  renderSeeds();
  renderTools();
  renderBasket();
  renderMarket();
  renderOrder();
  renderGoal();
}

/* ---------------- modal ---------------- */
function showModal(title, body, primaryLabel, onPrimary, secondaryLabel, onSecondary) {
  $('modal-title').textContent = title;
  $('modal-body').textContent = body;
  const primary = $('modal-primary');
  primary.textContent = primaryLabel;
  primary.onclick = () => { $('modal').hidden = true; onPrimary?.(); };
  const secondary = $('modal-secondary');
  secondary.textContent = secondaryLabel;
  secondary.onclick = () => { $('modal').hidden = true; onSecondary?.(); };
  $('modal').hidden = false;
}

function showYearModal() {
  showModal(
    '🌻 A year in the garden!',
    `You tended Verdant Hollow for a full year — ${state.totalHarvested} crops harvested and ${state.totalEarned} coins earned. The seasons turn again: keep gardening, or start a fresh year.`,
    'Keep gardening', null,
    'Start a new year', () => {
      state = newGameState();
      renderHUD();
      persist();
      say('A fresh year begins. Plant something wonderful!', true);
    },
  );
  state.yearComplete = false;
}

/* ---------------- buttons ---------------- */
$('btn-end-day').addEventListener('click', () => actions.endDay());
$('btn-sell-all').addEventListener('click', () => react(sellAll(state)));
$('btn-sound').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  renderHUD();
  persist();
});
$('btn-new').addEventListener('click', () => {
  showModal(
    'Start a new garden?',
    'Your current garden, coins and harvest will be cleared. This cannot be undone.',
    'Start over', () => {
      state = newGameState();
      renderHUD();
      persist();
      say('A fresh garden awaits. Plant something wonderful!', true);
    },
    'Keep playing', null,
  );
});

// Pick-all-ripe button, added beside the sell button.
const harvestAllBtn = document.createElement('button');
harvestAllBtn.className = 'btn wide';
harvestAllBtn.id = 'btn-harvest-all';
harvestAllBtn.textContent = 'Pick all ripe crops (H)';
harvestAllBtn.addEventListener('click', () => actions.harvestAll());
$('btn-sell-all').before(harvestAllBtn);

/* ---------------- boot ---------------- */
const ui = bindInput(canvas, actions);
renderHUD();
say(defaultHint(), true);

// Keep the garden alive: redraw every frame so growth, weather and the
// gardener's idle sway stay in motion.
function frame(time) {
  ui.time = time;
  drawGarden(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
statusEl.textContent = 'ready';

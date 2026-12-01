// Market for Verdant Hollow: buying seeds, selling the harvest, market orders.
import { CROPS, CROP_IDS } from './crops.js';

/** Buy seeds: `qty` packets of one crop, paying seedCost each. */
export function buySeeds(state, cropId, qty) {
  const crop = CROPS[cropId];
  if (!crop) return { ok: false, message: 'Unknown seed.' };
  const cost = crop.seedCost * qty;
  if (state.coins < cost) {
    return { ok: false, message: `Not enough coins — ${qty} × ${crop.name} costs ${cost}.` };
  }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + qty;
  state.selectedSeed = cropId;
  return { ok: true, message: `Bought ${qty} × ${crop.name} seeds for ${cost} coins.`, sound: 'coin' };
}

/** Sell some of one harvested crop at today's price. */
export function sellCrop(state, cropId, qty) {
  const have = state.harvest[cropId] ?? 0;
  if (have <= 0) return { ok: false, message: `No ${CROPS[cropId].name} in the basket to sell.` };
  const sellQty = Math.min(qty, have);
  const gain = sellQty * (state.prices[cropId] ?? CROPS[cropId].baseValue);
  state.harvest[cropId] = have - sellQty;
  state.coins += gain;
  state.totalEarned += gain;
  return { ok: true, message: `Sold ${sellQty} × ${CROPS[cropId].name} for ${gain} coins.`, sound: 'coin' };
}

/** Sell the whole basket at today's prices. Returns the coins gained. */
export function sellAll(state) {
  let gain = 0;
  let count = 0;
  for (const id of CROP_IDS) {
    const have = state.harvest[id] ?? 0;
    if (have > 0) {
      gain += have * (state.prices[id] ?? CROPS[id].baseValue);
      count += have;
      state.harvest[id] = 0;
    }
  }
  if (count === 0) return { ok: false, message: 'The basket is empty — harvest something first.' };
  state.coins += gain;
  state.totalEarned += gain;
  return { ok: true, message: `Sold the whole basket (${count} crops) for ${gain} coins!`, sound: 'coin' };
}

/** Deliver today's market order when the basket holds enough of the crop. */
export function deliverOrder(state) {
  const order = state.order;
  if (order.delivered) return { ok: false, message: 'Today’s order is already delivered.' };
  const have = state.harvest[order.crop] ?? 0;
  if (have < order.qty) {
    return { ok: false, message: `The order needs ${order.qty} × ${CROPS[order.crop].name} — you have ${have}.` };
  }
  const price = state.prices[order.crop] ?? CROPS[order.crop].baseValue;
  const gain = order.qty * price + order.bonus;
  state.harvest[order.crop] = have - order.qty;
  state.coins += gain;
  state.totalEarned += gain;
  order.delivered = true;
  return {
    ok: true,
    message: `Order delivered! ${order.qty} × ${CROPS[order.crop].name} sold for ${gain} coins (incl. ${order.bonus} bonus).`,
    sound: 'coin',
  };
}

/** How many crops sit in the basket in total. */
export function basketCount(state) {
  return Object.values(state.harvest).reduce((sum, n) => sum + n, 0);
}

/** Value of the whole basket at today's prices. */
export function basketValue(state) {
  let total = 0;
  for (const id of CROP_IDS) {
    total += (state.harvest[id] ?? 0) * (state.prices[id] ?? CROPS[id].baseValue);
  }
  return total;
}

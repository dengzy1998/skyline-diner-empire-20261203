// customers.js — the crowd: spawning, queuing, sitting, ordering, paying.
// One job: move little people through the food court and turn them into revenue.
// A customer: {x,y,tx,ty,state:'walk'|'queue'|'seat'|'eat'|'leave',slot,wait,cook,paid,patience,skin}
// Coins: {x,y,vx,vy,amount,venue} — gold dots that fly to the till on payment.

import { VENUES, mulberry32 } from './data-venues.js';
import { SLOT_COLS, venueCapacity, venueCookSecs, venuePrice, pushToast } from './state.js';
import { demandMultiplier, expectedGuests, priceFactor } from './economy.js';

const SKINS = ['#f2c14e', '#e07a5f', '#81b29a', '#6d9dc5', '#b5838d', '#f4a261'];
const HATS = ['🧢', '🎩', '👒', '⛑️', '🎀', '🧣'];

let spawnDebt = 0;

export function slotCenter(slot, floor) {
  const col = slot % SLOT_COLS;
  const row = Math.floor(slot / SLOT_COLS);
  return {
    x: floor.x + col * floor.slotW + floor.slotW / 2,
    y: floor.y + row * floor.slotH + floor.slotH / 2,
  };
}

// How many customers are currently inside the building (queued + seated).
export function crowdSize(state) { return state.customers.length; }

// Spawn pressure for this tick: expected guests spread over the day.
export function tickCustomers(state, dt, floor, rng) {
  if (!state.started || state.over) return;
  const dayFrac = state.dayTime / 150; // GOALS.dayLengthSecs
  // Lunch (0.35-0.55) and dinner (0.7-0.9) rushes.
  const rush = (dayFrac > 0.32 && dayFrac < 0.58) ? 1.8 : (dayFrac > 0.68 && dayFrac < 0.92) ? 1.6 : 0.7;
  const rate = (expectedGuests(state) / 150) * rush;
  spawnDebt += rate * dt;
  const openSlots = state.slots.filter(Boolean).length;
  while (spawnDebt >= 1 && openSlots > 0) {
    spawnDebt -= 1;
    spawnCustomer(state, floor, rng);
  }
  // Move every customer one step toward their target.
  for (const c of state.customers) stepCustomer(state, c, dt, floor, rng);
  state.customers = state.customers.filter((c) => c.state !== 'gone');
  // Coins fly to the till and vanish.
  for (const coin of state.coins) {
    coin.t += dt * 2.2;
    coin.x += (coin.tx - coin.x) * dt * 3;
    coin.y += (coin.ty - coin.y) * dt * 3;
  }
  state.coins = state.coins.filter((c) => c.t < 1.2);
}

function pickVenue(state, rng) {
  const open = state.slots.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  if (!open.length) return -1;
  // Weighted by price appeal: cheap venues draw more, pricey draw fewer.
  const weights = open.map((i) => {
    const s = state.slots[i];
    const pf = priceFactor(s.venue, state.prices[s.venue]);
    const stockOk = state.stock[VENUES[s.venue].ingredient] > 0 ? 1 : 0.05;
    return Math.max(0.05, pf) * stockOk;
  });
  let total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let k = 0; k < open.length; k++) {
    roll -= weights[k];
    if (roll <= 0) return open[k];
  }
  return open[open.length - 1];
}

export function spawnCustomer(state, floor, rng) {
  const slot = pickVenue(state, rng);
  if (slot < 0) return;
  const c = slotCenter(slot, floor);
  const skin = SKINS[Math.floor(rng() * SKINS.length)];
  const hat = HATS[Math.floor(rng() * HATS.length)];
  state.customers.push({
    x: floor.x + rng() * floor.w, y: floor.y + floor.h + 24,
    tx: c.x + (rng() - 0.5) * 44, ty: c.y + (rng() - 0.5) * 26,
    state: 'walk', slot, wait: 0, cook: 0, paid: false,
    patience: 26 + rng() * 18, skin, hat, bob: rng() * 6.28, speed: 42 + rng() * 26,
  });
}

function stepCustomer(state, c, dt, floor, rng) {
  c.bob += dt * 6;
  const dx = c.tx - c.x, dy = c.ty - c.y;
  const dist = Math.hypot(dx, dy);
  if (c.state === 'walk' || c.state === 'leave') {
    if (dist > 4) {
      c.x += (dx / dist) * c.speed * dt;
      c.y += (dy / dist) * c.speed * dt;
    } else if (c.state === 'walk') {
      joinQueue(state, c);
    } else {
      c.state = 'gone';
    }
    return;
  }
  if (c.state === 'queue') {
    c.wait += dt;
    const s = state.slots[c.slot];
    if (!s) { leaveAngry(state, c, 'closed'); return; }
    const seated = state.customers.filter((o) => o.slot === c.slot && o.state === 'eat').length;
    const cap = venueCapacity(state, c.slot);
    if (seated < cap && state.stock[VENUES[s.venue].ingredient] > 0) {
      c.state = 'eat';
      c.cook = venueCookSecs(state, c.slot);
      c.wait = 0;
    } else if (c.wait > c.patience) {
      leaveAngry(state, c, 'waited too long');
    }
    return;
  }
  if (c.state === 'eat') {
    c.cook -= dt;
    if (c.cook <= 0) payAndLeave(state, c, floor);
  }
}

function joinQueue(state, c) {
  c.state = 'queue';
  c.wait = 0;
  // Stand in a visible line to the left of the venue.
  const center = slotCenter(c.slot, { x: 0, y: 0, slotW: 0, slotH: 0 });
  void center;
  const queued = state.customers.filter((o) => o.slot === c.slot && o.state === 'queue').length;
  c.tx = c.x - 8 - queued * 0; // keep position; queue is drawn by order, not position
  c.ty = c.y;
}

function leaveAngry(state, c, why) {
  state.reputation = Math.max(0, state.reputation - 0.4);
  c.state = 'leave';
  c.tx = c.x;
  c.ty = 900;
  if (why === 'waited too long') pushToast(state, 'A guest stormed out — queue too long!');
}

function payAndLeave(state, c, floor) {
  const s = state.slots[c.slot];
  if (!s) { c.state = 'gone'; return; }
  const def = VENUES[s.venue];
  const price = state.prices[s.venue];
  const tip = state.staff.server > 0 && Math.random() < 0.25 ? Math.round(price * 0.15) : 0;
  const deliveryBonus = s.upgrades.delivery > 0 ? Math.round(price * 0.1 * s.upgrades.delivery) : 0;
  const amount = price + tip + deliveryBonus;
  state.stock[def.ingredient] = Math.max(0, state.stock[def.ingredient] - 1);
  state.money += amount;
  state.totalRevenue += amount;
  state.today.revenue += amount;
  state.today.guests += 1;
  state.today.tips += tip;
  const dish = state.today.dishes[s.venue] ?? { sold: 0, revenue: 0 };
  dish.sold += 1; dish.revenue += amount;
  state.today.dishes[s.venue] = dish;
  s.servedToday += 1;
  s.earnedToday += amount;
  state.reputation = Math.min(100, state.reputation + 0.15);
  // Coins fly from the table to the till (top-right of the floor).
  for (let i = 0; i < 3; i++) {
    state.coins.push({
      x: c.x + (Math.random() - 0.5) * 20, y: c.y - 10,
      tx: floor.x + floor.w - 30, ty: floor.y + 14, t: 0, amount,
    });
  }
  c.state = 'leave';
  c.tx = c.x + (Math.random() - 0.5) * 60;
  c.ty = 900;
}

// Seeded demo crowd for screenshots: deterministic placement, no RNG drift.
export function seedDemoCrowd(state, floor) {
  const rng = mulberry32(20261203);
  state.customers = [];
  for (let i = 0; i < 16; i++) {
    const open = state.slots.map((s, k) => (s ? k : -1)).filter((k) => k >= 0);
    if (!open.length) break;
    const slot = open[i % open.length];
    const c = slotCenter(slot, floor);
    state.customers.push({
      x: c.x + (rng() - 0.5) * 90, y: c.y + (rng() - 0.5) * 50,
      tx: c.x, ty: c.y,
      state: i % 3 === 0 ? 'queue' : 'eat',
      slot, wait: 4 + rng() * 8, cook: 3 + rng() * 6, paid: false,
      patience: 30, skin: SKINS[i % SKINS.length], hat: HATS[i % HATS.length],
      bob: rng() * 6.28, speed: 50,
    });
  }
  for (let i = 0; i < 8; i++) {
    state.coins.push({
      x: floor.x + 200 + rng() * 300, y: floor.y + 150 + rng() * 120,
      tx: floor.x + floor.w - 30, ty: floor.y + 14, t: rng() * 0.8, amount: 14,
    });
  }
}

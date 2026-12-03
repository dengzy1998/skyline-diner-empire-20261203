// demo-autopilot.js — the demo driver and screenshot presets.
// One job: given ?demo=1, ?shot=cover|build|staff|mobile or the on-screen DEMO
// button, drive the game to a rich, reproducible state so screenshots are stable.
// It builds venues, hires staff, stocks up, seeds a crowd and pre-fills the ledger.

import { VENUES } from './data-venues.js';
import { blankDayBook } from './state.js';
import { closeDay } from './economy.js';
import { seedDemoCrowd } from './customers.js';
import { FLOOR } from './render-floor.js';

function buildRichEmpire(state) {
  // A believable mid-game empire: 5 venue types across 9 plots, upgrades on, staff hired.
  const plan = [
    [0, 'noodle', { seating: 1, kitchen: 1, decor: 1, delivery: 0 }],
    [1, 'bakery', { seating: 1, kitchen: 0, decor: 1, delivery: 1 }],
    [2, 'coffee', { seating: 2, kitchen: 1, decor: 0, delivery: 1 }],
    [6, 'noodle', { seating: 0, kitchen: 1, decor: 0, delivery: 0 }],
    [7, 'bakery', { seating: 1, kitchen: 1, decor: 1, delivery: 0 }],
    [8, 'dessert', { seating: 1, kitchen: 0, decor: 2, delivery: 0 }],
    [12, 'coffee', { seating: 0, kitchen: 0, decor: 1, delivery: 1 }],
    [13, 'steakhouse', { seating: 1, kitchen: 1, decor: 1, delivery: 0 }],
    [14, 'dessert', { seating: 0, kitchen: 0, decor: 1, delivery: 0 }],
  ];
  for (const [slot, venue, upgrades] of plan) {
    const price = { noodle: 15, bakery: 12, coffee: 10, steakhouse: 52, dessert: 20 }[venue];
    const served = 60 + ((slot * 37) % 140);
    state.slots[slot] = { venue, upgrades, busy: 0, servedToday: served, earnedToday: served * price };
  }
  state.staff = { chef: 4, server: 3, cleaner: 2 };
  state.morale = { chef: 82, server: 76, cleaner: 88 };
  for (const k of Object.keys(state.stock)) state.stock[k] = 60;
  state.prices = { noodle: 15, bakery: 12, coffee: 10, steakhouse: 52, dessert: 20 };
  state.money = 128450;
  state.totalProfit = 96420;
  state.totalRevenue = 412300;
  state.totalCosts = 315880;
  state.day = 12;
  state.dayTime = 62; // lunch rush
  state.reputation = 84;
  state.stars = 2;
  state.today = blankDayBook(12);
  state.today.revenue = 6840;
  state.today.costs = 2140;
  state.today.guests = 312;
  state.today.tips = 486;
  state.today.dishes = {
    noodle: { sold: 96, revenue: 1440 },
    bakery: { sold: 74, revenue: 888 },
    coffee: { sold: 118, revenue: 1180 },
    steakhouse: { sold: 22, revenue: 1144 },
    dessert: { sold: 41, revenue: 820 },
  };
  // Eleven closed days of believable books, best/worst dish included.
  const dishes = ['Skyline Beef Noodles', 'Butter Croissant', 'Skyline Flat White', 'Ember Ribeye', 'Cloudberry Cake'];
  state.ledger = [];
  for (let d = 11; d >= 1; d--) {
    const guests = 180 + d * 14;
    const revenue = 4200 + d * 380;
    const costs = 2400 + d * 120;
    state.ledger.push({
      day: d, guests, revenue, costs, profit: revenue - costs,
      bestDish: dishes[d % 5], worstDish: dishes[(d + 2) % 5],
    });
  }
  state.events = [
    'Fri Day 12 — Street Festival crowds expected tomorrow!',
    'Thu Day 11 — Ember Ribeye sold out by 20:00.',
    'Wed Day 10 — Hired a 4th chef; cook times down.',
    'Tue Day 9 — Rainy day: delivery scooters saved the evening.',
  ];
}

export function applyShotPreset(state, shot) {
  buildRichEmpire(state);
  state.started = true;
  if (shot === 'build') {
    state.panel = 'build';
    state.selectedSlot = 13; // steakhouse selected: upgrades visible
    state.buildChoice = 'dessert';
  } else if (shot === 'staff') {
    state.panel = 'staff';
  } else if (shot === 'finance') {
    state.panel = 'finance';
  } else if (shot === 'mobile') {
    state.panel = 'menu';
  } else {
    // Cover: busiest floor + build menu open, no plot selected, so all five
    // venue cards fit above the fold — with the title card on top, so the
    // cover shows the title screen over the live floor.
    state.panel = 'build';
    state.selectedSlot = -1;
    state.buildChoice = 'dessert';
    state.showTitleCard = true;
    state.started = false;
  }
  seedDemoCrowd(state, FLOOR);
}

// Live autopilot: when ?demo=1 runs without a shot preset, keep the empire
// healthy automatically — reorder empty stock, hire when queues grow — so a
// passive viewer always sees a busy, profitable floor.
export function autopilotTick(state) {
  for (const [key, qty] of Object.entries(state.stock)) {
    if (qty <= 3 && state.money > 500) {
      const ing = state.stock;
      void ing;
      // Reorder through the economy module's pricing (duplicated guard here
      // keeps this file dependency-light).
      const costs = { noodles: 120, flour: 90, beans: 160, beef: 320, cream: 140 };
      const packs = { noodles: 50, flour: 50, beans: 40, beef: 25, cream: 40 };
      state.money -= costs[key];
      state.today.costs += costs[key];
      state.totalCosts += costs[key];
      state.stock[key] += packs[key];
    }
  }
  const queued = state.customers.filter((c) => c.state === 'queue').length;
  if (queued > 12 && state.staff.server < 5 && state.money > 2000) state.staff.server += 1;
  void VENUES;
}

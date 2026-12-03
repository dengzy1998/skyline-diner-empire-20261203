// state.js — the single game state object and its helpers.
// One job: hold everything about a run (money, day, venues, staff, stock, ledger)
// and the small mutations every other module uses. No rendering here.

import { GOALS, VENUES, INGREDIENTS, STAFF_ROLES } from './data-venues.js';

export const SLOT_COLS = 6;
export const SLOT_ROWS = 3;
export const SLOT_COUNT = SLOT_COLS * SLOT_ROWS;

export function newGameState() {
  const stock = {};
  for (const key of Object.keys(INGREDIENTS)) stock[key] = 40;
  return {
    money: GOALS.startMoney,
    totalProfit: 0,
    totalRevenue: 0,
    totalCosts: 0,
    day: 1,
    dayTime: 0,            // seconds into the current day
    reputation: 62,        // 0..100; 0 = lose, 90+ earns stars
    stars: 0,
    speed: 1,              // 0 paused, 1, 2, 3
    started: false,
    over: false,
    win: false,
    // plot: 18 slots, each null or { venue, upgrades:{seating,kitchen,decor,delivery}, level }
    slots: Array.from({ length: SLOT_COUNT }, () => null),
    staff: { chef: 1, server: 1, cleaner: 0 },
    morale: { chef: 70, server: 70, cleaner: 70 },
    stock,
    prices: Object.fromEntries(Object.values(VENUES).map((v) => [v.id, v.price])),
    // live simulation, rebuilt by customers.js each tick
    customers: [],
    coins: [],
    // per-day books, closed at midnight by economy.js
    today: blankDayBook(1),
    ledger: [],            // closed days: {day, revenue, costs, profit, bestDish, worstDish, guests}
    dishStats: {},         // dish id -> {sold, revenue}
    events: [],            // today’s event log lines
    selectedSlot: -1,
    buildChoice: null,     // venue id armed for placement
    panel: 'build',
    toasts: [],
  };
}

export function blankDayBook(day) {
  return { day, revenue: 0, costs: 0, guests: 0, dishes: {}, tips: 0 };
}

export function venueAt(state, slot) { return state.slots[slot]; }

export function placeVenue(state, slot, venueId) {
  const def = VENUES[venueId];
  if (!def || state.slots[slot] || state.money < def.cost) return false;
  if (state.day < def.unlockDay) return false;
  state.money -= def.cost;
  state.today.costs += def.cost;
  state.totalCosts += def.cost;
  state.slots[slot] = {
    venue: venueId, upgrades: { seating: 0, kitchen: 0, decor: 0, delivery: 0 },
    busy: 0, servedToday: 0, earnedToday: 0,
  };
  pushEvent(state, `Built ${def.name} for $${def.cost.toLocaleString()}.`);
  return true;
}

export function demolishVenue(state, slot) {
  const s = state.slots[slot];
  if (!s) return false;
  state.money += Math.floor(VENUES[s.venue].cost * 0.4);
  state.slots[slot] = null;
  pushEvent(state, `Demolished ${VENUES[s.venue].name} (40% refund).`);
  return true;
}

export function venueCapacity(state, slot) {
  const s = state.slots[slot];
  if (!s) return 0;
  return VENUES[s.venue].capacity + s.upgrades.seating * 2;
}

export function venueCookSecs(state, slot) {
  const s = state.slots[slot];
  if (!s) return 1;
  const base = VENUES[s.venue].cookSecs;
  const kitchen = 1 - 0.3 * s.upgrades.kitchen;
  const chefs = 1 + 0.12 * Math.min(state.staff.chef, 6);
  return Math.max(1.5, (base * kitchen) / chefs);
}

export function venuePrice(state, slot) {
  const s = state.slots[slot];
  if (!s) return 0;
  return state.prices[s.venue];
}

export function dailyWages(state) {
  return state.staff.chef * STAFF_ROLES.chef.wage
    + state.staff.server * STAFF_ROLES.server.wage
    + state.staff.cleaner * STAFF_ROLES.cleaner.wage;
}

export function dailyUpkeep(state) {
  return state.slots.reduce((sum, s) => (s ? sum + VENUES[s.venue].upkeep : sum), 0);
}

export function pushEvent(state, text) {
  state.events.unshift(`${WEEKDAY_LABEL(state.day)} Day ${state.day} — ${text}`);
  if (state.events.length > 8) state.events.length = 8;
}

export function pushToast(state, text) {
  state.toasts.push({ text, t: 0 });
  if (state.toasts.length > 4) state.toasts.shift();
}

export function weekdayOf(day) {
  return (day - 1) % 7; // day 1 = Monday
}
export function WEEKDAY_LABEL(day) {
  return ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekdayOf(day)];
}

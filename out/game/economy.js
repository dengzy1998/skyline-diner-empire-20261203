// economy.js — demand, weather, festivals, pricing and the daily ledger.
// One job: decide how many customers want in, what they pay, and close each day's books.

import { VENUES, WEATHER, WEEKDAY_DEMAND, INGREDIENTS, GOALS, UPGRADES } from './data-venues.js';
import { blankDayBook, dailyUpkeep, dailyWages, pushEvent, weekdayOf } from './state.js';

// Deterministic daily weather from the day number (festivals on day 7, 14, 21…).
export function weatherForDay(day) {
  if (day % 7 === 0) return 'festival';
  const roll = ((day * 2654435761) >>> 0) % 100;
  if (roll < 45) return 'sunny';
  if (roll < 70) return 'cloudy';
  if (roll < 88) return 'rainy';
  return 'storm';
}

export function demandMultiplier(state) {
  const weather = WEATHER[weatherForDay(state.day)];
  const weekday = WEEKDAY_DEMAND[weekdayOf(state.day)];
  const rep = 0.6 + state.reputation / 125; // 0.6 at rep 0, 1.4 at rep 100
  const decor = state.slots.reduce((s, v) => (v ? s + v.upgrades.decor : s), 0);
  return weather.demand * weekday * rep * (1 + decor * 0.03);
}

// Expected walk-ins per day before randomness: base footfall + per-seat pull.
export function expectedGuests(state) {
  const seats = state.slots.reduce(
    (sum, s) => (s ? sum + VENUES[s.venue].capacity + s.upgrades.seating * 2 : sum), 0);
  return Math.round((18 + seats * 4.2) * demandMultiplier(state));
}

// Price elasticity: charging above the base price loses guests, below it gains them,
// but margin is what pays the rent. Returns a 0.4..1.5 guest multiplier.
export function priceFactor(venueId, price) {
  const base = VENUES[venueId].price;
  const ratio = price / base;
  if (ratio <= 1) return 1 + (1 - ratio) * 0.5;
  return Math.max(0.4, 1 - (ratio - 1) * 1.1);
}

export function reorderIngredient(state, key) {
  const ing = INGREDIENTS[key];
  if (!ing || state.money < ing.packCost) return false;
  state.money -= ing.packCost;
  state.today.costs += ing.packCost;
  state.totalCosts += ing.packCost;
  state.stock[key] += ing.pack;
  pushEvent(state, `Ordered ${ing.pack}${ing.unit} ${ing.name} for $${ing.packCost}.`);
  return true;
}

export function buyUpgrade(state, slot, kind) {
  const s = state.slots[slot];
  if (!s) return false;
  const level = s.upgrades[kind];
  if (level >= 2) return false;
  const cost = UPGRADES[kind].costs[level];
  if (state.money < cost) return false;
  state.money -= cost;
  state.today.costs += cost;
  state.totalCosts += cost;
  s.upgrades[kind] = level + 1;
  pushEvent(state, `${UPGRADES[kind].name} Lv${level + 1} added to ${VENUES[s.venue].name}.`);
  return true;
}

// Close the day: pay upkeep + wages, book the ledger row, advance the day,
// award stars, and check the win / lose conditions.
export function closeDay(state) {
  const upkeep = dailyUpkeep(state);
  const wages = dailyWages(state);
  const fixed = upkeep + wages;
  state.money -= fixed;
  state.today.costs += fixed;
  state.totalCosts += fixed;
  const profit = state.today.revenue - state.today.costs;
  state.totalProfit += profit;

  const dishes = Object.entries(state.today.dishes)
    .sort((a, b) => b[1].revenue - a[1].revenue);
  const row = {
    day: state.day,
    revenue: state.today.revenue,
    costs: state.today.costs,
    profit,
    guests: state.today.guests,
    bestDish: dishes[0] ? VENUES[dishes[0][0]].dish : '—',
    worstDish: dishes.length > 1 ? VENUES[dishes[dishes.length - 1][0]].dish : '—',
  };
  state.ledger.unshift(row);
  if (state.ledger.length > 14) state.ledger.length = 14;

  // Reputation drifts: happy full days lift it, empty or dirty days drag it.
  const served = state.slots.reduce((n, v) => (v ? n + v.servedToday : n), 0);
  if (row.guests >= expectedGuests(state) * 0.8 && row.profit > 0) state.reputation = Math.min(100, state.reputation + 2);
  else if (row.profit < 0) state.reputation = Math.max(0, state.reputation - 3);
  if (state.staff.cleaner === 0 && served > 20) state.reputation = Math.max(0, state.reputation - 2);

  // Stars: 1 at rep 75, 2 at rep 85, 3 at rep 93.
  state.stars = state.reputation >= 93 ? 3 : state.reputation >= 85 ? 2 : state.reputation >= 75 ? 1 : 0;

  for (const s of state.slots) if (s) { s.servedToday = 0; s.earnedToday = 0; }
  state.day += 1;
  state.dayTime = 0;
  state.today = blankDayBook(state.day);
  state.customers = [];

  pushEvent(state, `Day ${row.day} closed: ${row.guests} guests, profit ${profit >= 0 ? '+' : ''}$${profit.toLocaleString()}.`);

  if (state.totalProfit >= GOALS.profitTarget && state.stars >= GOALS.starsTarget) {
    state.win = true; state.over = true;
  } else if (state.money < 0 || state.reputation <= 0) {
    state.over = true;
  }
  return row;
}

export function starProgress(state) {
  return { stars: state.stars, target: GOALS.starsTarget, profit: state.totalProfit, profitTarget: GOALS.profitTarget };
}

// data-venues.js — every venue type, dish, ingredient and upgrade in Skyline Diner Empire.
// One job: static game data. No logic lives here, only numbers the other modules read.

// Five venue types. Each has a build cost, daily upkeep, a signature dish with a
// base price, seat capacity, a cook time, and the day it unlocks.
export const VENUES = {
  noodle: {
    id: 'noodle', name: 'Noodle Stall', icon: '🍜', color: '#e8632c', dark: '#8f3410',
    cost: 4000, upkeep: 120, price: 14, capacity: 4, cookSecs: 6, unlockDay: 1,
    dish: 'Skyline Beef Noodles', ingredient: 'noodles', dishCost: 3,
    blurb: 'Fast, cheap, beloved. The backbone of any food court.',
  },
  bakery: {
    id: 'bakery', name: 'Bakery', icon: '🥐', color: '#d9a441', dark: '#7a5514',
    cost: 6500, upkeep: 180, price: 11, capacity: 6, cookSecs: 8, unlockDay: 1,
    dish: 'Butter Croissant', ingredient: 'flour', dishCost: 2,
    blurb: 'Morning crowds, warm ovens, crumbs everywhere.',
  },
  coffee: {
    id: 'coffee', name: 'Coffee Bar', icon: '☕', color: '#7a4a2b', dark: '#402312',
    cost: 9000, upkeep: 220, price: 9, capacity: 8, cookSecs: 4, unlockDay: 2,
    dish: 'Skyline Flat White', ingredient: 'beans', dishCost: 2,
    blurb: 'Tiny tickets, huge volume. Regulars keep it alive.',
  },
  steakhouse: {
    id: 'steakhouse', name: 'Steakhouse', icon: '🥩', color: '#8c2f39', dark: '#4a141a',
    cost: 22000, upkeep: 480, price: 46, capacity: 6, cookSecs: 16, unlockDay: 5,
    dish: 'Ember Ribeye', ingredient: 'beef', dishCost: 14,
    blurb: 'Slow, pricey, prestigious. One table can pay the rent.',
  },
  dessert: {
    id: 'dessert', name: 'Dessert Parlour', icon: '🍰', color: '#c65d8f', dark: '#6e2447',
    cost: 14000, upkeep: 300, price: 18, capacity: 6, cookSecs: 10, unlockDay: 3,
    dish: 'Cloudberry Cake', ingredient: 'cream', dishCost: 4,
    blurb: 'Sweet endings lift every other venue’s reputation.',
  },
};
export const VENUE_LIST = Object.values(VENUES);

// Ingredients: stock depletes one unit per dish served and must be reordered.
export const INGREDIENTS = {
  noodles: { name: 'Noodles', unit: 'kg', pack: 50, packCost: 120, icon: '🍜' },
  flour: { name: 'Flour', unit: 'kg', pack: 50, packCost: 90, icon: '🌾' },
  beans: { name: 'Coffee Beans', unit: 'kg', pack: 40, packCost: 160, icon: '🫘' },
  beef: { name: 'Beef', unit: 'kg', pack: 25, packCost: 320, icon: '🥩' },
  cream: { name: 'Cream & Fruit', unit: 'kg', pack: 40, packCost: 140, icon: '🍓' },
};

// Upgrades. Each venue can buy each once (level 1) and a second time (level 2).
export const UPGRADES = {
  seating: { name: 'Extra Seating', icon: '🪑', costs: [1500, 3500], effect: '+2 seats / level' },
  kitchen: { name: 'Kitchen Upgrade', icon: '👨‍🍳', costs: [2200, 5200], effect: 'Cooks 30% faster / level' },
  decor: { name: 'Decor & Lighting', icon: '✨', costs: [1200, 2800], effect: '+6 reputation / level' },
  delivery: { name: 'Delivery Scooters', icon: '🛵', costs: [3000, 6500], effect: '+25% takeaway sales / level' },
};

// Staff roles: wages are daily, morale drifts with workload and pay.
export const STAFF_ROLES = {
  chef: { name: 'Chef', icon: '👨‍🍳', wage: 160, effect: 'Cooks faster, fewer burnt dishes' },
  server: { name: 'Server', icon: '🧑‍🍳', wage: 110, effect: 'Seats guests faster, bigger tips' },
  cleaner: { name: 'Cleaner', icon: '🧹', wage: 90, effect: 'Keeps reputation from sliding' },
};

// Weather, weekdays and festivals multiply demand.
export const WEATHER = {
  sunny: { name: 'Sunny', icon: '☀️', demand: 1.15, blurb: 'Terraces fill up.' },
  cloudy: { name: 'Cloudy', icon: '⛅', demand: 1.0, blurb: 'A normal trading day.' },
  rainy: { name: 'Rainy', icon: '🌧️', demand: 0.8, blurb: 'Fewer walk-ins, more delivery.' },
  storm: { name: 'Storm', icon: '⛈️', demand: 0.55, blurb: 'Streets empty. Scooters earn their keep.' },
  festival: { name: 'Street Festival', icon: '🎉', demand: 1.6, blurb: 'Crowds pour in from the parade!' },
};
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const WEEKDAY_DEMAND = [0.85, 0.9, 0.95, 1.0, 1.15, 1.35, 1.25];

// Win / lose targets shown on the title screen and the finance page.
export const GOALS = {
  profitTarget: 500000, // lifetime profit in dollars
  starsTarget: 3,       // Michelin-style stars
  startMoney: 50000,
  dayLengthSecs: 150,   // one in-game day in real seconds at 1x
  openHour: 8, closeHour: 22,
};

// Deterministic RNG so ?shot= renders are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// render-panels.js — the side panels, HUD strip and bottom ledger.
// One job: turn state into readable DOM. It never simulates; it only shows.
// Panels: Build, Menu & Stock, Staff, Finance, Events, Guide.

import { VENUES, VENUE_LIST, INGREDIENTS, UPGRADES, STAFF_ROLES, WEATHER, WEEKDAYS, GOALS } from './data-venues.js';
import { dailyUpkeep, dailyWages, venueCapacity, WEEKDAY_LABEL } from './state.js';
import { weatherForDay, demandMultiplier, expectedGuests, priceFactor } from './economy.js';
import { moraleLabel } from './staff.js';

const $ = (id) => document.getElementById(id);
const money = (n) => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString();

export function renderHUD(state) {
  $('hud-money').textContent = money(state.money);
  $('hud-money').classList.toggle('neg', state.money < 0);
  $('hud-day').textContent = `Day ${state.day} · ${WEEKDAY_LABEL(state.day)}`;
  const hour = GOALS.openHour + (state.dayTime / GOALS.dayLengthSecs) * (GOALS.closeHour - GOALS.openHour);
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  $('hud-clock').textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  $('hud-rep').textContent = `★ ${state.stars} · Rep ${Math.round(state.reputation)}`;
  $('hud-stars').textContent = '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars);
  $('hud-guests').textContent = `👥 ${state.customers.length} in house`;
  const lowStock = Object.entries(state.stock).filter(([, v]) => v <= 5).length;
  $('hud-stock').textContent = lowStock ? `⚠️ ${lowStock} ingredient${lowStock > 1 ? 's' : ''} low` : '📦 Stock OK';
  $('hud-stock').classList.toggle('warn', lowStock > 0);
  $('hud-goal').textContent = `$${Math.round(state.totalProfit).toLocaleString()} / $500k`;
  $('hud-profit').textContent = `Today: ${money(state.today.revenue - state.today.costs)}`;
  document.querySelectorAll('#side-nav button').forEach((b) => {
    b.classList.toggle('active', b.dataset.panel === state.panel);
  });
}

export function renderPanel(state) {
  const el = $('panel');
  if (state.panel === 'build') el.innerHTML = buildPanel(state);
  else if (state.panel === 'menu') el.innerHTML = menuPanel(state);
  else if (state.panel === 'staff') el.innerHTML = staffPanel(state);
  else if (state.panel === 'finance') el.innerHTML = financePanel(state);
  else if (state.panel === 'events') el.innerHTML = eventsPanel(state);
  else el.innerHTML = guidePanel(state);
  renderLedger(state);
}

function buildPanel(state) {
  const cards = VENUE_LIST.map((v) => {
    const locked = state.day < v.unlockDay;
    const afford = state.money >= v.cost;
    const armed = state.buildChoice === v.id;
    return `<div class="card ${armed ? 'armed' : ''} ${locked ? 'locked' : ''}" data-action="arm-build" data-id="${v.id}">
      <div class="card-head"><span class="big">${v.icon}</span><b>${v.name}</b><span class="price">$${v.cost.toLocaleString()}</span></div>
      <div class="card-sub">${v.dish} · $${state.prices[v.id]} a plate</div>
      <div class="card-stats">🪑 ${v.capacity} seats · 🕐 ${v.cookSecs}s cook · 💸 $${v.upkeep}/day upkeep</div>
      <div class="card-blurb">${v.blurb}</div>
      <div class="card-foot">${locked ? `🔒 Unlocks Day ${v.unlockDay}` : afford ? (armed ? '👉 Click an empty plot!' : 'Click to place') : 'Not enough cash'}</div>
    </div>`;
  }).join('');
  const sel = state.selectedSlot >= 0 ? state.slots[state.selectedSlot] : null;
  let slotBox = `<div class="slot-box"><b>No plot selected.</b><br>Click any empty green plot on the floor, then pick a venue here.</div>`;
  if (state.selectedSlot >= 0 && sel) {
    const def = VENUES[sel.venue];
    const ups = Object.entries(UPGRADES).map(([k, u]) => {
      const lvl = sel.upgrades[k];
      const done = lvl >= 2;
      const cost = done ? 'MAX' : '$' + u.costs[lvl].toLocaleString();
      return `<button class="upg" data-action="upgrade" data-id="${k}" ${done ? 'disabled' : ''}>${u.icon} ${u.name} Lv${lvl} → ${cost}<br><small>${u.effect}</small></button>`;
    }).join('');
    slotBox = `<div class="slot-box"><b>${def.icon} ${def.name}</b> — $${state.prices[sel.venue]}/plate · ${venueCapacity(state, state.selectedSlot)} seats · earned $${sel.earnedToday} today · served ${sel.servedToday}
      <div class="upg-grid">${ups}</div>
      <button class="btn danger" data-action="demolish">Demolish (40% refund)</button></div>`;
  } else if (state.selectedSlot >= 0) {
    slotBox = `<div class="slot-box"><b>Empty plot #${state.selectedSlot + 1} selected.</b><br>Pick a venue below to build here.</div>`;
  }
  return `<h2>🏗️ Build — food court plots</h2><p class="hint">18 plots. Each venue earns while the day runs. Upgrades stack per venue.</p>${slotBox}${cards}`;
}

function menuPanel(state) {
  const dishes = VENUE_LIST.map((v) => {
    const price = state.prices[v.id];
    const pf = priceFactor(v.id, price);
    const built = state.slots.some((s) => s && s.venue === v.id);
    return `<div class="row"><span class="big">${v.icon}</span><div class="grow"><b>${v.dish}</b><br><small>${built ? 'Serving now' : 'Not built yet'} · demand ×${pf.toFixed(2)} at this price</small></div>
      <button class="btn sm" data-action="price-down" data-id="${v.id}">−</button><b class="price-tag">$${price}</b>
      <button class="btn sm" data-action="price-up" data-id="${v.id}">+</button></div>`;
  }).join('');
  const stock = Object.entries(INGREDIENTS).map(([k, ing]) => {
    const qty = state.stock[k];
    const low = qty <= 5;
    return `<div class="row ${low ? 'low' : ''}"><span class="big">${ing.icon}</span><div class="grow"><b>${ing.name}</b><br><small>${qty}${ing.unit} left${low ? ' — RUNNING OUT!' : ''}</small></div>
      <button class="btn sm" data-action="reorder" data-id="${k}">Order +${ing.pack}${ing.unit} · $${ing.packCost}</button></div>`;
  }).join('');
  return `<h2>🍽️ Menu prices & ingredients</h2><p class="hint">Raise prices for margin, lower them for volume. Every dish eats 1 unit of its ingredient.</p>${dishes}<h3>📦 Ingredient stock</h3>${stock}`;
}

function staffPanel(state) {
  const rows = Object.entries(STAFF_ROLES).map(([role, r]) => {
    const n = state.staff[role];
    const m = state.morale[role];
    return `<div class="row"><span class="big">${r.icon}</span><div class="grow"><b>${r.name}s — ${n} on staff</b><br><small>${r.effect} · $${r.wage}/day each</small><br>
      <div class="bar"><i style="width:${m}%"></i></div><small>Morale ${m} — ${moraleLabel(m)}</small></div>
      <button class="btn sm" data-action="hire" data-id="${role}">Hire +1</button>
      <button class="btn sm" data-action="fire" data-id="${role}">Fire</button></div>`;
  }).join('');
  const wages = dailyWages(state);
  const finRows = state.ledger.slice(0, 3).map((r) => `<tr><td>Day ${r.day}</td><td>${r.guests}</td><td>${money(r.revenue)}</td><td class="${r.profit >= 0 ? 'pos' : 'neg'}">${money(r.profit)}</td><td>${r.bestDish}</td></tr>`).join('');
  return `<h2>🧑‍🤝‍🧑 Staff & wages</h2><p class="hint">Daily payroll: <b>$${wages}</b>. Chefs speed cooking, servers earn tips, cleaners protect reputation. Overworked staff lose morale and slow down.</p>${rows}
    <div class="slot-box">💡 Tip: a second chef cuts cook times ~12%. A cleaner is the cheapest reputation insurance you can buy.</div>
    <h3>💰 Profit snapshot (finance)</h3>
    <div class="kpis"><div class="kpi"><span>Today's profit</span><b>${money(state.today.revenue - state.today.costs)}</b></div>
    <div class="kpi"><span>Lifetime profit</span><b>${money(state.totalProfit)}</b></div></div>
    <table class="ledger-table"><thead><tr><th>Day</th><th>Guests</th><th>Revenue</th><th>Profit</th><th>Best dish</th></tr></thead><tbody>${finRows || '<tr><td colspan="5">No closed days yet.</td></tr>'}</tbody></table>`;
}

function financePanel(state) {
  const rows = state.ledger.map((r) => `<tr><td>Day ${r.day}</td><td>${r.guests}</td><td>${money(r.revenue)}</td><td>${money(r.costs)}</td><td class="${r.profit >= 0 ? 'pos' : 'neg'}">${money(r.profit)}</td><td>${r.bestDish}</td><td>${r.worstDish}</td></tr>`).join('')
    || '<tr><td colspan="7">No closed days yet — finish Day 1 to see your first ledger row.</td></tr>';
  const today = state.today;
  const dishes = Object.entries(today.dishes).sort((a, b) => b[1].revenue - a[1].revenue);
  const best = dishes[0] ? `${VENUES[dishes[0][0]].dish} ($${dishes[0][1].revenue})` : '—';
  const worst = dishes.length > 1 ? `${VENUES[dishes[dishes.length - 1][0]].dish} ($${dishes[dishes.length - 1][1].revenue})` : '—';
  return `<h2>💰 Finance & daily ledger</h2>
    <div class="kpis"><div class="kpi"><span>Cash</span><b>${money(state.money)}</b></div>
    <div class="kpi"><span>Lifetime profit</span><b>${money(state.totalProfit)}</b></div>
    <div class="kpi"><span>Upkeep + wages / day</span><b>${money(dailyUpkeep(state) + dailyWages(state))}</b></div>
    <div class="kpi"><span>Stars ${'★'.repeat(state.stars)}${'☆'.repeat(3 - state.stars)}</span><b>${state.stars} / 3</b></div></div>
    <p class="hint">Today so far: revenue ${money(today.revenue)} · costs ${money(today.costs)} · tips ${money(today.tips)} · best dish ${best} · worst ${worst}.</p>
    <p class="hint">🏆 Win: reach <b>3 stars</b> AND <b>$${GOALS.profitTarget.toLocaleString()} lifetime profit</b>. 💀 Lose: bankruptcy (cash below $0) or reputation 0.</p>
    <table class="ledger-table"><thead><tr><th>Day</th><th>Guests</th><th>Revenue</th><th>Costs</th><th>Profit</th><th>Best dish</th><th>Worst dish</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function eventsPanel(state) {
  const w = WEATHER[weatherForDay(state.day)];
  const mult = demandMultiplier(state);
  const forecast = [0, 1, 2, 3].map((d) => {
    const day = state.day + d;
    const ww = WEATHER[weatherForDay(day)];
    return `<div class="row"><span class="big">${ww.icon}</span><div class="grow"><b>Day ${day} · ${WEEKDAYS[(day - 1) % 7]}</b><br><small>${ww.name} — ${ww.blurb}</small></div><b>×${ww.demand}</b></div>`;
  }).join('');
  return `<h2>🌦️ Demand, weather & events</h2>
    <div class="row"><span class="big">${w.icon}</span><div class="grow"><b>Today: ${w.name}</b><br><small>${w.blurb}</small></div><b>×${w.demand}</b></div>
    <p class="hint">Overall demand right now: <b>×${mult.toFixed(2)}</b> (weather × weekday × reputation × decor). Expected guests today: <b>${expectedGuests(state)}</b>. Lunch (11–14h) and dinner (18–21h) rushes run ~1.7×. Street festivals land every 7th day — stock up and staff up.</p>
    <h3>📅 4-day forecast</h3>${forecast}
    <h3>📰 Court notice board</h3>${state.events.map((e) => `<div class="event-line">${e}</div>`).join('') || '<div class="event-line">Quiet so far.</div>'}`;
}

function guidePanel() {
  return `<h2>📖 How to play</h2>
    <ol class="guide"><li><b>Build:</b> click an empty plot, pick a venue, watch guests arrive.</li>
    <li><b>Price:</b> menu prices trade volume against margin — cheap fills seats, dear fills the till.</li>
    <li><b>Stock:</b> every dish eats one ingredient unit. Empty shelves stop a venue cold — reorder in Menu.</li>
    <li><b>Staff:</b> chefs cook faster, servers earn tips, cleaners guard your reputation.</li>
    <li><b>Upgrade:</b> seating, kitchen, decor and delivery scooters, two levels each.</li>
    <li><b>Win:</b> 3 stars (reputation 93+) AND $500,000 lifetime profit. <b>Lose:</b> bankruptcy or reputation 0.</li></ol>
    <p class="hint">Keyboard: <b>1–6</b> switch panels · <b>Space</b> pause · <b>+ / −</b> game speed · <b>Esc</b> clear selection.</p>
    <p class="hint">Skyline Diner Empire is an original game. All art is drawn in code; no assets are copied from any commercial game.</p>`;
}

function renderLedger(state) {
  const el = $('ledger-strip');
  const rows = state.ledger.slice(0, 5).map((r) => `<span class="led">Day ${r.day}: <b class="${r.profit >= 0 ? 'pos' : 'neg'}">${money(r.profit)}</b> · ${r.guests} guests</span>`).join('');
  el.innerHTML = `<b>📒 LIVE LEDGER</b> ${rows || '<span class="led">Day 1 in progress — close the day to book your first row.</span>'} <span class="led">Lifetime profit: <b>${money(state.totalProfit)}</b></span>`;
}

export function showTitle(state) {
  const el = $('title-screen');
  el.style.display = state.started ? 'none' : 'flex';
  // Cover preset: a lighter veil so the busy floor still reads behind the card.
  el.style.background = state.showTitleCard ? 'rgba(20,12,6,0.45)' : '';
}
export function showEnd(state) {
  const end = $('end-screen');
  if (!state.over) { end.style.display = 'none'; return; }
  end.style.display = 'flex';
  $('end-title').textContent = state.win ? '🏆 SKYLINE LEGEND!' : '💀 EMPIRE CLOSED';
  $('end-body').textContent = state.win
    ? `Three stars and $${GOALS.profitTarget.toLocaleString()} profit — the Skyline Diner Empire is the talk of the city!`
    : state.money < 0
      ? `Bankrupt on Day ${state.day}. The till is empty and the landlords have changed the locks.`
      : `Reputation hit zero on Day ${state.day}. Nobody queues for a place nobody trusts.`;
  $('end-stats').textContent = `Days: ${state.day} · Lifetime profit: ${money(state.totalProfit)} · Total revenue: ${money(state.totalRevenue)} · Stars: ${state.stars}`;
}

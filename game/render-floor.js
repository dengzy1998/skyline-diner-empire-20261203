// render-floor.js — draws the restaurant floor on the canvas.
// One job: paint the plot, the venues, the customers, the queues and the coins.
// Everything here is drawn from state; it never mutates it.

import { VENUES } from './data-venues.js';
import { SLOT_COLS, SLOT_ROWS, venueCapacity } from './state.js';

export const FLOOR = { x: 8, y: 42, w: 744, h: 504, slotW: 124, slotH: 168 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function slotRect(slot) {
  const col = slot % SLOT_COLS;
  const row = Math.floor(slot / SLOT_COLS);
  return {
    x: FLOOR.x + col * FLOOR.slotW + 6,
    y: FLOOR.y + row * FLOOR.slotH + 6,
    w: FLOOR.slotW - 12,
    h: FLOOR.slotH - 12,
  };
}

export function drawFloor(ctx, state) {
  // Floor tiles.
  ctx.fillStyle = '#f3e9d2';
  ctx.fillRect(0, 0, FLOOR.w + 16, FLOOR.h + 58);
  ctx.strokeStyle = '#e0d3b3';
  ctx.lineWidth = 1;
  for (let x = FLOOR.x; x <= FLOOR.x + FLOOR.w; x += 31) {
    ctx.beginPath(); ctx.moveTo(x, FLOOR.y); ctx.lineTo(x, FLOOR.y + FLOOR.h); ctx.stroke();
  }
  for (let y = FLOOR.y; y <= FLOOR.y + FLOOR.h; y += 31) {
    ctx.beginPath(); ctx.moveTo(FLOOR.x, y); ctx.lineTo(FLOOR.x + FLOOR.w, y); ctx.stroke();
  }
  // Top strip: court sign on the left, till on the right (above the plots).
  ctx.fillStyle = '#2b2118';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🍜 SKYLINE FOOD COURT — 18 PLOTS', FLOOR.x + 4, 26);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(FLOOR.x + FLOOR.w - 110, 8, 104, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('💰 TILL', FLOOR.x + FLOOR.w - 58, 26);
  ctx.fillStyle = '#7a5a2e';
  ctx.fillRect(FLOOR.x + FLOOR.w / 2 - 70, FLOOR.y + FLOOR.h - 6, 140, 14);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('▲ ENTRANCE ▲', FLOOR.x + FLOOR.w / 2, FLOOR.y + FLOOR.h + 5);

  // Slots: venues or empty buildable plots.
  for (let i = 0; i < SLOT_COLS * SLOT_ROWS; i++) {
    const r = slotRect(i);
    const s = state.slots[i];
    if (!s) {
      ctx.fillStyle = state.selectedSlot === i ? '#ffe9a8' : '#e8f5d6';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = '#8aa86b';
      ctx.lineWidth = 2;
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#5c7a45';
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText('+', r.x + r.w / 2, r.y + 52);
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('EMPTY PLOT', r.x + r.w / 2, r.y + 76);
      ctx.font = '11px sans-serif';
      ctx.fillText('click to build', r.x + r.w / 2, r.y + 94);
    } else {
      drawVenue(ctx, state, i, s, r);
    }
  }

  // Customers on top of venues, queues drawn as order badges.
  for (const c of state.customers) drawCustomer(ctx, c);
  // Flying coins.
  for (const coin of state.coins) {
    ctx.fillStyle = '#f7c948';
    ctx.beginPath();
    ctx.arc(coin.x, coin.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold 9px sans-serif';
    ctx.fillText('$', coin.x, coin.y + 3);
  }
  // Selected-slot highlight.
  if (state.selectedSlot >= 0) {
    const r = slotRect(state.selectedSlot);
    ctx.strokeStyle = '#e8632c';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
    ctx.stroke();
  }
}

function drawVenue(ctx, state, slot, s, r) {
  const def = VENUES[s.venue];
  ctx.fillStyle = def.color;
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = def.dark;
  roundRect(ctx, r.x, r.y, r.w, 34, 10);
  ctx.fill();
  ctx.fillRect(r.x, r.y + 20, r.w, 14);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.name.toUpperCase(), r.x + r.w / 2, r.y + 22);
  ctx.font = '30px sans-serif';
  ctx.fillText(def.icon, r.x + r.w / 2, r.y + 72);
  // Tables: one dot per seat, filled when occupied.
  const seated = state.customers.filter((o) => o.slot === slot && o.state === 'eat').length;
  const cap = venueCapacity(state, slot);
  ctx.font = '13px sans-serif';
  for (let k = 0; k < cap; k++) {
    const tx = r.x + 18 + (k % 4) * 24;
    const ty = r.y + 104 + Math.floor(k / 4) * 20;
    ctx.fillStyle = k < seated ? '#fff' : 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Queue badge.
  const queued = state.customers.filter((o) => o.slot === slot && o.state === 'queue').length;
  if (queued > 0) {
    ctx.fillStyle = '#2b2b2b';
    roundRect(ctx, r.x + r.w - 44, r.y + 40, 38, 20, 9);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`⏳ ${queued}`, r.x + r.w - 25, r.y + 54);
  }
  // Stock warning.
  if (state.stock[def.ingredient] <= 0) {
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, r.x + 6, r.y + r.h - 26, r.w - 12, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText('OUT OF STOCK!', r.x + r.w / 2, r.y + r.h - 12);
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, r.x + 6, r.y + r.h - 26, r.w - 12, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText(`$${state.prices[s.venue]} · +$${s.earnedToday} today`, r.x + r.w / 2, r.y + r.h - 12);
  }
  // Upgrade pips.
  const ups = Object.values(s.upgrades).reduce((a, b) => a + b, 0);
  if (ups > 0) {
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`★${ups}`, r.x + 8, r.y + 48);
    ctx.textAlign = 'center';
  }
}

function drawCustomer(ctx, c) {
  const bobY = Math.sin(c.bob) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(c.x, c.y + 12, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.skin;
  ctx.beginPath(); ctx.arc(c.x, c.y + bobY, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(c.x - 3.5, c.y + bobY - 1, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(c.x + 3.5, c.y + bobY - 1, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.hat, c.x, c.y + bobY - 10);
  if (c.state === 'queue') {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px sans-serif';
    ctx.fillText(`⏳${Math.ceil(c.patience - c.wait)}s`, c.x, c.y + bobY - 22);
  }
  if (c.state === 'eat') {
    ctx.fillStyle = '#fff';
    ctx.font = '11px sans-serif';
    ctx.fillText('🍽️', c.x + 12, c.y + bobY - 6);
    // Cook progress ring.
    ctx.strokeStyle = '#2ecc71';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(c.x, c.y + bobY, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - Math.max(0, c.cook) / 12)); ctx.stroke();
  }
}

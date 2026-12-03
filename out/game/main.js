// main.js — boot and the game loop.
// One job: wire state + input + simulation + rendering together and run the clock.
// A day lasts GOALS.dayLengthSecs real seconds at 1x; at midnight economy.js
// closes the books and the next day begins.

import { GOALS, mulberry32 } from './data-venues.js';
import { newGameState } from './state.js';
import { closeDay } from './economy.js';
import { updateMorale } from './staff.js';
import { tickCustomers } from './customers.js';
import { drawFloor, FLOOR } from './render-floor.js';
import { renderHUD, renderPanel, showTitle, showEnd } from './render-panels.js';
import { bindInput } from './input.js';
import { applyShotPreset, autopilotTick } from './demo-autopilot.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1' || shot !== null;

const state = newGameState();
const rng = mulberry32(20261203);
const canvas = document.getElementById('floor');
const ctx = canvas.getContext('2d');

if (shot) applyShotPreset(state, shot);
else if (demo) { state.started = true; applyShotPreset(state, 'cover'); }

bindInput(state, canvas, repaint);
document.getElementById('demo-btn').addEventListener('click', () => {
  applyShotPreset(state, 'cover');
  state.started = true;
  repaint();
});

let last = performance.now();
let panelTimer = 0;

function frame(now) {
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  const dt = rawDt * state.speed;
  if (state.started && !state.over && state.speed > 0) {
    state.dayTime += dt;
    tickCustomers(state, dt, FLOOR, rng);
    if (demo) autopilotTick(state);
    if (state.dayTime >= GOALS.dayLengthSecs) {
      const served = state.slots.reduce((n, v) => (v ? n + v.servedToday : n), 0);
      updateMorale(state, served);
      closeDay(state);
    }
  }
  // Toasts age out.
  for (const t of state.toasts) t.t += rawDt;
  state.toasts = state.toasts.filter((t) => t.t < 4);
  drawFloor(ctx, state);
  renderHUD(state);
  panelTimer += rawDt;
  if (panelTimer > 0.5) { panelTimer = 0; renderPanel(state); showEnd(state); }
  showTitle(state);
  renderToasts();
  requestAnimationFrame(frame);
}

function renderToasts() {
  const el = document.getElementById('toasts');
  el.innerHTML = state.toasts.map((t) => `<div class="toast">${t.text}</div>`).join('');
}

function repaint() {
  renderHUD(state);
  renderPanel(state);
  showTitle(state);
  showEnd(state);
}

repaint();
requestAnimationFrame(frame);

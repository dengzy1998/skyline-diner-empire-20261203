// input.js — mouse and keyboard input, wired by data-action attributes.
// One job: turn clicks and keys into state changes, then ask the panels to repaint.
// Every button in the DOM carries data-action + data-id; the canvas handles plots.

import { VENUES } from './data-venues.js';
import { placeVenue, demolishVenue, pushToast } from './state.js';
import { buyUpgrade, reorderIngredient } from './economy.js';
import { hireStaff, fireStaff } from './staff.js';
import { slotRect } from './render-floor.js';

const PANELS = ['build', 'menu', 'staff', 'finance', 'events', 'guide'];

export function bindInput(state, canvas, onChange) {
  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-action]');
    if (!t) return;
    const action = t.dataset.action;
    const id = t.dataset.id;
    if (action === 'panel') { state.panel = id; onChange(); return; }
    if (action === 'arm-build') {
      state.buildChoice = state.buildChoice === id ? null : id;
      state.panel = 'build';
      onChange();
      return;
    }
    if (action === 'upgrade') {
      if (state.selectedSlot < 0) return;
      if (buyUpgrade(state, state.selectedSlot, id)) pushToast(state, 'Upgrade installed!');
      else pushToast(state, 'Cannot afford that upgrade.');
      onChange();
      return;
    }
    if (action === 'demolish') {
      demolishVenue(state, state.selectedSlot);
      state.selectedSlot = -1;
      onChange();
      return;
    }
    if (action === 'price-up' || action === 'price-down') {
      const step = action === 'price-up' ? 1 : -1;
      state.prices[id] = Math.max(1, Math.min(120, state.prices[id] + step));
      onChange();
      return;
    }
    if (action === 'reorder') {
      if (!reorderIngredient(state, id)) pushToast(state, 'Not enough cash to reorder!');
      onChange();
      return;
    }
    if (action === 'hire') { hireStaff(state, id); onChange(); return; }
    if (action === 'fire') { fireStaff(state, id); onChange(); return; }
    if (action === 'speed') { state.speed = Number(id); onChange(); return; }
    if (action === 'pause') { state.speed = state.speed === 0 ? 1 : 0; onChange(); return; }
    if (action === 'start') { state.started = true; onChange(); return; }
    if (action === 'restart') { location.reload(); return; }
    if (action === 'demo') { state.started = true; onChange(); return; }
  });

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    for (let i = 0; i < 18; i++) {
      const r = slotRect(i);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        state.selectedSlot = i;
        if (state.buildChoice && !state.slots[i]) {
          if (placeVenue(state, i, state.buildChoice)) {
            pushToast(state, `${VENUES[state.buildChoice].name} built!`);
            state.buildChoice = null;
          } else {
            pushToast(state, 'Cannot build there — check cash and unlock day.');
          }
        }
        state.panel = 'build';
        onChange();
        return;
      }
    }
    state.selectedSlot = -1;
    onChange();
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key >= '1' && ev.key <= '6') { state.panel = PANELS[Number(ev.key) - 1]; onChange(); }
    else if (ev.key === ' ') { ev.preventDefault(); state.speed = state.speed === 0 ? 1 : 0; onChange(); }
    else if (ev.key === '+' || ev.key === '=') { state.speed = Math.min(3, state.speed + 1); onChange(); }
    else if (ev.key === '-') { state.speed = Math.max(0, state.speed - 1); onChange(); }
    else if (ev.key === 'Escape') { state.selectedSlot = -1; state.buildChoice = null; onChange(); }
    else if (ev.key === 'Enter' && !state.started) { state.started = true; onChange(); }
  });
}

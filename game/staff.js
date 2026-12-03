// staff.js — hiring, wages and morale.
// One job: the people side of the empire. Chefs cook faster, servers seat faster
// and earn tips, cleaners protect reputation. Morale falls when a role is
// overloaded and recovers on profitable days.

import { STAFF_ROLES } from './data-venues.js';
import { pushEvent } from './state.js';

export function hireStaff(state, role) {
  const wage = STAFF_ROLES[role].wage;
  if (state.money < wage * 2) return false; // need two days' wages in hand
  state.staff[role] += 1;
  state.morale[role] = Math.min(100, state.morale[role] + 5);
  pushEvent(state, `Hired a ${STAFF_ROLES[role].name} ($${wage}/day).`);
  return true;
}

export function fireStaff(state, role) {
  if (state.staff[role] <= 0) return false;
  if (role === 'chef' && state.staff.chef <= 1 && state.slots.some((s) => s)) return false;
  state.staff[role] -= 1;
  state.morale[role] = Math.max(10, state.morale[role] - 12);
  pushEvent(state, `Let a ${STAFF_ROLES[role].name} go. Morale dipped.`);
  return true;
}

// Called at each day close: workload vs headcount moves morale.
export function updateMorale(state, guestsServed) {
  const venues = state.slots.filter(Boolean).length;
  const load = guestsServed / Math.max(1, state.staff.chef + state.staff.server);
  for (const role of Object.keys(STAFF_ROLES)) {
    let m = state.morale[role];
    if (load > 14) m -= 6;
    else if (load < 6) m += 3;
    if (venues === 0) m -= 2;
    if (state.today.profit > 0) m += 2;
    state.morale[role] = Math.max(5, Math.min(100, m));
  }
}

// Effective speed multipliers from headcount and morale (0.7 .. 1.3).
export function staffSpeed(state, role) {
  const head = state.staff[role];
  const morale = state.morale[role] / 100;
  return (0.7 + Math.min(head, 6) * 0.08) * (0.7 + morale * 0.6);
}

export function moraleLabel(m) {
  if (m >= 80) return '😄 Happy';
  if (m >= 60) return '🙂 Content';
  if (m >= 40) return '😐 Tired';
  return '😠 Grumpy';
}

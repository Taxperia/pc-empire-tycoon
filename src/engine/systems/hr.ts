/** Employees: productivity, salaries and the monthly candidate pool. */
import { clamp } from '../core/math';
import { int, pick, range } from '../core/rng';
import type { Candidate, Department, Employee, GameState } from '../core/types';
import { BASE_SALARY, FIRST_NAMES, LAST_NAMES, OFFICES, countryById } from '../data/world';
import { newId, player } from './state';

export const office = (state: GameState) => OFFICES[state.officeLevel] ?? (OFFICES[0] as (typeof OFFICES)[number]);

const moraleFactor = (e: Employee) => 0.6 + 0.4 * (e.morale / 100);

const deptPower = (state: GameState, dept: Department): number =>
  state.employees.filter((e) => e.department === dept).reduce((s, e) => s + (e.skill / 50) * moraleFactor(e), 0);

/** Engineering power: drives development speed and product build quality. Founder counts. */
export function engineeringPower(state: GameState): number {
  return deptPower(state, 'engineering') + state.founder.skills.engineering * 0.12;
}

/** Research points generated per day. */
export function researchPerDay(state: GameState): number {
  const f = state.founder.skills;
  const base = deptPower(state, 'research') + deptPower(state, 'engineering') * 0.15 + (f.engineering + f.programming) / 10;
  return base * office(state).research;
}

export function marketingPower(state: GameState): number {
  return deptPower(state, 'marketing') + state.founder.skills.marketing * 0.1;
}

export function operationsPower(state: GameState): number {
  return deptPower(state, 'operations');
}

/** Development progress per day (1.0 = nominal days). */
export function developmentSpeed(state: GameState): number {
  return clamp(0.35 + engineeringPower(state) * 0.3, 0.35, 4) * office(state).productivity;
}

export function salaryFor(state: GameState, dept: Department, skill: number): number {
  const labor = countryById(player(state).country).labor;
  return Math.round((BASE_SALARY[dept] ?? 50_000) * (0.55 + skill / 110) * labor * state.economy.priceIndex);
}

export function monthlyPayroll(state: GameState): number {
  return state.employees.reduce((s, e) => s + e.salary / 12, 0);
}

export function generateCandidates(state: GameState, count: number): Candidate[] {
  const out: Candidate[] = [];
  const depts: Department[] = ['research', 'engineering', 'marketing', 'operations'];
  for (let i = 0; i < count; i++) {
    const department = pick(state.rng, depts);
    const experience = int(state.rng, 0, 20);
    const skill = Math.round(clamp(25 + experience * 2.2 + range(state.rng, -10, 25), 5, 100));
    out.push({
      id: newId(state, 'c'),
      firstName: pick(state.rng, FIRST_NAMES),
      lastName: pick(state.rng, LAST_NAMES),
      age: 22 + experience + int(state.rng, 0, 6),
      department,
      skill,
      experience,
      salary: Math.round(salaryFor(state, department, skill) * range(state.rng, 0.92, 1.12)),
      expiresDay: state.day + 60,
    });
  }
  return out;
}

/** Monthly morale drift: leadership and pay help; crowded offices hurt. */
export function updateMorale(state: GameState): void {
  const cap = office(state).capacity;
  const crowd = state.employees.length > cap ? -6 : 0;
  const lead = (state.founder.skills.leadership - 5) * 0.6;
  for (const e of state.employees) {
    const fair = salaryFor(state, e.department, e.skill);
    const pay = clamp(((e.salary - fair) / fair) * 40, -8, 6);
    const target = clamp(70 + pay * 3 + lead * 3 + crowd * 2, 10, 100);
    e.morale = clamp(e.morale + (target - e.morale) * 0.25 + crowd * 0.2, 0, 100);
    if (state.day % 360 === 0) e.age += 1;
  }
}

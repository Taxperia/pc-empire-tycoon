/**
 * Player commands. The UI never mutates state directly: it sends one of these (validated here)
 * to the simulation worker. Each returns null on success or an error translation key.
 */
import { clamp } from '../core/math';
import type { Department, GameState, ProductSpec } from '../core/types';
import { DEPARTMENTS } from '../core/types';
import { OFFICES } from '../data/world';
import { repayLoan, spend, takeLoan } from './finance';
import { office, salaryFor } from './hr';
import { createPlayerProduct, discontinue, launchProduct, orderProduction, setPrice } from './lifecycle';
import { cancelResearch, startResearch } from './research';
import { player, productById } from './state';

export type Command =
  | { type: 'research.start'; techId: string }
  | { type: 'research.cancel'; techId: string }
  | { type: 'product.create'; spec: ProductSpec; name: string; series: string }
  | { type: 'product.launch'; productId: string }
  | { type: 'product.price'; productId: string; price: number }
  | { type: 'product.order'; productId: string; units: number }
  | { type: 'product.restock'; productId: string; target: number }
  | { type: 'product.marketing'; productId: string; perMonth: number }
  | { type: 'product.discontinue'; productId: string }
  | { type: 'hr.hire'; candidateId: string }
  | { type: 'hr.fire'; employeeId: string }
  | { type: 'hr.raise'; employeeId: string; percent: number }
  | { type: 'hr.move'; employeeId: string; department: Department }
  | { type: 'office.move'; level: number }
  | { type: 'bank.borrow'; bankId: string; amount: number; months: number }
  | { type: 'bank.repay'; loanId: string };

export type CommandResult = { ok: true; id?: string } | { ok: false; error: string };

const ownProduct = (state: GameState, id: string) => {
  const p = productById(state, id);
  return p && p.companyId === state.playerId ? p : undefined;
};

const res = (err: string | null, id?: string): CommandResult => (err ? { ok: false, error: err } : { ok: true, id });

export function applyCommand(state: GameState, cmd: Command): CommandResult {
  if (state.gameOver) return { ok: false, error: 'error.gameOver' };
  const sandbox = state.settings.mode === 'sandbox';
  switch (cmd.type) {
    case 'research.start':
      return res(startResearch(state, String(cmd.techId)));
    case 'research.cancel':
      cancelResearch(state, String(cmd.techId));
      return res(null);
    case 'product.create': {
      const p = createPlayerProduct(state, cmd.spec, String(cmd.name ?? ''), String(cmd.series ?? ''));
      return typeof p === 'string' ? res(p) : res(null, p.id);
    }
    case 'product.launch':
      return ownProduct(state, cmd.productId) ? res(launchProduct(state, cmd.productId)) : res('error.unknownProduct');
    case 'product.price':
      return ownProduct(state, cmd.productId) ? res(setPrice(state, cmd.productId, Number(cmd.price))) : res('error.unknownProduct');
    case 'product.order':
      return res(orderProduction(state, cmd.productId, Number(cmd.units)));
    case 'product.restock': {
      const p = ownProduct(state, cmd.productId);
      if (!p) return res('error.unknownProduct');
      p.autoRestock = clamp(Math.floor(Number(cmd.target) || 0), 0, 5_000_000);
      return res(null);
    }
    case 'product.marketing': {
      const p = ownProduct(state, cmd.productId);
      if (!p) return res('error.unknownProduct');
      p.marketingPerMonth = clamp(Number(cmd.perMonth) || 0, 0, 1e9);
      return res(null);
    }
    case 'product.discontinue':
      return ownProduct(state, cmd.productId) ? res(discontinue(state, cmd.productId)) : res('error.unknownProduct');
    case 'hr.hire': {
      const c = state.candidates.find((x) => x.id === cmd.candidateId);
      if (!c) return res('error.unknownCandidate');
      if (state.employees.length >= office(state).capacity && !sandbox) return res('error.officeFull');
      const signing = c.salary / 12;
      if (player(state).cash < signing && !sandbox) return res('error.noCash');
      if (!sandbox) spend(state, 'salaries', signing); // first month is paid on hiring
      const { expiresDay: _e, ...rest } = c;
      state.employees.push({ ...rest, morale: 75, hiredDay: state.day });
      state.candidates = state.candidates.filter((x) => x.id !== c.id);
      return res(null, c.id);
    }
    case 'hr.fire': {
      const e = state.employees.find((x) => x.id === cmd.employeeId);
      if (!e) return res('error.unknownEmployee');
      if (!sandbox) spend(state, 'salaries', e.salary / 12); // one month severance
      state.employees = state.employees.filter((x) => x.id !== e.id);
      for (const o of state.employees) o.morale = clamp(o.morale - 2, 0, 100);
      return res(null);
    }
    case 'hr.raise': {
      const e = state.employees.find((x) => x.id === cmd.employeeId);
      if (!e) return res('error.unknownEmployee');
      const pct = clamp(Number(cmd.percent) || 0, 0, 50);
      e.salary = Math.round(e.salary * (1 + pct / 100));
      e.morale = clamp(e.morale + pct * 1.5, 0, 100);
      return res(null);
    }
    case 'hr.move': {
      const e = state.employees.find((x) => x.id === cmd.employeeId);
      if (!e || !DEPARTMENTS.includes(cmd.department)) return res('error.unknownEmployee');
      e.department = cmd.department;
      e.skill = Math.round(e.skill * 0.85);
      e.salary = Math.max(e.salary, salaryFor(state, cmd.department, e.skill));
      return res(null);
    }
    case 'office.move': {
      const target = OFFICES[cmd.level];
      if (!target || cmd.level === state.officeLevel) return res('error.badOffice');
      if (target.capacity < state.employees.length) return res('error.officeTooSmall');
      const cost = target.rent * 3 * state.economy.priceIndex;
      if (!sandbox && player(state).cash < cost) return res('error.noCash');
      if (!sandbox) spend(state, 'other', cost);
      state.officeLevel = cmd.level;
      return res(null);
    }
    case 'bank.borrow': {
      const r = takeLoan(state, cmd.bankId, Number(cmd.amount), Number(cmd.months));
      return typeof r === 'string' ? res(r) : res(null, r.id);
    }
    case 'bank.repay':
      return res(repayLoan(state, cmd.loanId));
  }
}

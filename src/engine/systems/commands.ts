/**
 * Player commands. The UI never mutates state directly: it sends one of these (validated here)
 * to the simulation worker. Each returns null on success or an error translation key.
 */
import { clamp } from '../core/math';
import type { Department, FactoryType, GameState, Maintenance, ProductSpec, QcLevel, ShippingMode, SupplierTier } from '../core/types';
import { DEPARTMENTS, FACTORY_TYPES, MAINTENANCE_LEVELS, QC_LEVELS, SHIPPING_MODES, SUPPLIER_TIERS, WARRANTY_MONTHS } from '../core/types';
import {
  automateFactory, buildFactory, canProduceAt, expandFactory, factoryById, firmwareFix, qcAllowed, recallProduct, retoolFab, sellFactory, setMaintenance, setShifts,
} from './operations';
import { OFFICES } from '../data/world';
import {
  buyShares, buyback, divest, dueDiligence, goPublic, injectCash, issueShares, makeOffer, mergeSubsidiary, sellShares, setPayout, setSubsidiary,
  type SubsidiaryPatch,
} from './capital';
import { cancelContract, placeBid, withdrawBid } from './deals';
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
  | { type: 'product.order'; productId: string; units: number; factoryId?: string }
  | { type: 'product.restock'; productId: string; target: number; factoryId?: string }
  | { type: 'product.qc'; productId: string; level: QcLevel }
  | { type: 'product.warranty'; productId: string; months: number }
  | { type: 'product.recall'; productId: string }
  | { type: 'product.firmware'; productId: string }
  | { type: 'factory.build'; factoryType: FactoryType; country: string; lines: number; nodeNm?: number }
  | { type: 'factory.expand'; factoryId: string }
  | { type: 'factory.automate'; factoryId: string }
  | { type: 'factory.shifts'; factoryId: string; shifts: number }
  | { type: 'factory.maintenance'; factoryId: string; level: Maintenance }
  | { type: 'factory.retool'; factoryId: string; nodeNm: number }
  | { type: 'factory.foundry'; factoryId: string; on: boolean }
  | { type: 'factory.sell'; factoryId: string }
  | { type: 'ops.supplier'; tier: SupplierTier }
  | { type: 'ops.shipping'; mode: ShippingMode }
  | { type: 'product.marketing'; productId: string; perMonth: number }
  | { type: 'product.discontinue'; productId: string }
  | { type: 'hr.hire'; candidateId: string }
  | { type: 'hr.fire'; employeeId: string }
  | { type: 'hr.raise'; employeeId: string; percent: number }
  | { type: 'hr.move'; employeeId: string; department: Department }
  | { type: 'office.move'; level: number }
  | { type: 'bank.borrow'; bankId: string; amount: number; months: number }
  | { type: 'bank.repay'; loanId: string }
  | { type: 'stock.buy'; companyId: string; shares: number }
  | { type: 'stock.sell'; companyId: string; shares: number }
  | { type: 'own.ipo'; float: number }
  | { type: 'own.issue'; pct: number }
  | { type: 'own.buyback'; pct: number }
  | { type: 'own.payout'; payout: number }
  | { type: 'deal.diligence'; companyId: string }
  | { type: 'deal.offer'; companyId: string; target: number; premium: number }
  | { type: 'sub.set'; companyId: string; patch: SubsidiaryPatch }
  | { type: 'sub.inject'; companyId: string; amount: number }
  | { type: 'sub.merge'; companyId: string }
  | { type: 'sub.divest'; companyId: string }
  | { type: 'tender.bid'; tenderId: string; productId: string; price: number }
  | { type: 'tender.withdraw'; tenderId: string }
  | { type: 'contract.cancel'; contractId: string };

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
      return res(orderProduction(state, cmd.productId, Number(cmd.units), cmd.factoryId ? String(cmd.factoryId) : undefined));
    case 'product.restock': {
      const p = ownProduct(state, cmd.productId);
      if (!p) return res('error.unknownProduct');
      const f = cmd.factoryId ? factoryById(state, String(cmd.factoryId)) : undefined;
      if (cmd.factoryId && (!f || !canProduceAt(state, p, f))) return res('error.factoryMismatch');
      p.autoRestock = clamp(Math.floor(Number(cmd.target) || 0), 0, 5_000_000);
      p.restockFactoryId = f?.id;
      return res(null);
    }
    case 'product.qc': {
      const p = ownProduct(state, cmd.productId);
      if (!p) return res('error.unknownProduct');
      if (!QC_LEVELS.includes(cmd.level)) return res('error.badQc');
      if (!qcAllowed(state, cmd.level)) return res('error.qcLocked');
      p.qc = cmd.level;
      return res(null);
    }
    case 'product.warranty': {
      const p = ownProduct(state, cmd.productId);
      if (!p) return res('error.unknownProduct');
      const m = Number(cmd.months);
      if (!(WARRANTY_MONTHS as readonly number[]).includes(m)) return res('error.badWarranty');
      p.warrantyMonths = m;
      return res(null);
    }
    case 'product.recall':
      return ownProduct(state, cmd.productId) ? res(recallProduct(state, cmd.productId)) : res('error.unknownProduct');
    case 'product.firmware':
      return ownProduct(state, cmd.productId) ? res(firmwareFix(state, cmd.productId)) : res('error.unknownProduct');
    case 'factory.build': {
      if (!FACTORY_TYPES.includes(cmd.factoryType)) return res('error.badFactory');
      const f = buildFactory(state, cmd.factoryType, String(cmd.country), Number(cmd.lines), cmd.nodeNm === undefined ? undefined : Number(cmd.nodeNm));
      return typeof f === 'string' ? res(f) : res(null, f.id);
    }
    case 'factory.expand':
      return res(expandFactory(state, String(cmd.factoryId)));
    case 'factory.automate':
      return res(automateFactory(state, String(cmd.factoryId)));
    case 'factory.shifts':
      return res(setShifts(state, String(cmd.factoryId), Number(cmd.shifts)));
    case 'factory.maintenance':
      return MAINTENANCE_LEVELS.includes(cmd.level) ? res(setMaintenance(state, String(cmd.factoryId), cmd.level)) : res('error.badQuantity');
    case 'factory.retool':
      return res(retoolFab(state, String(cmd.factoryId), Number(cmd.nodeNm)));
    case 'factory.foundry': {
      const f = factoryById(state, String(cmd.factoryId));
      if (!f || f.type !== 'fab') return res('error.unknownFactory');
      f.foundryService = !!cmd.on;
      return res(null);
    }
    case 'factory.sell':
      return res(sellFactory(state, String(cmd.factoryId)));
    case 'stock.buy':
      return res(buyShares(state, String(cmd.companyId), Number(cmd.shares)));
    case 'stock.sell':
      return res(sellShares(state, String(cmd.companyId), Number(cmd.shares)));
    case 'own.ipo':
      return res(goPublic(state, Number(cmd.float)));
    case 'own.issue':
      return res(issueShares(state, Number(cmd.pct)));
    case 'own.buyback':
      return res(buyback(state, Number(cmd.pct)));
    case 'own.payout':
      return res(setPayout(state, Number(cmd.payout)));
    case 'deal.diligence':
      return res(dueDiligence(state, String(cmd.companyId)));
    case 'deal.offer': {
      const r = makeOffer(state, String(cmd.companyId), Number(cmd.target), Number(cmd.premium));
      return r === 'accepted' || r === 'countered' || r === 'rejected' ? res(null, r) : res(r);
    }
    case 'sub.set':
      return res(setSubsidiary(state, String(cmd.companyId), (cmd.patch ?? {}) as SubsidiaryPatch));
    case 'sub.inject':
      return res(injectCash(state, String(cmd.companyId), Number(cmd.amount)));
    case 'sub.merge':
      return res(mergeSubsidiary(state, String(cmd.companyId)));
    case 'sub.divest':
      return res(divest(state, String(cmd.companyId)));
    case 'tender.bid':
      return res(placeBid(state, String(cmd.tenderId), String(cmd.productId), Number(cmd.price)));
    case 'tender.withdraw':
      return res(withdrawBid(state, String(cmd.tenderId)));
    case 'contract.cancel':
      return res(cancelContract(state, String(cmd.contractId)));
    case 'ops.supplier':
      if (!SUPPLIER_TIERS.includes(cmd.tier)) return res('error.badQuantity');
      state.operations.supplier = cmd.tier;
      return res(null);
    case 'ops.shipping':
      if (!SHIPPING_MODES.includes(cmd.mode)) return res('error.badQuantity');
      state.operations.shipping = cmd.mode;
      return res(null);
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

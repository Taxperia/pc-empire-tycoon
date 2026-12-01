/**
 * Player accounting. Every cash movement goes through `spend`/`recordPlayerSale` so the ledger,
 * the income statement and the cash balance always reconcile:
 *   Δcash = netProfit + COGS − production spend + loans taken − principal repaid.
 * Production orders capitalise into inventory; COGS is recognised at sale at average cost.
 */
import { clamp, finite, sum } from '../core/math';
import { CATEGORY_IDS, LEDGER_KEYS, type GameState, type Ledger, type LedgerKey, type Loan, type MonthlyReport } from '../core/types';
import { BANKS, countryById } from '../data/world';
import { marketShare } from './market';
import { currentDate, newId, player, pushNews } from './state';

export const emptyLedger = (): Ledger => Object.fromEntries(LEDGER_KEYS.map((k) => [k, 0])) as Ledger;

/** Pay an expense (positive amount) under a ledger category. */
export function spend(state: GameState, key: LedgerKey, amount: number): void {
  const a = finite(amount);
  if (a === 0) return;
  state.ledger[key] += a;
  player(state).cash -= a;
}

export function recordPlayerSale(state: GameState, revenue: number, cogs: number): void {
  state.ledger.sales += revenue;
  state.ledger.cogs += cogs;
  player(state).cash += revenue;
  state.stats.totalRevenue += revenue;
}

export function inventoryValue(state: GameState): number {
  return state.products
    .filter((p) => p.companyId === state.playerId)
    .reduce((s, p) => s + p.inventory * p.avgUnitCost + p.orders.reduce((o, x) => o + (x.units - (x.done ?? 0)) * x.unitCost, 0), 0);
}

/** Book value of the player's factories (phase 6). */
export const fixedAssets = (state: GameState): number => sum((state.operations?.factories ?? []).map((f) => f.bookValue));

export const totalDebt = (state: GameState): number => sum(state.loans.map((l) => l.balance));

export function operatingExpenses(l: Ledger): number {
  return l.research + l.development + l.salaries + l.rent + l.marketing + l.other + (l.manufacturing ?? 0) + (l.warranty ?? 0) + (l.logistics ?? 0) + (l.depreciation ?? 0);
}

/** Dividends received and realised gains/losses on shares (phase 7, income). */
export const investmentIncome = (l: Ledger): number => l.investment ?? 0;

export function netProfitOf(l: Ledger): number {
  return l.sales - l.cogs - operatingExpenses(l) + investmentIncome(l) - l.interest - l.tax;
}

/** Market value of the player's shares in other companies (phase 7). */
export function investmentsValue(state: GameState): number {
  const cap = state.capital;
  if (!cap) return 0;
  let v = 0;
  for (const [id, h] of Object.entries(cap.holdings)) {
    const st = cap.stocks[id];
    if (!st || h.shares <= 0) continue;
    v += h.shares * (st.listed ? st.price : st.fair);
  }
  return v;
}

/** Simple valuation: book value + earnings multiple + revenue × brand strength. */
export function companyValue(state: GameState): number {
  const p = player(state);
  const recent = state.reports.slice(-12);
  const annualProfit = recent.length ? (sum(recent.map((r) => r.netProfit)) / recent.length) * 12 : 0;
  const annualRevenue = recent.length ? (sum(recent.map((r) => r.revenue)) / recent.length) * 12 : 0;
  const book = p.cash + inventoryValue(state) + fixedAssets(state) + investmentsValue(state) - totalDebt(state);
  return Math.max(0, book + Math.max(0, annualProfit) * 8 + annualRevenue * 0.4 * (p.reputation / 50) * (0.5 + p.awareness));
}

// ---------------------------------------------------------------- banking

/** 0..100 credit score from leverage, profitability and cash history. */
export function creditScore(state: GameState): number {
  const p = player(state);
  const recent = state.reports.slice(-6);
  const profitable = recent.filter((r) => r.netProfit > 0).length / Math.max(1, recent.length);
  const rev = recent.length ? sum(recent.map((r) => r.revenue)) / recent.length : 0;
  const leverage = totalDebt(state) / Math.max(1, rev * 6 + Math.max(0, p.cash));
  const finance = state.founder.skills.finance;
  return clamp(45 + profitable * 30 - leverage * 30 + (p.cash > 0 ? 5 : -15) + finance * 1.5 - p.negativeCashMonths * 10, 0, 100);
}

export function creditLimit(state: GameState): number {
  const p = player(state);
  const recent = state.reports.slice(-6);
  const rev = recent.length ? sum(recent.map((r) => r.revenue)) / recent.length : 0;
  const base = Math.max(150_000 * state.economy.priceIndex, rev * 4 + Math.max(0, p.cash + inventoryValue(state)) * 0.4 + fixedAssets(state) * 0.5 + investmentsValue(state) * 0.5);
  return Math.max(0, base * (creditScore(state) / 60) - totalDebt(state));
}

export interface LoanOffer {
  bankId: string;
  maxAmount: number;
  annualRate: number;
  terms: number[];
}

export function loanOffers(state: GameState): LoanOffer[] {
  const score = creditScore(state);
  const limit = creditLimit(state);
  return BANKS.map((b) => ({
    bankId: b.id,
    maxAmount: Math.floor(limit * b.appetite),
    annualRate: clamp(state.economy.interestRate + b.spread + (60 - score) * 0.0008, 0.005, 0.35),
    terms: b.terms,
  }));
}

export function annuityPayment(principal: number, annualRate: number, months: number): number {
  const r = annualRate / 12;
  if (r <= 0) return principal / months;
  return (principal * r) / (1 - (1 + r) ** -months);
}

export function takeLoan(state: GameState, bankId: string, amount: number, months: number): Loan | string {
  const offer = loanOffers(state).find((o) => o.bankId === bankId);
  if (!offer) return 'error.unknownBank';
  if (!offer.terms.includes(months)) return 'error.badTerm';
  if (!(amount > 0) || amount > offer.maxAmount) return 'error.loanTooLarge';
  const loan: Loan = {
    id: newId(state, 'l'),
    bankId,
    principal: amount,
    balance: amount,
    annualRate: offer.annualRate,
    monthsLeft: months,
    payment: annuityPayment(amount, offer.annualRate, months),
    takenDay: state.day,
  };
  state.loans.push(loan);
  player(state).cash += amount;
  return loan;
}

export function repayLoan(state: GameState, loanId: string): string | null {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) return 'error.unknownLoan';
  const p = player(state);
  if (p.cash < loan.balance && state.settings.mode !== 'sandbox') return 'error.noCash';
  p.cash -= loan.balance;
  state.loans = state.loans.filter((l) => l.id !== loanId);
  return null;
}

function serviceLoans(state: GameState): void {
  for (const loan of state.loans) {
    const interest = loan.balance * (loan.annualRate / 12);
    const principal = Math.min(loan.balance, loan.payment - interest);
    spend(state, 'interest', interest);
    player(state).cash -= principal;
    loan.balance = Math.max(0, loan.balance - principal);
    loan.monthsLeft -= 1;
  }
  state.loans = state.loans.filter((l) => l.monthsLeft > 0 && l.balance > 0.01);
}

// ---------------------------------------------------------------- month close

/**
 * Called on the first day of each month for the month that just ended: services debt, books
 * tax (with loss carry-forward), writes the report and resets the ledger.
 */
export function closeMonth(state: GameState): MonthlyReport {
  serviceLoans(state);
  const l = state.ledger;
  const preTax = l.sales - l.cogs - operatingExpenses(l) + investmentIncome(l) - l.interest;
  const rate = countryById(player(state).country).tax;
  let taxable = preTax;
  if (taxable > 0) {
    const used = Math.min(taxable, state.taxLossCarry);
    taxable -= used;
    state.taxLossCarry -= used;
    if (taxable > 0) spend(state, 'tax', taxable * rate);
  } else {
    state.taxLossCarry += -preTax;
  }

  const prevDay = state.day - 1;
  const { year, month } = currentDate({ ...state, day: Math.max(0, prevDay) });
  const p = player(state);
  const report: MonthlyReport = {
    year,
    month,
    ledger: { ...l },
    revenue: l.sales,
    grossProfit: l.sales - l.cogs,
    operatingProfit: l.sales - l.cogs - operatingExpenses(l),
    netProfit: netProfitOf(l),
    cash: p.cash,
    inventoryValue: inventoryValue(state),
    debt: totalDebt(state),
    companyValue: 0,
    unitsSold: state.products.filter((x) => x.companyId === p.id).reduce((s, x) => s + x.lastMonthUnits, 0),
    marketShare: Object.fromEntries(CATEGORY_IDS.map((c) => [c, marketShare(state, p.id, c)])),
    reputation: p.reputation,
  };
  state.reports.push(report);
  report.companyValue = companyValue(state);
  state.stats.peakValue = Math.max(state.stats.peakValue, report.companyValue);
  state.ledger = emptyLedger();

  if (p.cash < 0) {
    p.negativeCashMonths += 1;
    pushNews(state, { kind: 'finance', severity: 'bad', key: 'news.finance.negativeCash', params: { months: p.negativeCashMonths }, player: true });
  } else {
    p.negativeCashMonths = 0;
  }
  const sandbox = state.settings.mode === 'sandbox' || state.settings.sandbox.noBankruptcy;
  if (!sandbox && p.negativeCashMonths >= 3 && !state.gameOver) {
    state.gameOver = { reason: 'bankrupt', day: state.day };
    pushNews(state, { kind: 'company', severity: 'bad', key: 'news.company.bankrupt', params: { name: p.name }, player: true });
  }
  if (state.reports.length > 1200) state.reports.splice(0, state.reports.length - 1200);
  return report;
}

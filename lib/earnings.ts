import type { Contract, DB, Milestone, User } from "./types";
import { FEE_REASON_LABEL, REDUCED_FEE_PCT, STANDARD_FEE_PCT, contractFeePct, feeFor, isRepeatCustomer, splitPayout, type FeeReason } from "./rules";

// Designer money after the platform commission (pure, safe on server and client).
// Customers always pay the gross amount; the commission comes out of each payout.

export type MilestoneMoney = { m: Milestone; gross: number; fee: number; net: number };

/** Fee and net of one milestone: the stored fee once paid, otherwise what will be withheld at release. */
export function milestoneMoney(m: Milestone, pct: number): MilestoneMoney {
  if (m.status === "paid" && typeof m.fee === "number") return { m, gross: m.amount, fee: m.fee, net: m.amount - m.fee };
  const { fee, net } = splitPayout(m.amount, pct);
  return { m, gross: m.amount, fee, net };
}

export interface ContractMoney {
  pct: number;
  rows: MilestoneMoney[];
  paid: { gross: number; fee: number; net: number };
  /** still in escrow (held + submitted) */
  held: { gross: number; fee: number; net: number };
  total: { gross: number; fee: number; net: number };
}

const zero = () => ({ gross: 0, fee: 0, net: 0 });

/** Per-milestone ledger of a contract, as seen by the designer. */
export function contractMoney(contract: Contract, milestones: Milestone[], db: DB): ContractMoney {
  const pct = contractFeePct(contract, db);
  const rows = [...milestones].sort((a, b) => a.order - b.order).map((m) => milestoneMoney(m, pct));
  const paid = zero();
  const held = zero();
  for (const r of rows) {
    const t = r.m.status === "paid" ? paid : held;
    t.gross += r.gross;
    t.fee += r.fee;
    t.net += r.net;
  }
  return { pct, rows, paid, held, total: { gross: paid.gross + held.gross, fee: paid.fee + held.fee, net: paid.net + held.net } };
}

/** Why a contract has its commission (the reason is not stored, so it is re-derived when it still matches). */
export function contractFeeReason(contract: Contract, db: DB): string {
  const pct = contractFeePct(contract, db);
  const now = feeFor(contract.designerId, contract.companyId, db, contract.id);
  if (now.pct === pct) return FEE_REASON_LABEL[now.reason];
  return pct < STANDARD_FEE_PCT ? "Kamaytirilgan komissiya" : FEE_REASON_LABEL.standart;
}

export interface DesignerEarnings {
  /** released to the designer, after commission */
  paidNet: number;
  /** commission withheld from released payouts */
  feeWithheld: number;
  paidGross: number;
  /** money customers put in escrow on active contracts (gross) */
  escrowGross: number;
  /** what will reach the designer from that escrow after commission */
  escrowNet: number;
  paidMilestones: number;
  /** commission for a new customer (by career level) */
  basePct: number;
  baseReason: FeeReason;
  /** customers this designer already finished work with: they get the reduced rate */
  repeatCustomers: User[];
  /** average commission actually withheld, % (null = nothing paid yet) */
  effectivePct: number | null;
}

/** Earnings summary for the designer dashboard. */
export function designerEarnings(designerId: string, db: DB): DesignerEarnings {
  let paidNet = 0;
  let feeWithheld = 0;
  let paidGross = 0;
  let escrowGross = 0;
  let escrowNet = 0;
  let paidMilestones = 0;
  for (const c of db.contracts.filter((x) => x.designerId === designerId)) {
    const money = contractMoney(c, db.milestones.filter((m) => m.contractId === c.id), db);
    paidNet += money.paid.net;
    feeWithheld += money.paid.fee;
    paidGross += money.paid.gross;
    paidMilestones += money.rows.filter((r) => r.m.status === "paid").length;
    if (c.status === "active") {
      escrowGross += money.held.gross;
      escrowNet += money.held.net;
    }
  }
  // "" never matches a customer, so this is the level-based rate a brand-new customer would get.
  const base = feeFor(designerId, "", db);
  const repeatCustomers = db.users.filter((u) => u.role === "company" && isRepeatCustomer(designerId, u.id, db));
  return {
    paidNet,
    feeWithheld,
    paidGross,
    escrowGross,
    escrowNet,
    paidMilestones,
    basePct: base.pct,
    baseReason: base.reason,
    repeatCustomers,
    effectivePct: paidGross ? Math.round((feeWithheld / paidGross) * 1000) / 10 : null,
  };
}

/** One line that explains the commission rule to a designer. */
export function feeRuleLine(): string {
  return `Standart ${STANDARD_FEE_PCT}%. Takroriy mijoz yoki talaba/junior bo‘lsangiz ${REDUCED_FEE_PCT}%. Buyurtmachi komissiya to‘lamaydi.`;
}

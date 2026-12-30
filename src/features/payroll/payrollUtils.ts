import dayjs from "dayjs";
import type { IPayslip } from "./payroll.types";

const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** 28500 -> "₹28,500", 966.67 -> "₹966.67" */
export const money = (n: number) => {
  const value = Number(n) || 0;
  return Number.isInteger(value)
    ? inr.format(value)
    : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(value);
};

export const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

export const monthName = (month: string) => dayjs(`${month}-01`).format("MMMM YYYY");

export const shiftMonth = (month: string, n: number) =>
  dayjs(`${month}-01`).add(n, "month").format("YYYY-MM");

export const dayName = (date: string) => dayjs(date).format("D MMM YYYY");

export const errorText = (err: unknown) =>
  (err as { message?: string })?.message || "Something went wrong";

/** Empty box = 0. NaN when it isn't a valid amount. */
export const toAmount = (text: string) => {
  const clean = text.replace(/,/g, "").trim();
  if (!clean) return 0;
  return /^\d+(\.\d{1,2})?$/.test(clean) ? Number(clean) : NaN;
};

/** Why days were unpaid, e.g. "Absent 1 · Half day 0.5" */
export const unpaidReasons = (p: IPayslip) => {
  if (p.lop_override !== null) return "Set by HR";
  const a = p.attendance;
  return [
    a.unpaidLeaveDays && `Unpaid leave ${a.unpaidLeaveDays}`,
    a.absentDays && `Absent ${a.absentDays}`,
    a.halfDayCut && `Half day ${a.halfDayCut}`,
    a.lateCutDays && `Late ${a.lateCutDays}`,
  ]
    .filter(Boolean)
    .join(" · ");
};

/** Rows shown on a payslip, on screen and in the PDF. */
export const payslipLines = (p: IPayslip) => {
  const { amounts: a } = p;
  const earnings: [string, number][] = [
    ["Basic", a.earned.basic],
    ["HRA", a.earned.hra],
    ["Other allowances", a.earned.allowance],
    ["Bonus", a.bonus],
  ];
  const deductions: [string, number][] = [
    [`Unpaid days (${a.lopDays})`, a.lopAmount],
    ["Other deduction", a.otherDeduction],
  ];
  const shown = (rows: [string, number][]) => rows.filter(([, v]) => v > 0);
  return {
    earnings: shown(earnings),
    deductions: shown(deductions),
    totalEarnings: Math.round((a.earnedGross + a.bonus) * 100) / 100,
    totalDeductions: Math.round((a.lopAmount + a.otherDeduction) * 100) / 100,
  };
};

/** Text boxes on the payroll screens. */
export const inputClass = (error = false) =>
  `proj-input w-full h-11 px-3.5 rounded-xl border bg-[#fafafa] text-sm outline-none transition-all disabled:opacity-60 ${
    error ? "border-red-400" : "border-gray-200"
  }`;

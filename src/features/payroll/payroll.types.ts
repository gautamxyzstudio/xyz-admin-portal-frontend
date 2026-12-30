export type RunStatus = "draft" | "finalised" | "paid";

export interface ISalary {
  id: number;
  effective_month: string; // YYYY-MM
  basic: number;
  hra: number;
  allowance: number;
  gross: number;
  /** false = attendance never cuts this person's salary */
  attendance_based: boolean;
  last_working_day: string | null;
  account_number?: string | null;
}

export interface IPayrollEmployee {
  id: number;
  name: string;
  empCode: string | null;
  designation: string | null;
  department: string | null;
  joining_date: string | null;
  role: string;
  active: boolean;
  photo: string | null;
  salary: ISalary | null;
  upcoming: ISalary | null;
}

export interface ISaveSalaryArgs {
  user: number;
  effective_month: string;
  basic: number;
  hra: number;
  allowance: number;
  attendance_based: boolean;
  last_working_day: string | null;
  account_number: string;
}

export interface IPayslip {
  id: number;
  month: string;
  user_id: number | null;
  employee: {
    name: string;
    empCode: string | null;
    designation: string | null;
    department: string | null;
    joining_date: string | null;
    photo: string | null;
  };
  salary: ISalary;
  attendance: {
    daysInMonth: number;
    employedDays: number;
    presentDays: number;
    paidLeaveDays: number;
    unpaidLeaveDays: number;
    absentDays: number;
    halfDayCut: number;
    lateCount: number;
    lateCutDays: number;
    lopDays: number;
    items: { date: string; days: number; reason: "unpaid_leave" | "absent" | "half_day" }[];
    warnings: string[];
  };
  amounts: {
    gross: number;
    perDay: number;
    earned: { basic: number; hra: number; allowance: number };
    earnedGross: number;
    lopDays: number;
    lopAmount: number;
    bonus: number;
    otherDeduction: number;
    /** missing on payslips calculated before reimbursements existed */
    reimbursement?: number;
    net: number;
  };
  /** unpaid days typed in by HR; null = use the days worked out from attendance */
  lop_override: number | null;
  bonus: number;
  other_deduction: number;
  reimbursement: number;
  note: string;
  /** totals since April, once the month is finalised */
  ytd?: {
    basic: number;
    hra: number;
    allowance: number;
    bonus: number;
    unpaid: number;
    other: number;
  } | null;
}

export interface IMyPayslip extends IPayslip {
  status: RunStatus;
  paid_on: string | null;
}

export interface ICompany {
  name: string;
  subtitle: string;
  address: string;
}

export interface IPayrollRun {
  id: number;
  month: string;
  status: RunStatus;
  calculated_at: string | null;
  finalised_at: string | null;
  paid_on: string | null;
}

export interface IPayrollMonth {
  month: string;
  run: IPayrollRun | null;
  month_finished: boolean;
  payslips: IPayslip[];
  missing_salary: { id: number; name: string }[];
}

export interface IPayrollSettings {
  half_day_min_hours: number;
  late_after: string | null;
  lates_per_cut: number;
  late_cut_days: number;
  company_name: string;
  company_subtitle: string;
  company_address: string;
}

export interface IUpdatePayslipArgs {
  id: number;
  lop_override: number | null;
  bonus: number;
  other_deduction: number;
  reimbursement: number;
  note: string;
}

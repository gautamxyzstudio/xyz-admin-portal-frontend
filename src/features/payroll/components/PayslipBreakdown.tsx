import type React from "react";
import type { IPayslip } from "../payroll.types";
import { money, payslipLines } from "../payrollUtils";

const Column: React.FC<{ title: string; rows: [string, number][]; total: number; empty: string }> = ({
  title,
  rows,
  total,
  empty,
}) => (
  <div className="flex flex-col rounded-xl border border-gray-200 overflow-hidden">
    <p className="px-4 py-2.5 bg-gray-50 text-sm font-semibold text-black-80">{title}</p>
    <dl className="flex-1 px-4 py-3 flex flex-col gap-2 text-sm">
      {rows.length === 0 && <p className="text-black-50">{empty}</p>}
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-black-50">{label}</dt>
          <dd className="font-medium text-black-80 tabular-nums">{money(value)}</dd>
        </div>
      ))}
    </dl>
    <div className="flex justify-between gap-4 px-4 py-2.5 border-t border-gray-200 text-sm font-semibold text-black-80">
      <span>Total</span>
      <span className="tabular-nums">{money(total)}</span>
    </div>
  </div>
);

/** Earnings, deductions and net pay of one payslip. */
const PayslipBreakdown: React.FC<{ payslip: IPayslip }> = ({ payslip }) => {
  const { earnings, deductions, totalEarnings, totalDeductions } = payslipLines(payslip);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3">
        <Column title="Earnings" rows={earnings} total={totalEarnings} empty="No earnings" />
        <Column title="Deductions" rows={deductions} total={totalDeductions} empty="No deductions" />
      </div>
      {!!payslip.amounts.reimbursement && (
        <div className="flex justify-between px-4 text-sm">
          <span className="text-black-50">Reimbursement</span>
          <span className="font-medium text-black-80 tabular-nums">{money(payslip.amounts.reimbursement)}</span>
        </div>
      )}
      <div className="flex justify-between items-center px-4 py-3 rounded-xl bg-primary-20">
        <span className="text-sm font-semibold text-black-80">Net pay</span>
        <span className="text-xl font-bold text-black-80 tabular-nums">{money(payslip.amounts.net)}</span>
      </div>
    </div>
  );
};

export default PayslipBreakdown;

import { useState } from "react";
import { Dialog } from "@mui/material";
import { AlertTriangle, Download, X } from "lucide-react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import CustomButton from "../../../components/CustomButton/CustomButton";
import { useGetPayrollSettingsQuery, useUpdatePayslipMutation } from "../payrollApi";
import type { IPayslip, RunStatus } from "../payroll.types";
import { days, errorText, money, monthName, toAmount, inputClass } from "../payrollUtils";
import { downloadPayslip } from "../payslipPdf";
import PayslipBreakdown from "./PayslipBreakdown";
import { Field, MoneyInput } from "./PayrollFields";

const REASONS = { unpaid_leave: "Unpaid leave", absent: "Absent, no leave", half_day: "Half day, no leave" };

const text = (n: number | null) => (n ? String(n) : "");

/** One employee's payslip. HR can correct it while the month is a draft. */
const PayslipDialog = ({
  payslip,
  status,
  paidOn,
  onClose,
}: {
  payslip: IPayslip;
  status: RunStatus;
  paidOn: string | null;
  onClose: () => void;
}) => {
  const isDraft = status === "draft";
  const { attendance: a, employee } = payslip;
  const [lop, setLop] = useState(payslip.lop_override === null ? "" : String(payslip.lop_override));
  const [bonus, setBonus] = useState(text(payslip.bonus));
  const [other, setOther] = useState(text(payslip.other_deduction));
  const [reimbursement, setReimbursement] = useState(text(payslip.reimbursement));
  const [note, setNote] = useState(payslip.note);
  const [save, { isLoading: isSaving }] = useUpdatePayslipMutation();
  const { data: settings } = useGetPayrollSettingsQuery();

  const lopValue = lop.trim() === "" ? null : toAmount(lop);
  const lopBad = lopValue !== null && !(lopValue <= a.employedDays);
  const bonusBad = Number.isNaN(toAmount(bonus));
  const otherBad = Number.isNaN(toAmount(other));
  const reimbursementBad = Number.isNaN(toAmount(reimbursement));
  const cannotSave = isSaving || lopBad || bonusBad || otherBad || reimbursementBad;

  const handleSave = async () => {
    if (cannotSave) return;
    try {
      await save({
        id: payslip.id,
        lop_override: lopValue,
        bonus: toAmount(bonus),
        other_deduction: toAmount(other),
        reimbursement: toAmount(reimbursement),
        note: note.trim(),
      }).unwrap();
      toast.success("Payslip saved");
      onClose();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const handleDownload = async () => {
    if (!settings) return;
    try {
      await downloadPayslip(
        payslip,
        {
          name: settings.company_name,
          subtitle: settings.company_subtitle,
          address: settings.company_address,
        },
        paidOn,
      );
    } catch {
      toast.error("The PDF couldn't be created. Try again.");
    }
  };

  const facts = [
    ["Present", days(a.presentDays)],
    ["Paid leave", days(a.paidLeaveDays)],
    ["Late arrivals", String(a.lateCount)],
    ["One day's pay", money(payslip.amounts.perDay)],
  ];

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" slotProps={{ paper: { sx: { borderRadius: "16px" } } }}>
      <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-gray-100">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-black-80 truncate">{employee.name}</h2>
          <p className="text-sm text-black-50">
            {[employee.empCode, employee.designation, monthName(payslip.month)].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid place-items-center w-9 h-9 rounded-lg text-black-50 hover:text-primary hover:bg-primary-20 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="px-6 py-5 flex flex-col gap-5 overflow-y-auto">
        {isDraft && a.warnings.length > 0 && (
          <ul className="px-4 py-3 rounded-xl bg-orange-50 text-orange-800 text-sm flex flex-col gap-1.5">
            {a.warnings.map((w) => (
              <li key={w} className="flex gap-2">
                <AlertTriangle size={16} className="shrink-0 mt-0.5" />
                {w}
              </li>
            ))}
          </ul>
        )}

        <PayslipBreakdown payslip={payslip} />

        {payslip.salary.attendance_based ? (
          <div className="flex flex-col gap-3">
            <dl className="grid grid-cols-4 gap-3 text-sm">
              {facts.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-black-50">{label}</dt>
                  <dd className="font-semibold text-black-80">{value}</dd>
                </div>
              ))}
            </dl>
            {(a.items.length > 0 || a.lateCutDays > 0) && (
              <div className="text-sm">
                <p className="font-medium text-black-80 mb-1.5">Unpaid days from attendance: {a.lopDays}</p>
                <ul className="flex flex-wrap gap-2">
                  {a.items.map((i) => (
                    <li key={`${i.date}-${i.reason}`} className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs text-black-80">
                      {dayjs(i.date).format("D MMM")}: {REASONS[i.reason]} ({i.days})
                    </li>
                  ))}
                  {a.lateCutDays > 0 && (
                    <li className="px-2.5 py-1 rounded-lg bg-gray-100 text-xs text-black-80">
                      {a.lateCount} late arrivals ({a.lateCutDays})
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-black-50">Fixed salary. Attendance doesn't change it.</p>
        )}

        {isDraft ? (
          <div className="flex flex-col gap-4 pt-5 border-t border-gray-100">
            <h3 className="text-base font-semibold text-black-80">Corrections</h3>
            <div className="grid grid-cols-4 gap-4">
              <Field
                label="Unpaid days"
                hint={`Leave empty to use attendance (${a.lopDays})`}
                error={lopBad ? `Enter 0 to ${a.employedDays}` : undefined}
              >
                <input
                  inputMode="decimal"
                  value={lop}
                  placeholder={String(a.lopDays)}
                  onChange={(e) => setLop(e.target.value)}
                  className={inputClass(lopBad)}
                />
              </Field>
              <Field label="Bonus" error={bonusBad ? "Enter a valid amount" : undefined}>
                <MoneyInput value={bonus} onChange={setBonus} error={bonusBad} />
              </Field>
              <Field label="Other deduction" error={otherBad ? "Enter a valid amount" : undefined}>
                <MoneyInput value={other} onChange={setOther} error={otherBad} />
              </Field>
              <Field label="Reimbursement" error={reimbursementBad ? "Enter a valid amount" : undefined}>
                <MoneyInput value={reimbursement} onChange={setReimbursement} error={reimbursementBad} />
              </Field>
            </div>
            <Field label="Note" hint="The employee sees this on the payslip">
              <input value={note} maxLength={250} onChange={(e) => setNote(e.target.value)} className={inputClass()} />
            </Field>
          </div>
        ) : (
          payslip.note && <p className="text-sm text-black-80">Note: {payslip.note}</p>
        )}
      </div>

      <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
        {isDraft ? (
          <>
            <CustomButton label="Cancel" buttonStyle="secondary" onClick={onClose} />
            <CustomButton
              label={isSaving ? "Saving…" : "Save payslip"}
              buttonStyle={cannotSave ? "disabled" : "primary"}
              disabled={cannotSave}
              onClick={handleSave}
            />
          </>
        ) : (
          <CustomButton
            label="Download PDF"
            icon={<Download size={16} />}
            buttonStyle={settings ? "primary" : "disabled"}
            disabled={!settings}
            onClick={handleDownload}
          />
        )}
      </div>
    </Dialog>
  );
};

export default PayslipDialog;

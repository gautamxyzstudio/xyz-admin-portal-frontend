import { useState } from "react";
import { Dialog } from "@mui/material";
import { ChevronLeft, ChevronRight, Trash2, X } from "lucide-react";
import { toast } from "react-toastify";
import CustomButton from "../../../components/CustomButton/CustomButton";
import ThemedDatePicker from "../../../components/ThemedDatePicker";
import { localToday } from "../../../components/themedDates";
import { confirmDelete } from "../../../utils/confirmDelete";
import { useDeleteSalaryMutation, useGetSalaryHistoryQuery, useSaveSalaryMutation } from "../payrollApi";
import type { IPayrollEmployee, ISalary } from "../payroll.types";
import { errorText, inputClass, money, monthName, shiftMonth, toAmount } from "../payrollUtils";
import { Field, MoneyInput } from "./PayrollFields";

const text = (n?: number) => (n ? String(n) : "");

const SalaryDialog = ({ employee, onClose }: { employee: IPayrollEmployee; onClose: () => void }) => {
  const current = employee.salary ?? employee.upcoming;
  const thisMonth = localToday().slice(0, 7);
  // a first salary usually covers the month being prepared, so start with this one
  const [month, setMonth] = useState(current?.effective_month ?? thisMonth);
  const [basic, setBasic] = useState(text(current?.basic));
  const [hra, setHra] = useState(text(current?.hra));
  const [allowance, setAllowance] = useState(text(current?.allowance));
  // Management usually doesn't mark attendance, so don't cut their pay by default
  const [attendanceBased, setAttendanceBased] = useState(
    current ? current.attendance_based : employee.role !== "Management",
  );
  const [account, setAccount] = useState(current?.account_number ?? "");
  const [lastDay, setLastDay] = useState(current?.last_working_day ?? "");

  const { data: history = [] } = useGetSalaryHistoryQuery(employee.id);
  const [save, { isLoading: isSaving }] = useSaveSalaryMutation();
  const [remove] = useDeleteSalaryMutation();

  const parts = [basic, hra, allowance].map(toAmount);
  const invalid = parts.map((n) => Number.isNaN(n));
  const gross = parts.reduce((s, n) => s + (Number.isNaN(n) ? 0 : n), 0);
  const accountBad = !!account.trim() && !/^\d{6,20}$/.test(account.replace(/[\s-]/g, ""));
  const canSave = !isSaving && !accountBad && !invalid.includes(true) && gross > 0;
  const replaces = history.some((h) => h.effective_month === month);

  const load = (s: ISalary) => {
    setMonth(s.effective_month);
    setBasic(text(s.basic));
    setHra(text(s.hra));
    setAllowance(text(s.allowance));
    setAttendanceBased(s.attendance_based);
    setLastDay(s.last_working_day ?? "");
    setAccount(s.account_number ?? "");
  };

  const handleSave = async () => {
    try {
      await save({
        user: employee.id,
        effective_month: month,
        basic: parts[0],
        hra: parts[1],
        allowance: parts[2],
        attendance_based: attendanceBased,
        last_working_day: lastDay || null,
        account_number: account,
      }).unwrap();
      toast.success("Salary saved");
      onClose();
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const handleDelete = async (s: ISalary) => {
    if (!(await confirmDelete({ itemName: `the salary from ${monthName(s.effective_month)}` }))) return;
    try {
      await remove(s.id).unwrap();
      toast.success("Salary entry deleted");
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const arrow =
    "grid place-items-center w-9 h-9 rounded-lg text-black-50 hover:text-primary hover:bg-primary-20 transition-colors cursor-pointer";

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: "16px" } } }}>
      <div className="flex items-start justify-between gap-4 px-6 pt-5 pb-4 border-b border-gray-100">
        <div className="min-w-0">
          <h2 className="text-xl font-semibold text-black-80 truncate">{employee.name}</h2>
          <p className="text-sm text-black-50">
            {[employee.empCode, employee.designation].filter(Boolean).join(" · ") || "Monthly salary"}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className={arrow}>
          <X size={18} />
        </button>
      </div>

      <div className="px-6 py-5 flex flex-col gap-5 overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-black-80">Applies from</p>
            <p className="text-xs text-black-50 mt-0.5">
              {replaces ? "Replaces the entry for this month" : "For a raise, choose the month it starts"}
            </p>
          </div>
          <div className="flex items-center rounded-xl border border-gray-200">
            <button type="button" className={arrow} onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Earlier month">
              <ChevronLeft size={18} />
            </button>
            <span className="w-36 text-center text-sm font-semibold text-black-80" aria-live="polite">
              {monthName(month)}
            </span>
            <button type="button" className={arrow} onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Later month">
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <Field label="Basic" error={invalid[0] ? "Enter a valid amount" : undefined}>
            <MoneyInput value={basic} onChange={setBasic} error={invalid[0]} />
          </Field>
          <Field label="HRA" error={invalid[1] ? "Enter a valid amount" : undefined}>
            <MoneyInput value={hra} onChange={setHra} error={invalid[1]} />
          </Field>
          <Field label="Other allowances" error={invalid[2] ? "Enter a valid amount" : undefined}>
            <MoneyInput value={allowance} onChange={setAllowance} error={invalid[2]} />
          </Field>
        </div>
        <div className="flex justify-between items-center px-4 py-3 rounded-xl bg-primary-20">
          <span className="text-sm font-semibold text-black-80">Monthly salary</span>
          <span className="text-lg font-bold text-black-80 tabular-nums">{money(gross)}</span>
        </div>

        <Field
          label="Bank account number"
          hint="Shown on the payslip"
          error={accountBad ? "Enter 6 to 20 digits" : undefined}
        >
          <input
            inputMode="numeric"
            autoComplete="off"
            value={account}
            onChange={(e) => setAccount(e.target.value)}
            className={inputClass(accountBad)}
          />
        </Field>

        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={attendanceBased}
            onChange={(e) => setAttendanceBased(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[var(--primary)] cursor-pointer"
          />
          <span>
            <span className="block text-sm font-medium text-black-80">Cut salary for unpaid days</span>
            <span className="block text-xs text-black-50 mt-0.5">
              Turn this off for someone who doesn't mark attendance
            </span>
          </span>
        </label>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-black-80">Last working day</span>
          <ThemedDatePicker value={lastDay} onChange={setLastDay} clearable placeholder="Only if they're leaving" />
        </div>

        {history.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-black-80 mb-2">Salary history</h3>
            <ul className="rounded-xl border border-gray-200 divide-y divide-gray-100">
              {history.map((h) => (
                <li key={h.id} className="flex items-center gap-3 px-4 py-2 text-sm">
                  <button
                    type="button"
                    onClick={() => load(h)}
                    className="flex-1 flex justify-between text-left hover:text-primary cursor-pointer"
                  >
                    <span>From {monthName(h.effective_month)}</span>
                    <b className="tabular-nums">{money(h.gross)}</b>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(h)}
                    aria-label={`Delete salary from ${monthName(h.effective_month)}`}
                    className="grid place-items-center w-8 h-8 rounded-lg text-black-50 hover:text-red-600 hover:bg-rose-50 transition-colors cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-100">
        <CustomButton label="Cancel" buttonStyle="secondary" onClick={onClose} />
        <CustomButton
          label={isSaving ? "Saving…" : "Save salary"}
          buttonStyle={canSave ? "primary" : "disabled"}
          disabled={!canSave}
          onClick={handleSave}
        />
      </div>
    </Dialog>
  );
};

export default SalaryDialog;

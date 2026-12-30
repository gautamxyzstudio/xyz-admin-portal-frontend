import { useState } from "react";
import { CircularProgress } from "@mui/material";
import { AlertTriangle, ChevronLeft, ChevronRight, Lock, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import CustomButton from "../../../components/CustomButton/CustomButton";
import ThemedTable, { PersonCell, Pill, type ThemedColumn } from "../../../components/ThemedTable";
import { localToday } from "../../../components/themedDates";
import { useGetPayrollMonthQuery, usePayrollActionMutation } from "../payrollApi";
import type { IPayslip, RunStatus } from "../payroll.types";
import { dayName, errorText, money, monthName, shiftMonth, unpaidReasons } from "../payrollUtils";
import { LoadError } from "./PayrollFields";
import PayslipDialog from "./PayslipDialog";

const STATUS: Record<RunStatus, { label: string; tone: "orange" | "blue" | "green" }> = {
  draft: { label: "Draft", tone: "orange" },
  finalised: { label: "Finalised", tone: "blue" },
  paid: { label: "Paid", tone: "green" },
};

const ask = async (title: string, text: string, confirmButtonText: string) =>
  (
    await Swal.fire({
      title,
      text,
      icon: "question",
      showCancelButton: true,
      confirmButtonText,
      cancelButtonText: "Cancel",
      confirmButtonColor: "#F17C04",
      cancelButtonColor: "#E0E0E0",
      reverseButtons: true,
      customClass: {
        container: "swal-top-container",
        popup: "swal-rounded-popup",
        cancelButton: "swal-cancel-button",
      },
    })
  ).isConfirmed;

const columns: ThemedColumn<IPayslip>[] = [
  {
    key: "employee",
    header: "Employee",
    width: "minmax(190px,2fr)",
    render: (p) => (
      <PersonCell
        name={p.employee.name}
        photo={p.employee.photo}
        sub={[p.employee.empCode, p.employee.designation].filter(Boolean).join(" · ")}
      />
    ),
  },
  {
    key: "gross",
    header: "Monthly salary",
    align: "right",
    render: (p) => (
      <div>
        <p>{money(p.amounts.gross)}</p>
        {p.attendance.employedDays < p.attendance.daysInMonth && (
          <p className="text-[11px] text-black-50">
            for {p.attendance.employedDays} of {p.attendance.daysInMonth} days
          </p>
        )}
      </div>
    ),
  },
  {
    key: "unpaid",
    header: "Unpaid days",
    width: "minmax(130px,1.3fr)",
    render: (p) => (
      <div className="min-w-0">
        <p className="font-medium">{p.amounts.lopDays}</p>
        <p className="text-[11px] text-black-50 truncate">{unpaidReasons(p)}</p>
      </div>
    ),
  },
  {
    key: "deducted",
    header: "Deducted",
    align: "right",
    render: (p) => money(p.amounts.lopAmount + p.amounts.otherDeduction),
  },
  { key: "bonus", header: "Bonus", align: "right", width: "0.8fr", render: (p) => money(p.amounts.bonus) },
  {
    key: "net",
    header: "Net pay",
    align: "right",
    render: (p) => <b className={p.amounts.net < 0 ? "text-red-600" : ""}>{money(p.amounts.net)}</b>,
  },
];

const MonthlyPayroll = ({ onAddSalaries }: { onAddSalaries: () => void }) => {
  const today = localToday();
  const thisMonth = today.slice(0, 7);
  // payroll is normally prepared for the month that just ended or is ending
  const [month, setMonth] = useState(Number(today.slice(8)) < 20 ? shiftMonth(thisMonth, -1) : thisMonth);
  const [openId, setOpenId] = useState<number | null>(null);

  const { currentData: data, isFetching, isError, refetch } = useGetPayrollMonthQuery(month, {
    refetchOnMountOrArgChange: true,
  });
  const [runAction, { isLoading: isWorking }] = usePayrollActionMutation();

  const run = data?.run ?? null;
  const payslips = data?.payslips ?? [];
  const isDraft = run?.status === "draft";
  const withWarnings = payslips.filter((p) => p.attendance.warnings.length > 0).length;
  const total = (pick: (p: IPayslip) => number) => payslips.reduce((sum, p) => sum + pick(p), 0);
  const opened = payslips.find((p) => p.id === openId);

  const act = async (action: "calculate" | "finalise" | "reopen" | "paid", done: string) => {
    try {
      await runAction({ month, action }).unwrap();
      toast.success(done);
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const finalise = async () => {
    const notes = [
      data && !data.month_finished && `${monthName(month)} isn't over yet, so salary is only counted up to the day you last calculated. Recalculate after the month ends to pay the full month.`,
      withWarnings > 0 && `${withWarnings} payslip(s) still have something to check.`,
      "Payslips will be locked. Employees can't see them in the portal.",
    ].filter(Boolean);
    if (await ask(`Finalise ${monthName(month)}?`, notes.join(" "), "Finalise payroll")) {
      await act("finalise", "Payroll finalised");
    }
  };

  const reopen = async () => {
    if (
      await ask(
        `Reopen ${monthName(month)}?`,
        `${run?.status === "paid" ? "The paid mark and payment date will be removed. Any money already sent isn't returned. " : ""}It goes back to draft so you can recalculate and make changes.`,
        "Reopen payroll",
      )
    ) {
      await act("reopen", "Payroll reopened");
    }
  };

  const markPaid = async () => {
    if (
      await ask(
        `Mark ${monthName(month)} as paid?`,
        `This records today as the payment date. The portal doesn't send any money.`,
        "Mark as paid",
      )
    ) {
      await act("paid", "Payroll marked as paid");
    }
  };

  const navButton =
    "grid place-items-center w-9 h-9 rounded-lg text-black-50 hover:text-primary hover:bg-primary-20 transition-colors cursor-pointer disabled:opacity-30 disabled:pointer-events-none";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <button type="button" className={navButton} onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <span className="w-40 text-center text-base font-semibold text-black-80" aria-live="polite">
            {monthName(month)}
          </span>
          <button
            type="button"
            className={navButton}
            disabled={month >= thisMonth}
            onClick={() => setMonth(shiftMonth(month, 1))}
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
          {run && (
            <span className="ml-2 inline-flex items-center gap-2">
              <Pill tone={STATUS[run.status].tone}>
                {run.status !== "draft" && <Lock size={11} />}
                {STATUS[run.status].label}
              </Pill>
              {run.paid_on && <span className="text-xs text-black-50">on {dayName(run.paid_on)}</span>}
            </span>
          )}
          {isFetching && data && <CircularProgress size={14} sx={{ color: "var(--primary)", ml: 1 }} />}
        </div>

        {run && (
          <div className="flex items-center gap-3">
            {isDraft && (
              <>
                <CustomButton
                  label={isWorking ? "Working…" : "Recalculate"}
                  icon={<RefreshCw size={16} />}
                  buttonStyle="secondary"
                  disabled={isWorking}
                  onClick={() => act("calculate", "Payroll recalculated")}
                />
                <CustomButton
                  label="Finalise payroll"
                  buttonStyle={isWorking || !payslips.length ? "disabled" : "primary"}
                  disabled={isWorking || !payslips.length}
                  onClick={finalise}
                />
              </>
            )}
            {!isDraft && (
              <CustomButton label="Reopen" buttonStyle="secondary" disabled={isWorking} onClick={reopen} />
            )}
            {run.status === "finalised" && (
              <CustomButton
                label="Mark as paid"
                buttonStyle={isWorking ? "disabled" : "primary"}
                disabled={isWorking}
                onClick={markPaid}
              />
            )}
          </div>
        )}
      </div>

      {isError && !data ? (
        <LoadError text="Payroll didn't load" onRetry={refetch} />
      ) : !data ? (
        <div className="flex justify-center py-24">
          <CircularProgress size={28} sx={{ color: "var(--primary)" }} />
        </div>
      ) : (
        <>
          {(!run || isDraft) && data.missing_salary.length > 0 && (
            <div className="flex gap-2 px-4 py-3 rounded-xl bg-orange-50 text-orange-800 text-sm">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" />
              <p>
                No salary entered for {data.missing_salary.map((m) => m.name).join(", ")}. They're left out of this
                payroll.{" "}
                <button type="button" onClick={onAddSalaries} className="font-semibold underline cursor-pointer">
                  Add salaries
                </button>
              </p>
            </div>
          )}

          {!run ? (
            <div className="py-16 flex flex-col items-center text-center gap-4">
              <div>
                <p className="text-base font-semibold text-black-80">{monthName(month)} hasn't been calculated yet</p>
                <p className="text-sm text-black-50 mt-1">
                  You can check and correct every payslip before you finalise.
                </p>
              </div>
              <CustomButton
                label={isWorking ? "Calculating…" : "Calculate payroll"}
                buttonStyle={isWorking ? "disabled" : "primary"}
                disabled={isWorking}
                onClick={() => act("calculate", "Payroll calculated")}
              />
            </div>
          ) : (
            <>
              <dl className="grid grid-cols-4 gap-3">
                {[
                  ["Employees", String(payslips.length)],
                  ["Total salary", money(total((p) => p.amounts.earnedGross + p.amounts.bonus))],
                  ["Total deducted", money(total((p) => p.amounts.lopAmount + p.amounts.otherDeduction))],
                  ["Total to pay", money(total((p) => p.amounts.net))],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-3 rounded-xl border border-gray-200">
                    <dt className="text-xs text-black-50">{label}</dt>
                    <dd className="mt-1 text-xl font-bold text-black-80 tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <ThemedTable
                columns={
                  isDraft
                    ? [
                        ...columns,
                        {
                          key: "check",
                          header: "Check",
                          width: "90px",
                          render: (p) =>
                            p.attendance.warnings.length > 0 ? (
                              <Pill tone="orange">
                                <AlertTriangle size={12} />
                                {p.attendance.warnings.length}
                              </Pill>
                            ) : null,
                        },
                      ]
                    : columns
                }
                rows={payslips}
                rowKey={(p) => p.id}
                minWidth={820}
                onRowClick={(p) => setOpenId(p.id)}
                emptyTitle="No payslips this month"
                emptySubtitle="Add salaries, then recalculate."
              />
            </>
          )}
        </>
      )}

      {opened && run && (
        <PayslipDialog payslip={opened} status={run.status} paidOn={run.paid_on} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
};

export default MonthlyPayroll;

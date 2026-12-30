import { useState } from "react";
import { CircularProgress } from "@mui/material";
import { Download, ReceiptIndianRupee } from "lucide-react";
import { toast } from "react-toastify";
import CustomBox from "../../../components/CustomBox/CustomBox";
import CustomButton from "../../../components/CustomButton/CustomButton";
import { useGetMyPayslipsQuery } from "../payrollApi";
import { dayName, money, monthName } from "../payrollUtils";
import { downloadPayslip } from "../payslipPdf";
import PayslipBreakdown from "../components/PayslipBreakdown";
import { LoadError } from "../components/PayrollFields";

/** The logged-in person's own payslips, once HR has finalised the month. */
const MyPayslips = () => {
  const [pickedId, setPickedId] = useState<number | null>(null);
  const { data, isError, refetch } = useGetMyPayslipsQuery(undefined, { refetchOnMountOrArgChange: true });

  const payslips = data?.payslips ?? [];
  const selected = payslips.find((p) => p.id === pickedId) ?? payslips[0];

  const handleDownload = async () => {
    if (!data || !selected) return;
    try {
      await downloadPayslip(selected, data.company, selected.paid_on);
    } catch {
      toast.error("The PDF couldn't be created. Try again.");
    }
  };

  return (
    <CustomBox customClasses="w-full p-5 flex flex-col gap-5">
      <h2 className="text-2xl font-semibold text-black-80">My payslips</h2>

      {isError && !data ? (
        <LoadError text="Your payslips didn't load" onRetry={refetch} />
      ) : !data ? (
        <div className="flex justify-center py-24">
          <CircularProgress size={28} sx={{ color: "var(--primary)" }} />
        </div>
      ) : !selected ? (
        <div className="flex flex-col items-center text-center py-20">
          <span className="grid place-items-center w-12 h-12 rounded-2xl bg-primary-20 text-primary mb-3">
            <ReceiptIndianRupee size={22} />
          </span>
          <p className="text-sm font-semibold text-black-80">No payslips yet</p>
          <p className="text-xs text-black-50 mt-1">Each month's payslip appears here once HR finalises it.</p>
        </div>
      ) : (
        <div className="flex gap-6 items-start">
          <ul className="w-60 shrink-0 flex flex-col gap-1">
            {payslips.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={p.id === selected.id}
                  onClick={() => setPickedId(p.id)}
                  className={`w-full flex justify-between px-3.5 py-2.5 rounded-xl text-sm text-left transition-colors cursor-pointer ${
                    p.id === selected.id ? "bg-primary-20 font-semibold text-black-80" : "text-black-80 hover:bg-gray-50"
                  }`}
                >
                  <span>{monthName(p.month)}</span>
                  <span className="tabular-nums">{money(p.amounts.net)}</span>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex-1 min-w-0 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-black-80">{monthName(selected.month)}</h3>
                <p className="text-sm text-black-50">
                  {selected.status === "paid" && selected.paid_on ? `Paid on ${dayName(selected.paid_on)}` : "Payment pending"}
                </p>
              </div>
              <CustomButton label="Download PDF" icon={<Download size={16} />} onClick={handleDownload} />
            </div>
            <PayslipBreakdown payslip={selected} />
            {selected.amounts.lopDays > 0 && (
              <p className="text-sm text-black-50">
                One unpaid day is {money(selected.amounts.perDay)}, your monthly salary divided by{" "}
                {selected.attendance.daysInMonth} days.
              </p>
            )}
            {selected.note && <p className="text-sm text-black-80">Note: {selected.note}</p>}
          </div>
        </div>
      )}
    </CustomBox>
  );
};

export default MyPayslips;

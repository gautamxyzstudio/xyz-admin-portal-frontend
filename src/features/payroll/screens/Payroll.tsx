import { useState } from "react";
import CustomBox from "../../../components/CustomBox/CustomBox";
import MonthlyPayroll from "../components/MonthlyPayroll";
import Salaries from "../components/Salaries";
import PayrollSettings from "../components/PayrollSettings";

const TABS = [
  { value: "month", label: "Monthly payroll" },
  { value: "salaries", label: "Salaries" },
  { value: "settings", label: "Settings" },
] as const;

type Tab = (typeof TABS)[number]["value"];

/** HR and Management only (the API checks this too). */
const Payroll = () => {
  const [tab, setTab] = useState<Tab>("month");

  return (
    <CustomBox customClasses="w-full p-5 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold text-black-80">Payroll</h2>
        <div className="inline-flex p-1 rounded-xl bg-gray-100" role="group" aria-label="Payroll section">
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                tab === value ? "bg-white text-primary shadow-sm" : "text-black-50 hover:text-black-80"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "month" && <MonthlyPayroll onAddSalaries={() => setTab("salaries")} />}
      {tab === "salaries" && <Salaries />}
      {tab === "settings" && <PayrollSettings />}
    </CustomBox>
  );
};

export default Payroll;

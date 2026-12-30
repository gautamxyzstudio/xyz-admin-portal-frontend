import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import ThemedTable, { PersonCell, Pill, type ThemedColumn } from "../../../components/ThemedTable";
import { useGetPayrollEmployeesQuery } from "../payrollApi";
import type { IPayrollEmployee } from "../payroll.types";
import { dayName, money, monthName, inputClass } from "../payrollUtils";
import { LoadError } from "./PayrollFields";
import SalaryDialog from "./SalaryDialog";

const part = (key: "basic" | "hra" | "allowance", header: string): ThemedColumn<IPayrollEmployee> => ({
  key,
  header,
  align: "right",
  render: (e) => (e.salary ? money(e.salary[key]) : "–"),
});

const columns: ThemedColumn<IPayrollEmployee>[] = [
  {
    key: "employee",
    header: "Employee",
    width: "minmax(190px,2fr)",
    render: (e) => (
      <PersonCell name={e.name} photo={e.photo} sub={[e.empCode, e.designation].filter(Boolean).join(" · ")} />
    ),
  },
  part("basic", "Basic"),
  part("hra", "HRA"),
  part("allowance", "Allowances"),
  {
    key: "gross",
    header: "Monthly salary",
    align: "right",
    render: (e) => (e.salary ? <b>{money(e.salary.gross)}</b> : <Pill tone="orange">Not set</Pill>),
  },
  {
    key: "info",
    header: "Details",
    width: "minmax(150px,1.4fr)",
    render: (e) => (
      <div className="text-xs text-black-50 min-w-0">
        {e.salary?.last_working_day && <p>Last day {dayName(e.salary.last_working_day)}</p>}
        {e.salary && !e.salary.attendance_based && <p>Fixed, not cut by attendance</p>}
        {e.upcoming && (
          <p>
            {money(e.upcoming.gross)} from {monthName(e.upcoming.effective_month)}
          </p>
        )}
      </div>
    ),
  },
];

const Salaries = () => {
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<IPayrollEmployee | null>(null);
  const { data = [], isFetching, isError, refetch } = useGetPayrollEmployeesQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = q
      ? data.filter((e) => `${e.name} ${e.empCode ?? ""} ${e.department ?? ""}`.toLowerCase().includes(q))
      : [...data];
    // people without a salary first: they still need one
    return list.sort((a, b) => Number(!!a.salary) - Number(!!b.salary) || a.name.localeCompare(b.name));
  }, [data, search]);

  if (isError && !data.length) return <LoadError text="Salaries didn't load" onRetry={refetch} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-black-50">Click an employee to set or change their salary.</p>
        <span className="relative w-64">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-black-50" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search employee"
            aria-label="Search employee"
            className={`${inputClass()} pl-9!`}
          />
        </span>
      </div>
      <ThemedTable
        columns={columns}
        rows={rows}
        rowKey={(e) => e.id}
        loading={isFetching}
        minWidth={860}
        onRowClick={setEditing}
        emptyTitle="No employees found"
      />
      {editing && <SalaryDialog employee={editing} onClose={() => setEditing(null)} />}
    </div>
  );
};

export default Salaries;

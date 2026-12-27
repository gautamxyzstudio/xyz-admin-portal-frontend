import React from "react";
import ThemedDropdown from "../../../components/ThemedDropdown";
import type { TaskStatus } from "../taskApi";

/** Status field of the Create / Edit Task popups. */
const StatusDropdown: React.FC<{
  value: TaskStatus;
  onChange: (next: TaskStatus) => void;
  options: { id: TaskStatus; label: string; dot: string }[];
}> = ({ value, onChange, options }) => (
  <div>
    <label className="text-xs font-semibold text-slate-800 block mb-1.5">
      Status <span className="text-rose-500">*</span>
    </label>
    <ThemedDropdown
      value={value}
      onChange={onChange}
      variant="field"
      ariaLabel="Status"
      options={options.map((opt) => ({
        value: opt.id,
        searchText: opt.label,
        label: (
          <span className="inline-flex items-center gap-2.5">
            <span className={`w-2 h-2 rounded-full ${opt.dot}`} />
            <span className="font-medium">{opt.label}</span>
          </span>
        ),
      }))}
    />
  </div>
);

export default StatusDropdown;

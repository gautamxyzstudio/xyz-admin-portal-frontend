import React from "react";
import { Repeat } from "lucide-react";

export type RepeatValue = "none" | "daily" | "weekdays" | "weekly" | "monthly";

const OPTIONS: { id: RepeatValue; label: string; hint: string }[] = [
  { id: "none", label: "Does not repeat", hint: "" },
  { id: "daily", label: "Daily", hint: "A new copy is created every day." },
  { id: "weekdays", label: "Mon – Fri", hint: "A new copy is created every weekday (Monday to Friday)." },
  { id: "weekly", label: "Weekly", hint: "A new copy is created every week on today's weekday." },
  { id: "monthly", label: "Monthly", hint: "A new copy is created every month on today's date." },
];

export const REPEAT_LABELS: Record<string, string> = {
  daily: "Repeats daily",
  weekdays: "Repeats Mon–Fri",
  weekly: "Repeats weekly",
  monthly: "Repeats monthly",
};

/** "Repeat" option for a task: makes a fresh copy of it on a schedule (just after midnight IST). */
const RepeatPicker: React.FC<{
  value: RepeatValue;
  onChange: (next: RepeatValue) => void;
  /** this task is itself a copy made by a recurring task */
  isCopy?: boolean;
}> = ({ value, onChange, isCopy }) => {
  if (isCopy) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
        <Repeat size={14} className="text-primary shrink-0" />
        This task was created automatically by a recurring task.
      </div>
    );
  }

  const hint = OPTIONS.find((o) => o.id === value)?.hint;
  return (
    <div>
      <label className="text-xs font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5">
        <Repeat size={13} className="text-slate-500" />
        Repeat
      </label>
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((opt) => {
          const selected = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                selected
                  ? "border-primary bg-[#fff6ef] text-primary shadow-[0_0_0_1px_#ff7300]"
                  : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {hint && (
        <p className="mt-1.5 text-[11px] text-slate-500">
          {hint} Copies start as Planned and are due that day.
        </p>
      )}
    </div>
  );
};

export default RepeatPicker;

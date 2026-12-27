import React from "react";
import dayjs from "dayjs";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronDown, Repeat, X } from "lucide-react";
import ThemedCalendar from "../../../components/ThemedCalendar";
import ThemedDatePicker from "../../../components/ThemedDatePicker";
import ThemedDropdown from "../../../components/ThemedDropdown";
import { localToday, shiftDayStr } from "../../../components/themedDates";
import { useThemedPopover } from "../../../components/useThemedPopover";
import {
  defaultRule,
  nextRepeatDays,
  WEEK_OF_MONTH_OPTIONS,
  WEEKDAY_OPTIONS,
  type RepeatFrequency,
  type RepeatRule,
} from "../utils/repeatRule";

const OPTIONS: { value: RepeatFrequency; label: string }[] = [
  { value: "none", label: "Does not repeat" },
  { value: "daily", label: "Daily" },
  { value: "weekdays", label: "Mon – Fri" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "custom-weekly", label: "Custom weeks (e.g. every 2 weeks on Monday)" },
  { value: "custom-monthly", label: "Weekday of the month (e.g. 2nd Monday)" },
  { value: "month-days", label: "Dates of the month (e.g. 5th and 20th)" },
  { value: "dates", label: "Pick dates on calendar" },
];

const INTERVALS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
  value: n,
  label: n === 1 ? "Every week" : `Every ${n} weeks`,
}));

const MONTH_DAYS = Array.from({ length: 31 }, (_, i) => ({ id: i + 1, label: String(i + 1) }));
const MAX_DATES = 100;

const LABEL = "text-xs font-semibold text-slate-800 mb-1.5 flex items-center gap-1.5";
const SUB_LABEL = "text-[11px] font-semibold text-slate-500 block mb-1.5";

const toggleIn = <T,>(list: T[] | undefined, item: T): T[] =>
  list?.includes(item) ? list.filter((x) => x !== item) : [...(list ?? []), item];

/** Row / grid of on-off buttons */
const Toggles: React.FC<{
  options: { id: number; label: string }[];
  value?: number[];
  onChange: (next: number[]) => void;
  ariaLabel: string;
  className?: string;
}> = ({ options, value, onChange, ariaLabel, className = "flex flex-wrap gap-1.5" }) => (
  <div role="group" aria-label={ariaLabel} className={className}>
    {options.map((opt) => {
      const on = !!value?.includes(opt.id);
      return (
        <button
          key={opt.id}
          type="button"
          aria-pressed={on}
          onClick={() => onChange(toggleIn(value, opt.id).sort((a, b) => a - b))}
          className={`min-w-9 px-2 py-1.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
            on
              ? "border-primary bg-[#fff6ef] text-primary"
              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

/** Calendar field where several days can be clicked on and off */
const MultiDateField: React.FC<{ value: string[]; onChange: (next: string[]) => void }> = ({
  value,
  onChange,
}) => {
  const { open, closing, isOpen, toggle, hide, bindTrigger, bindPop, pos, portalEl } =
    useThemedPopover({ estHeight: 340 });
  const tomorrow = shiftDayStr(localToday(), 1);
  const flip = (day: string) => {
    if (!value.includes(day) && value.length >= MAX_DATES) return;
    onChange(toggleIn(value, day).sort());
  };

  return (
    <div className="relative block w-full">
      <button
        type="button"
        ref={bindTrigger}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={toggle}
        className={`tdd-trigger tdd-field tdd-full ${isOpen ? "tdd-open" : ""}`}
      >
        <CalendarDays size={16} className="tdr-icon shrink-0" />
        <span className={`min-w-0 flex-1 truncate text-left ${value.length ? "" : "tdd-placeholder"}`}>
          {value.length ? `${value.length} date${value.length === 1 ? "" : "s"} selected` : "Select dates"}
        </span>
        <ChevronDown size={16} className="tdd-chevron shrink-0" />
      </button>
      {open &&
        createPortal(
          <div
            ref={bindPop}
            role="dialog"
            aria-label="Choose dates"
            style={{ ...pos.style, minWidth: undefined, width: undefined, maxHeight: undefined }}
            className={`tdd-menu tdr-panel ${pos.placement === "top" ? "tdd-up" : ""} ${
              closing ? "tdd-menu-out" : "tdd-menu-in"
            }`}
          >
            <ThemedCalendar
              from={null}
              to={null}
              selectedDays={value}
              initial={value.find((d) => d >= tomorrow) ?? tomorrow}
              min={tomorrow}
              onPick={flip}
              footer={
                <>
                  <span className="text-[11px] text-black-50">{value.length} selected</span>
                  <div className="flex gap-1">
                    {value.length > 0 && (
                      <button type="button" className="tdr-chip tdr-chip-muted" onClick={() => onChange([])}>
                        Clear
                      </button>
                    )}
                    <button type="button" className="tdr-chip" onClick={hide}>
                      Done
                    </button>
                  </div>
                </>
              }
            />
          </div>,
          portalEl,
        )}
    </div>
  );
};

/** "Repeat" option for a task: makes a fresh copy of it on a schedule (just after midnight IST). */
const RepeatPicker: React.FC<{
  value: RepeatRule;
  onChange: (next: RepeatRule) => void;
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

  const { frequency } = value;
  const patch = (next: Partial<RepeatRule>) => onChange({ ...value, ...next });
  const next = nextRepeatDays(value);

  return (
    <div>
      <div className={`grid gap-4 ${frequency === "none" ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
        <div className="min-w-0">
          <label className={LABEL}>
            <Repeat size={13} className="text-slate-500" />
            Repeat
          </label>
          <ThemedDropdown
            value={frequency}
            onChange={(f) => onChange(defaultRule(f, value.startDate))}
            variant="field"
            searchable={false}
            ariaLabel="Repeat"
            options={OPTIONS}
          />
        </div>

        {frequency !== "none" && (
          <div className="min-w-0">
            <label className={LABEL}>{frequency === "dates" ? "Dates" : "Starts on"}</label>
            {frequency === "dates" ? (
              <MultiDateField value={value.dates ?? []} onChange={(dates) => patch({ dates })} />
            ) : (
              <ThemedDatePicker
                value={value.startDate || localToday()}
                onChange={(startDate) => patch({ startDate })}
                min={localToday()}
                format={(d) => dayjs(d).format("ddd, DD MMM YYYY")}
              />
            )}
          </div>
        )}
      </div>

      {frequency === "custom-weekly" && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="min-w-0">
            <span className={SUB_LABEL}>How often</span>
            <ThemedDropdown
              value={value.interval ?? 2}
              onChange={(interval) => patch({ interval })}
              variant="field"
              ariaLabel="How often"
              options={INTERVALS}
            />
          </div>
          <div className="min-w-0">
            <span className={SUB_LABEL}>On</span>
            <Toggles
              ariaLabel="Weekdays"
              options={WEEKDAY_OPTIONS}
              value={value.weekdays}
              onChange={(weekdays) => patch({ weekdays })}
            />
          </div>
        </div>
      )}

      {frequency === "custom-monthly" && (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <div className="min-w-0">
            <span className={SUB_LABEL}>Week of the month</span>
            <Toggles
              ariaLabel="Week of the month"
              options={WEEK_OF_MONTH_OPTIONS}
              value={value.weeksOfMonth}
              onChange={(weeksOfMonth) => patch({ weeksOfMonth })}
            />
          </div>
          <div className="min-w-0">
            <span className={SUB_LABEL}>On</span>
            <Toggles
              ariaLabel="Weekdays"
              options={WEEKDAY_OPTIONS}
              value={value.weekdays}
              onChange={(weekdays) => patch({ weekdays })}
            />
          </div>
        </div>
      )}

      {frequency === "month-days" && (
        <div className="mt-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <span className={SUB_LABEL}>Every month on</span>
          <Toggles
            ariaLabel="Dates of the month"
            className="grid grid-cols-7 gap-1.5 max-w-sm"
            options={MONTH_DAYS}
            value={value.monthDays}
            onChange={(monthDays) => patch({ monthDays })}
          />
          {value.monthDays?.some((n) => n > 28) && (
            <p className="mt-2 text-[11px] text-slate-500">
              In shorter months the copy is created on the last day.
            </p>
          )}
        </div>
      )}

      {frequency === "dates" && !!value.dates?.length && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.dates.map((d) => (
            <span
              key={d}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600"
            >
              {dayjs(d).format("ddd, DD MMM YYYY")}
              <button
                type="button"
                aria-label={`Remove ${dayjs(d).format("DD MMM YYYY")}`}
                onClick={() => patch({ dates: value.dates?.filter((x) => x !== d) })}
                className="text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}

      {next.length > 0 && (
        <p className="mt-1.5 text-[11px] text-slate-500">
          Next: {next.map((d) => dayjs(d).format("ddd, DD MMM")).join(" · ")}. Copies start as Planned
          and are due that day.
        </p>
      )}
    </div>
  );
};

export default RepeatPicker;

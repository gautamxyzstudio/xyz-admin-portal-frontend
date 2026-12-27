import { dayParts, dayStr, isDayStr, localToday, shiftDayStr } from "../../../components/themedDates";

/* Repeat schedules for tasks. The backend (utils/recurring-tasks.ts, isDueOn)
   decides when copies are made; `isDueOn` here mirrors it for the preview. */

export type RepeatFrequency =
  | "none"
  | "daily"
  | "weekdays"
  | "weekly"
  | "monthly"
  | "custom-weekly"
  | "custom-monthly"
  | "month-days"
  | "dates";

export interface RepeatRule {
  frequency: RepeatFrequency;
  /** YYYY-MM-DD the schedule counts from */
  startDate?: string;
  /** custom-weekly: every N weeks */
  interval?: number;
  /** 0 = Sunday … 6 = Saturday */
  weekdays?: number[];
  /** custom-monthly: 1–4, -1 = last */
  weeksOfMonth?: number[];
  /** month-days: 1–31 */
  monthDays?: number[];
  /** dates: YYYY-MM-DD */
  dates?: string[];
}

export const NO_REPEAT: RepeatRule = { frequency: "none" };

/** Monday first, as shown in the picker */
export const WEEKDAY_OPTIONS = [
  { id: 1, label: "Mon" },
  { id: 2, label: "Tue" },
  { id: 3, label: "Wed" },
  { id: 4, label: "Thu" },
  { id: 5, label: "Fri" },
  { id: 6, label: "Sat" },
  { id: 0, label: "Sun" },
];

export const WEEK_OF_MONTH_OPTIONS = [
  { id: 1, label: "1st" },
  { id: 2, label: "2nd" },
  { id: 3, label: "3rd" },
  { id: 4, label: "4th" },
  { id: -1, label: "Last" },
];

const weekdayOf = (day: string) => new Date(`${day}T00:00:00Z`).getUTCDay();
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const mondayOf = (day: string) => shiftDayStr(day, -((weekdayOf(day) + 6) % 7));

/** Rule for a newly chosen frequency, with sensible starting choices. */
export const defaultRule = (frequency: RepeatFrequency, startDate?: string): RepeatRule => {
  if (frequency === "none") return NO_REPEAT;
  const start = startDate || localToday();
  const base: RepeatRule = { frequency, startDate: start };
  switch (frequency) {
    case "custom-weekly":
      return { ...base, interval: 2, weekdays: [weekdayOf(start)] };
    case "custom-monthly":
      return {
        ...base,
        weeksOfMonth: [Math.min(4, Math.ceil(dayParts(start).d / 7))],
        weekdays: [weekdayOf(start)],
      };
    case "month-days":
      return { ...base, monthDays: [dayParts(start).d] };
    case "dates":
      return { ...base, dates: [] };
    default:
      return base;
  }
};

/** What is still missing, or null when the rule can be saved. */
export const repeatError = (rule: RepeatRule): string | null => {
  switch (rule.frequency) {
    case "custom-weekly":
      return rule.weekdays?.length ? null : "Please select at least one weekday to repeat on";
    case "custom-monthly":
      if (!rule.weeksOfMonth?.length) return "Please select which week of the month to repeat in";
      return rule.weekdays?.length ? null : "Please select at least one weekday to repeat on";
    case "month-days":
      return rule.monthDays?.length ? null : "Please select at least one date of the month";
    case "dates":
      return rule.dates?.length ? null : "Please pick at least one date on the calendar";
    default:
      return null;
  }
};

export const isDueOn = (rule: RepeatRule, day: string): boolean => {
  if (rule.frequency === "none") return false;
  if (rule.frequency === "dates") return !!rule.dates?.includes(day);
  const start = isDayStr(rule.startDate) ? rule.startDate : localToday();
  if (day < start) return false;

  const weekday = weekdayOf(day);
  const { y, m, d } = dayParts(day);
  const lastDay = dayParts(dayStr(y, m + 1, 0)).d;

  switch (rule.frequency) {
    case "daily":
      return true;
    case "weekdays":
      return weekday >= 1 && weekday <= 5;
    case "weekly":
      return weekday === weekdayOf(start);
    case "monthly":
      return d === Math.min(dayParts(start).d, lastDay);
    case "custom-weekly": {
      const days = rule.weekdays ?? [];
      if (!days.includes(weekday)) return false;
      const wait = Math.min(...days.map((w) => (w - weekdayOf(start) + 7) % 7));
      const weeks = daysBetween(mondayOf(shiftDayStr(start, wait)), mondayOf(day)) / 7;
      return weeks % (rule.interval || 1) === 0;
    }
    case "custom-monthly": {
      if (!rule.weekdays?.includes(weekday)) return false;
      const weeks = rule.weeksOfMonth ?? [];
      return weeks.includes(Math.ceil(d / 7)) || (weeks.includes(-1) && d + 7 > lastDay);
    }
    case "month-days":
      return (rule.monthDays ?? []).some((n) => d === Math.min(n, lastDay));
    default:
      return false;
  }
};

/** The next days a copy will be made. Today's run is already over, so it starts tomorrow. */
export const nextRepeatDays = (rule: RepeatRule, count = 3): string[] => {
  const today = localToday();
  if (rule.frequency === "none" || repeatError(rule)) return [];
  if (rule.frequency === "dates") {
    return [...(rule.dates ?? [])].sort().filter((d) => d > today).slice(0, count);
  }
  const out: string[] = [];
  const tomorrow = shiftDayStr(today, 1);
  let day = rule.startDate && rule.startDate > tomorrow ? rule.startDate : tomorrow;
  for (let i = 0; i < 400 && out.length < count; i += 1) {
    if (isDueOn(rule, day)) out.push(day);
    day = shiftDayStr(day, 1);
  }
  return out;
};

const ordinal = (n: number) => {
  const tens = n % 100;
  if (tens >= 11 && tens <= 13) return `${n}th`;
  return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`;
};

const namesOf = (ids: number[] | undefined, options: { id: number; label: string }[]) =>
  options.filter((o) => ids?.includes(o.id)).map((o) => o.label).join(", ");

/** Short description, e.g. "Repeats every 2 weeks on Mon" ("" = does not repeat). */
export const describeRepeat = (rule?: RepeatRule | null): string => {
  switch (rule?.frequency) {
    case "daily":
      return "Repeats daily";
    case "weekdays":
      return "Repeats Mon–Fri";
    case "weekly":
      return "Repeats weekly";
    case "monthly":
      return "Repeats monthly";
    case "custom-weekly": {
      const every = (rule.interval || 1) > 1 ? `every ${rule.interval} weeks` : "every week";
      return `Repeats ${every} on ${namesOf(rule.weekdays, WEEKDAY_OPTIONS)}`;
    }
    case "custom-monthly":
      return `Repeats on the ${namesOf(rule.weeksOfMonth, WEEK_OF_MONTH_OPTIONS)} ${namesOf(
        rule.weekdays,
        WEEKDAY_OPTIONS,
      )} of the month`;
    case "month-days":
      return `Repeats monthly on the ${(rule.monthDays ?? []).map(ordinal).join(", ")}`;
    case "dates":
      return `Repeats on ${rule.dates?.length ?? 0} selected date${rule.dates?.length === 1 ? "" : "s"}`;
    default:
      return "";
  }
};

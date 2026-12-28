import type { IAttendanceCalendar } from "./attendanceApi";
import { dayStr, dayParts } from "../../components/themedDates";

export type DayTone = "present" | "absent" | "off" | "leave" | "holiday" | "warning" | "none";

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  tone: DayTone;
  label: string;
  /** holiday from the Holiday List, when the day's label shows something else */
  holiday?: string;
  /** second line, e.g. a leave on a day the person also worked */
  note?: string;
  punches: { time: string; type: "In" | "Out" }[];
  /** what the day counts as in the month summary */
  counts?: "present" | "absent" | "leave" | "holiday";
  missingCheckout?: boolean;
}

const LEAVE_NAMES: Record<string, string> = {
  CL: "Casual leave",
  EL: "Earned leave",
  SL: "Sick leave",
  "un-paid": "Unpaid leave",
};

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

type Leave = IAttendanceCalendar["leaves"][number];

/** The leave covering this date, skipping days HR declined inside a longer leave. */
const leaveOn = (leaves: Leave[], date: string) => {
  const covering = leaves.filter((l) => {
    if (date < l.start_date || date > l.end_date) return false;
    const day = l.leave_days?.find((d) => d.date === date);
    return day?.approval_status !== "declined" && day?.leave_type !== "Holiday";
  });
  const leave = covering.find((l) => l.status === "approved") ?? covering[0];
  if (!leave) return null;
  const type = leave.leave_days?.find((d) => d.date === date)?.leave_type ?? leave.leave_type ?? "";
  const name =
    leave.leave_category === "short_leave"
      ? "Short leave"
      : leave.leave_category === "half_day"
        ? `Half day · ${LEAVE_NAMES[type] ?? "Leave"}`
        : (LEAVE_NAMES[type] ?? "On leave");
  return {
    approved: leave.status === "approved",
    fullDay: leave.leave_category !== "half_day" && leave.leave_category !== "short_leave",
    name: leave.status === "approved" ? name : `${name} (pending)`,
  };
};

/** One entry per day of the month, with the status to show for each. */
export const buildCalendarDays = (data: IAttendanceCalendar, today: string): CalendarDay[] => {
  const { y, m } = dayParts(`${data.month}-01`);
  const total = dayParts(dayStr(y, m + 1, 0)).d;

  // every Holiday List entry on a date, e.g. "Christmas" or "Diwali (half day)"
  const holidayNames = (date: string) =>
    data.holidays
      .filter((h) => h.date === date)
      .map((h) => `${h.name || "Holiday"}${h.isHalfDay ? " (half day)" : ""}`)
      .join(", ");

  const statusOf = (i: number): CalendarDay => {
    const date = dayStr(y, m, i + 1);
    const records = data.attendance.filter((a) => a.date === date && a.in);
    const holiday = data.holidays.find((h) => h.date === date && !h.isHalfDay);
    const leave = leaveOn(data.leaves, date);
    const isWeekend = [0, 6].includes(weekday(date));

    if (records.length) {
      const punches = records.flatMap((r) => [
        { time: r.in!.slice(0, 5), type: "In" as const },
        ...(r.out ? [{ time: r.out.slice(0, 5), type: "Out" as const }] : []),
      ]);
      const open = records.some((r) => !r.out);
      const note = leave?.name ?? (isWeekend ? "Weekly off" : undefined);
      if (open && date === today) {
        return { date, tone: "present", label: "Working now", note, punches, counts: "present" };
      }
      if (open) {
        return { date, tone: "warning", label: "Not checked out", note, punches, counts: "present", missingCheckout: true };
      }
      const partDay = leave?.approved && !leave.fullDay;
      return { date, tone: "present", label: partDay ? "Present" : "Present full day", note, punches, counts: "present" };
    }

    if (holiday) {
      return { date, tone: "holiday", label: holidayNames(date), punches: [], counts: "holiday" };
    }
    if (isWeekend) return { date, tone: "off", label: "Weekly off", punches: [] };

    if (leave?.approved && leave.fullDay) {
      return { date, tone: "leave", label: leave.name, punches: [], counts: "leave" };
    }

    const note = leave?.name;
    if (date > today) return { date, tone: "none", label: "", note, punches: [] };
    if (data.startedOn && date < data.startedOn) return { date, tone: "none", label: "", punches: [] };
    if (date === today) return { date, tone: "none", label: "Not checked in yet", note, punches: [] };
    return { date, tone: "absent", label: "Absent full day", note, punches: [], counts: "absent" };
  };

  return Array.from({ length: total }, (_, i) => {
    const day = statusOf(i);
    const holiday = day.tone === "holiday" ? "" : holidayNames(day.date);
    return holiday ? { ...day, holiday } : day;
  });
};

import { useMemo, useState } from "react";
import { useSelector } from "react-redux";
import { CircularProgress } from "@mui/material";
import { ChevronLeft, ChevronRight } from "lucide-react";
import dayjs from "dayjs";
import CustomBox from "../../../components/CustomBox/CustomBox";
import ThemedDropdown from "../../../components/ThemedDropdown";
import { localToday } from "../../../components/themedDates";
import { userInState } from "../../auth/authSlice";
import { useGetAttendanceCalendarQuery, useGetAttendancePeopleQuery } from "../attendanceApi";
import { buildCalendarDays, type DayTone } from "../calendarDays";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const TONES: Record<DayTone, { cell: string; text: string }> = {
  present: { cell: "bg-[#f6ffed]", text: "text-green-800" },
  absent: { cell: "bg-[#fff1f0]", text: "text-red-700" },
  off: { cell: "bg-[#e6f4ff]", text: "text-slate-900" },
  leave: { cell: "bg-violet-50", text: "text-violet-800" },
  holiday: { cell: "bg-teal-50", text: "text-teal-800" },
  warning: { cell: "bg-orange-50", text: "text-orange-800" },
  none: { cell: "bg-white", text: "text-black-50" },
};

/** "19:11" -> "07:11 PM" */
const to12Hour = (time: string) => {
  const [h, m] = time.split(":").map(Number);
  return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};

const AttendanceCalendar = ({
  isTeamView,
  viewSwitch,
}: {
  isTeamView: boolean;
  viewSwitch: React.ReactNode;
}) => {
  const user = useSelector(userInState);
  const today = localToday();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(thisMonth);
  const [pickedId, setPickedId] = useState<number | null>(null);

  const { data: employees = [], isLoading: employeesLoading } = useGetAttendancePeopleQuery(undefined, {
    skip: !isTeamView,
  });
  const options = useMemo(
    () =>
      employees
        .map((e) => ({ value: Number(e.id), label: e.name || `User ${e.id}` }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [employees],
  );

  // HR / Management start on the first employee; everyone else sees themselves
  const userId = isTeamView ? (pickedId ?? options[0]?.value ?? null) : Number(user?.id) || null;

  const { currentData, isFetching, isError, refetch } = useGetAttendanceCalendarQuery(
    { id: userId ?? 0, month },
    { skip: !userId, refetchOnMountOrArgChange: true },
  );

  const days = useMemo(() => (currentData ? buildCalendarDays(currentData, today) : []), [currentData, today]);
  const count = (kind: string) => days.filter((d) => d.counts === kind).length;
  const summary = [
    { label: "Present", value: count("present"), dot: "bg-green-600" },
    { label: "Absent", value: count("absent"), dot: "bg-red-600" },
    { label: "Leave", value: count("leave"), dot: "bg-violet-500" },
    { label: "Holidays", value: count("holiday"), dot: "bg-teal-500" },
    { label: "Not checked out", value: days.filter((d) => d.missingCheckout).length, dot: "bg-orange-500" },
  ];

  const first = dayjs(`${month}-01`);
  const leading = (first.day() + 6) % 7; // blanks before the 1st, week starts Monday
  const trailing = (7 - ((leading + days.length) % 7)) % 7;
  const moveMonth = (n: number) => setMonth(first.add(n, "month").format("YYYY-MM"));

  const navButton =
    "grid place-items-center w-9 h-9 rounded-lg text-black-50 hover:text-primary hover:bg-primary-20 transition-colors cursor-pointer";

  return (
    <CustomBox customClasses="w-full p-5 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold text-black-80">Attendance</h2>
          <p className="text-xs text-black-50 mt-0.5">
            {isTeamView ? "Month view for one employee" : "Your month at a glance"}
          </p>
        </div>
        {viewSwitch}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {isTeamView && (
            <div className="w-64">
              <ThemedDropdown
                variant="field"
                value={userId}
                options={options}
                onChange={setPickedId}
                searchable
                searchPlaceholder="Search employee…"
                placeholder={employeesLoading ? "Loading employees…" : "Choose employee"}
                ariaLabel="Employee"
              />
            </div>
          )}
          <div className="flex items-center gap-1">
            <button type="button" className={navButton} onClick={() => moveMonth(-1)} aria-label="Previous month">
              <ChevronLeft size={18} />
            </button>
            <span className="w-36 text-center text-base font-semibold text-black-80" aria-live="polite">
              {first.format("MMMM YYYY")}
            </span>
            <button type="button" className={navButton} onClick={() => moveMonth(1)} aria-label="Next month">
              <ChevronRight size={18} />
            </button>
            {month !== thisMonth && (
              <button
                type="button"
                onClick={() => setMonth(thisMonth)}
                className="ml-1 px-3 h-9 rounded-lg text-sm font-medium text-primary hover:bg-primary-20 transition-colors cursor-pointer"
              >
                This month
              </button>
            )}
          </div>
          {isFetching && currentData && <CircularProgress size={14} sx={{ color: "var(--primary)" }} />}
        </div>

        {currentData && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-black-50">
            {summary.map((s) => (
              <span key={s.label} className="inline-flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                {s.label} <b className="text-black-80">{s.value}</b>
              </span>
            ))}
          </div>
        )}
      </div>

      {isError && !currentData ? (
        <div className="py-20 text-center">
          <p className="text-sm font-semibold text-black-80">Attendance didn't load</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 text-sm font-medium text-primary hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : !currentData ? (
        <div className="flex justify-center py-24 text-sm text-black-50">
          {isFetching || employeesLoading ? (
            <CircularProgress size={28} sx={{ color: "var(--primary)" }} />
          ) : (
            "No employees found"
          )}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <div className="grid grid-cols-7 gap-px bg-gray-200 min-w-[1080px]">
            {WEEKDAYS.map((d) => (
              <div key={d} className="bg-gray-50 py-2.5 text-center text-xs font-semibold uppercase text-black-50">
                {d}
              </div>
            ))}
            {Array.from({ length: leading }, (_, i) => (
              <div key={`before-${i}`} className="bg-white" />
            ))}
            {days.map((d) => {
              const tone = TONES[d.tone];
              const isToday = d.date === today;
              const isFuture = d.date > today;
              return (
                <div
                  key={d.date}
                  className={`min-h-[136px] px-1.5 py-3 flex flex-col items-center text-center ${
                    isFuture && d.tone === "none" ? "bg-gray-50" : tone.cell
                  }`}
                >
                  <span
                    className={`grid place-items-center w-9 h-9 rounded-full text-lg font-semibold ${
                      isToday ? "bg-primary text-white" : isFuture ? "text-black-50" : "text-black-80"
                    }`}
                  >
                    {Number(d.date.slice(8))}
                  </span>
                  {d.label && <p className={`mt-2 text-[13px] font-semibold ${tone.text}`}>{d.label}</p>}
                  {d.holiday && (
                    <p className="mt-1 max-w-full px-2 py-0.5 rounded bg-teal-100 text-teal-800 text-xs font-semibold">
                      {d.holiday}
                    </p>
                  )}
                  {d.note && <p className="mt-0.5 text-[11px] text-black-50">{d.note}</p>}
                  {d.punches.length > 0 && (
                    <div className="mt-1 flex flex-col items-center gap-[3px]">
                      {d.punches.map((p, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-[#ffd666] text-slate-900 text-xs font-semibold whitespace-nowrap"
                        >
                          {to12Hour(p.time)} {dayjs(d.date).format("MMM DD")} {p.type}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {Array.from({ length: trailing }, (_, i) => (
              <div key={`after-${i}`} className="bg-white" />
            ))}
          </div>
        </div>
      )}
    </CustomBox>
  );
};

export default AttendanceCalendar;

import { useState } from "react";
import { useSelector } from "react-redux";
import { CalendarDays, List } from "lucide-react";
import { userInState } from "../../auth/authSlice";
import AttendanceEmployee from "./AttendanceEmployee";
import AttendanceAdmin from "./AttendanceAdmin";
import AttendanceCalendar from "./AttendanceCalendar";

type View = "calendar" | "list";

const VIEWS = [
  { value: "calendar", label: "Calendar", icon: CalendarDays },
  { value: "list", label: "List", icon: List },
] as const;

const AttendanceList = () => {
  const user = useSelector(userInState);
  const [view, setView] = useState<View>("calendar");

  const isTeamView =
    user?.user_type === "Admin" ||
    user?.user_type === "Hr" ||
    user?.user_type === "Management";

  const viewSwitch = (
    <div className="inline-flex p-1 rounded-xl bg-gray-100" role="group" aria-label="Attendance view">
      {VIEWS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          onClick={() => setView(value)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
            view === value ? "bg-white text-primary shadow-sm" : "text-black-50 hover:text-black-80"
          }`}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}
    </div>
  );

  if (view === "calendar") {
    return <AttendanceCalendar isTeamView={isTeamView} viewSwitch={viewSwitch} />;
  }
  return isTeamView ? (
    <AttendanceAdmin viewSwitch={viewSwitch} />
  ) : (
    <AttendanceEmployee viewSwitch={viewSwitch} />
  );
};

export default AttendanceList;

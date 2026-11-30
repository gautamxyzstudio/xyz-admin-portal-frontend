/* "Notify when done": people who are waiting on this task (e.g. the social
 * media person waiting for the designer). When the task is marked Completed
 * they get a bell notification and an email. */
import React, { useState } from "react";
import { BellRing, X } from "lucide-react";
import ThemedDropdown from "../../../components/ThemedDropdown";
import { getImageUrl } from "../../../utils/utils";

interface Person {
  id: number | string;
  username: string;
  name?: string;
  photo?: string | null;
  role?: string;
  onProject?: boolean;
  [key: string]: unknown;
}

const BG = ["#F17C04", "#0EA5E9", "#10B981", "#8B5CF6", "#EF4444", "#F59E0B", "#14B8A6", "#EC4899"];
const bgFor = (s: string) => BG[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % BG.length];
const initials = (s: string) =>
  s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const Face: React.FC<{ p: Person }> = ({ p }) => {
  const [failed, setFailed] = useState(false);
  const label = p.name || p.username;
  return p.photo && !failed ? (
    <img src={getImageUrl(p.photo)} alt="" onError={() => setFailed(true)} className="w-5 h-5 rounded-full object-cover shrink-0" />
  ) : (
    <span
      className="w-5 h-5 rounded-full grid place-items-center text-[9px] font-bold text-white shrink-0"
      style={{ background: bgFor(label) }}
    >
      {initials(label)}
    </span>
  );
};

const ROLE_TAG: Record<string, { label: string; cls: string }> = {
  management: { label: "Management", cls: "bg-violet-50 text-violet-600" },
  hr: { label: "HR", cls: "bg-sky-50 text-sky-600" },
  admin: { label: "Admin", cls: "bg-slate-100 text-slate-600" },
};
const roleTag = (role?: string) => ROLE_TAG[(role || "").toLowerCase().trim()];

const NotifyWhenDone: React.FC<{
  value: number[];
  onChange: (ids: number[]) => void;
  people: Person[];
  /** the assignee (no need to notify the person doing the task) */
  excludeId?: number | string | null;
  disabled?: boolean;
}> = ({ value, onChange, people, excludeId, disabled }) => {
  const byId = new Map(people.map((p) => [Number(p.id), p]));
  const picked = value.map((id) => byId.get(id)).filter(Boolean) as Person[];
  const options = people
    .filter((p) => Number(p.id) !== Number(excludeId) && !value.includes(Number(p.id)))
    .map((p) => ({
      value: Number(p.id),
      searchText: `${p.name || ""} ${p.username}`,
      label: (
        <span className="inline-flex items-center gap-2 min-w-0">
          <Face p={p} />
          <span className="text-xs text-slate-800 truncate">{p.name || p.username}</span>
          {roleTag(p.role) && (
            <span className={`px-1.5 py-px rounded-md text-[10px] font-semibold ${roleTag(p.role)!.cls}`}>
              {roleTag(p.role)!.label}
            </span>
          )}
          {p.onProject === false && !roleTag(p.role) && (
            <span className="text-[10px] text-slate-400">other project</span>
          )}
        </span>
      ),
    }));

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
        <BellRing size={13} className="text-primary" />
        Notify when done <span className="font-normal text-slate-400">(optional)</span>
      </label>
      <ThemedDropdown<number>
        value={null}
        onChange={(id) => onChange([...value, id])}
        options={options}
        variant="field"
        disabled={disabled || !options.length}
        placeholder={
          options.length
            ? picked.length
              ? "Add another person…"
              : "Who is waiting on this task? e.g. the next person in line"
            : "Everyone on the project is already added"
        }
        searchPlaceholder="Search team member…"
        ariaLabel="Notify when done"
      />
      {picked.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-0.5">
          {picked.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full bg-primary-20/60 text-[11px] font-medium text-slate-800"
            >
              <Face p={p} />
              {p.name || p.username}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => onChange(value.filter((v) => v !== Number(p.id)))}
                  aria-label={`Remove ${p.name || p.username}`}
                  className="grid place-items-center w-4 h-4 rounded-full text-slate-500 hover:text-white hover:bg-rose-500 transition-colors cursor-pointer"
                >
                  <X size={10} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}
      <p className="text-[11px] text-slate-400">
        They'll get a notification and an email as soon as this task is marked Completed.
      </p>
    </div>
  );
};

export default NotifyWhenDone;

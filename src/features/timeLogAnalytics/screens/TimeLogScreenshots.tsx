/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  MonitorX,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useGetAllWorkSnapshotsQuery, useDeleteWorkSnapshotMutation } from "../timeLogApi";
import { baseUrl } from "../../../api/endpoints";
import type { IWorkSnapshotWithUser } from "../timeLog.types";
import ThemedDatePicker from "../../../components/ThemedDatePicker";
import ThemedDropdown from "../../../components/ThemedDropdown";

/* =========================================================
   Screenshots — every employee's screen + webcam snapshots
   for a day. Each block shows the employee name and the task
   they were working on, under the screenshot. Live for today.
========================================================= */

const IST = 5.5 * 3600 * 1000;
const istDay = (ms: number) => new Date(ms + IST).toISOString().slice(0, 10);
const todayIST = () => istDay(Date.now());

const fullUrl = (url?: string | null) => (!url ? "" : /^https?:\/\//.test(url) ? url : `${baseUrl}${url}`);
const clock = (iso: string) => {
  const d = new Date(Date.parse(iso) + IST);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
};

/* one black block: screen + webcam, with employee name + task below */
const SnapBlock: React.FC<{
  s: IWorkSnapshotWithUser;
  onOpen: () => void;
  onDelete: () => void;
}> = ({ s, onOpen, onDelete }) => (
  <div className="group relative text-left rounded-xl bg-black p-1.5 hover:ring-2 hover:ring-primary transition">
    {/* delete */}
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      title="Delete snapshot"
      className="absolute top-2.5 right-2.5 z-10 grid place-items-center w-7 h-7 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 hover:bg-rose-600 transition cursor-pointer"
    >
      <Trash2 size={14} />
    </button>
    <button type="button" onClick={onOpen} className="w-full text-left cursor-pointer">
    <div className="flex gap-1.5 h-28">
      <div className="flex-[2] rounded-lg bg-neutral-900 overflow-hidden grid place-items-center">
        {s.screenshot ? (
          <img src={fullUrl(s.screenshot.url)} loading="lazy" alt="screen" className="w-full h-full object-cover" />
        ) : (
          <MonitorX size={18} className="text-neutral-600" />
        )}
      </div>
      <div className="flex-1 rounded-lg bg-neutral-900 overflow-hidden grid place-items-center">
        {s.webcam ? (
          <img src={fullUrl(s.webcam.url)} loading="lazy" alt="webcam" className="w-full h-full object-cover" />
        ) : (
          <CameraOff size={16} className="text-neutral-600" />
        )}
      </div>
    </div>
    {/* employee name + task, under the screenshot */}
    <div className="mt-1.5 px-0.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-white truncate">{s.employee_name}</span>
        <span className="text-[10px] text-neutral-400 tabular-nums shrink-0">{clock(s.captured_at)}</span>
      </div>
      <p className="text-[11px] text-neutral-300 truncate">{s.task_title || "—"}</p>
    </div>
    </button>
  </div>
);

/* full-screen viewer */
const Viewer: React.FC<{
  list: IWorkSnapshotWithUser[];
  index: number;
  setIndex: (i: number | null) => void;
  onDelete: (s: IWorkSnapshotWithUser) => void;
}> = ({ list, index, setIndex, onDelete }) => {
  const s = list[index];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIndex(null);
      if (e.key === "ArrowRight") setIndex(Math.min(index + 1, list.length - 1));
      if (e.key === "ArrowLeft") setIndex(Math.max(index - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, list.length, setIndex]);

  if (!s) return null;
  return createPortal(
    <div className="fixed inset-0 z-[1800] bg-black/90 flex flex-col" onClick={() => setIndex(null)}>
      <div className="flex items-center justify-between px-5 py-3 text-white text-sm" onClick={(e) => e.stopPropagation()}>
        <div className="min-w-0 truncate">
          <span className="font-semibold">{s.employee_name}</span>
          <span className="text-neutral-400"> · {clock(s.captured_at)} · {s.task_title || "—"}</span>
          {s.webcam_error && <span className="text-rose-300 text-xs"> · camera: {s.webcam_error}</span>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            className="grid place-items-center w-8 h-8 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
          >
            <ChevronLeft size={18} />
          </button>
          <span className="tabular-nums text-xs text-neutral-300">
            {index + 1} / {list.length}
          </span>
          <button
            disabled={index === list.length - 1}
            onClick={() => setIndex(index + 1)}
            className="grid place-items-center w-8 h-8 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
          >
            <ChevronRight size={18} />
          </button>
          <button
            onClick={() => onDelete(s)}
            title="Delete snapshot"
            className="grid place-items-center w-8 h-8 rounded-lg text-rose-300 hover:bg-rose-600/30 ml-1 cursor-pointer"
          >
            <Trash2 size={16} />
          </button>
          <button onClick={() => setIndex(null)} className="grid place-items-center w-8 h-8 rounded-lg hover:bg-white/10 ml-1 cursor-pointer">
            <X size={18} />
          </button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex gap-4 px-5 pb-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex-[3] min-w-0 rounded-xl bg-black grid place-items-center overflow-hidden">
          {s.screenshot ? (
            <img src={fullUrl(s.screenshot.url)} alt="screen" className="max-w-full max-h-full object-contain" />
          ) : (
            <span className="text-neutral-500 text-sm">No screenshot</span>
          )}
        </div>
        <div className="flex-1 min-w-0 rounded-xl bg-black grid place-items-center overflow-hidden">
          {s.webcam ? (
            <img src={fullUrl(s.webcam.url)} alt="webcam" className="max-w-full max-h-full object-contain" />
          ) : (
            <span className="text-neutral-500 text-sm">No camera photo</span>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

const TimeLogScreenshots: React.FC = () => {
  const today = todayIST();
  const [date, setDate] = useState(today);
  const [emp, setEmp] = useState<number | "all">("all");
  const [open, setOpen] = useState<number | null>(null);
  const [toDelete, setToDelete] = useState<IWorkSnapshotWithUser | null>(null);
  const [deleteSnapshot, { isLoading: deleting }] = useDeleteWorkSnapshotMutation();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteSnapshot({ id: toDelete.id }).unwrap();
      setOpen(null);
      setToDelete(null);
      refetch();
    } catch {
      /* keep dialog open on failure */
    }
  };

  const { data, isLoading, isFetching, isError, refetch } = useGetAllWorkSnapshotsQuery(
    { date },
    { pollingInterval: date === today ? 150_000 : 0, refetchOnMountOrArgChange: true },
  );

  const all = useMemo(() => data?.snapshots || [], [data]);

  /* employees present on this day, for the filter */
  const employees = useMemo(() => {
    const map = new Map<number, { id: number; name: string; count: number }>();
    for (const s of all) {
      if (s.employee_id == null) continue;
      const e = map.get(s.employee_id) || { id: s.employee_id, name: s.employee_name, count: 0 };
      e.count += 1;
      map.set(s.employee_id, e);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [all]);

  const list = useMemo(
    () => (emp === "all" ? all : all.filter((s) => s.employee_id === emp)),
    [all, emp],
  );

  const dropdownOptions = useMemo(
    () => [
      { label: `All employees (${all.length})`, value: "all" as const },
      ...employees.map((e) => ({ label: `${e.name} (${e.count})`, value: e.id })),
    ],
    [employees, all.length],
  );

  return (
    <div className="w-full flex flex-col gap-4 pb-6">
      {/* header */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold text-black-80 flex items-center gap-2">
              <Camera size={22} className="text-primary" /> Screenshots
            </h2>
            <p className="text-xs text-black-50 mt-0.5">
              Random screen &amp; webcam snapshots from the Time Tracker — about one every 2.5 min while a task runs
              {isFetching && !isLoading && <span className="ml-2 text-primary">· syncing…</span>}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ThemedDropdown
              value={emp}
              options={dropdownOptions as any}
              onChange={(v: any) => setEmp(v)}
              className="min-w-[200px]"
            />
            <ThemedDatePicker value={date} max={today} variant="boxed" onChange={(d) => d && setDate(d)} />
          </div>
        </div>

        {/* stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { icon: Camera, label: "Snapshots", value: isLoading ? "…" : String(list.length) },
            { icon: Users, label: "Employees", value: isLoading ? "…" : String(employees.length) },
            {
              icon: Clock3,
              label: "No camera",
              value: isLoading ? "…" : String(list.filter((s) => !s.webcam).length),
            },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3">
              <span className="grid place-items-center w-9 h-9 rounded-xl bg-primary-20 text-primary shrink-0">
                <Icon size={17} />
              </span>
              <div className="min-w-0">
                <p className="text-lg font-semibold text-black-80 leading-tight">{value}</p>
                <p className="text-[11px] text-black-50">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* grid */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5">
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-[150px] rounded-xl bg-gray-100 animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="text-center py-14">
            <p className="text-sm font-semibold text-black-80">Couldn't load screenshots</p>
            <button onClick={() => refetch()} className="mt-3 px-4 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold cursor-pointer">
              Try again
            </button>
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center text-center py-14">
            <span className="grid place-items-center w-12 h-12 rounded-2xl bg-primary-20 text-primary mb-3">
              <Camera size={22} />
            </span>
            <p className="text-sm font-semibold text-black-80">No screenshots</p>
            <p className="text-xs text-black-50 mt-1">Nobody tracked time with capturing on this day.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
            {list.map((s, i) => (
              <SnapBlock key={s.id} s={s} onOpen={() => setOpen(i)} onDelete={() => setToDelete(s)} />
            ))}
          </div>
        )}
      </div>

      {open !== null && (
        <Viewer list={list} index={open} setIndex={setOpen} onDelete={(s) => setToDelete(s)} />
      )}

      {/* delete confirmation */}
      {toDelete &&
        createPortal(
          <div
            className="fixed inset-0 z-[1900] bg-black/50 grid place-items-center p-4"
            onClick={() => !deleting && setToDelete(null)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-rose-50 text-rose-500 shrink-0">
                  <AlertTriangle size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-black-80">Delete this snapshot?</h3>
                  <p className="text-xs text-black-50 mt-1">
                    {toDelete.employee_name} · {clock(toDelete.captured_at)}
                    {toDelete.task_title ? ` · ${toDelete.task_title}` : ""}. The screenshot and
                    webcam photo will be permanently removed. This can't be undone.
                  </p>
                </div>
              </div>
              <div className="flex justify-end gap-2 mt-5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setToDelete(null)}
                  className="px-4 py-2 rounded-xl text-sm font-medium text-black-60 hover:bg-gray-100 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={confirmDelete}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
                >
                  {deleting && <Loader2 size={15} className="animate-spin" />}
                  Delete
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default TimeLogScreenshots;

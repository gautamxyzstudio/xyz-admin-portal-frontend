import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Camera,
  CameraOff,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MonitorX,
  X,
} from "lucide-react";
import { useGetWorkSnapshotsQuery } from "../timeLogApi";
import { baseUrl } from "../../../api/endpoints";
import type { IWorkSnapshot } from "../timeLog.types";

/* =========================================================
   Screen + webcam snapshots for one employee on one day,
   grouped under each task (expandable). Live-syncs for today.
========================================================= */

const IST = 5.5 * 3600 * 1000;
const SLOT_MIN = 2.5; // one snapshot ≈ 2.5 min of tracked work

const fullUrl = (url?: string | null) => (!url ? "" : /^https?:\/\//.test(url) ? url : `${baseUrl}${url}`);
const clock = (iso: string) => {
  const d = new Date(Date.parse(iso) + IST);
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, "0")} ${h >= 12 ? "pm" : "am"}`;
};
const fmtMin = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
};

/* one black block: screen + webcam side by side, with time stamp */
const SnapBlock: React.FC<{ s: IWorkSnapshot; onOpen: () => void }> = ({ s, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="group text-left rounded-xl bg-black p-1.5 hover:ring-2 hover:ring-primary transition cursor-pointer"
  >
    <div className="flex gap-1.5 h-24">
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
    <div className="mt-1.5 px-0.5">
      <span className="text-[11px] font-semibold text-white tabular-nums">{clock(s.captured_at)}</span>
    </div>
  </button>
);

/* full-screen viewer */
const Viewer: React.FC<{
  list: IWorkSnapshot[];
  index: number;
  setIndex: (i: number | null) => void;
}> = ({ list, index, setIndex }) => {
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
          <span className="font-semibold">{clock(s.captured_at)}</span>
          <span className="text-neutral-400"> · {s.task_title || "—"}</span>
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
          <button onClick={() => setIndex(null)} className="grid place-items-center w-8 h-8 rounded-lg hover:bg-white/10 ml-2 cursor-pointer">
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

const WorkSnapshots: React.FC<{ userId: number; date: string; live?: boolean }> = ({ userId, date, live }) => {
  const { data, isLoading, isFetching, isError } = useGetWorkSnapshotsQuery(
    { date, userId },
    // live sync for today — refreshes on its own, no manual refresh needed
    { pollingInterval: live ? 150_000 : 0, refetchOnMountOrArgChange: true },
  );
  const [open, setOpen] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const list = useMemo(() => data?.snapshots || [], [data]);

  /* group snapshots under each task, in first-seen order */
  const tasks = useMemo(() => {
    const map = new Map<string, { title: string; items: { s: IWorkSnapshot; i: number }[] }>();
    list.forEach((s, i) => {
      const title = s.task_title || "Untitled task";
      if (!map.has(title)) map.set(title, { title, items: [] });
      map.get(title)!.items.push({ s, i });
    });
    return [...map.values()];
  }, [list]);

  const toggle = (title: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(title)) next.delete(title);
      else next.add(title);
      return next;
    });

  const camMissed = list.filter((s) => !s.webcam).length;

  return (
    <div className="rounded-xl border border-gray-100 p-3 xl:col-span-2">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-black-50 flex items-center gap-1.5 mb-3">
        <Camera size={13} /> Screenshots
        {isFetching && !isLoading && <span className="normal-case tracking-normal text-primary">· syncing…</span>}
      </p>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[124px] rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-xs text-rose-500 py-4 text-center">Couldn't load screenshots</p>
      ) : list.length === 0 ? (
        <p className="text-xs text-black-50 py-4 text-center">No screenshots for this day</p>
      ) : (
        <>
          {/* analytics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
            {[
              ["First activity", clock(list[0].captured_at)],
              ["Last activity", clock(list[list.length - 1].captured_at)],
              ["Tracked (approx.)", fmtMin(list.length * SLOT_MIN)],
              ["Snapshots", `${list.length}${camMissed ? ` · ${camMissed} no cam` : ""}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg bg-[#f6f7f9] px-3 py-2">
                <p className="text-sm font-semibold text-black-80">{value}</p>
                <p className="text-[10px] text-black-50">{label}</p>
              </div>
            ))}
          </div>

          {/* task by task (expandable) */}
          <div className="flex flex-col gap-2 max-h-[620px] overflow-y-auto pr-1 [scrollbar-width:thin]">
            {tasks.map((t) => {
              const isOpen = !collapsed.has(t.title);
              const first = t.items[0].s.captured_at;
              const last = t.items[t.items.length - 1].s.captured_at;
              return (
                <div key={t.title} className="rounded-xl border border-gray-100 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggle(t.title)}
                    className="w-full flex items-center gap-2 px-3 py-2.5 bg-[#fafafa] hover:bg-primary-20/30 transition cursor-pointer text-left"
                  >
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-black-50 transition-transform duration-200 ${isOpen ? "" : "-rotate-90"}`}
                    />
                    <span className="flex-1 truncate text-sm font-semibold text-black-80">{t.title}</span>
                    <span className="shrink-0 text-[11px] text-black-50 tabular-nums">
                      {clock(first)} – {clock(last)}
                    </span>
                    <span className="shrink-0 text-[11px] font-semibold text-primary bg-primary-20/50 px-2 py-0.5 rounded-full">
                      {t.items.length}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-2 p-3">
                      {t.items.map(({ s, i }) => (
                        <SnapBlock key={s.id} s={s} onOpen={() => setOpen(i)} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {open !== null && <Viewer list={list} index={open} setIndex={setOpen} />}
    </div>
  );
};

export default WorkSnapshots;

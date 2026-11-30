/* Level 2 of Projects → To-do lists → Task board.
 * Shows a project's to-do lists as cards with progress. Clicking a card opens
 * that list's task board. HR / Management / Admin can add, rename and delete.
 */
import React, { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  ListTodo,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { ITaskList } from "../taskApi";
import { InlineName } from "./TaskListTabs";
import { confirmDeleteList } from "../utils/confirmDeleteList";

export interface ListStats {
  total: number;
  completed: number;
  inProgress: number;
  planned: number;
  blocked: number;
  people: { username: string; photo?: string | null }[];
}

interface Props {
  projectName: string;
  logoUrl?: string | null;
  lists: ITaskList[];
  stats: Map<number, ListStats>;
  canManage: boolean;
  loading: boolean;
  refreshing: boolean;
  onBack: () => void;
  onRefresh: () => void;
  onOpen: (id: number) => void;
  onCreate: (title: string) => Promise<void>;
  onRename: (id: number, title: string) => Promise<void>;
  onDelete: (list: ITaskList, moveToTitle: string) => Promise<void>;
  getImageUrl: (url: string) => string;
  getAvatarBg: (name: string) => string;
  getInitials: (name: string) => string;
}

const TINTS = ["#F17C04", "#0EA5E9", "#10B981", "#8B5CF6", "#EF4444", "#F59E0B", "#14B8A6", "#EC4899"];
const tintFor = (id: number) => TINTS[id % TINTS.length];

const EMPTY: ListStats = { total: 0, completed: 0, inProgress: 0, planned: 0, blocked: 0, people: [] };

const TodoListsOverview: React.FC<Props> = ({
  projectName,
  logoUrl,
  lists,
  stats,
  canManage,
  loading,
  refreshing,
  onBack,
  onRefresh,
  onOpen,
  onCreate,
  onRename,
  onDelete,
  getImageUrl,
  getAvatarBg,
  getInitials,
}) => {
  const [adding, setAdding] = useState(false);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | "new" | null>(null);
  const [menuFor, setMenuFor] = useState<number | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const addRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (menuFor === null) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest?.("[data-list-menu]")) setMenuFor(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuFor(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuFor]);

  const totals = lists.reduce(
    (a, l) => {
      const s = stats.get(l.id) || EMPTY;
      return { tasks: a.tasks + s.total, done: a.done + s.completed };
    },
    { tasks: 0, done: 0 },
  );

  const startAdd = () => {
    setAdding(true);
    requestAnimationFrame(() => addRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }));
  };

  const logoSrc = logoUrl && !logoFailed ? getImageUrl(logoUrl) : "";

  return (
    <div className="w-full min-h-screen flex flex-col p-5 gap-4 bg-[#fbfbfb]">
      {/* breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
        <button onClick={onBack} className="hover:text-primary transition-colors cursor-pointer">
          Projects
        </button>
        <span>/</span>
        <span className="text-slate-700 font-semibold truncate">{projectName}</span>
      </div>

      {/* title row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 -mt-1">
        <div className="flex items-center gap-3 min-w-0">
          {logoSrc ? (
            <img
              src={logoSrc}
              alt=""
              onError={() => setLogoFailed(true)}
              className="w-12 h-12 rounded-2xl object-contain bg-white border border-slate-100 p-1.5 shrink-0"
            />
          ) : (
            <span
              className="grid place-items-center w-12 h-12 rounded-2xl text-white font-bold shrink-0"
              style={{ background: getAvatarBg(projectName) }}
            >
              {getInitials(projectName)}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">{projectName}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {lists.length} to-do {lists.length === 1 ? "list" : "lists"} · {totals.tasks} tasks
              {totals.tasks > 0 && <> · {Math.round((totals.done / totals.tasks) * 100)}% done</>}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          {canManage && (
            <button
              onClick={startAdd}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer"
            >
              <Plus size={15} /> New to-do list
            </button>
          )}
          <button
            onClick={onRefresh}
            disabled={refreshing}
            title="Refresh"
            className="p-2 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-primary hover:border-primary/50 transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw size={14} className={refreshing ? "animate-spin text-primary" : ""} />
          </button>
        </div>
      </div>

      {/* list cards */}
      {loading && !lists.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[190px] rounded-2xl border border-slate-100 bg-white animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {lists.map((list, i) => {
            const s = stats.get(list.id) || EMPTY;
            const open = s.total - s.completed;
            const pct = s.total ? Math.round((s.completed / s.total) * 100) : 0;
            const tint = tintFor(list.id);
            const menuOpen = menuFor === list.id;
            const busy = busyId === list.id;
            const renaming = renamingId === list.id;

            return (
              <div
                key={list.id}
                role="link"
                tabIndex={0}
                onClick={() => !renaming && onOpen(list.id)}
                onKeyDown={(e) => {
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen(list.id);
                  }
                }}
                style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
                className={`proj-card group relative flex flex-col p-4 rounded-2xl border border-slate-100 bg-white hover:border-primary-50 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-50 ${
                  menuOpen ? "z-30" : ""
                }`}
              >
                {/* top */}
                <div className="flex items-start gap-3">
                  <span
                    className="grid place-items-center w-10 h-10 rounded-xl shrink-0"
                    style={{ background: `${tint}1A`, color: tint }}
                  >
                    <ListTodo size={19} />
                  </span>
                  <div className="min-w-0 flex-1" onClick={(e) => renaming && e.stopPropagation()}>
                    {renaming ? (
                      <InlineName
                        initial={list.title}
                        placeholder="List name"
                        busy={busy}
                        onCancel={() => setRenamingId(null)}
                        onSave={async (v) => {
                          if (v === list.title) return setRenamingId(null);
                          setBusyId(list.id);
                          try {
                            await onRename(list.id, v);
                            setRenamingId(null);
                          } catch {
                            /* toast shown by parent */
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      />
                    ) : (
                      <>
                        <p className="font-semibold text-[15px] leading-5 text-slate-900 truncate" title={list.title}>
                          {list.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {s.total ? (
                            <>
                              {s.total} {s.total === 1 ? "task" : "tasks"} · {open} open
                            </>
                          ) : (
                            "No tasks yet"
                          )}
                        </p>
                      </>
                    )}
                  </div>

                  {canManage && !renaming && (
                    <div className="relative shrink-0 -mr-1.5 -mt-1" data-list-menu>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuFor(menuOpen ? null : list.id);
                        }}
                        aria-label={`Actions for ${list.title}`}
                        className={`grid place-items-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
                          menuOpen ? "bg-primary-20 text-primary" : "text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        {busy ? <Loader2 size={16} className="animate-spin" /> : <MoreHorizontal size={18} />}
                      </button>
                      {menuOpen && (
                        <div
                          role="menu"
                          onClick={(e) => e.stopPropagation()}
                          className="proj-menu absolute right-0 top-9 w-44 p-1.5 rounded-xl bg-white border border-slate-100 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setMenuFor(null);
                              setRenamingId(list.id);
                            }}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-800 hover:bg-primary-20 hover:text-primary transition-colors cursor-pointer"
                          >
                            <Pencil size={14} className="text-slate-500" /> Rename list
                          </button>
                          <div className="my-1 h-px bg-slate-100" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={async () => {
                              setMenuFor(null);
                              const target = await confirmDeleteList(list, lists, s.total);
                              if (!target) return;
                              setBusyId(list.id);
                              try {
                                await onDelete(list, target.title);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 size={14} /> Delete list
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* progress */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                    <span>
                      {s.total ? (
                        <>
                          <b className="text-slate-800">{s.completed}</b>/{s.total} done
                        </>
                      ) : (
                        "Nothing planned"
                      )}
                    </span>
                    {s.total > 0 && <span className="font-semibold text-slate-800">{pct}%</span>}
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden flex">
                    {s.total > 0 && (
                      <>
                        <span className="att-bar h-full bg-emerald-500" style={{ width: `${(s.completed / s.total) * 100}%` }} />
                        <span className="att-bar h-full bg-amber-400" style={{ width: `${(s.inProgress / s.total) * 100}%` }} />
                        <span className="att-bar h-full bg-rose-400" style={{ width: `${(s.blocked / s.total) * 100}%` }} />
                      </>
                    )}
                  </div>
                  <div className="flex gap-3 mt-1.5 h-4 text-[10.5px] text-slate-500">
                    {s.total > 0 && (
                      <>
                        <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 mr-1" />{s.inProgress} in progress</span>
                        <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-slate-300 mr-1" />{s.planned} planned</span>
                        {s.blocked > 0 && (
                          <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 mr-1" />{s.blocked} blocked</span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* bottom */}
                <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-slate-100">
                  {s.people.length ? (
                    <div className="flex -space-x-2" title={s.people.map((p) => p.username).join(", ")}>
                      {s.people.slice(0, 4).map((p) =>
                        p.photo ? (
                          <img
                            key={p.username}
                            src={getImageUrl(p.photo)}
                            alt={p.username}
                            className="w-[26px] h-[26px] rounded-full object-cover ring-2 ring-white"
                          />
                        ) : (
                          <span
                            key={p.username}
                            className="grid place-items-center w-[26px] h-[26px] rounded-full ring-2 ring-white text-[9.5px] font-bold text-white"
                            style={{ background: getAvatarBg(p.username) }}
                          >
                            {getInitials(p.username)}
                          </span>
                        ),
                      )}
                      {s.people.length > 4 && (
                        <span className="grid place-items-center w-[26px] h-[26px] rounded-full ring-2 ring-white bg-slate-100 text-[10px] font-semibold text-slate-700">
                          +{s.people.length - 4}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-400">No one assigned</span>
                  )}
                  <span className="inline-flex items-center gap-1 pl-1.5 pr-1 py-1.5 rounded-lg text-xs font-semibold text-primary group-hover:bg-primary-20 transition-colors">
                    Open board
                    <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </div>
            );
          })}

          {/* add card */}
          {canManage && (
            <div ref={addRef}>
              {adding ? (
                <div className="h-full min-h-[190px] flex flex-col items-center justify-center gap-3 p-4 rounded-2xl border-2 border-dashed border-primary/60 bg-primary-20/30">
                  <p className="text-xs font-semibold text-slate-600">Name the new to-do list</p>
                  <InlineName
                    placeholder="e.g. Phase 2, Bugs…"
                    busy={busyId === "new"}
                    onCancel={() => setAdding(false)}
                    onSave={async (v) => {
                      setBusyId("new");
                      try {
                        await onCreate(v);
                        setAdding(false);
                      } catch {
                        /* toast shown by parent */
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={startAdd}
                  className="w-full h-full min-h-[190px] flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400 hover:text-primary hover:border-primary/60 hover:bg-primary-20/30 transition-all cursor-pointer"
                >
                  <span className="grid place-items-center w-10 h-10 rounded-xl bg-white border border-slate-200">
                    <Plus size={18} />
                  </span>
                  <span className="text-xs font-semibold">New to-do list</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TodoListsOverview;

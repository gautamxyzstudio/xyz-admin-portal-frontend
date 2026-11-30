/* To-do list tabs shown above a project's task board.
 * - everyone: switch lists, drop a dragged task card on a tab to move it there
 * - canManage (HR / Management / Admin): add, rename (double-click or menu), delete
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ListTodo, Loader2, MoreHorizontal, Pencil, Plus, Trash2, X } from "lucide-react";
import type { ITaskList } from "../taskApi";
import { confirmDeleteList } from "../utils/confirmDeleteList";

interface Props {
  lists: ITaskList[];
  activeId: number | null;
  /** live task count per list id (from the loaded tasks) */
  counts: Map<number, { total: number; open: number }>;
  canManage: boolean;
  loading?: boolean;
  onSelect: (id: number) => void;
  onCreate: (title: string) => Promise<void>;
  onRename: (id: number, title: string) => Promise<void>;
  onDelete: (list: ITaskList, moveToTitle: string) => Promise<void>;
  onDropTask: (listId: number, taskId: number) => void;
}


/* small inline text field used for "new list" and "rename" */
export const InlineName: React.FC<{
  initial?: string;
  placeholder: string;
  busy: boolean;
  onSave: (v: string) => void;
  onCancel: () => void;
}> = ({ initial = "", placeholder, busy, onSave, onCancel }) => {
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.select();
  }, []);
  const save = () => (v.trim() ? onSave(v.trim()) : onCancel());
  return (
    <span className="inline-flex items-center gap-1 h-9 pl-2.5 pr-1 rounded-xl bg-white border border-primary shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_14%,transparent)]">
      <ListTodo size={14} className="text-primary shrink-0" />
      <input
        ref={ref}
        value={v}
        maxLength={80}
        disabled={busy}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") onCancel();
        }}
        onBlur={() => !busy && save()}
        className="w-36 bg-transparent outline-none text-xs font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal"
      />
      {busy ? (
        <Loader2 size={14} className="animate-spin text-primary mx-1" />
      ) : (
        <>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={save}
            aria-label="Save"
            className="grid place-items-center w-6 h-6 rounded-lg text-primary hover:bg-primary-20 cursor-pointer"
          >
            <Check size={13} />
          </button>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onCancel}
            aria-label="Cancel"
            className="grid place-items-center w-6 h-6 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
          >
            <X size={13} />
          </button>
        </>
      )}
    </span>
  );
};

const TaskListTabs: React.FC<Props> = ({
  lists,
  activeId,
  counts,
  canManage,
  loading,
  onSelect,
  onCreate,
  onRename,
  onDelete,
  onDropTask,
}) => {
  const [adding, setAdding] = useState(false);
  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [dropOver, setDropOver] = useState<number | null>(null);
  const [menu, setMenu] = useState<{ id: number; top: number; left: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // close the tab menu on outside click / scroll / Esc
  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => {
      if (e.type === "mousedown" && menuRef.current?.contains(e.target as Node)) return;
      setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(null);
    document.addEventListener("mousedown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  // keep the menu inside the viewport
  useLayoutEffect(() => {
    if (!menu || !menuRef.current) return;
    const w = menuRef.current.offsetWidth;
    if (menu.left + w > window.innerWidth - 8) setMenu({ ...menu, left: window.innerWidth - 8 - w });
  }, [menu]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const askDelete = async (list: ITaskList) => {
    setMenu(null);
    const target = await confirmDeleteList(list, lists, counts.get(list.id)?.total ?? list.taskCount);
    if (target) await run(() => onDelete(list, target.title));
  };

  const menuList = menu ? lists.find((l) => l.id === menu.id) : null;

  return (
    <div className="flex items-center gap-2 shrink-0 min-w-0">
      <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 pb-0.5 scrollbar-hide [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {loading && !lists.length
          ? [0, 1].map((i) => <span key={i} className="h-9 w-28 rounded-xl bg-slate-100 animate-pulse shrink-0" />)
          : lists.map((list) => {
              const active = list.id === activeId;
              const c = counts.get(list.id);
              const total = c?.total ?? list.taskCount;
              if (renamingId === list.id) {
                return (
                  <span key={list.id} className="shrink-0">
                    <InlineName
                      initial={list.title}
                      placeholder="List name"
                      busy={busy}
                      onCancel={() => setRenamingId(null)}
                      onSave={(v) =>
                        v === list.title
                          ? setRenamingId(null)
                          : run(async () => {
                              await onRename(list.id, v);
                              setRenamingId(null);
                            })
                      }
                    />
                  </span>
                );
              }
              return (
                <div
                  key={list.id}
                  onDragOver={(e) => {
                    if (!e.dataTransfer.types.includes("text/plain") || active) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    if (dropOver !== list.id) setDropOver(list.id);
                  }}
                  onDragLeave={() => setDropOver((d) => (d === list.id ? null : d))}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDropOver(null);
                    const taskId = Number(e.dataTransfer.getData("text/plain"));
                    if (taskId) onDropTask(list.id, taskId);
                  }}
                  className={`group/tab relative shrink-0 inline-flex items-center h-9 rounded-xl border text-xs font-semibold transition-all ${
                    dropOver === list.id
                      ? "border-primary border-dashed bg-primary-20 text-primary scale-[1.03]"
                      : active
                        ? "bg-white border-primary/60 text-slate-900 shadow-[0_6px_16px_-10px_var(--primary)]"
                        : "bg-white/60 border-slate-200/80 text-slate-500 hover:text-slate-800 hover:bg-white"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(list.id)}
                    onDoubleClick={() => canManage && setRenamingId(list.id)}
                    title={canManage ? "Double-click to rename · drop a task here to move it" : "Drop a task here to move it"}
                    className={`inline-flex items-center gap-1.5 h-full pl-3 cursor-pointer ${canManage ? "pr-1" : "pr-3"}`}
                  >
                    <ListTodo size={14} className={active ? "text-primary" : ""} />
                    <span className="max-w-[160px] truncate">{list.title}</span>
                    <span
                      className={`min-w-[20px] px-1.5 rounded-full text-[10.5px] leading-[18px] text-center ${
                        active ? "bg-primary-20 text-primary" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {total}
                    </span>
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      aria-label={`${list.title} options`}
                      onClick={(e) => {
                        const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
                        setMenu(menu?.id === list.id ? null : { id: list.id, top: r.bottom + 6, left: r.left });
                      }}
                      className={`grid place-items-center w-6 h-6 mr-1 rounded-lg transition-all cursor-pointer ${
                        menu?.id === list.id
                          ? "opacity-100 bg-primary-20 text-primary"
                          : "opacity-40 group-hover/tab:opacity-100 text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <MoreHorizontal size={14} />
                    </button>
                  )}
                </div>
              );
            })}

        {canManage &&
          (adding ? (
            <span className="shrink-0">
              <InlineName
                placeholder="New list name…"
                busy={busy}
                onCancel={() => setAdding(false)}
                onSave={(v) =>
                  run(async () => {
                    await onCreate(v);
                    setAdding(false);
                  })
                }
              />
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAdding(true)}
              className="shrink-0 inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-dashed border-slate-300 text-xs font-semibold text-slate-500 hover:text-primary hover:border-primary hover:bg-primary-20/40 transition-all cursor-pointer"
            >
              <Plus size={14} /> New list
            </button>
          ))}
      </div>

      {menu &&
        menuList &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: "fixed", top: menu.top, left: menu.left, zIndex: 1500 }}
            className="proj-menu w-44 p-1.5 rounded-xl bg-white border border-slate-100 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setMenu(null);
                setRenamingId(menuList.id);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-slate-800 hover:bg-primary-20 hover:text-primary transition-colors cursor-pointer"
            >
              <Pencil size={14} className="text-slate-500" /> Rename list
            </button>
            <div className="my-1 h-px bg-slate-100" />
            <button
              type="button"
              role="menuitem"
              onClick={() => askDelete(menuList)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <Trash2 size={14} /> Delete list
            </button>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default TaskListTabs;

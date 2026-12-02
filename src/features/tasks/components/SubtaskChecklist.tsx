import React, { useRef, useState } from "react";
import { AlignLeft, Check, Plus, X } from "lucide-react";

export interface ISubtask {
  id: string;
  text: string;
  done: boolean;
  /** optional details for the subtask */
  description?: string;
}

const newId = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/** Checklist of subtasks for a task. Saved with the task (Create / Update). */
const SubtaskChecklist: React.FC<{
  value: ISubtask[];
  onChange: (next: ISubtask[]) => void;
}> = ({ value, onChange }) => {
  const [draft, setDraft] = useState("");
  // optional description for the subtask being added
  const [draftDescription, setDraftDescription] = useState("");
  const [showDraftDescription, setShowDraftDescription] = useState(false);
  // subtasks whose description box is open
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const doneCount = value.filter((s) => s.done).length;
  const percent = value.length ? Math.round((doneCount / value.length) * 100) : 0;

  const addSubtask = () => {
    const text = draft.trim();
    if (!text) return;
    onChange([
      ...value,
      { id: newId(), text, done: false, description: draftDescription.trim() },
    ]);
    setDraft("");
    setDraftDescription("");
    setShowDraftDescription(false);
    inputRef.current?.focus();
  };

  const update = (id: string, patch: Partial<ISubtask>) =>
    onChange(value.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const remove = (id: string) => onChange(value.filter((s) => s.id !== id));

  const toggleOpen = (id: string) =>
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs font-semibold text-slate-800">Subtasks</label>
        {value.length > 0 && (
          <span className="text-[11px] font-semibold text-slate-500">
            {doneCount}/{value.length} done
          </span>
        )}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-2">
        {value.length > 0 && (
          <div className="mx-2 mt-1 mb-2 h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#ff7300_0%,#d17200_100%)] transition-all duration-300"
              style={{ width: `${percent}%` }}
            />
          </div>
        )}

        <ul className="flex flex-col">
          {value.map((s) => {
            const hasDescription = Boolean(s.description?.trim());
            const isOpen = Boolean(openIds[s.id]);
            return (
              <li
                key={s.id}
                className={`group rounded-xl px-2 py-1.5 transition-colors ${
                  isOpen ? "bg-white shadow-2xs" : "hover:bg-white"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={s.done}
                    aria-label={s.done ? "Mark as not done" : "Mark as done"}
                    onClick={() => update(s.id, { done: !s.done })}
                    className={`shrink-0 w-[18px] h-[18px] rounded-md border-2 flex items-center justify-center cursor-pointer transition-all ${
                      s.done
                        ? "bg-primary border-primary"
                        : "border-slate-300 bg-white hover:border-primary"
                    }`}
                  >
                    {s.done && (
                      <Check size={12} strokeWidth={3.5} className="text-white" />
                    )}
                  </button>
                  <input
                    value={s.text}
                    onChange={(e) => update(s.id, { text: e.target.value })}
                    onBlur={(e) => {
                      if (!e.target.value.trim()) remove(s.id);
                    }}
                    className={`flex-1 min-w-0 bg-transparent text-sm outline-none ${
                      s.done ? "line-through text-slate-400" : "text-slate-800"
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={isOpen ? "Hide description" : "Add description"}
                    title={hasDescription ? "Edit description" : "Add description (optional)"}
                    onClick={() => toggleOpen(s.id)}
                    className={`shrink-0 p-1 rounded-md transition cursor-pointer ${
                      isOpen || hasDescription
                        ? "text-primary opacity-100"
                        : "text-slate-400 opacity-0 group-hover:opacity-100"
                    } hover:bg-primary-20`}
                  >
                    <AlignLeft size={14} />
                  </button>
                  <button
                    type="button"
                    aria-label="Remove subtask"
                    onClick={() => remove(s.id)}
                    className="shrink-0 p-1 rounded-md text-slate-400 opacity-0 group-hover:opacity-100 hover:text-rose-500 hover:bg-rose-50 transition cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>

                {isOpen ? (
                  <textarea
                    autoFocus={!hasDescription}
                    value={s.description ?? ""}
                    onChange={(e) => update(s.id, { description: e.target.value })}
                    placeholder="Add a description (optional)"
                    rows={2}
                    className="mt-1.5 ml-7 w-[calc(100%-1.75rem)] resize-y rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 outline-none focus:border-primary focus:bg-white transition"
                  />
                ) : (
                  hasDescription && (
                    <button
                      type="button"
                      onClick={() => toggleOpen(s.id)}
                      className={`block ml-7 mt-0.5 text-left text-xs line-clamp-2 cursor-pointer hover:text-slate-700 ${
                        s.done ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {s.description}
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>

        <div className="px-2 py-1.5">
          <div className="flex items-center gap-2.5">
            <Plus size={18} className="shrink-0 text-slate-400" />
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Add a subtask and press Enter"
              className="flex-1 min-w-0 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
            />
            <button
              type="button"
              onClick={() => setShowDraftDescription((v) => !v)}
              title="Add description (optional)"
              className={`shrink-0 inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg cursor-pointer transition ${
                showDraftDescription
                  ? "text-primary bg-primary-20"
                  : "text-slate-500 hover:text-primary hover:bg-primary-20"
              }`}
            >
              <AlignLeft size={13} />
              Description
            </button>
            {draft.trim() && (
              <button
                type="button"
                onClick={addSubtask}
                className="shrink-0 text-xs font-semibold text-white px-3 py-1 rounded-lg bg-primary hover:opacity-90 cursor-pointer"
              >
                Add
              </button>
            )}
          </div>
          {showDraftDescription && (
            <textarea
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              onKeyDown={(e) => {
                // Ctrl/Cmd + Enter adds the subtask from the description box
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  addSubtask();
                }
              }}
              placeholder="Description (optional)"
              rows={2}
              className="mt-1.5 ml-7 w-[calc(100%-1.75rem)] resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 placeholder:text-slate-400 outline-none focus:border-primary transition"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default SubtaskChecklist;

import React, { useState } from "react";
import dayjs from "dayjs";
import { Pencil, Repeat } from "lucide-react";
import RepeatPicker from "./RepeatPicker";
import {
  defaultRule,
  describeRepeat,
  nextRepeatDays,
  type RepeatRule,
} from "../utils/repeatRule";

interface Props {
  /** schedule of the original task: null = it no longer repeats, undefined = original was deleted */
  rule: RepeatRule | null | undefined;
  /** schedule being edited (null = not editing) */
  draft: RepeatRule | null;
  onDraftChange: (next: RepeatRule | null) => void;
  /** saves the schedule on the original task; resolves to true when saved */
  onSave: (next: RepeatRule) => Promise<boolean>;
  saving?: boolean;
}

const BUTTON =
  "px-2.5 py-1 text-xs font-semibold rounded-xl cursor-pointer transition-all disabled:opacity-50";

/** Shown on a task made by a recurring task: see, change or stop the repeat from here. */
const RecurringCopyRepeat: React.FC<Props> = ({ rule, draft, onDraftChange, onSave, saving }) => {
  const [confirmStop, setConfirmStop] = useState(false);

  if (draft) {
    return (
      <div className="rounded-2xl border border-slate-200 p-3">
        <RepeatPicker value={draft} onChange={onDraftChange} />
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500">
            Changes when new tasks are created. Tasks already created stay as they are.
          </p>
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={saving}
              onClick={() => onDraftChange(null)}
              className={`${BUTTON} text-slate-600 hover:bg-slate-100`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (await onSave(draft)) onDraftChange(null);
              }}
              className={`${BUTTON} bg-primary text-white hover:opacity-90`}
            >
              {saving ? "Saving…" : "Save repeat"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const next = rule ? nextRepeatDays(rule, 1)[0] : undefined;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
      <div className="flex min-w-0 items-center gap-2">
        <Repeat size={14} className={`shrink-0 ${rule ? "text-primary" : "text-slate-400"}`} />
        <span>
          This task was created automatically by a recurring task.{" "}
          {rule ? (
            <span className="font-semibold text-slate-700">
              {describeRepeat(rule)}
              {next ? ` · Next: ${dayjs(next).format("ddd, DD MMM")}` : ""}
            </span>
          ) : (
            <span className="font-semibold text-slate-700">
              {rule === null ? "Repeat is stopped." : "The original was deleted, so it won't repeat."}
            </span>
          )}
        </span>
      </div>

      {rule !== undefined &&
        (rule && confirmStop ? (
          <div className="flex items-center gap-1">
            <span className="font-semibold text-red-700">Stop creating new tasks?</span>
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                await onSave({ frequency: "none" });
                setConfirmStop(false);
              }}
              className={`${BUTTON} bg-red-600 text-white hover:bg-red-700`}
            >
              {saving ? "Stopping…" : "Yes, stop"}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setConfirmStop(false)}
              className={`${BUTTON} text-slate-600 hover:bg-white`}
            >
              No
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onDraftChange(rule ?? defaultRule("daily"))}
              className={`${BUTTON} inline-flex items-center gap-1 text-primary hover:bg-white`}
            >
              <Pencil size={12} />
              {rule ? "Edit repeat" : "Repeat again"}
            </button>
            {rule && (
              <button
                type="button"
                onClick={() => setConfirmStop(true)}
                className={`${BUTTON} text-red-600 hover:bg-red-50`}
              >
                Stop repeat
              </button>
            )}
          </div>
        ))}
    </div>
  );
};

export default RecurringCopyRepeat;

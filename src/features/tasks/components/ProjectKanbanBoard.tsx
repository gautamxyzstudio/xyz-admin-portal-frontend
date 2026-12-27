import { formatTaskCardTimestamp } from "../../../utils/istDateUtils";
/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import dayjs from "dayjs";
import { CircularProgress } from "@mui/material";
import {
  Search,
  Plus,
  Clock,
  Paperclip,
  MessageSquare,
  Calendar,
  ListChecks,
  Repeat,
} from "lucide-react";
import { describeRepeat, type RepeatFrequency } from "../utils/repeatRule";
import type { IProjectTaskItem, TaskStatus } from "../taskApi";
import { type IUploadedAttachment, isImageAttachment } from "../utils/taskAttachmentUtils";
import { htmlToText } from "../../../utils/richText";

export interface ProjectKanbanBoardProps {
  isLoading: boolean;
  projectName: string;
  searchTerm: string;
  filteredTasks: IProjectTaskItem[];
  setSearchTerm: (term: string) => void;
  columnData: Array<{
    id: TaskStatus;
    label: string;
    dotColor: string;
    badgeBg: string;
    badgeText: string;
    badgeBorder: string;
    count: number;
    totalTimeFormatted: string;
    tasks: IProjectTaskItem[];
  }>;
  dragCounterMap: React.MutableRefObject<Record<string, number>>;
  dragOverCol: TaskStatus | null;
  setDragOverCol: (col: TaskStatus | null) => void;
  draggedTaskIdRef: React.MutableRefObject<number | null>;
  handleReorderTasks: (
    sourceTaskId: number,
    targetTaskId: number | null,
    targetStatus: TaskStatus,
    position?: "before" | "after",
  ) => void;
  handleOpenAddModal: (status: TaskStatus) => void;
  handleOpenEditModal: (task: IProjectTaskItem) => void;
  getImageUrl: (url?: string | null) => string;
  extractTaskAttachments: (attachments: any) => IUploadedAttachment[];
  formatTaskTimestamp: (
    task: IProjectTaskItem,
  ) => { icon: string; text: string } | null;
  renderPriorityIndicator?: (priority?: string) => React.ReactNode;
  formatTime: (minutes?: number) => string;
  getAvatarBg: (name: string) => string;
  getInitials: (name: string) => string;
}


const getPriorityBadgeConfig = (priority?: string) => {
  const p = (priority || "medium").toLowerCase().trim();
  if (p === "high") {
    return {
      label: "High",
      leftBorder: "border-l-[3.5px] border-l-rose-500",
      dotColor: "bg-rose-500",
      badgeBg: "bg-rose-50",
      badgeText: "text-rose-600",
      badgeBorder: "border-rose-200/80",
    };
  }
  if (p === "low") {
    return {
      label: "Low",
      leftBorder: "border-l-[3.5px] border-l-blue-400",
      dotColor: "bg-blue-500",
      badgeBg: "bg-blue-50",
      badgeText: "text-blue-600",
      badgeBorder: "border-blue-200/80",
    };
  }
  return {
    label: "Medium",
    leftBorder: "border-l-[3.5px] border-l-amber-500",
    dotColor: "bg-amber-500",
    badgeBg: "bg-amber-50",
    badgeText: "text-amber-700",
    badgeBorder: "border-amber-200/80",
  };
};

const ProjectKanbanBoard: React.FC<ProjectKanbanBoardProps> = ({
  isLoading,
  projectName,
  searchTerm,
  filteredTasks,
  setSearchTerm,
  columnData,
  dragCounterMap,
  dragOverCol,
  setDragOverCol,
  draggedTaskIdRef,
  handleReorderTasks,
  handleOpenAddModal,
  handleOpenEditModal,
  getImageUrl,
  extractTaskAttachments,
  formatTaskTimestamp,
  formatTime,
  getAvatarBg,
  getInitials,
}) => {
  const [draggedTaskId, setDraggedTaskId] = React.useState<number | null>(null);
  const [dropTarget, setDropTarget] = React.useState<{
    taskId: number;
    position: "before" | "after";
  } | null>(null);

  return (
    <div className="flex-1 w-full overflow-x-auto pb-4 scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden kanban-board-scroll">
      {isLoading ? (
        <div className="w-full h-full flex flex-col items-center justify-center py-28 gap-3">
          <CircularProgress size={36} sx={{ color: "#f17c04" }} />
          <p className="text-xs text-slate-500 font-medium">
            Loading {projectName} tasks...
          </p>
        </div>
      ) : searchTerm.trim() && filteredTasks.length === 0 ? (
        <div className="w-full h-full min-h-[380px] flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-200/80 p-8 shadow-xs text-center">
          <div className="w-14 h-14 rounded-2xl bg-orange-50 border border-orange-100 flex items-center justify-center text-primary mb-3 shadow-2xs">
            <Search size={24} className="stroke-[2]" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No tasks found</h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
            We couldn't find any tasks matching "{searchTerm}".
          </p>
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            className="mt-4 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
          >
            Clear search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-3.5 w-full min-w-[1020px] min-h-[calc(100vh-210px)] min-h-[640px]">
          {columnData.map((col) => (
            <div
              key={col.id}
              onDragEnter={(e) => {
                e.preventDefault();
                dragCounterMap.current[col.id] =
                  (dragCounterMap.current[col.id] || 0) + 1;
                if (dragOverCol !== col.id) {
                  setDragOverCol(col.id);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = "move";
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                dragCounterMap.current[col.id] = Math.max(
                  0,
                  (dragCounterMap.current[col.id] || 1) - 1,
                );
                if (dragCounterMap.current[col.id] === 0) {
                  if (dragOverCol === col.id) {
                    setDragOverCol(null);
                  }
                }
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                dragCounterMap.current = {};
                setDragOverCol(null);
                setDropTarget(null);
                setDraggedTaskId(null);
                const dataId = Number(e.dataTransfer.getData("text/plain"));
                const taskId = dataId || draggedTaskIdRef.current;
                if (taskId) {
                  handleReorderTasks(taskId, null, col.id, "after");
                }
                draggedTaskIdRef.current = null;
              }}
              className={`bg-[#f4f5f7] border rounded-2xl p-3 flex flex-col w-full min-w-[240px] min-h-[calc(100vh-220px)] min-h-[640px] transition-all ${
                dragOverCol === col.id
                  ? "border-primary/50 ring-2 ring-primary/20 bg-orange-50/20"
                  : "border-slate-200/70"
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between pb-2.5 px-1 shrink-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${col.dotColor}`}
                  />
                  <span className="text-xs font-bold text-slate-800 truncate">
                    {col.label}
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal shrink-0">
                    {col.totalTimeFormatted}
                  </span>
                </div>

                <span className="min-w-4.5 h-4.5 px-1 rounded-full bg-white text-slate-600 text-[11px] font-semibold flex items-center justify-center border border-slate-200/80 shadow-2xs shrink-0 ml-1">
                  {col.count}
                </span>
              </div>

              {/* Column Tasks List Container - Smooth vertical scroll with clean scrollbar */}
              <div
                className="flex-1 overflow-y-auto space-y-2.5 pr-1 scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden kanban-column-scroll"
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = "move";
                  if (dropTarget !== null) {
                    setDropTarget(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  dragCounterMap.current = {};
                  setDragOverCol(null);
                  setDropTarget(null);
                  setDraggedTaskId(null);
                  const dataId = Number(e.dataTransfer.getData("text/plain"));
                  const taskId = dataId || draggedTaskIdRef.current;
                  if (taskId) {
                    handleReorderTasks(taskId, null, col.id, "after");
                  }
                  draggedTaskIdRef.current = null;
                }}
              >
                {col.tasks.length === 0 ? (
                  <div
                    className="flex flex-col items-center justify-center pt-8 pb-4 gap-3 w-full"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      e.dataTransfer.dropEffect = "move";
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      dragCounterMap.current = {};
                      setDragOverCol(null);
                      setDropTarget(null);
                      setDraggedTaskId(null);
                      const dataId = Number(
                        e.dataTransfer.getData("text/plain"),
                      );
                      const taskId = dataId || draggedTaskIdRef.current;
                      if (taskId) {
                        handleReorderTasks(taskId, null, col.id, "after");
                      }
                      draggedTaskIdRef.current = null;
                    }}
                  >
                    <p className="text-xs text-slate-400 font-medium pointer-events-none">
                      {searchTerm.trim() ? "No matching tasks" : "No tasks here"}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenAddModal(col.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = "move";
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        dragCounterMap.current = {};
                        setDragOverCol(null);
                        setDropTarget(null);
                        setDraggedTaskId(null);
                        const dataId = Number(
                          e.dataTransfer.getData("text/plain"),
                        );
                        const taskId = dataId || draggedTaskIdRef.current;
                        if (taskId) {
                          handleReorderTasks(taskId, null, col.id, "after");
                        }
                        draggedTaskIdRef.current = null;
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-[#ebedf0] text-slate-700 border border-transparent hover:border-dashed hover:border-[#ff7300] hover:text-[#ff7300] hover:bg-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer shadow-2xs"
                    >
                      <Plus size={14} className="stroke-[2.5]" />
                      <span>Add task</span>
                    </button>
                  </div>
                ) : (
                  <>
                    {col.tasks.map((task) => {
                      const assigneeName =
                        task.assigned_to?.username ||
                        task.Task_assigned_to ||
                        "Unassigned";
                      const photoSrc = task.assigned_to?.photo
                        ? getImageUrl(task.assigned_to.photo)
                        : null;
                      const taskKey =
                        task.taskId || (task.id ? `TSK-${task.id}` : "");
                      const commentsCount =
                        typeof task.commentCount === "number"
                          ? task.commentCount
                          : typeof task.commentsCount === "number"
                            ? task.commentsCount
                            : typeof (task as any).comment_count === "number"
                              ? (task as any).comment_count
                              : Array.isArray(task.taskComments)
                                ? task.taskComments.length
                                : Array.isArray(task.task_comments)
                                  ? task.task_comments.length
                                  : Array.isArray(task.comments)
                                    ? task.comments.length
                                    : Number(task.commentCount) || 0;
                      const taskAttachments = extractTaskAttachments(
                        task.attachments,
                      );
                      const coverAttachment = taskAttachments.find(
                        (att) => isImageAttachment(att) && (att.url || att.previewUrl),
                      );
                      const taskTag =
                        task.project?.title || projectName || "General";
                      const timestampInfo = formatTaskTimestamp ? formatTaskTimestamp(task) : formatTaskCardTimestamp(task, formatTime);

                      const isTargetBefore =
                        dropTarget?.taskId === task.id &&
                        dropTarget?.position === "before" &&
                        draggedTaskId !== task.id;
                      const isTargetAfter =
                        dropTarget?.taskId === task.id &&
                        dropTarget?.position === "after" &&
                        draggedTaskId !== task.id;
                      const isDraggingThis = draggedTaskId === task.id;

                      return (
                        <React.Fragment key={task.id}>
                          {isTargetBefore && (
                            <div className="w-full h-1 bg-[#ff7300] rounded-full shadow-xs animate-pulse transition-all" />
                          )}
                          <div
                            draggable
                            onDragStart={(e) => {
                              draggedTaskIdRef.current = task.id;
                              setDraggedTaskId(task.id);
                              e.dataTransfer.setData(
                                "text/plain",
                                String(task.id),
                              );
                              e.dataTransfer.effectAllowed = "move";
                              if (e.currentTarget) {
                                const rect =
                                  e.currentTarget.getBoundingClientRect();
                                e.dataTransfer.setDragImage(
                                  e.currentTarget,
                                  Math.min(
                                    Math.max(10, e.clientX - rect.left),
                                    rect.width / 2,
                                  ),
                                  Math.min(
                                    Math.max(10, e.clientY - rect.top),
                                    30,
                                  ),
                                );
                              }
                            }}
                            onDragEnd={() => {
                              draggedTaskIdRef.current = null;
                              setDraggedTaskId(null);
                              setDropTarget(null);
                              setDragOverCol(null);
                              dragCounterMap.current = {};
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              e.dataTransfer.dropEffect = "move";
                              const rect =
                                e.currentTarget.getBoundingClientRect();
                              const position: "before" | "after" =
                                e.clientY < rect.top + rect.height / 2
                                  ? "before"
                                  : "after";
                              if (
                                !dropTarget ||
                                dropTarget.taskId !== task.id ||
                                dropTarget.position !== position
                              ) {
                                setDropTarget({ taskId: task.id, position });
                              }
                            }}
                            onDragLeave={(e) => {
                              e.preventDefault();
                              if (
                                !e.currentTarget.contains(
                                  e.relatedTarget as Node,
                                )
                              ) {
                                if (dropTarget?.taskId === task.id) {
                                  setDropTarget(null);
                                }
                              }
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const rect =
                                e.currentTarget.getBoundingClientRect();
                              const position: "before" | "after" =
                                e.clientY < rect.top + rect.height / 2
                                  ? "before"
                                  : "after";
                              const dataId = Number(
                                e.dataTransfer.getData("text/plain"),
                              );
                              const taskId = dataId || draggedTaskIdRef.current;
                              setDropTarget(null);
                              setDraggedTaskId(null);
                              draggedTaskIdRef.current = null;
                              dragCounterMap.current = {};
                              setDragOverCol(null);
                              if (taskId && taskId !== task.id) {
                                handleReorderTasks(
                                  taskId,
                                  task.id,
                                  col.id,
                                  position,
                                );
                              }
                            }}
                            onClick={() => handleOpenEditModal(task)}
                            className={`bg-white rounded-xl p-3 border border-slate-200/80 ${getPriorityBadgeConfig(task.priority).leftBorder} shadow-xs flex flex-col gap-2 cursor-pointer w-full min-w-0 max-w-full select-none transition-all duration-150 ${
                              isDraggingThis
                                ? "opacity-35 scale-[0.98] border-dashed border-[#ff7300] bg-orange-50/20"
                                : ""
                            }`}
                          >
                          {/* Cover image thumbnail if attachments exist */}
                          {coverAttachment && (
                              <div className="w-full h-28 rounded-xl overflow-hidden bg-slate-100 border border-slate-100/90 mb-0.5 shrink-0">
                                <img
                                  src={
                                    coverAttachment.previewUrl ||
                                    getImageUrl(coverAttachment.url)
                                  }
                                  alt={task.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                            )}

                          {/* Task Title */}
                          <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2">
                            {task.title}
                          </h4>

                          {/* Task Description */}
                          {task.description && (
                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                              {htmlToText(task.description)}
                            </p>
                          )}

                          {/* Tag, Status, Priority & Due Date Row */}
                          <div className="flex items-center gap-1.5 flex-wrap w-full min-w-0 pt-0.5">
                            <span
                              title={taskTag}
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200/60 truncate max-w-[75px] shrink"
                            >
                              {taskTag}
                            </span>

                            {/* Simple Status Badge */}
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${col.badgeBg} ${col.badgeText} border ${col.badgeBorder} shrink-0`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${col.dotColor} ${
                                  col.id === "in-progress"
                                    ? "animate-pulse"
                                    : ""
                                }`}
                              />
                              <span>{col.label}</span>
                            </span>

                            {/* Priority Badge - Placed right next to status badge, strictly on the same line */}
                            {(() => {
                              const prio = getPriorityBadgeConfig(task.priority);
                              return (
                                <span
                                  title={`Priority: ${prio.label}`}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${prio.badgeBg} ${prio.badgeText} border ${prio.badgeBorder} shrink-0`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${prio.dotColor}`} />
                                  <span>{prio.label}</span>
                                </span>
                              );
                            })()}

                            {/* Due Date Badge - turns red if overdue / due today */}
                            {task.dueDate && (() => {
                              const dueStr = task.dueDate.split("T")[0];
                              const isOverdue =
                                task.status !== "completed" &&
                                dayjs(dueStr).isBefore(dayjs(), "day");
                              const isDueToday =
                                task.status !== "completed" &&
                                dayjs(dueStr).isSame(dayjs(), "day");

                              return (
                                <span
                                  title={`Due Date: ${dayjs(dueStr).format("DD MMM YYYY")}${
                                    isOverdue
                                      ? " (Overdue!)"
                                      : isDueToday
                                        ? " (Due Today!)"
                                        : ""
                                  }`}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                                    isOverdue
                                      ? "bg-rose-50 text-rose-600 border-rose-200 font-bold"
                                      : isDueToday
                                        ? "bg-amber-50 text-amber-700 border-amber-200 font-semibold"
                                        : "bg-slate-50 text-slate-600 border-slate-200"
                                  }`}
                                >
                                  <Calendar
                                    size={10}
                                    className={
                                      isOverdue
                                        ? "text-rose-500"
                                        : isDueToday
                                          ? "text-amber-500"
                                          : "text-slate-400"
                                    }
                                  />
                                  <span>{dayjs(dueStr).format("D MMM")}</span>
                                </span>
                              );
                            })()}
                          </div>

                          {/* Footer Row: Task Key, Estimate, Attachments & Comments */}
                          <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 mt-0.5">
                            <div className="flex items-center gap-1.5 text-slate-500 min-w-0">
                              <span className="text-[11px] font-semibold tracking-tight text-slate-600">
                                {taskKey}
                              </span>
                              {Number(task.estimatedMinutes) > 0 && (
                                <span
                                  className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 font-medium ml-1"
                                  title="Estimated time"
                                >
                                  <Clock size={10} className="text-slate-400" />
                                  <span>{formatTime(task.estimatedMinutes)}</span>
                                </span>
                              )}

                              {/* Attachments indicator - always show even if 0 */}
                              <span
                                className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 font-medium ml-1"
                                title={`${taskAttachments.length} attachment(s)`}
                              >
                                <Paperclip
                                  size={11}
                                  className="text-slate-400"
                                />
                                <span>{taskAttachments.length}</span>
                              </span>

                              {/* Repeat indicator - recurring tasks only */}
                              {task.recurrence && (
                                <span
                                  className="inline-flex items-center text-[11px] text-primary font-medium ml-1"
                                  title={describeRepeat(
                                    task.recurrenceRule ?? { frequency: task.recurrence as RepeatFrequency },
                                  )}
                                >
                                  <Repeat size={11} />
                                </span>
                              )}

                              {/* Subtasks progress - only when the task has subtasks */}
                              {Array.isArray(task.subtasks) && task.subtasks.length > 0 && (() => {
                                const done = task.subtasks.filter((s) => s.done).length;
                                const all = task.subtasks.length;
                                return (
                                  <span
                                    className={`inline-flex items-center gap-0.5 text-[11px] font-medium ml-1 ${
                                      done === all ? "text-emerald-600" : "text-slate-400"
                                    }`}
                                    title={`${done} of ${all} subtasks done`}
                                  >
                                    <ListChecks size={11} />
                                    <span>{done}/{all}</span>
                                  </span>
                                );
                              })()}

                              {/* Comments indicator - always show even if 0 */}
                              <span
                                className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 font-medium ml-1"
                                title={`${commentsCount} comment(s)`}
                              >
                                <MessageSquare
                                  size={11}
                                  className="text-slate-400"
                                />
                                <span>{commentsCount}</span>
                              </span>
                            </div>

                            {/* Assignee Avatar */}
                            <div
                              title={`Assigned to ${assigneeName}`}
                              className="w-5.5 h-5.5 rounded-full overflow-hidden shrink-0 border border-white shadow-2xs ml-1"
                            >
                              {photoSrc ? (
                                <img
                                  src={photoSrc}
                                  alt={assigneeName}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div
                                  className="w-full h-full flex items-center justify-center text-[9px] font-bold text-white"
                                  style={{
                                    backgroundColor:
                                      getAvatarBg(assigneeName),
                                  }}
                                >
                                  {getInitials(assigneeName)}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Created / Completed timestamp line */}
                          {timestampInfo && (
                            <div className="flex items-center gap-1 text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                              <span
                                className={
                                  task.status === "completed"
                                    ? "text-emerald-500 font-bold"
                                    : "text-slate-400 text-[9px]"
                                }
                              >
                                {timestampInfo.icon}
                              </span>
                              <span className="truncate">
                                {timestampInfo.text}
                              </span>
                            </div>
                          )}
                          </div>
                          {isTargetAfter && (
                            <div className="w-full h-1 bg-[#ff7300] rounded-full shadow-xs animate-pulse transition-all" />
                          )}
                        </React.Fragment>
                      );
                    })}

                    {/* Add Task Button directly below cards */}
                    <button
                      type="button"
                      onClick={() => handleOpenAddModal(col.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.dataTransfer.dropEffect = "move";
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        dragCounterMap.current = {};
                        setDragOverCol(null);
                        setDropTarget(null);
                        setDraggedTaskId(null);
                        const dataId = Number(
                          e.dataTransfer.getData("text/plain"),
                        );
                        const taskId = dataId || draggedTaskIdRef.current;
                        if (taskId) {
                          handleReorderTasks(taskId, null, col.id, "after");
                        }
                        draggedTaskIdRef.current = null;
                      }}
                      className="w-full py-2.5 px-3 rounded-2xl bg-[#ebedf0] text-slate-700 border border-transparent hover:border-dashed hover:border-[#ff7300] hover:text-[#ff7300] hover:bg-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all duration-150 cursor-pointer shrink-0 shadow-2xs"
                    >
                      <Plus size={14} className="stroke-[2.5]" />
                      <span>Add task</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProjectKanbanBoard;

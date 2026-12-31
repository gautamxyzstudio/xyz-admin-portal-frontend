/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useMemo, useEffect, useRef, useCallback } from "react";
import CreateTaskModal from "./CreateTaskModal";
import EditTaskModal from "./EditTaskModal";
import ProjectKanbanBoard from "./ProjectKanbanBoard";
import TodoListsOverview, { type ListStats } from "./TodoListsOverview";
import NotifyWhenDone from "./NotifyWhenDone";
import SubtaskChecklist, { type ISubtask } from "./SubtaskChecklist";
import RepeatPicker from "./RepeatPicker";
import RecurringCopyRepeat from "./RecurringCopyRepeat";
import { NO_REPEAT, defaultRule, repeatError, type RepeatFrequency, type RepeatRule } from "../utils/repeatRule";
import type { ITaskList } from "../taskApi";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import {
  Search,
  Plus,
  ChevronDown,
  X,
  RotateCcw,
  Paperclip,
  Check,
  ChevronRight,
  ArrowRightLeft,
} from "lucide-react";
import { CircularProgress } from "@mui/material";
import {
  useGetProjectTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useCreateTaskCommentMutation,
  useDeleteTaskMutation,
  useGetTaskCommentsQuery,
  useGetMentionableUsersQuery,
  useGetTaskListsQuery,
  useLocateTaskQuery,
  useCreateTaskListMutation,
  useRenameTaskListMutation,
  useDeleteTaskListMutation,
  useMoveTasksToListMutation,
  type IProjectTaskItem,
  type TaskStatus,
} from "../taskApi";
import { useGetTaskBoardProjectsQuery } from "../../taskBoard/taskBoardApi";
import { userInState, userDetailsInState } from "../../auth/authSlice";
import {
  getImageUrl,
  extractEmployeePhotoUrl,
  formatTaskCardTimestamp,
  formatIstRelativeTime,
  getIstTodayDateString,
  toIstDayjs,
} from "../../../utils/utils";
import { toast } from "react-toastify";
import { TaskAttachmentUpload } from "./TaskAttachmentUpload";
import ThemedDropdown from "../../../components/ThemedDropdown";
import { htmlToText, isRichTextEmpty } from "../../../utils/richText";
import { useUploadFileMutation } from "../../../shared/api/sharedApi";
import {
  extractTaskAttachments,
  type IUploadedAttachment,
} from "../utils/taskAttachmentUtils";

// Column config matching the mockup
const COLUMNS: {
  id: TaskStatus;
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}[] = [
    {
      id: "planned",
      label: "Planned",
      dotColor: "bg-blue-500",
      badgeBg: "bg-blue-50",
      badgeText: "text-blue-600",
      badgeBorder: "border-blue-200/60",
    },
    {
      id: "in-progress",
      label: "In-Progress",
      dotColor: "bg-amber-500",
      badgeBg: "bg-amber-50",
      badgeText: "text-amber-700",
      badgeBorder: "border-amber-200/60",
    },
    {
      id: "blocked",
      label: "Waiting for approval",
      dotColor: "bg-rose-500",
      badgeBg: "bg-rose-50",
      badgeText: "text-rose-600",
      badgeBorder: "border-rose-200/60",
    },
    {
      id: "completed",
      label: "Completed",
      dotColor: "bg-emerald-500",
      badgeBg: "bg-emerald-50",
      badgeText: "text-emerald-700",
      badgeBorder: "border-emerald-200/60",
    },
  ];

// Priority options with color indicators
const PRIORITY_OPTIONS: {
  id: "low" | "medium" | "high";
  label: string;
  dotColor: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
}[] = [
    {
      id: "low",
      label: "Low",
      dotColor: "bg-blue-500",
      badgeBg: "bg-blue-50",
      badgeText: "text-blue-600",
      badgeBorder: "border-blue-200/60",
    },
    {
      id: "medium",
      label: "Medium",
      dotColor: "bg-amber-500",
      badgeBg: "bg-amber-50",
      badgeText: "text-amber-600",
      badgeBorder: "border-amber-200/60",
    },
    {
      id: "high",
      label: "High",
      dotColor: "bg-rose-500",
      badgeBg: "bg-rose-50",
      badgeText: "text-rose-600",
      badgeBorder: "border-rose-200/60",
    },
  ];

// Helper to format minutes into "3h 15m" or "45m"
const formatTime = (minutes: number = 0): string => {
  const m = Number(minutes) || 0;
  if (m <= 0) return "0m";
  const hours = Math.floor(m / 60);
  const remainingMinutes = m % 60;
  if (hours > 0 && remainingMinutes > 0) {
    return `${hours}h ${remainingMinutes}m`;
  }
  if (hours > 0) {
    return `${hours}h`;
  }
  return `${remainingMinutes}m`;
};

// Deterministic avatar background colors
const AVATAR_COLORS = [
  "#b45309", // Amber/brown
  "#2563eb", // Blue
  "#7c3aed", // Violet/purple
  "#059669", // Emerald/green
  "#e11d48", // Rose
  "#0284c7", // Sky
  "#4f46e5", // Indigo
];

const getAvatarBg = (name: string): string => {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const getInitials = (name: string): string => {
  if (!name) return "??";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

// Formats timestamp for task card footer using centralized IST utilities
const formatTaskTimestamp = (
  task: IProjectTaskItem,
): { icon: string; text: string } | null => {
  return formatTaskCardTimestamp(task, formatTime);
};

const formatRelativeTime = (dateStr?: string | number): string => {
  return formatIstRelativeTime(dateStr);
};
const formatHistoryTime = (dateStr?: string | number): string => {
  if (!dateStr) return "";

  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
};

interface ITaskHistoryRecord {
  id: string;
  user: string;
  action: string;
  timestamp: string;
  dotColor: string;
}

interface ITaskHistoryEvent {
  user?: string;
  action: string;
  timestamp?: string;
  dotColor?: string;
}

const getTaskHistoryStorageKey = (taskId: number | string) =>
  `xyz_project_task_history_${taskId}`;

const getStoredTaskHistory = (
  taskId: number | string,
): ITaskHistoryRecord[] => {
  try {
    const raw = localStorage.getItem(getTaskHistoryStorageKey(taskId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
};

const saveStoredTaskHistory = (
  taskId: number | string,
  history: ITaskHistoryRecord[],
) => {
  try {
    localStorage.setItem(
      getTaskHistoryStorageKey(taskId),
      JSON.stringify(history),
    );
  } catch {
    // ignore
  }
};

const recordTaskHistoryEvent = (
  taskId: number | string,
  event: ITaskHistoryEvent,
  backendResponse?: any,
) => {
  const current = getStoredTaskHistory(taskId);

  // Extract timestamp from backend response taskhistory field if available
  const backendTaskHistory =
    backendResponse?.taskhistory ||
    backendResponse?.taskHistory ||
    backendResponse?.task_history ||
    backendResponse?.data?.taskhistory ||
    backendResponse?.data?.taskHistory ||
    backendResponse?.data?.task_history ||
    backendResponse?.data?.attributes?.taskhistory ||
    backendResponse?.data?.attributes?.taskHistory ||
    backendResponse?.data?.attributes?.task_history ||
    backendResponse?.attributes?.taskhistory ||
    backendResponse?.attributes?.taskHistory ||
    backendResponse?.attributes?.task_history;

  console.log(backendTaskHistory, `backendTaskHistory`)

  let resolvedTimestamp = event.timestamp;

  if (Array.isArray(backendTaskHistory) && backendTaskHistory.length > 0) {
    const latest = backendTaskHistory[backendTaskHistory.length - 1];
    resolvedTimestamp =
      latest?.createdAt ||
      latest?.created_at ||
      latest?.date ||
      latest?.time ||
      latest?.updatedAt ||
      resolvedTimestamp;
  }

  // Fallback to backend response direct fields or current ISO string
  if (!resolvedTimestamp) {
    resolvedTimestamp =
      backendResponse?.updatedAt ||
      backendResponse?.createdAt ||
      backendResponse?.data?.attributes?.updatedAt ||
      backendResponse?.data?.attributes?.createdAt ||
      backendResponse?.data?.updatedAt ||
      backendResponse?.data?.createdAt ||
      new Date().toISOString();
  }

  // Ensure timestamp is parsed properly
  const istD = toIstDayjs(resolvedTimestamp);
  const finalTimestamp = istD ? istD.toISOString() : (resolvedTimestamp || new Date().toISOString());

  const newRecord: ITaskHistoryRecord = {
    id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    user: event.user || "Team Member",
    action: event.action || "updated the task",
    timestamp: finalTimestamp,
    dotColor: event.dotColor || "bg-blue-500",
  };
  const updated = [newRecord, ...current];
  saveStoredTaskHistory(taskId, updated);
  return updated;
};

const formatStatusLabel = (s: string) => {
  if (!s) return "";
  const clean = String(s).trim().toLowerCase();
  if (clean === "in-progress") return "In-progress";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const normalizeMoveAction = (act: string) => {
  return (act || "")
    .toLowerCase()
    .replace(/->/g, "→")
    .replace(/\s+/g, " ")
    .trim();
};

const getCompleteTaskHistory = (
  task: IProjectTaskItem,
): ITaskHistoryRecord[] => {
  const rawCreatedAt =
    task.createdAt ||
    (task as any).attributes?.createdAt ||
    "";
  const createdDayjs = toIstDayjs(rawCreatedAt);
  const createdTimeEpoch = createdDayjs?.valueOf() || 0;
  const createdTimeIso = createdDayjs
    ? createdDayjs.toISOString()
    : (rawCreatedAt || new Date().toISOString());

  const creator =
    task.task_created_by ||
    task.assigned_to?.username ||
    task.Task_assigned_to ||
    "Team Member";

  // 1. Backend task.taskHistory or task.history if present
  const backendHistory =
    task.taskHistory || (task as any).history || (task as any).activities || [];

  const backendRecords: ITaskHistoryRecord[] = [];

  if (Array.isArray(backendHistory)) {
    backendHistory.forEach((h: any, idx: number) => {
      const user =
        h.changedBy ||
        h.user?.name ||
        h.user?.username ||
        h.username ||
        h.by ||
        creator;

      const rawTime =
        h.createdAt ||
        h.created_at ||
        h.date ||
        rawCreatedAt ||
        "";

      const hIso = rawTime;

      let action = h.action || h.description || h.text;

      if (h.oldStatus === null && h.newStatus) {
        action = "created the task";
      } else if (h.oldStatus && h.newStatus) {
        action = `moved ${formatStatusLabel(h.oldStatus)} → ${formatStatusLabel(h.newStatus)}`;
      } else if (!action) {
        action = idx === 0 ? "created the task" : "updated the task";
      }

      const status = String(h.newStatus || "").toLowerCase();

      const dot =
        h.dotColor ||
        (status === "completed"
          ? "bg-emerald-500"
          : status === "blocked"
            ? "bg-rose-500"
            : status === "in-progress"
              ? "bg-orange-500"
              : "bg-blue-500");

      backendRecords.push({
        id: `backend-${h.id ?? idx}`,
        user,
        action,
        timestamp: hIso,
        dotColor: dot,
      });
    });
  }

  // 2. Local storage history (filter out duplicate move events or generic updates)
  const localHistory = getStoredTaskHistory(task.id);
  const uniqueLocalRecords: ITaskHistoryRecord[] = [];

  localHistory.forEach((h) => {
    const hDayjs = toIstDayjs(h.timestamp);
    const hEpoch = hDayjs?.valueOf() || 0;
    const hIso = hDayjs ? hDayjs.toISOString() : h.timestamp;
    const hNorm = normalizeMoveAction(h.action);

    // If this local record is a move event and backend already has ANY record for this transition
    if (hNorm.startsWith("moved ")) {
      const isDuplicateOfBackend = backendRecords.some((b) => {
        const bNorm = normalizeMoveAction(b.action);
        if (bNorm !== hNorm) return false;
        const bEpoch = toIstDayjs(b.timestamp)?.valueOf() || 0;
        return Math.abs(hEpoch - bEpoch) < 600000 || (!hEpoch && !bEpoch);
      });

      if (isDuplicateOfBackend) {
        return; // drop duplicate local record
      }
    }

    // Filter out duplicate generic "updated the task" if it happened near creation time
    const isNearCreation =
      createdTimeEpoch > 0 && hEpoch > 0
        ? Math.abs(hEpoch - createdTimeEpoch) < 120000
        : false;

    if (isNearCreation && h.action === "updated the task") {
      return;
    }

    uniqueLocalRecords.push({
      ...h,
      timestamp: hIso,
    });
  });

  // If duplicate move events were filtered out, sync back to localStorage to clean it up permanently
  if (uniqueLocalRecords.length !== localHistory.length) {
    saveStoredTaskHistory(task.id, uniqueLocalRecords);
  }

  // 3. Combine backend and local records
  const allEvents = [...backendRecords, ...uniqueLocalRecords];

  // 4. Baseline creation event if not present
  const hasCreationEvent = allEvents.some((h) =>
    h.action.toLowerCase().includes("created the task"),
  );

  if (!hasCreationEvent) {
    allEvents.push({
      id: "baseline-create",
      user: creator,
      action: "created the task",
      timestamp: createdTimeIso,
      dotColor: "bg-blue-500",
    });
  }

  // 5. Final deduplication:
  // - Ensure at most ONE "created the task" event
  // - Ensure no duplicate identical actions (e.g. two "moved X -> Y" within 5 minutes)
  const sorted = allEvents.sort((a, b) => {
    const tA = toIstDayjs(a.timestamp)?.valueOf() || 0;
    const tB = toIstDayjs(b.timestamp)?.valueOf() || 0;
    return tB - tA; // newest on top
  });

  const finalRecords: ITaskHistoryRecord[] = [];
  let foundCreation = false;

  for (const item of sorted) {
    const norm = normalizeMoveAction(item.action);
    const itemEpoch = toIstDayjs(item.timestamp)?.valueOf() || 0;

    if (norm.includes("created the task")) {
      if (foundCreation) continue; // skip extra creation events
      foundCreation = true;
      finalRecords.push(item);
      continue;
    }

    // Check if an identical action was already added within 5 minutes
    const isDupe = finalRecords.some((existing) => {
      const existingNorm = normalizeMoveAction(existing.action);
      if (existingNorm !== norm) return false;
      const existingEpoch = toIstDayjs(existing.timestamp)?.valueOf() || 0;
      return Math.abs(itemEpoch - existingEpoch) < 300000;
    });

    if (!isDupe) {
      finalRecords.push(item);
    }
  }

  return finalRecords;
};

const STATUS_OPTIONS: {
  id: TaskStatus;
  label: string;
  dot: string;
  activeBg: string;
  activeBorder: string;
  activeText: string;
}[] = [
    {
      id: "planned",
      label: "Planned",
      dot: "bg-blue-500",
      activeBg: "bg-blue-50/70",
      activeBorder: "border-blue-400",
      activeText: "text-blue-600",
    },
    {
      id: "in-progress",
      label: "In-Progress",
      dot: "bg-orange-500",
      activeBg: "bg-orange-50/70",
      activeBorder: "border-orange-400",
      activeText: "text-orange-600",
    },
    {
      id: "blocked",
      label: "Waiting for approval",
      dot: "bg-rose-500",
      activeBg: "bg-rose-50/70",
      activeBorder: "border-rose-400",
      activeText: "text-rose-600",
    },
    {
      id: "completed",
      label: "Completed",
      dot: "bg-emerald-500",
      activeBg: "bg-emerald-50/70",
      activeBorder: "border-emerald-400",
      activeText: "text-emerald-600",
    },
  ];

type ColumnOrders = Record<TaskStatus, number[]>;

const getColumnOrdersStorageKey = (proj: string) =>
  `xyz_kanban_order_${(proj || "default").trim().toLowerCase().replace(/\s+/g, "_")}`;

const loadColumnOrders = (proj: string): ColumnOrders => {
  if (!proj) {
    return { planned: [], "in-progress": [], blocked: [], completed: [] };
  }
  try {
    const raw = localStorage.getItem(getColumnOrdersStorageKey(proj));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return {
          planned: Array.isArray(parsed.planned) ? parsed.planned.map(Number) : [],
          "in-progress": Array.isArray(parsed["in-progress"])
            ? parsed["in-progress"].map(Number)
            : [],
          blocked: Array.isArray(parsed.blocked) ? parsed.blocked.map(Number) : [],
          completed: Array.isArray(parsed.completed)
            ? parsed.completed.map(Number)
            : [],
        };
      }
    }
  } catch {
    // ignore
  }
  return { planned: [], "in-progress": [], blocked: [], completed: [] };
};

const saveColumnOrders = (proj: string, orders: ColumnOrders) => {
  if (!proj) return;
  try {
    localStorage.setItem(
      getColumnOrdersStorageKey(proj),
      JSON.stringify(orders),
    );
  } catch {
    // ignore
  }
};

const ProjectTasks: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const projectName = searchParams.get("project") || "";

  // Auth & Permissions
  const currentUser = useSelector(userInState);
  const userDetails = useSelector(userDetailsInState);
  const userRole = (
    currentUser?.user_type ||
    userDetails?.role ||
    ""
  ).toLowerCase();
  const isAdmin =
    userRole === "admin" ||
    userRole === "hr" ||
    userRole === "management";

  // Projects list for fallback
  const { data: boardProjects = [] } = useGetTaskBoardProjectsQuery();

  /* ---------- To-do lists (tabs above the board) ---------- */
  const { data: listsData, isLoading: isListsLoading } = useGetTaskListsQuery(
    { project: projectName },
    { skip: !projectName, refetchOnFocus: true },
  );
  const taskLists = useMemo(() => listsData?.lists ?? [], [listsData]);
  const canManageLists = !!listsData?.canManage;
  const firstListId = taskLists[0]?.id ?? null;
  // Projects -> To-do lists -> Task board: no ?list= means the lists overview
  const listParam = Number(searchParams.get("list")) || null;
  const activeListId =
    listParam && (isListsLoading || taskLists.some((l) => l.id === listParam)) ? listParam : null;
  const activeList = taskLists.find((l) => l.id === activeListId) || null;
  // a task's list; tasks not placed yet (or in a list that was just deleted) show in the first list
  const listOf = useCallback(
    (t: IProjectTaskItem) =>
      t.taskListId && taskLists.some((l) => l.id === t.taskListId) ? t.taskListId : firstListId,
    [taskLists, firstListId],
  );

  // moving between levels drops any old task link (?taskId / ?returnTo)
  const pathParams = () => {
    const next = new URLSearchParams(searchParams);
    ["taskId", "task", "returnTo", "create"].forEach((k) => next.delete(k));
    return next;
  };
  const setActiveList = (id: number, replace = true) => {
    const next = pathParams();
    next.set("list", String(id));
    setSearchParams(next, { replace });
  };
  const goToListsOverview = () => {
    const next = pathParams();
    next.delete("list");
    setSearchParams(next);
  };

  const [createTaskList] = useCreateTaskListMutation();
  const [renameTaskList] = useRenameTaskListMutation();
  const [deleteTaskList] = useDeleteTaskListMutation();
  const [moveTasksToList] = useMoveTasksToListMutation();

  const apiError = (err: any, fallback: string) =>
    err?.data?.error?.message || err?.message || fallback;

  /* ---------- links to a task (notifications, Task Board, My Tasks, Time Log) ----------
     ?taskId= may come with a wrong / missing project and no list: ask the
     backend where the task lives and fix the URL once, then the board opens
     the right project + to-do list and the task popup. */
  const deepTaskKey = searchParams.get("taskId") || searchParams.get("task") || "";
  // the task link already resolved (state, so the loader below re-renders)
  const [locatedKey, setLocatedKey] = useState<string | null>(null);
  const {
    data: taskLocation,
    isFetching: isLocating,
    isError: locateFailed,
    error: locateError,
  } = useLocateTaskQuery(
    { task: deepTaskKey, project: projectName },
    { skip: !deepTaskKey || locatedKey === deepTaskKey },
  );
  const sameProject = (a?: string | null, b?: string | null) =>
    (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();
  const locationPending =
    !!deepTaskKey &&
    locatedKey !== deepTaskKey &&
    (isLocating ||
      (!!taskLocation &&
        (!sameProject(projectName, taskLocation.project.title) ||
          (!!taskLocation.taskList && Number(searchParams.get("list")) !== taskLocation.taskList.id))));

  useEffect(() => {
    if (!deepTaskKey || locatedKey === deepTaskKey || isLocating) return;
    if (locateFailed) {
      setLocatedKey(deepTaskKey);
      toast.error((locateError as any)?.data?.error?.message || "Couldn't open that task");
      const next = new URLSearchParams(searchParams);
      next.delete("taskId");
      next.delete("task");
      setSearchParams(next, { replace: true });
      return;
    }
    if (!taskLocation) return;
    setLocatedKey(deepTaskKey);
    const next = new URLSearchParams(searchParams);
    next.set("project", taskLocation.project.title);
    if (taskLocation.taskList) next.set("list", String(taskLocation.taskList.id));
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deepTaskKey, taskLocation, isLocating, locateFailed]);

  // If no project in URL (and no task link to resolve), select the first project
  useEffect(() => {
    if (!projectName && !deepTaskKey && boardProjects.length > 0) {
      setSearchParams({ project: boardProjects[0].title }, { replace: true });
    }
  }, [projectName, deepTaskKey, boardProjects, setSearchParams]);

  // Drag and drop state & refs
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);
  const dragCounterMap = useRef<Record<string, number>>({});
  const draggedTaskIdRef = useRef<number | null>(null);

  // Optimistic UI overrides for instant drag-and-drop feedback
  const [localTasksOverride, setLocalTasksOverride] = useState<
    Record<number, TaskStatus>
  >({});

  // Kanban column task orders state (persisted per project)
  const [columnOrders, setColumnOrders] = useState<ColumnOrders>(() =>
    loadColumnOrders(projectName),
  );

  useEffect(() => {
    if (projectName) {
      setColumnOrders(loadColumnOrders(projectName));
    }
  }, [projectName]);

  // Filters State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAssignee, setSelectedAssignee] = useState<string | null>(null);
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  // "Notify when done" people for the create / edit forms
  const [createNotifyIds, setCreateNotifyIds] = useState<number[]>([]);
  const [editNotifyIds, setEditNotifyIds] = useState<number[]>([]);
  const [createSubtasks, setCreateSubtasks] = useState<ISubtask[]>([]);
  const [editSubtasks, setEditSubtasks] = useState<ISubtask[]>([]);
  const [createRepeat, setCreateRepeat] = useState<RepeatRule>(NO_REPEAT);
  const [editRepeat, setEditRepeat] = useState<RepeatRule>(NO_REPEAT);
  // open task is a copy: new schedule being edited for the original task (null = not editing)
  const [sourceRepeatDraft, setSourceRepeatDraft] = useState<RepeatRule | null>(null);

  // Modal State for Add Task
  const [isCreateUnassigned, setIsCreateUnassigned] = useState(true);
  const [isEditUnassigned, setIsEditUnassigned] = useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalTargetStatus, setModalTargetStatus] =
    useState<TaskStatus>("planned");
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    priority: "medium" as "low" | "medium" | "high",
    assignedTo: "" as string | number,
    dueDate: "",
  });
  const [estimatedHours, setEstimatedHours] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  // estimate is optional: hidden until "Add estimated time" is clicked
  const [noEstimate, setNoEstimate] = useState(true);
  const [attachments, setAttachments] = useState<IUploadedAttachment[]>([]);
  const [isUploadingAttachments, setIsUploadingAttachments] = useState(false);
  const [isAssigneeDropdownOpen, setIsAssigneeDropdownOpen] = useState(false);
  // kept for CreateTaskModal, which still resets it; the priority field is a ThemedDropdown now
  const [, setIsCreatePriorityDropdownOpen] = useState(false);
  const [assigneeSearchQuery, setAssigneeSearchQuery] = useState("");

  // Modal State for Edit Task
  const [selectedTask, setSelectedTask] = useState<IProjectTaskItem | null>(
    null,
  );
  const [editTaskForm, setEditTaskForm] = useState({
    title: "",
    description: "",
    status: "planned" as TaskStatus,
    priority: "medium" as "low" | "medium" | "high",
    assignedTo: "" as string | number,
    dueDate: "",
  });
  const [editEstimatedHours, setEditEstimatedHours] = useState("1");
  const [editEstimatedMinutes, setEditEstimatedMinutes] = useState("0");
  const [editNoEstimate, setEditNoEstimate] = useState(false);
  const [editAttachments, setEditAttachments] = useState<IUploadedAttachment[]>(
    [],
  );
  const [isEditUploadingAttachments, setIsEditUploadingAttachments] =
    useState(false);
  const [isEditAssigneeDropdownOpen, setIsEditAssigneeDropdownOpen] =
    useState(false);
  const [editAssigneeSearchQuery, setEditAssigneeSearchQuery] = useState("");
  const [activityTab, setActivityTab] = useState<"history" | "comments">(
    "comments",
  );
  const [commentAttachments, setCommentAttachments] = useState<
    IUploadedAttachment[]
  >([]);
  const [isUploadingCommentPhoto, setIsUploadingCommentPhoto] = useState(false);
  const [commentUploadingCount, setCommentUploadingCount] = useState(0);
  const commentFileInputRef = useRef<HTMLInputElement>(null);
  const commentComposerRef = useRef<HTMLDivElement>(null);
  const [isCommentFocused, setIsCommentFocused] = useState(false);
  const [newCommentText, setNewCommentText] = useState("");
  const newCommentTextRef = useRef(newCommentText);
  newCommentTextRef.current = newCommentText;
  const commentAttachmentsRef = useRef(commentAttachments);
  commentAttachmentsRef.current = commentAttachments;
  const [viewAttachmentPreview, setViewAttachmentPreview] =
    useState<IUploadedAttachment | null>(null);

  const currentUserName =
    userDetails?.name ||
    (currentUser as any)?.name ||
    (currentUser as any)?.username ||
    currentUser?.email?.split("@")[0] ||
    "You";

  const currentUserPhoto = useMemo(() => {
    if (userDetails?.photo) {
      return getImageUrl(userDetails.photo);
    }
    if (userDetails) {
      const url = extractEmployeePhotoUrl(userDetails);
      if (url) return url;
    }
    return extractEmployeePhotoUrl(currentUser) || "";
  }, [userDetails, currentUser]);

  const isCommentExpanded =
    isCommentFocused ||
    newCommentText.trim().length > 0 ||
    commentAttachments.length > 0 ||
    isUploadingCommentPhoto;

  // Outside click listener for the comment composer
  useEffect(() => {
    const handleGlobalMouseDown = (e: MouseEvent) => {
      if (
        commentComposerRef.current &&
        !commentComposerRef.current.contains(e.target as Node) &&
        !newCommentTextRef.current.trim() &&
        commentAttachmentsRef.current.length === 0
      ) {
        setIsCommentFocused(false);
      }
    };
    document.addEventListener("mousedown", handleGlobalMouseDown);
    return () =>
      document.removeEventListener("mousedown", handleGlobalMouseDown);
  }, []);

  // RTK Query: fetch tasks & employees for this project from /api/task-items/project
  const {
    data: projectTasksResponse,
    isLoading,
    refetch,
  } = useGetProjectTasksQuery(
    { project: projectName },
    {
      skip: !projectName,
      pollingInterval: 4000,
      refetchOnFocus: true,
      refetchOnReconnect: true,
    },
  );

  // Normalized tasks list
  const tasks: IProjectTaskItem[] = useMemo(() => {
    if (Array.isArray(projectTasksResponse?.tasks)) return projectTasksResponse.tasks;
    if (Array.isArray(projectTasksResponse)) return projectTasksResponse;
    return [];
  }, [projectTasksResponse]);

  // Project employees returned directly by the /api/task-items/project endpoint
  const projectEndpointEmployees: any[] = useMemo(() => {
    if (Array.isArray(projectTasksResponse?.employees)) {
      return projectTasksResponse.employees;
    }
    return [];
  }, [projectTasksResponse]);

  const isProjectsLoading = false;

  // Employees available for task assignment in this project
  // All active users (incl. Management) – Management can be assigned on any project
  const { data: allActiveUsers = [], isSuccess: activeUsersLoaded } =
    useGetMentionableUsersQuery();

  // IDs of active users (not blocked, employee status = Active). Inactive
  // employees must not appear in the assignee picker or @mention list.
  const activeUserIds = useMemo(
    () => new Set((allActiveUsers as any[]).map((u: any) => String(u?.id))),
    [allActiveUsers],
  );
  const isInactiveUser = (id: any) =>
    activeUsersLoaded &&
    String(id) !== String(currentUser?.id) &&
    !activeUserIds.has(String(id));

  const projectAssignedEmployees = useMemo(() => {
    const map = new Map<string, any>();

    const isHrOrAdmin = (emp: any) => {
      const role = (
        emp?.role?.name ||
        emp?.role ||
        emp?.user_type ||
        emp?.designation ||
        ""
      ).toLowerCase();
      const uname = (emp?.username || emp?.name || "").toLowerCase();
      const mail = (emp?.email || "").toLowerCase();
      return (
        role === "hr" ||
        role === "admin" ||
        role === "management" ||
        uname.includes("testhr") ||
        uname === "hr" ||
        uname === "admin" ||
        mail.includes("testhr") ||
        mail.includes("hr@")
      );
    };

    // HR / Admin / Management can assign tasks to anyone in the project
    // (including other HR & Management). Regular employees still can't.
    const hideUser = (emp: any) => !isAdmin && isHrOrAdmin(emp);

    const formatEmp = (emp: any) => {
      const id = emp.id;
      const username = emp.username || emp.name || `user-${id}`;
      const name = emp.name || emp.username || "Employee";
      const photo =
        emp.photo ||
        emp.profile_photo ||
        emp.image ||
        extractEmployeePhotoUrl(emp);
      const email = emp.email || "";
      return {
        id,
        username,
        name,
        photo,
        profile_photo: photo,
        image: photo,
        email,
        role: emp.role,
        user_type: emp.user_type,
      };
    };

    // 1. Employees returned directly from /api/task-items/project (Primary source!)
    projectEndpointEmployees.forEach((emp: any) => {
      if (hideUser(emp)) return;
      const key = String(emp.id);
      if (!map.has(key)) {
        map.set(key, formatEmp(emp));
      }
    });

    // 2. Any assignees already present in project tasks
    tasks.forEach((t) => {
      if (t.assigned_to?.id && !map.has(String(t.assigned_to.id))) {
        if (hideUser(t.assigned_to)) return;
        map.set(String(t.assigned_to.id), {
          id: t.assigned_to.id,
          username: t.assigned_to.username,
          name: t.assigned_to.username,
          photo: t.assigned_to.photo,
          profile_photo: t.assigned_to.photo,
          image: t.assigned_to.photo,
          email: "",
        });
      }
    });

    // 2b. Management users (including yourself if you are Management) can be
    //     assigned on every project without being added to the project team.
    //     Only Admin / HR / Management see them.
    if (isAdmin) {
      (allActiveUsers as any[]).forEach((u: any) => {
        if (String(u?.role || "").toLowerCase().trim() !== "management") return;
        const key = String(u.id);
        if (map.has(key)) return;
        map.set(key, {
          ...formatEmp({ ...u, photo: u.photo ? getImageUrl(u.photo) : null }),
          role: "Management",
          user_type: "Management",
        });
      });
    }

    // 3. Current logged-in user: ONLY self-assignment for regular employees (never HR or Admin)
    if (!isAdmin && currentUser?.id && !map.has(String(currentUser.id))) {
      map.set(String(currentUser.id), {
        id: currentUser.id,
        username: (currentUser as any)?.username || currentUserName || "You",
        name: userDetails?.name || (currentUser as any)?.username || currentUserName || "You",
        photo: currentUserPhoto,
        profile_photo: currentUserPhoto,
        image: currentUserPhoto,
        email: currentUser.email || "",
      });
    }

    return Array.from(map.values()).filter(
      (emp) => !hideUser(emp) && !isInactiveUser(emp.id),
    );
  }, [
    allActiveUsers,
    activeUserIds,
    activeUsersLoaded,
    projectEndpointEmployees,
    tasks,
    currentUser,
    userDetails,
    currentUserPhoto,
    currentUserName,
    isAdmin,
  ]);

  // Everyone who can be @mentioned in a comment (all active Employees, HR, Management, Admin)
  const { data: allMentionableUsers = [] } = useGetMentionableUsersQuery();
  const mentionableUsers = useMemo(() => {
    const map = new Map<string, { id: number; name: string; username: string; photo: string | null }>();
    const add = (u: any) => {
      if (!u?.id) return;
      const key = String(u.id);
      if (map.has(key) || String(u.id) === String(currentUser?.id)) return;
      if (isInactiveUser(u.id)) return;
      const photo = u.photo || u.profile_photo || u.image || extractEmployeePhotoUrl(u) || null;
      map.set(key, {
        id: Number(u.id),
        name: u.name || u.username || "User",
        username: u.username || u.name || "",
        photo,
      });
    };
    allMentionableUsers.forEach((u: any) =>
      add({ ...u, photo: u.photo ? getImageUrl(u.photo) : null }),
    );
    projectEndpointEmployees.forEach(add);
    tasks.forEach((t) => add(t.assigned_to));
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [allMentionableUsers, projectEndpointEmployees, tasks, currentUser, activeUserIds, activeUsersLoaded]);

  // Selected employee object for rich Assignee dropdown
  const selectedEmployeeObj = useMemo(() => {
    if (!taskForm.assignedTo) return null;
    return (
      projectAssignedEmployees.find(
        (emp) => String(emp.id) === String(taskForm.assignedTo),
      ) || null
    );
  }, [projectAssignedEmployees, taskForm.assignedTo]);

  // Filtered project employees for search inside dropdown
  const filteredProjectEmployees = useMemo(() => {
    if (!assigneeSearchQuery.trim()) return projectAssignedEmployees;
  
    const q = assigneeSearchQuery.toLowerCase().trim();
    return projectAssignedEmployees.filter(
      (emp) =>
        (emp.name || "").toLowerCase().includes(q) ||
        (emp.username || "").toLowerCase().includes(q) ||
        (emp.email || "").toLowerCase().includes(q),
    );
  }, [projectAssignedEmployees, assigneeSearchQuery]);

  // Selected employee for Edit Modal
  const editSelectedEmployeeObj = useMemo(() => {
    if (!editTaskForm.assignedTo) return null;
    const match = projectAssignedEmployees.find(
      (emp) => String(emp.id) === String(editTaskForm.assignedTo),
    );
    if (match) return match;
    // Task is still assigned to someone who is now inactive: show their name,
    // but they are no longer offered as an option in the dropdown.
    const a = (selectedTask as any)?.assigned_to;
    if (a && String(a.id) === String(editTaskForm.assignedTo)) {
      return { id: a.id, username: a.username, name: a.username, photo: a.photo, profile_photo: a.photo, image: a.photo, email: "" };
    }
    return null;
  }, [projectAssignedEmployees, editTaskForm.assignedTo, selectedTask]);

  // Management users can be assigned tasks, but their time is not tracked
  // (no estimated time, no timer / overtime section).
  const isManagementEmp = (emp: any) =>
    [emp?.role?.name, emp?.role, emp?.user_type].some(
      (r) => typeof r === "string" && r.toLowerCase().trim() === "management",
    );
  const isCreateMgmtAssignee = isManagementEmp(selectedEmployeeObj);
  const isEditMgmtAssignee = isManagementEmp(editSelectedEmployeeObj);

  // Filtered employees for search inside Edit Modal
  const editFilteredProjectEmployees = useMemo(() => {
    if (!editAssigneeSearchQuery.trim()) return projectAssignedEmployees;
    const q = editAssigneeSearchQuery.toLowerCase().trim();
    return projectAssignedEmployees.filter(
      (emp) =>
        (emp.name || "").toLowerCase().includes(q) ||
        (emp.username || "").toLowerCase().includes(q) ||
        (emp.email || "").toLowerCase().includes(q),
    );
  }, [projectAssignedEmployees, editAssigneeSearchQuery]);

  // Complete history for the selected task
  const completeHistory = useMemo(() => {
    if (!selectedTask) return [];
    return getCompleteTaskHistory(selectedTask);
  }, [selectedTask]);

  // Mutations
  const [createTask, { isLoading: isCreating }] = useCreateTaskMutation();
  const [updateTask, { isLoading: isUpdating }] = useUpdateTaskMutation();
  const [updateSourceRepeat, { isLoading: isSavingSourceRepeat }] = useUpdateTaskMutation();
  const [createTaskComment, { isLoading: isPostingComment }] =
    useCreateTaskCommentMutation();
  const [deleteTask, { isLoading: isDeleting }] = useDeleteTaskMutation();
  const [uploadFile] = useUploadFileMutation();

  // RTK Query: fetch comments for selected task with real-time polling
  const {
    data: taskCommentsData = [],
    isLoading: isCommentsLoading,
    refetch: refetchComments,
  } = useGetTaskCommentsQuery(selectedTask?.id || 0, {
    skip: !selectedTask?.id,
    pollingInterval: 3000,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  // Keep selectedTask in sync with latest polled tasks data (e.g. if another employee updates status, commentCount, history)
  useEffect(() => {
    if (selectedTask?.id) {
      const latestTask = tasks.find((t) => t.id === selectedTask.id);
      if (
        latestTask &&
        (latestTask.updatedAt !== selectedTask.updatedAt ||
          latestTask.status !== selectedTask.status ||
          latestTask.commentCount !== selectedTask.commentCount ||
          (latestTask.taskHistory?.length || 0) !==
            (selectedTask.taskHistory?.length || 0))
      ) {
        setSelectedTask(latestTask);
      }
    }
  }, [tasks, selectedTask]);

  // Normalized comments list
  const taskCommentsList = useMemo(() => {
    if (!Array.isArray(taskCommentsData)) return [];
    return taskCommentsData.map((item: any, itemIdx: number) => {
      const attrs = item?.attributes || item || {};
      const commentText =
        attrs.comment || attrs.content || attrs.text || item.comment || "";

      const authorObj =
        item.addedBy ||
        attrs.addedBy ||
        attrs.user?.data?.attributes ||
        attrs.user?.attributes ||
        attrs.user ||
        attrs.author?.data?.attributes ||
        attrs.author ||
        attrs.created_by?.data?.attributes ||
        attrs.created_by ||
        attrs.task_created_by;

      const authorName =
        authorObj?.username ||
        authorObj?.name ||
        authorObj?.email?.split("@")[0] ||
        (typeof authorObj === "string" ? authorObj : "") ||
        "Team Member";

      const authorLogo =
        authorObj?.logo || authorObj?.photo || authorObj?.avatar || null;

      const createdAt =
        attrs.createdAt ||
        attrs.created_at ||
        attrs.date ||
        item.createdAt ||
        "";

      const rawAtts =
        (Array.isArray(item.attachmentFiles) && item.attachmentFiles.length > 0
          ? item.attachmentFiles
          : null) ||
        item.attachments || attrs.attachments?.data || attrs.attachments || [];

      const parsedAttachments = Array.isArray(rawAtts)
        ? rawAtts.map((att: any, attIdx: number) => {
          if (typeof att === "string") {
            const fileName =
              att.split("/").pop()?.split("?")[0] ||
              `attachment-${attIdx + 1}`;
            const isImage = /\.(webp|png|jpe?g|gif|svg|avif)$/i.test(fileName);
            return {
              id: `${item.id || itemIdx}-${attIdx}`,
              name: fileName,
              url: att,
              isImage,
            };
          }
          const url = att?.url || att?.attributes?.url || "";
          const name =
            att?.name ||
            att?.attributes?.name ||
            `attachment-${attIdx + 1}`;
          const isImage =
            att?.mime?.startsWith("image/") ||
            /\.(webp|png|jpe?g|gif|svg|avif)$/i.test(name || url);
          return {
            id: att?.id || `${item.id || itemIdx}-${attIdx}`,
            name,
            url,
            isImage,
            size: att?.size ? Number(att.size) * 1024 : undefined, // Strapi stores size in KB
            mime: att?.mime || "",
          };
        })
        : [];

      return {
        id: item.id || `comment-${itemIdx}`,
        user: authorName,
        userLogo: authorLogo ? getImageUrl(authorLogo) : null,
        text: commentText,
        time: formatRelativeTime(createdAt),
        attachments: parsedAttachments,
        createdAtMs: createdAt ? new Date(createdAt).getTime() || 0 : 0,
        order: itemIdx,
      };
    })
      // newest comment first
      .sort((a: any, b: any) => b.createdAtMs - a.createdAtMs || b.order - a.order);
  }, [taskCommentsData]);

  // Merge server tasks with local optimistic overrides
  const displayTasks = useMemo(() => {
    return tasks.map((t) => {
      const overrideStatus = localTasksOverride[t.id];
      if (overrideStatus) {
        return { ...t, status: overrideStatus };
      }
      return t;
    });
  }, [tasks, localTasksOverride]);

  // Unique assignees who actually have tasks assigned to them in this project
  const projectAssignees = useMemo(() => {
    const map = new Map<string, { username: string; photo?: string | null }>();
    displayTasks.forEach((t) => {
      const username = t.assigned_to?.username || t.Task_assigned_to;
      if (username && !map.has(username)) {
        // Find photo from task assigned_to or match with project/active employees
        const matchedEmp =
          projectAssignedEmployees.find(
            (e) =>
              (e.username || e.name)?.toLowerCase().trim() ===
              username.toLowerCase().trim(),
          );
        const photo =
          t.assigned_to?.photo ||
          matchedEmp?.photo ||
          matchedEmp?.profile_photo;

        map.set(username, {
          username,
          photo,
        });
      }
    });
    return Array.from(map.values());
  }, [displayTasks, projectAssignedEmployees]);

  // Filter tasks based on search, selected assignee, and priority
  // live task counts per to-do list
  const listCounts = useMemo(() => {
    const m = new Map<number, { total: number; open: number }>();
    for (const t of displayTasks) {
      const id = listOf(t);
      if (!id) continue;
      const c = m.get(id) || { total: 0, open: 0 };
      c.total += 1;
      if (t.status !== "completed") c.open += 1;
      m.set(id, c);
    }
    for (const l of taskLists) if (!m.has(l.id)) m.set(l.id, { total: 0, open: 0 });
    return m;
  }, [displayTasks, listOf, taskLists]);

  // per-list progress for the lists overview
  const listStats = useMemo(() => {
    const m = new Map<number, ListStats & { _seen: Set<string> }>();
    for (const l of taskLists)
      m.set(l.id, { total: 0, completed: 0, inProgress: 0, planned: 0, blocked: 0, people: [], _seen: new Set() });
    for (const t of displayTasks) {
      const s = m.get(listOf(t) ?? -1);
      if (!s) continue;
      s.total += 1;
      if (t.status === "completed") s.completed += 1;
      else if (t.status === "in-progress") s.inProgress += 1;
      else if (t.status === "blocked") s.blocked += 1;
      else s.planned += 1;
      const u = t.assigned_to?.username || t.Task_assigned_to;
      if (u && !s._seen.has(u)) {
        s._seen.add(u);
        s.people.push({ username: u, photo: t.assigned_to?.photo || null });
      }
    }
    return m as Map<number, ListStats>;
  }, [displayTasks, taskLists, listOf]);

  const filteredTasks = useMemo(() => {
    return displayTasks.filter((t) => {
      // 0. Only the selected to-do list
      if (activeListId && listOf(t) !== activeListId) return false;

      // 1. Search filter
      if (searchTerm.trim()) {
        const query = searchTerm.toLowerCase().trim();
        const keyMatch =
          (t.taskId && t.taskId.toLowerCase().includes(query)) ||
          `task-${t.id}`.toLowerCase().includes(query) ||
          String(t.id).includes(query);
        const titleMatch = t.title.toLowerCase().includes(query);
        const descMatch = htmlToText(t.description).toLowerCase().includes(query);
        if (!keyMatch && !titleMatch && !descMatch) return false;
      }

      // 2. Assignee filter
      if (selectedAssignee) {
        const username = t.assigned_to?.username || t.Task_assigned_to;
        if (username !== selectedAssignee) return false;
      }

      // 3. Priority filter
      if (selectedPriority !== "all") {
        if ((t.priority || "medium").toLowerCase() !== selectedPriority)
          return false;
      }

      return true;
    });
  }, [displayTasks, searchTerm, selectedAssignee, selectedPriority, activeListId, listOf]);

  // Group filtered tasks by column
  const columnData = useMemo(() => {
    return COLUMNS.map((col) => {
      const colTasks = filteredTasks.filter((t) => t.status === col.id);
      const totalMinutes = colTasks.reduce(
        (sum, t) => sum + (Number(t.estimatedMinutes) || 0),
        0,
      );

      const orderList = columnOrders[col.id] || [];
      const orderMap = new Map<number, number>();
      orderList.forEach((id, idx) => orderMap.set(id, idx));

      const sortedColTasks = [...colTasks].sort((a, b) => {
        const aIdx = orderMap.has(a.id) ? orderMap.get(a.id)! : 999999;
        const bIdx = orderMap.has(b.id) ? orderMap.get(b.id)! : 999999;
        if (aIdx !== bIdx) return aIdx - bIdx;
        return 0;
      });

      return {
        ...col,
        tasks: sortedColTasks,
        totalTimeFormatted: formatTime(totalMinutes),
        count: sortedColTasks.length,
      };
    });
  }, [filteredTasks, columnOrders]);

  // Handlers
  const handleOpenAddModal = (status: TaskStatus) => {
    setModalTargetStatus(status);
    setCreateNotifyIds([]);
    setCreateSubtasks([]);
    setCreateRepeat(NO_REPEAT);
    setTaskForm({
      title: "",
      description: "",
      priority: "medium",
      assignedTo: "",
      dueDate: "",
    });
    setIsCreateUnassigned(true);
    setEstimatedHours("");
    setEstimatedMinutes("");
    setNoEstimate(true);
    setAttachments([]);
    setIsAssigneeDropdownOpen(false);
    setIsCreatePriorityDropdownOpen(false);
    setAssigneeSearchQuery("");
    setIsAddModalOpen(true);
  };

  const handleCreateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskForm.title.trim()) {
      toast.error("Please enter a task title");
      return;
    }
    if (isRichTextEmpty(taskForm.description)) {
      toast.error("Please enter a task description");
      return;
    }

    const totalMinutes = isCreateMgmtAssignee || noEstimate
      ? 0
      : (Number(estimatedHours) || 0) * 60 + (Number(estimatedMinutes) || 0);

    if (isAdmin && !taskForm.assignedTo) {
      toast.error("Please select an assignee for this task");
      return;
    }
    if (!isAdmin && !isCreateUnassigned && !taskForm.assignedTo) {
      toast.error("Please select an assignee or check 'Don't assign'");
      return;
    }

    const createRepeatError = repeatError(createRepeat);
    if (createRepeatError) {
      toast.error(createRepeatError);
      return;
    }

    try {
      const todayStr = getIstTodayDateString();

      await createTask({
        title: taskForm.title.trim(),
        description: taskForm.description.trim(),
        status: modalTargetStatus,
        priority: taskForm.priority,
        estimatedMinutes: totalMinutes,
        date: todayStr,
        project: projectName,
        assignedTo: taskForm.assignedTo ? taskForm.assignedTo : undefined,
        attachments: attachments.map((a) => a.id),
        dueDate: taskForm.dueDate ? taskForm.dueDate : null,
        taskList: activeListId ?? firstListId ?? undefined,
        notifyUsers: createNotifyIds,
        subtasks: createSubtasks,
        recurrence: createRepeat,
      }).unwrap();

      toast.success("Task created successfully!");
      setIsAddModalOpen(false);
      setIsCreatePriorityDropdownOpen(false);
      setAttachments([]);
      refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.error?.message ||
        err?.message ||
        "Failed to create task. Make sure project exists and user is assigned.",
      );
    }
  };

  /* ---------- repeat of a copy: the schedule lives on the original task ---------- */
  const repeatSource = selectedTask?.recurringSource
    ? tasks.find((t) => Number(t.id) === Number(selectedTask.recurringSource))
    : undefined;

  const saveSourceRepeat = async (rule: RepeatRule): Promise<boolean> => {
    if (!selectedTask?.recurringSource) return false;
    const error = repeatError(rule);
    if (error) {
      toast.error(error);
      return false;
    }
    try {
      await updateSourceRepeat({
        id: selectedTask.recurringSource,
        body: { recurrence: rule },
      }).unwrap();
      await refetch();
      toast.success(
        rule.frequency === "none"
          ? "Repeat stopped. No new tasks will be created."
          : "Repeat updated",
      );
      return true;
    } catch (err: any) {
      toast.error(err?.data?.error?.message || "Failed to update the repeat");
      return false;
    }
  };

  const handleOpenEditModal = (task: IProjectTaskItem) => {
    setSelectedTask(task);
    setSourceRepeatDraft(null);
    setEditNotifyIds(Array.isArray(task.notifyUsers) ? task.notifyUsers.map(Number) : []);
    setEditSubtasks(Array.isArray(task.subtasks) ? task.subtasks : []);
    setEditRepeat(
      task.recurrenceRule ?? defaultRule((task.recurrence as RepeatFrequency) || "none"),
    );
    const assignedId =
      task.assigned_to?.id ||
      projectAssignedEmployees.find(
        (e) =>
          e.username === task.Task_assigned_to ||
          e.name === task.Task_assigned_to,
      )?.id ||
      "";

    setEditTaskForm({
      title: task.title || "",
      description: task.description || "",
      status: task.status || "planned",
      priority: task.priority || "medium",
      assignedTo: assignedId,
      dueDate: task.dueDate ? (task.dueDate.split("T")[0] || task.dueDate) : "",
    });
    setIsEditUnassigned(!assignedId);

    const est = Number(task.estimatedMinutes) || 0;
    setEditEstimatedHours(est > 0 ? String(Math.floor(est / 60)) : "");
    setEditEstimatedMinutes(est > 0 ? String(est % 60) : "");
    setEditNoEstimate(est <= 0);
    setEditAttachments(extractTaskAttachments(task.attachments));
    setIsEditAssigneeDropdownOpen(false);
    setEditAssigneeSearchQuery("");
    setActivityTab("comments");
    setNewCommentText("");
    setCommentAttachments([]);
    setIsCommentFocused(false);
  };

  // Task opened from the Task Board (?returnTo=/task-board?...): closing it
  // (X, save or delete) goes back there instead of staying on this project board
  const returnTo = searchParams.get("returnTo");
  const safeReturnTo = returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//") ? returnTo : null;
  const wasTaskOpenRef = useRef(false);
  useEffect(() => {
    if (selectedTask) {
      wasTaskOpenRef.current = true;
      return;
    }
    if (wasTaskOpenRef.current && safeReturnTo) {
      wasTaskOpenRef.current = false;
      navigate(safeReturnTo);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTask]);

  // "Create Task" from the Task Board: /tasks?project=X&create=1 opens the create form once
  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    if (!searchParams.get("list") && !firstListId) return; // wait for the lists
    handleOpenAddModal("planned");
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    if (!next.get("list") && firstListId) next.set("list", String(firstListId));
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, firstListId]);

  // Auto-open task modal if taskId or task is passed in URL query params (e.g. from notification click)
  const openedFromUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const targetTaskId = searchParams.get("taskId") || searchParams.get("task");
    if (!targetTaskId) {
      openedFromUrlRef.current = null;
      return;
    }
    if (tasks.length === 0 || openedFromUrlRef.current === targetTaskId || locationPending) return;

    const matched = tasks.find(
      (t) =>
        String(t.id) === targetTaskId ||
        (t.taskId && t.taskId.toLowerCase() === targetTaskId.toLowerCase())
    );
    if (matched) {
      openedFromUrlRef.current = targetTaskId;
      handleOpenEditModal(matched);
    }
  }, [searchParams, tasks, locationPending]);

  const handleUpdateTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    if (!editTaskForm.title.trim()) {
      toast.error("Please enter a task title");
      return;
    }

    const totalMinutes = isEditMgmtAssignee || editNoEstimate
      ? 0
      : (Number(editEstimatedHours) || 0) * 60 +
        (Number(editEstimatedMinutes) || 0);

    if (isAdmin && !editTaskForm.assignedTo) {
      toast.error("Please select an assignee for this task");
      return;
    }
    if (!isAdmin && !isEditUnassigned && !editTaskForm.assignedTo) {
      toast.error("Please select an assignee or check 'Don't assign'");
      return;
    }

    const userName = currentUser?.email?.split("@")[0] || "Team Member";
    const changes: { action: string; dot: string }[] = [];

    // Note: Status transitions are automatically logged to taskHistory by Strapi backend

    if (editTaskForm.priority !== (selectedTask.priority || "medium")) {
      changes.push({
        action: `changed priority to ${editTaskForm.priority.charAt(0).toUpperCase() +
          editTaskForm.priority.slice(1)
          }`,
        dot: "bg-amber-500",
      });
    }

    if (
      editTaskForm.assignedTo &&
      String(editTaskForm.assignedTo) !==
      String(selectedTask.assigned_to?.id || "")
    ) {
      const newAssignee =
        editSelectedEmployeeObj?.name ||
        editSelectedEmployeeObj?.username ||
        "Employee";
      changes.push({
        action: `reassigned task to ${newAssignee}`,
        dot: "bg-purple-500",
      });
    }

    if (
      !isEditMgmtAssignee &&
      totalMinutes !== (Number(selectedTask.estimatedMinutes) || 0)
    ) {
      changes.push({
        action: totalMinutes > 0
          ? `updated estimated time to ${formatTime(totalMinutes)}`
          : "removed the estimated time",
        dot: "bg-sky-500",
      });
    }

    const editRepeatError = selectedTask.recurringSource ? null : repeatError(editRepeat);
    if (editRepeatError) {
      toast.error(editRepeatError);
      return;
    }

    // Repeat still open for editing on a copy: save it too, so it isn't lost
    if (selectedTask.recurringSource && sourceRepeatDraft) {
      if (!(await saveSourceRepeat(sourceRepeatDraft))) return;
      setSourceRepeatDraft(null);
    }

    try {
      await updateTask({
        id: selectedTask.id,
        body: {
          title: editTaskForm.title.trim(),
          description: editTaskForm.description.trim(),
          status: editTaskForm.status,
          priority: editTaskForm.priority,
          estimatedMinutes: totalMinutes,
          assignedTo: editTaskForm.assignedTo ? editTaskForm.assignedTo : null,
          attachments: editAttachments.map((a) => a.id),
          dueDate: editTaskForm.dueDate ? editTaskForm.dueDate : null,
          notifyUsers: editNotifyIds,
          subtasks: editSubtasks,
          ...(selectedTask.recurringSource ? {} : { recurrence: editRepeat }),
        },
      }).unwrap();

      changes.forEach((ch) => {
        recordTaskHistoryEvent(selectedTask.id, {
          user: userName,
          action: ch.action,
          dotColor: ch.dot,
        });
      });

      toast.success("Task updated successfully!");
      setSelectedTask(null);
      refetch();
    } catch (err: any) {
      toast.error(err?.data?.error?.message || "Failed to update task");
    }
  };

  // Upload photos AND files (PDF, Word, Excel, PPT, ZIP, text…) for a comment.
  const COMMENT_MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
  const COMMENT_BLOCKED_EXT = /\.(exe|bat|cmd|com|msi|sh|ps1|vbs|js|jar|scr|dll|apk)$/i;

  const handleUploadCommentPhotos = async (files: FileList | File[]) => {
    const fileList = Array.from(files);
    const valid: File[] = [];
    for (const f of fileList) {
      if (COMMENT_BLOCKED_EXT.test(f.name)) {
        toast.error(`"${f.name}" can't be attached (blocked file type).`);
        continue;
      }
      if (f.size > COMMENT_MAX_FILE_SIZE) {
        toast.error(`"${f.name}" is larger than 25 MB.`);
        continue;
      }
      valid.push(f);
    }
    if (valid.length === 0) return;

    setIsUploadingCommentPhoto(true);
    setCommentUploadingCount(valid.length);
    let failed = 0;
    try {
      // upload in parallel, keep the order the user picked them in
      const results = await Promise.all(
        valid.map(async (file) => {
          try {
            const formData = new FormData();
            formData.append("files", file);
            const res: any = await uploadFile(formData).unwrap();
            const uploadedMedia = Array.isArray(res) ? res[0] : res;
            if (!uploadedMedia?.id) throw new Error("no id");
            const isImg = file.type.startsWith("image/");
            return {
              id: uploadedMedia.id,
              name: file.name || uploadedMedia.name,
              url: uploadedMedia.url || "",
              previewUrl: isImg ? URL.createObjectURL(file) : undefined,
              size: file.size,
              mime: uploadedMedia.mime || file.type,
              isUploading: false,
            };
          } catch {
            failed += 1;
            return null;
          }
        }),
      );
      const ok = results.filter(Boolean) as any[];
      if (ok.length) setCommentAttachments((prev) => [...prev, ...ok]);
      if (failed) toast.error(`${failed} file${failed > 1 ? "s" : ""} failed to upload`);
    } finally {
      setIsUploadingCommentPhoto(false);
      setCommentUploadingCount(0);
    }
  };

  // Only Admin, HR and Management can delete tasks (also enforced by the backend)
  const handleDeleteTask = async () => {
    if (!selectedTask || isDeleting) return;
    try {
      await deleteTask(selectedTask.id).unwrap();
      toast.success("Task deleted successfully");
      setSelectedTask(null);
      if (searchParams.get("taskId") || searchParams.get("task")) {
        const next = new URLSearchParams(searchParams);
        next.delete("taskId");
        next.delete("task");
        setSearchParams(next, { replace: true });
      }
      refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.error?.message || err?.message || "Failed to delete task",
      );
    }
  };

  const handleAddComment = async (mentionIds: number[] = []) => {
    if (
      (!newCommentText.trim() && commentAttachments.length === 0) ||
      !selectedTask ||
      isPostingComment ||
      isUploadingCommentPhoto
    ) {
      return;
    }
    const commentBody = newCommentText.trim();
    const attachmentIds = commentAttachments.map((a) => a.id);
    try {
      await createTaskComment({
        comment: commentBody,
        task_item: Number(selectedTask.id) || selectedTask.id,
        attachments: attachmentIds,
        mentions: mentionIds,
      }).unwrap();
      setNewCommentText("");
      setCommentAttachments([]);
      setIsCommentFocused(false);
      toast.success("Comment posted successfully");
      refetch();
    } catch (err: any) {
      toast.error(
        err?.data?.error?.message || err?.message || "Failed to post comment",
      );
    }
  };

  const handleReorderTasks = async (
    sourceTaskId: number,
    targetTaskId: number | null,
    targetStatus: TaskStatus,
    position: "before" | "after" = "after",
  ) => {
    const sourceTask = displayTasks.find((t) => t.id === sourceTaskId);
    if (!sourceTask) return;

    const sourceStatus = sourceTask.status;
    const isStatusChange = sourceStatus !== targetStatus;

    // Snapshot of previous orders for potential rollback
    const prevOrders: ColumnOrders = {
      planned: [...(columnOrders.planned || [])],
      "in-progress": [...(columnOrders["in-progress"] || [])],
      blocked: [...(columnOrders.blocked || [])],
      completed: [...(columnOrders.completed || [])],
    };

    // All tasks that belong to the target column (including sourceTask if moving)
    const allTargetTasks = displayTasks.filter(
      (t) => (t.id === sourceTaskId ? targetStatus : t.status) === targetStatus,
    );

    // Build target column order
    const targetOrderList: number[] = [];

    // 1. Keep tasks that already exist in target column order (excluding sourceTask)
    (prevOrders[targetStatus] || []).forEach((id) => {
      if (id !== sourceTaskId && allTargetTasks.some((t) => t.id === id)) {
        targetOrderList.push(id);
      }
    });

    // 2. Add any tasks currently in target column not yet in targetOrderList
    allTargetTasks.forEach((t) => {
      if (t.id !== sourceTaskId && !targetOrderList.includes(t.id)) {
        targetOrderList.push(t.id);
      }
    });

    // 3. Insert sourceTaskId at requested position
    if (targetTaskId && targetOrderList.includes(targetTaskId)) {
      const targetIdx = targetOrderList.indexOf(targetTaskId);
      const insertIdx = position === "before" ? targetIdx : targetIdx + 1;
      targetOrderList.splice(insertIdx, 0, sourceTaskId);
    } else {
      if (position === "before") {
        targetOrderList.unshift(sourceTaskId);
      } else {
        targetOrderList.push(sourceTaskId);
      }
    }

    // 4. Update source column order if status changed
    const newSourceOrderList = isStatusChange
      ? (prevOrders[sourceStatus] || []).filter((id) => id !== sourceTaskId)
      : targetOrderList;

    const nextOrders: ColumnOrders = {
      ...prevOrders,
      [sourceStatus]: newSourceOrderList,
      [targetStatus]: targetOrderList,
    };

    // Immediate state & local storage update
    setColumnOrders(nextOrders);
    saveColumnOrders(projectName, nextOrders);

    if (isStatusChange) {
      setLocalTasksOverride((prev) => ({ ...prev, [sourceTaskId]: targetStatus }));
      try {
        await updateTask({
          id: sourceTaskId,
          body: { status: targetStatus },
        }).unwrap();
        toast.success(`Task moved to ${targetStatus}`);
        if (selectedTask && selectedTask.id === sourceTaskId) {
          setSelectedTask({ ...selectedTask, status: targetStatus });
        }
        refetch();
      } catch (err: any) {
        setLocalTasksOverride((prev) => {
          const next = { ...prev };
          delete next[sourceTaskId];
          return next;
        });
        setColumnOrders(prevOrders);
        saveColumnOrders(projectName, prevOrders);
        toast.error(
          err?.data?.error?.message || err?.message || "Failed to update status",
        );
      }
    }
  };

  // Render Priority Indicator icon
  const renderPriorityIndicator = (priority?: string) => {
    const p = (priority || "medium").toLowerCase();
    if (p === "high") {
      return (
        <span
          className="text-rose-500 font-bold text-xs select-none"
          title="High Priority"
        >
          ▲
        </span>
      );
    }
    if (p === "low") {
      return (
        <span
          className="text-blue-500 font-bold text-xs select-none"
          title="Low Priority"
        >
          ▼
        </span>
      );
    }
    return (
      <span
        className="text-amber-500 font-bold text-xs select-none"
        title="Medium Priority"
      >
        ═
      </span>
    );
  };

  // Custom Priority Dropdown inside Create Task Modal
  const renderCreatePriorityDropdown = () => (
    <div>
      <label className="text-xs font-semibold text-slate-800 block mb-1.5">
        Priority
      </label>
      <ThemedDropdown
        value={taskForm.priority || "medium"}
        onChange={(priority) => setTaskForm({ ...taskForm, priority: priority as any })}
        variant="field"
        ariaLabel="Priority"
        options={PRIORITY_OPTIONS.map((opt: any) => ({
          value: opt.id,
          searchText: String(opt.label),
          label: (
            <span className="inline-flex items-center gap-2.5">
              <span className={`w-2 h-2 rounded-full ${opt.dotColor}`} />
              <span className="font-medium">{opt.label}</span>
            </span>
          ),
        }))}
      />
    </div>
  );

  /* "Notify when done" options: every active staff member (HR / Management
     included), people on this project first */
  const projectMemberIds = new Set(projectEndpointEmployees.map((e: any) => Number(e.id)));
  const notifyPeople = [...allMentionableUsers]
    .map((u) => ({ ...u, onProject: projectMemberIds.has(Number(u.id)) }))
    .sort(
      (a, b) =>
        Number(b.onProject) - Number(a.onProject) ||
        (a.name || a.username).localeCompare(b.name || b.username),
    );

  /* ---------- to-do list actions (shared by overview + board) ---------- */
  const handleCreateList = async (title: string, open: boolean) => {
    try {
      const created = await createTaskList({ project: listsData?.project?.id ?? projectName, title }).unwrap();
      toast.success(`"${title}" list added`);
      if (open && created?.id) setActiveList(created.id);
    } catch (err: any) {
      toast.error(apiError(err, "Couldn't add the list"));
      throw err;
    }
  };

  const handleRenameList = async (id: number, title: string) => {
    try {
      await renameTaskList({ id, title }).unwrap();
      toast.success("List renamed");
    } catch (err: any) {
      toast.error(apiError(err, "Couldn't rename the list"));
      throw err;
    }
  };

  const handleDeleteList = async (list: ITaskList, moveToTitle: string) => {
    try {
      const res = await deleteTaskList(list.id).unwrap();
      if (activeListId === list.id && res?.movedTo?.id) setActiveList(res.movedTo.id);
      toast.success(
        (listCounts.get(list.id)?.total ?? 0) > 0
          ? `"${list.title}" deleted — tasks moved to "${res?.movedTo?.title || moveToTitle}"`
          : `"${list.title}" deleted`,
      );
      refetch();
    } catch (err: any) {
      toast.error(apiError(err, "Couldn't delete the list"));
    }
  };

  /* ---------- path in the Edit Task popup: Projects / Project / List / Task ---------- */
  // leave the open task and go up the path (skips the ?returnTo= redirect)
  const leaveTaskTo = (target: "projects" | "lists" | "board", listId?: number | null) => {
    wasTaskOpenRef.current = false;
    setSelectedTask(null);
    if (target === "projects") {
      navigate("/task-board");
      return;
    }
    const next = new URLSearchParams({ project: projectName });
    if (target === "board" && listId) next.set("list", String(listId));
    setSearchParams(next);
  };

  const pathTask = selectedTask ? tasks.find((t) => t.id === selectedTask.id) || selectedTask : null;
  const pathListId = pathTask ? listOf(pathTask) : null;
  const pathList = taskLists.find((l) => l.id === pathListId) || null;
  const crumb =
    "max-w-[200px] truncate text-slate-400 hover:text-primary hover:underline underline-offset-2 transition-colors cursor-pointer";

  const taskPathBar = selectedTask ? (
    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 pb-1">
      <nav aria-label="Task location" className="flex items-center gap-1.5 text-xs font-medium min-w-0">
        <button type="button" onClick={() => leaveTaskTo("projects")} className={crumb}>
          Projects
        </button>
        <ChevronRight size={12} className="text-slate-300 shrink-0" />
        <button type="button" onClick={() => leaveTaskTo("lists")} className={crumb} title="All to-do lists of this project">
          {listsData?.project?.title || projectName}
        </button>
        <ChevronRight size={12} className="text-slate-300 shrink-0" />
        <button
          type="button"
          onClick={() => leaveTaskTo("board", pathListId)}
          className={crumb}
          title="Open this list's board"
        >
          {pathList?.title || "To-do list"}
        </button>
        <ChevronRight size={12} className="text-slate-300 shrink-0" />
        <span className="text-slate-700 font-semibold shrink-0">
          {selectedTask.taskId || `#${selectedTask.id}`}
        </span>
      </nav>

      {taskLists.length > 1 && pathListId && (
        <ThemedDropdown<number>
          value={null}
          align="right"
          ariaLabel="Move task to another to-do list"
          placeholder={
            <span className="inline-flex items-center gap-1.5 text-xs">
              <ArrowRightLeft size={12} /> Move to list
            </span>
          }
          options={taskLists
            .filter((l) => l.id !== pathListId)
            .map((l) => ({ value: l.id, label: l.title }))}
          onChange={async (listId) => {
            const target = taskLists.find((l) => l.id === listId);
            try {
              await moveTasksToList({ taskIds: [selectedTask.id], taskList: listId }).unwrap();
              toast.success(`Moved to "${target?.title || "list"}"`);
              refetch();
            } catch (err: any) {
              toast.error(apiError(err, "Couldn't move the task"));
            }
          }}
        />
      )}
    </div>
  ) : null;

  /* ---------- a task link is being resolved ---------- */
  if (locationPending) {
    return (
      <div className="w-full min-h-[60vh] grid place-items-center bg-[#fbfbfb]">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <CircularProgress size={26} sx={{ color: "var(--primary)" }} />
          <span className="text-xs font-medium">Opening task…</span>
        </div>
      </div>
    );
  }

  /* ---------- level 2: the project's to-do lists ---------- */
  if (projectName && !activeListId) {
    const projectLogo = (boardProjects as any[]).find(
      (p) => (p.title || "").trim().toLowerCase() === projectName.trim().toLowerCase(),
    )?.logo_url;
    return (
      <TodoListsOverview
        projectName={listsData?.project?.title || projectName}
        logoUrl={projectLogo}
        lists={taskLists}
        stats={listStats}
        canManage={canManageLists}
        loading={isListsLoading}
        refreshing={isManualRefreshing}
        onBack={() => navigate("/task-board")}
        onRefresh={async () => {
          setIsManualRefreshing(true);
          try {
            await refetch();
          } finally {
            setIsManualRefreshing(false);
          }
        }}
        onOpen={(id) => setActiveList(id, false)}
        onCreate={(title) => handleCreateList(title, false)}
        onRename={handleRenameList}
        onDelete={handleDeleteList}
        getImageUrl={getImageUrl}
        getAvatarBg={getAvatarBg}
        getInitials={getInitials}
      />
    );
  }

  /* ---------- level 3: the selected list's task board ---------- */
  return (
    <div className="w-full min-h-screen flex flex-col p-5 overflow-y-auto min-h-0 gap-3.5 bg-[#fbfbfb] scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
      {/* 1. Header Section: Breadcrumbs + Project Title + Create Task Button */}
      <div className="flex flex-col gap-0.5 shrink-0">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
          <button
            onClick={() => navigate("/task-board")}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            Projects
          </button>
          <span>/</span>
          <button
            onClick={goToListsOverview}
            title="All to-do lists of this project"
            className="hover:text-primary transition-colors cursor-pointer truncate max-w-[220px]"
          >
            {projectName || "Tasks"}
          </button>
          <span>/</span>
          <span className="text-slate-700 font-semibold truncate max-w-[220px]">
            {activeList?.title || "…"}
          </span>
        </div>

        {/* Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mt-0.5">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              {activeList?.title || projectName || "Project Tasks"}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {projectName} · drag cards between columns to change status.
            </p>
          </div>

          {/* Right Action: Create Task Button + Refresh */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <button
              onClick={() => handleOpenAddModal("planned")}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer"
            >
              <Plus size={15} />
              <span>Create Task</span>
            </button>

            <button
              onClick={async () => {
                setIsManualRefreshing(true);
                try {
                  await refetch();
                  if (selectedTask?.id) {
                    await refetchComments();
                  }
                } finally {
                  setIsManualRefreshing(false);
                }
              }}
              disabled={isManualRefreshing}
              title="Refresh Tasks"
              className="p-2 bg-white border border-slate-200 rounded-xl text-slate-500 hover:text-primary hover:border-primary/50 transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw
                size={14}
                className={isManualRefreshing ? "animate-spin text-primary" : ""}
              />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
        {/* Left: Search Bar */}
        <div className="relative w-full sm:w-72">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={14}
          />
          <input
            type="text"
            placeholder="Search tasks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8.5 pr-8 py-1.5 bg-white border border-slate-200/90 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-primary shadow-2xs transition-all"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        {/* Right: Team Avatars + Signed in as + Priority Dropdown */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto flex-wrap">
          {/* Team Members Avatars */}
          {projectAssignees.length > 0 && (
            <div className="flex items-center -space-x-1.5">
              {projectAssignees.map((assignee) => {
                const isSelected = selectedAssignee === assignee.username;
                const photoSrc = assignee.photo
                  ? getImageUrl(assignee.photo)
                  : null;

                return (
                  <button
                    key={assignee.username}
                    onClick={() =>
                      setSelectedAssignee(isSelected ? null : assignee.username)
                    }
                    title={`Filter by ${assignee.username}`}
                    className={`relative w-7 h-7 rounded-full border-2 transition-all cursor-pointer overflow-hidden ${isSelected
                      ? "border-primary ring-2 ring-primary/40 z-10 scale-110"
                      : "border-white hover:scale-105 hover:z-10 shadow-2xs"
                      }`}
                  >
                    {photoSrc ? (
                      <img
                        src={photoSrc}
                        alt={assignee.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-[10px] font-bold text-white"
                        style={{
                          backgroundColor: getAvatarBg(assignee.username),
                        }}
                      >
                        {getInitials(assignee.username)}
                      </div>
                    )}
                  </button>
                );
              })}

              {selectedAssignee && (
                <button
                  onClick={() => setSelectedAssignee(null)}
                  title="Clear member filter"
                  className="ml-2 text-xs text-slate-400 hover:text-rose-500 font-medium cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Priority Filter Dropdown */}
          <ThemedDropdown
            value={selectedPriority}
            onChange={setSelectedPriority}
            align="right"
            ariaLabel="Filter by priority"
            options={["all", "high", "medium", "low"].map((p) => ({
              value: p,
              label:
                p === "all"
                  ? "All priorities"
                  : `${p.charAt(0).toUpperCase() + p.slice(1)} priority`,
            }))}
          />
        </div>
      </div>

      {/* 3. Kanban Board 4 Columns */}
      <ProjectKanbanBoard
        isLoading={isLoading}
        projectName={projectName}
        searchTerm={searchTerm}
        filteredTasks={filteredTasks}
        setSearchTerm={setSearchTerm}
        columnData={columnData}
        dragCounterMap={dragCounterMap}
        dragOverCol={dragOverCol}
        setDragOverCol={setDragOverCol}
        draggedTaskIdRef={draggedTaskIdRef}
        handleReorderTasks={handleReorderTasks}
        handleOpenAddModal={handleOpenAddModal}
        handleOpenEditModal={handleOpenEditModal}
        getImageUrl={getImageUrl}
        extractTaskAttachments={extractTaskAttachments}
        formatTaskTimestamp={formatTaskTimestamp}
        renderPriorityIndicator={renderPriorityIndicator}
        formatTime={formatTime}
        getAvatarBg={getAvatarBg}
        getInitials={getInitials}
      />

      <CreateTaskModal {...{
        subtasksField: (
          <SubtaskChecklist value={createSubtasks} onChange={setCreateSubtasks} />
        ),
        repeatField: <RepeatPicker value={createRepeat} onChange={setCreateRepeat} />,
        notifyField: (
          <NotifyWhenDone
            value={createNotifyIds}
            onChange={setCreateNotifyIds}
            people={notifyPeople}
            excludeId={taskForm.assignedTo || null}
          />
        ),
        isCreateMgmtAssignee, noEstimate, setNoEstimate, isCreateUnassigned, setIsCreateUnassigned, Check, ChevronDown, CircularProgress, STATUS_OPTIONS, Search, TaskAttachmentUpload, X, assigneeSearchQuery, attachments, estimatedHours, estimatedMinutes, extractEmployeePhotoUrl, filteredProjectEmployees, getAvatarBg, getInitials, handleCreateTaskSubmit, isAddModalOpen, isAdmin, isAssigneeDropdownOpen, isCreating, isProjectsLoading, isUploadingAttachments, modalTargetStatus, projectAssignedEmployees, projectName, renderCreatePriorityDropdown, selectedEmployeeObj, setAssigneeSearchQuery, setAttachments, setEstimatedHours, setEstimatedMinutes, setIsAddModalOpen, setIsAssigneeDropdownOpen, setIsCreatePriorityDropdownOpen, setIsUploadingAttachments, setModalTargetStatus, setTaskForm, taskForm
      }} />

      <EditTaskModal {...{ pathBar: taskPathBar,
        subtasksField: (
          <SubtaskChecklist value={editSubtasks} onChange={setEditSubtasks} />
        ),
        repeatField: selectedTask?.recurringSource ? (
          <RecurringCopyRepeat
            key={selectedTask.id}
            rule={repeatSource ? repeatSource.recurrenceRule ?? null : undefined}
            draft={sourceRepeatDraft}
            onDraftChange={setSourceRepeatDraft}
            onSave={saveSourceRepeat}
            saving={isSavingSourceRepeat}
          />
        ) : (
          <RepeatPicker value={editRepeat} onChange={setEditRepeat} />
        ),
        notifyField: (
          <NotifyWhenDone
            value={editNotifyIds}
            onChange={setEditNotifyIds}
            people={notifyPeople}
            excludeId={editTaskForm.assignedTo || null}
          />
        ), isEditMgmtAssignee, editNoEstimate, setEditNoEstimate, isEditUnassigned, setIsEditUnassigned, Check, ChevronDown, CircularProgress, Paperclip, STATUS_OPTIONS, Search, TaskAttachmentUpload, X, activityTab, attachments, commentAttachments, commentComposerRef, commentFileInputRef, completeHistory, currentUserName, currentUserPhoto, editAssigneeSearchQuery, editAttachments, editEstimatedHours, editEstimatedMinutes, editFilteredProjectEmployees, editSelectedEmployeeObj, editTaskForm, extractEmployeePhotoUrl, formatHistoryTime, getAvatarBg, getImageUrl, getInitials, handleAddComment, handleDeleteTask, isDeleting, mentionableUsers, handleUpdateTaskSubmit, handleUploadCommentPhotos, commentUploadingCount, isAdmin, isCommentExpanded, isCommentsLoading, isEditAssigneeDropdownOpen, isEditUploadingAttachments, isPostingComment, isProjectsLoading, isUpdating, isUploadingCommentPhoto, newCommentText, projectAssignedEmployees, selectedTask, setActivityTab, setCommentAttachments, setEditAssigneeSearchQuery, setEditAttachments, setEditEstimatedHours, setEditEstimatedMinutes, setEditTaskForm, setIsCommentFocused, setIsEditAssigneeDropdownOpen, setIsEditUploadingAttachments, setNewCommentText, setSelectedTask, viewAttachmentPreview, setViewAttachmentPreview, taskCommentsList }} />

      {/* Lightbox Preview Modal for Task Details (Closes on backdrop click) */}
      {viewAttachmentPreview && (
        <div
          onClick={() => setViewAttachmentPreview(null)}
          className="fixed inset-0 z-9999 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4 animate-in fade-in duration-150"
          style={{ zIndex: 9999 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[85vh] bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200/80 flex flex-col animate-in zoom-in-95 duration-150"
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/80">
              <span className="text-xs font-bold text-slate-800 truncate max-w-[320px]">
                {viewAttachmentPreview.name}
              </span>
              <button
                type="button"
                onClick={() => setViewAttachmentPreview(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-all cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-2.5 flex items-center justify-center overflow-y-auto overflow-x-hidden max-h-[58vh] bg-slate-50/40 scrollbar-hide [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <img
                src={getImageUrl(viewAttachmentPreview.url)}
                alt={viewAttachmentPreview.name}
                className="max-w-full max-h-[55vh] object-contain rounded-xl shadow-2xs"
              />
            </div>
            <div className="flex items-center justify-end px-3.5 py-2 border-t border-slate-100 bg-slate-50/50 text-[11px]">
              <a
                href={getImageUrl(viewAttachmentPreview.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-semibold"
              >
                Open original in new tab
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProjectTasks;

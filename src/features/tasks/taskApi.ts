import type { RepeatRule } from "./utils/repeatRule";
import type { ISubtask } from "./components/SubtaskChecklist";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { endpoints } from "../../api/endpoints";
import { baseApi } from "../../state/baseApi";
import { ApiMethodType } from "../../state/types";

export type TaskStatus = "in-progress" | "planned" | "blocked" | "completed";

export interface ITaskItem {
  id: string | number;
  title: string;
  description?: string;
  status: TaskStatus;
  estimatedMinutes?: number;
  date: string;
  task_created_by?: string | null;
  /** creator's employee name (falls back to username) */
  task_created_by_name?: string | null;
  attachments?: any;
  taskComments?: any[];

}

export interface IProjectEmployee {
  id: number;
  username: string;
  name?: string;
  photo?: string | null;
  [key: string]: any;
}

export interface IProjectTasksResponse {
  tasks: IProjectTaskItem[];
  employees: IProjectEmployee[];
}

export interface IProjectTaskItem {
  id: number;
  taskId?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  estimatedMinutes?: number;
  priority?: "low" | "medium" | "high";
  dueDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
  project?: {
    id: number;
    title: string;
  };
  Task_assigned_to?: string | null;
  task_created_by?: string | null;
  /** creator's employee name (falls back to username) */
  task_created_by_name?: string | null;
  assigned_to?: {
    id: number;
    username: string;
    photo?: string | null;
  } | null;
  taskHistory?: any[];
  attachments?: any;
  task_history?: any[];
  taskComments?: any[];
  task_comments?: any[];
  commentCount?: number;
  commentsCount?: number;
  comments?: any[];
  /** to-do list the task belongs to (null = not placed yet -> first list) */
  taskListId?: number | null;
  /** user ids told (bell + email) when the task is completed */
  notifyUsers?: number[];
  /** checklist of subtasks */
  subtasks?: ISubtask[];
  /** repeat frequency (null = no repeat) */
  recurrence?: string | null;
  /** full repeat schedule */
  recurrenceRule?: RepeatRule | null;
  /** set when this task is a copy made by a recurring task */
  recurringSource?: number | null;
}

export interface ITaskList {
  id: number;
  title: string;
  position: number;
  taskCount: number;
  completedCount: number;
}

export interface ITaskLocation {
  task: { id: number; taskId: string | null; title: string };
  project: { id: number; title: string };
  taskList: { id: number; title: string } | null;
}

export interface ITaskListsResponse {
  project: { id: number; title: string } | null;
  /** HR / Management / Admin can add, rename and delete lists */
  canManage: boolean;
  lists: ITaskList[];
}

export interface ITaskAssignedToday {
  id: number;
  date: string;
  employee: string;
  task_items: ITaskItem[];
}

export interface ICreateTaskPayload {
  title: string;
  description?: string;
  status: TaskStatus;
  date?: string;
  estimatedMinutes?: number;
  project?: number | string;
  assignedTo?: number | string | null;
  priority?: "low" | "medium" | "high";
  dueDate?: string | null;
  attachments?: number[];
  /** to-do list to put the task in */
  taskList?: number | null;
  /** user ids told when the task is completed */
  notifyUsers?: number[];
  subtasks?: ISubtask[];
  recurrence?: RepeatRule;
}

export interface IUpdateTaskPayload {
  id: string | number;
  body: {
    title?: string;
    description?: string;
    status?: TaskStatus;
    estimatedMinutes?: number;
    date?: string;
    priority?: "low" | "medium" | "high";
  dueDate?: string | null;
    assignedTo?: number | string | null;
    attachments?: number[];
    notifyUsers?: number[];
    subtasks?: ISubtask[];
    recurrence?: RepeatRule;
  };
}

export interface ITaskCommentItem {
  id: number;
  comment: string;
  attachments?: string[] | any[];
  addedBy?: {
    id: number;
    username: string;
    logo?: string | null;
  } | null;
  createdAt: string;
}


export interface ITaskEmployeeTimeBreakdown {
  employeeId: number;
  employeeName: string;
  photo?: string | null;
  totalTimeSpent: number; // in seconds
}

export interface ITaskTimeDay {
  date: string; // YYYY-MM-DD (IST)
  totalSeconds: number;
  employees: { employeeId: number; seconds: number }[];
}

export interface ITaskTimeSummaryResponse {
  taskItemId: number;
  totalTimeSpent: number; // in seconds
  todaySeconds: number;
  isRunning: boolean;
  employeeCount: number;
  employeeBreakdown: ITaskEmployeeTimeBreakdown[];
  /** time per IST day from the timer sessions, newest first */
  days: ITaskTimeDay[];
  /** timer time recorded without readable start/stop (not in `days`) */
  untimedSeconds: number;
  /** people whose timer is running on this task right now */
  running: { employeeId: number; employeeName: string | null; since: string | null }[];
  /** single sessions over 12h — usually a timer left running */
  longSessions: { employeeId: number; start: string; end: string; seconds: number }[];
}

export interface ICreateTaskOvertimePayload {
  date: string;
  timeInMinutes: string;
  workInfo: string;
  task_item: number;
}

export interface ITaskOvertimeItem {
  id: number;
  date?: string;
  timeInMinutes: string | number;
  workInfo?: string;
  createdAt?: string;
  updatedAt?: string;
  user?: {
    username?: string;
    photo?: string | null;
  } | null;
}

export interface ICreateTaskCommentPayload {
  comment: string;
  task_item: number | string;
  attachments?: number[];
  mentions?: number[];
}

export interface ITaskManualTimeEntry {
  key: string;
  date: string;
  seconds: number;
  note: string;
  addedBy: { id: number; name: string } | null;
  addedAt: string | null;
}

export interface ITaskManualTime {
  /** assignee is Management / HR */
  allowed: boolean;
  canEdit: boolean;
  entries: ITaskManualTimeEntry[];
  manualSeconds: number;
  totalSeconds: number;
}

export const enhancedTaskApi = baseApi.enhanceEndpoints({
  addTagTypes: ["Tasks", "TaskComments", "TaskOvertimes", "TaskManualTime", "TaskBoard", "TaskLists"],
});

export const taskApi = enhancedTaskApi.injectEndpoints({
  endpoints: (builder) => ({
    // 1. Get Today Tasks (Flattens task_items automatically)
    getTodayTasks: builder.query<ITaskItem[], void>({
      query: () => ({
        url: endpoints.getTodayTasks,
        method: ApiMethodType.get,
      }),
      transformResponse: (response: ITaskAssignedToday[]) => {
        if (!Array.isArray(response)) return [];
        return response.flatMap((item) => item.task_items || []);
      },
      providesTags: ["Tasks"],
    }),

    // 2. Get Project Tasks
    getProjectTasks: builder.query<
      IProjectTasksResponse,
      { project: string; status?: string }
    >({
      query: ({ project, status }) => {
        const params: Record<string, string> = { project };
        if (status) params.status = status;
        return {
          url: endpoints.projectTasks,
          method: ApiMethodType.get,
          params,
        };
      },
      transformResponse: (response: any): IProjectTasksResponse => {
        let tasksList: IProjectTaskItem[] = [];
        let employeesList: IProjectEmployee[] = [];

        if (response && typeof response === "object" && !Array.isArray(response)) {
          if (Array.isArray(response.tasks)) {
            tasksList = response.tasks;
          } else if (Array.isArray(response.data)) {
            tasksList = response.data;
          }
          if (Array.isArray(response.employees)) {
            employeesList = response.employees;
          }
        } else if (Array.isArray(response)) {
          tasksList = response;
        }

        return {
          tasks: tasksList,
          employees: employeesList,
        };
      },
      providesTags: ["Tasks"],
    }),

    // 3. Create Task
    createTask: builder.mutation<any, ICreateTaskPayload>({
      query: (data) => ({
        url: endpoints.createTask,
        method: ApiMethodType.post,
        body: { data },
      }),
      invalidatesTags: ["Tasks", "TaskOvertimes", "TaskLists"],
    }),

    /* ---------- To-do lists inside a project ---------- */
    getTaskLists: builder.query<ITaskListsResponse, { project: string }>({
      query: ({ project }) => ({
        url: endpoints.taskLists,
        method: ApiMethodType.get,
        params: { project },
      }),
      transformResponse: (r: any): ITaskListsResponse => ({
        project: r?.project || null,
        canManage: !!r?.canManage,
        lists: Array.isArray(r?.lists) ? r.lists : [],
      }),
      providesTags: ["TaskLists"],
    }),
    /** where a task lives (project + to-do list), from its id or key like XYZS-96;
        project decides when old tasks of different projects share a key */
    locateTask: builder.query<ITaskLocation, { task: string; project?: string }>({
      query: ({ task, project }) => ({
        url: endpoints.locateTask,
        method: ApiMethodType.get,
        params: { task, ...(project ? { project } : {}) },
      }),
      providesTags: ["TaskLists"],
    }),
    createTaskList: builder.mutation<ITaskList, { project: string | number; title: string }>({
      query: (data) => ({ url: endpoints.taskLists, method: ApiMethodType.post, body: { data } }),
      invalidatesTags: ["TaskLists"],
    }),
    renameTaskList: builder.mutation<{ id: number; title: string }, { id: number; title: string }>({
      query: ({ id, title }) => ({
        url: endpoints.taskList(id),
        method: ApiMethodType.PUT,
        body: { data: { title } },
      }),
      invalidatesTags: ["TaskLists"],
    }),
    deleteTaskList: builder.mutation<{ id: number; movedTo: { id: number; title: string } | null }, number>({
      query: (id) => ({ url: endpoints.taskList(id), method: ApiMethodType.delete }),
      invalidatesTags: ["TaskLists", "Tasks"],
    }),
    moveTasksToList: builder.mutation<any, { taskIds: number[]; taskList: number }>({
      query: (data) => ({ url: endpoints.moveTasksToList, method: ApiMethodType.PUT, body: { data } }),
      invalidatesTags: ["TaskLists", "Tasks"],
    }),

    // 4. Update Task
    updateTask: builder.mutation<any, IUpdateTaskPayload>({
      query: ({ id, body }) => ({
        url: endpoints.updateTask(id),
        method: ApiMethodType.PUT,
        body: { data: body },
      }),
      invalidatesTags: ["Tasks"],
    }),

    // 5. Delete Task
    deleteTask: builder.mutation<any, string | number>({
      query: (id) => ({
        url: endpoints.deleteTask(id),
        method: ApiMethodType.delete,
      }),
      invalidatesTags: ["Tasks"],
    }),

    // 6. Create Task Comment
    createTaskComment: builder.mutation<any, ICreateTaskCommentPayload>({
      query: (data) => ({
        url: endpoints.taskComments,
        method: ApiMethodType.post,
        body: {
          data: {
            comment: data.comment,
            task_item: Number(data.task_item) || data.task_item,
            attachments: data.attachments ?? [],
            mentions: data.mentions ?? [],
          },
        },
      }),
      invalidatesTags: ["Tasks", "TaskComments"],
    }),

    // 7. Get Task Comments
    // Users that can be @mentioned in comments (Employees, HR, Management, Admin)
    getMentionableUsers: builder.query<
      { id: number; username: string; name: string; role?: string; photo: string | null }[],
      void
    >({
      query: () => ({
        url: endpoints.mentionableUsers,
        method: ApiMethodType.get,
      }),
      transformResponse: (response: any) =>
        Array.isArray(response) ? response : Array.isArray(response?.data) ? response.data : [],
      keepUnusedDataFor: 600,
    }),

    getTaskComments: builder.query<ITaskCommentItem[], number | string>({
      query: (taskId) => ({
        url: endpoints.taskComments,
        method: ApiMethodType.get,
        params: {
          taskItem: taskId,
        },
      }),
      transformResponse: (response: any) => {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        return [];
      },
      providesTags: ["TaskComments"],
    }),
    // 8. Create Task Overtime
    createTaskOvertime: builder.mutation<ITaskOvertimeItem, ICreateTaskOvertimePayload>({
      query: (data) => ({
        url: endpoints.taskOvertimes,
        method: ApiMethodType.post,
        body: {
          date: data.date,
          timeInMinutes: String(data.timeInMinutes),
          workInfo: data.workInfo || "",
          task_item: Number(data.task_item),
        },
      }),
      invalidatesTags: ["Tasks", "TaskOvertimes"],
    }),

    // Manual time (tasks assigned to Management / HR)
    getTaskManualTime: builder.query<ITaskManualTime, number | string>({
      query: (taskId) => ({ url: endpoints.taskManualTime(taskId), method: ApiMethodType.get }),
      transformResponse: (r: any): ITaskManualTime => ({
        allowed: !!r?.allowed,
        canEdit: !!r?.canEdit,
        entries: Array.isArray(r?.entries) ? r.entries : [],
        manualSeconds: Number(r?.manualSeconds) || 0,
        totalSeconds: Number(r?.totalSeconds) || 0,
      }),
      providesTags: ["TaskManualTime"],
    }),
    addTaskManualTime: builder.mutation<
      unknown,
      { taskId: number | string; date: string; minutes: number; note?: string }
    >({
      query: ({ taskId, ...body }) => ({
        url: endpoints.taskManualTime(taskId),
        method: ApiMethodType.post,
        body,
      }),
      invalidatesTags: ["TaskManualTime", "Tasks", "TaskOvertimes", "TaskBoard"],
    }),
    deleteTaskManualTime: builder.mutation<unknown, { taskId: number | string; key: string }>({
      query: ({ taskId, key }) => ({
        url: endpoints.taskManualTimeEntry(taskId, key),
        method: ApiMethodType.delete,
      }),
      invalidatesTags: ["TaskManualTime", "Tasks", "TaskOvertimes", "TaskBoard"],
    }),

    // 10. Get Task Time Summary
    getTaskTimeSummary: builder.query<ITaskTimeSummaryResponse, number | string>({
      query: (taskId) => ({
        url: endpoints.taskTimeSummary(taskId),
        method: ApiMethodType.get,
      }),
      transformResponse: (response: any): ITaskTimeSummaryResponse => {
        const data =
          response?.data?.attributes ||
          response?.data ||
          response ||
          {};
        const rawBreakdown =
          data.employeeBreakdown ||
          data.employee_breakdown ||
          data.breakdown ||
          data.employees ||
          [];

        return {
          taskItemId: Number(
            data.taskItemId || data.task_item_id || data.id || 0
          ),
          totalTimeSpent: Number(
            data.totalTimeSpent ??
              data.total_time_spent ??
              data.timeSpent ??
              data.time_spent ??
              data.totalTime ??
              0
          ),
          todaySeconds: Number(data.todaySeconds ?? 0),
          isRunning: !!data.isRunning,
          untimedSeconds: Number(data.untimedSeconds ?? 0),
          longSessions: Array.isArray(data.longSessions) ? data.longSessions : [],
          running: Array.isArray(data.running) ? data.running : [],
          days: Array.isArray(data.days)
            ? data.days.map((d: any) => ({
                date: String(d.date),
                totalSeconds: Number(d.totalSeconds) || 0,
                employees: Array.isArray(d.employees)
                  ? d.employees.map((e: any) => ({
                      employeeId: Number(e.employeeId) || 0,
                      seconds: Number(e.seconds) || 0,
                    }))
                  : [],
              }))
            : [],
          employeeCount: Number(
            data.employeeCount ??
              data.employee_count ??
              (Array.isArray(rawBreakdown) ? rawBreakdown.length : 0)
          ),
          employeeBreakdown: Array.isArray(rawBreakdown)
            ? rawBreakdown.map((emp: any) => ({
                employeeId: Number(
                  emp.employeeId || emp.employee_id || emp.id || 0
                ),
                employeeName: String(
                  emp.employeeName ||
                    emp.employee_name ||
                    emp.name ||
                    emp.username ||
                    "Employee"
                ).trim(),
                photo:
                  emp.photo ||
                  emp.profile_photo ||
                  emp.avatar ||
                  emp.image ||
                  null,
                totalTimeSpent: Number(
                  emp.totalTimeSpent ??
                    emp.total_time_spent ??
                    emp.timeSpent ??
                    emp.time_spent ??
                    0
                ),
              }))
            : [],
        };
      },
      providesTags: ["Tasks"],
    }),

    // 9. Get Task Overtimes
    getTaskOvertimes: builder.query<ITaskOvertimeItem[], number | string>({
      query: (taskId) => ({
        url: endpoints.taskOvertimes,
        method: ApiMethodType.get,
        params: {
          taskItem: taskId,
        },
      }),
      transformResponse: (response: any): ITaskOvertimeItem[] => {
        if (Array.isArray(response)) return response;
        if (Array.isArray(response?.data)) return response.data;
        return [];
      },
      providesTags: ["TaskOvertimes"],
    }),
  }),
});

export const {
  useGetTodayTasksQuery,
  useLazyGetTodayTasksQuery,
  useGetProjectTasksQuery,
  useLazyGetProjectTasksQuery,
  useGetTaskListsQuery,
  useLocateTaskQuery,
  useCreateTaskListMutation,
  useRenameTaskListMutation,
  useDeleteTaskListMutation,
  useMoveTasksToListMutation,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useCreateTaskCommentMutation,
  useGetTaskCommentsQuery,
  useGetMentionableUsersQuery,
  useLazyGetTaskCommentsQuery,
  useCreateTaskOvertimeMutation,
  useGetTaskOvertimesQuery,
  useLazyGetTaskOvertimesQuery,
  useGetTaskTimeSummaryQuery,
  useLazyGetTaskTimeSummaryQuery,
  useGetTaskManualTimeQuery,
  useAddTaskManualTimeMutation,
  useDeleteTaskManualTimeMutation,
} = taskApi;

/* eslint-disable @typescript-eslint/no-explicit-any */
import { endpoints } from "../../api/endpoints";
import { baseApi } from "../../state/baseApi";
import { ApiMethodType } from "../../state/types";
import type {
  ITaskBoardProject,
  ITaskBoardEmployeesResponse,
} from "./taskBoard.types";

export const enhancedTaskBoardApi = baseApi.enhanceEndpoints({
  addTagTypes: ["TaskBoard", "Tasks", "AllTasks", "TaskOvertimes"],
});

export const taskBoardApi = enhancedTaskBoardApi.injectEndpoints({
  endpoints: (builder) => ({
    getTaskBoardProjects: builder.query<
      ITaskBoardProject[],
      { username?: string; includeArchived?: boolean } | void
    >({
      query: (arg) => {
        const params: Record<string, string> = {};
        if (arg?.username) params.username = arg.username;
        if (arg?.includeArchived) params.includeArchived = "true";
        return {
          url: endpoints.taskBoard,
          method: ApiMethodType.get,
          params: Object.keys(params).length ? params : undefined,
        };
      },
      transformResponse: (response: any): ITaskBoardProject[] => {
        if (Array.isArray(response)) {
          return response;
        }
        if (Array.isArray(response?.projects)) {
          return response.projects;
        }
        if (Array.isArray(response?.data)) {
          return response.data;
        }
        return [];
      },
      // refresh whenever any task is created / edited / moved / deleted
      providesTags: ["TaskBoard", "Tasks", "AllTasks"],
    }),
    getTaskBoardEmployees: builder.query<
      ITaskBoardEmployeesResponse,
      { projectId?: number; status?: string; from?: string; to?: string } | void
    >({
      query: (arg) => {
        const params: Record<string, string | number> = {};
        if (arg?.projectId) params.projectId = arg.projectId;
        if (arg?.status) params.status = arg.status;
        if (arg?.from) params.from = arg.from;
        if (arg?.to) params.to = arg.to;
        return {
          url: endpoints.taskBoardEmployees,
          method: ApiMethodType.get,
          params: Object.keys(params).length ? params : undefined,
        };
      },
      transformResponse: (response: any): ITaskBoardEmployeesResponse => ({
        isElevatedUser: !!response?.isElevatedUser,
        today: response?.today ?? null,
        range: response?.range ?? null,
        employees: Array.isArray(response?.employees) ? response.employees : [],
      }),
      providesTags: ["TaskBoard", "Tasks", "AllTasks", "TaskOvertimes"],
    }),
  }),
});

export const {
  useGetTaskBoardProjectsQuery,
  useGetTaskBoardEmployeesQuery,
} = taskBoardApi;

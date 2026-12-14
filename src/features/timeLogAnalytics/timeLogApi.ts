import { baseApi } from "../../state/baseApi";
import { endpoints } from "../../api/endpoints";
import {
  type TimeLogAnalyticsResponse,
  type WorkSnapshotsResponse,
  type AllWorkSnapshotsResponse,
} from "./timeLog.types";

export const enhancedTimeLogApi = baseApi.enhanceEndpoints({
  addTagTypes: ["TimeLogs"],
});

export const timeLogApi = enhancedTimeLogApi.injectEndpoints({
  endpoints: (builder) => ({
    getWorkSnapshots: builder.query<WorkSnapshotsResponse, { date: string; userId: number | string }>({
      query: ({ date, userId }) => ({
        url: endpoints.getWorkSnapshots(date, userId),
        method: "GET",
      }),
    }),
    getAllWorkSnapshots: builder.query<AllWorkSnapshotsResponse, { date: string }>({
      query: ({ date }) => ({
        url: endpoints.getAllWorkSnapshots(date),
        method: "GET",
      }),
    }),
    deleteWorkSnapshot: builder.mutation<{ ok: boolean; id: number }, { id: number }>({
      query: ({ id }) => ({
        url: endpoints.deleteWorkSnapshot(id),
        method: "DELETE",
      }),
    }),
    getTimeLogs: builder.query<
      TimeLogAnalyticsResponse,
      { startDate: string; endDate: string; search?: string }
    >({
      query: ({ startDate, endDate, search }) => ({
        url: endpoints.getTimeLogs(startDate, endDate, search),
        method: "GET",
      }),
    }),
  }),
});

export const {
  useGetTimeLogsQuery,
  useLazyGetTimeLogsQuery,
  useGetWorkSnapshotsQuery,
  useGetAllWorkSnapshotsQuery,
  useDeleteWorkSnapshotMutation,
} = timeLogApi;

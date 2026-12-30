import { baseApi } from "../../state/baseApi";
import { endpoints } from "../../api/endpoints";
import type {
  IAttendance,
  ICelebration,
  ICheckInRequest,
  ICheckOutRequest,
  IGetAllAttendanceResponse,
  IGetTodayAttendanceRequest,
  IUpdateAttendanceRequest,
} from "./types";

const enhancedAttendanceApi = baseApi.enhanceEndpoints({
  addTagTypes: ["Attendance"],
});

export const attendanceApi = enhancedAttendanceApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllAttendance: builder.query<
      IGetAllAttendanceResponse,
      {
        page: number;
        pageSize: number;
        startDate: string;
        endDate: string;
        search?: string;
      }
    >({
      query: ({ page, pageSize, startDate, endDate, search }) => ({
        url: endpoints.getAllAttendance(
          page,
          pageSize,
          startDate,
          endDate,
          search,
        ),
        method: "GET",
      }),
      providesTags: ["Attendance"],
    }),
    getTodayAttendance: builder.query<IAttendance, IGetTodayAttendanceRequest>({
      query: ({ id }) => ({
        url: endpoints.getTodayAttendance(id),
      }),
      providesTags: ["Attendance"],
      transformResponse: (response: IAttendance[]) => {
        return response[0];
      },
    }),
    checkIn: builder.mutation<IAttendance, ICheckInRequest>({
      query: (data) => ({
        url: endpoints.checkIn,
        method: "POST",
        invalidatesTags: ["Attendance"],
        body: data,
      }),
    }),
    checkOut: builder.mutation<IAttendance, ICheckOutRequest>({
      query: (data) => ({
        url: endpoints.checkOut,
        method: "POST",
        body: data,
        invalidatesTags: ["Attendance"],
      }),
    }),
    startBreak: builder.mutation<IAttendance, void>({
      query: () => ({ url: endpoints.startBreak, method: "POST" }),
      invalidatesTags: ["Attendance"],
    }),
    updateAttendance: builder.mutation<
      IAttendance,
      { id: number; data: IUpdateAttendanceRequest }
    >({
      query: ({ id, data }) => ({
        url: endpoints.updateAttendance(id),
        method: "PUT",
        body: data,
      }),
      invalidatesTags: ["Attendance"],
    }),

    getCelebrations: builder.query<ICelebration[], void>({
      query: () => ({ url: endpoints.getCelebrations, method: "GET" }),
    }),

    getLatestActivityLogs: builder.query<any, void>({
      query: () => ({
        url: endpoints.ActivityLog,
        method: "GET",
        params: {
          latest: true,
        },
      }),
    }),

   getAllActivityLogs: builder.query<any, void>({
  query: () => ({
    url: endpoints.ActivityLog,
    method: "GET",
  }),
}),

  }),
});



export const {
  useGetCelebrationsQuery,
  useGetTodayAttendanceQuery,
  useCheckInMutation,
  useUpdateAttendanceMutation,
  useLazyGetAllAttendanceQuery,
  useCheckOutMutation,
  useStartBreakMutation,
  useLazyGetLatestActivityLogsQuery,
  useLazyGetAllActivityLogsQuery,
} = attendanceApi;

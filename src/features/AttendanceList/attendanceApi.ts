import { baseApi } from "../../state/baseApi";
import { endpoints } from "../../api/endpoints";
import type { IAttendance } from "../dashboard/types";

export interface IAttendanceCalendar {
  month: string;
  startedOn: string | null;
  attendance: { id: number; date: string; in: string | null; out: string | null }[];
  leaves: {
    id: number;
    start_date: string;
    end_date: string;
    status: "approved" | "pending";
    leave_type: string | null;
    leave_category: "full_day" | "half_day" | "short_leave" | null;
    leave_days: { date: string; leave_type?: string; approval_status?: string }[] | null;
  }[];
  holidays: { id: number; name: string; date: string; isHalfDay: boolean }[];
}

export const attendanceApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAttendanceList: builder.query<
      IAttendance[],
      { id: number; startDate?: string; endDate?: string }
    >({
      query: ({ id, startDate, endDate }) => ({
        url: endpoints.getAttendance(Number(id), startDate, endDate),
        method: "GET",
      }),
    }),
    // active employees plus HR staff, for the calendar's employee picker
    getAttendancePeople: builder.query<{ id: number; name: string | null }[], void>({
      query: () => ({
        url: endpoints.activeEmployees,
        method: "GET",
        params: { includeHr: true },
      }),
    }),
    getAttendanceCalendar: builder.query<
      IAttendanceCalendar,
      { id: number; month: string }
    >({
      query: ({ id, month }) => ({
        url: endpoints.attendanceCalendar(id),
        method: "GET",
        params: { month },
      }),
    }),
  }),
});

export const {
  useGetAttendanceListQuery,
  useGetAttendanceCalendarQuery,
  useGetAttendancePeopleQuery,
} = attendanceApi;

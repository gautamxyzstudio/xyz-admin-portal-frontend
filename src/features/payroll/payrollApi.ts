import { baseApi } from "../../state/baseApi";
import { endpoints } from "../../api/endpoints";
import { ApiMethodType } from "../../state/types";
import type {
  ICompany,
  IMyPayslip,
  IPayrollEmployee,
  IPayrollMonth,
  IPayrollSettings,
  IPayslip,
  ISalary,
  ISaveSalaryArgs,
  IUpdatePayslipArgs,
} from "./payroll.types";

const enhanced = baseApi.enhanceEndpoints({
  addTagTypes: ["PayrollMonth", "PayrollSalary", "PayrollSettings", "MyPayslips"],
});

export const payrollApi = enhanced.injectEndpoints({
  endpoints: (builder) => ({
    getMyPayslips: builder.query<{ company: ICompany; payslips: IMyPayslip[] }, void>({
      query: () => ({ url: endpoints.myPayslips, method: ApiMethodType.get }),
      providesTags: ["MyPayslips"],
    }),
    getPayrollMonth: builder.query<IPayrollMonth, string>({
      query: (month) => ({ url: endpoints.payrollRun(month), method: ApiMethodType.get }),
      providesTags: ["PayrollMonth"],
    }),
    /** calculate, finalise, reopen or mark a month as paid */
    payrollAction: builder.mutation<
      IPayrollMonth,
      { month: string; action: "calculate" | "finalise" | "reopen" | "paid"; paid_on?: string }
    >({
      query: ({ month, action, paid_on }) => ({
        url: endpoints.payrollRunAction(month, action),
        method: ApiMethodType.post,
        body: paid_on ? { paid_on } : {},
      }),
      invalidatesTags: ["PayrollMonth", "MyPayslips"],
    }),
    updatePayslip: builder.mutation<IPayslip, IUpdatePayslipArgs>({
      query: ({ id, ...body }) => ({
        url: endpoints.payrollPayslip(id),
        method: ApiMethodType.PUT,
        body,
      }),
      invalidatesTags: ["PayrollMonth"],
    }),
    getPayrollEmployees: builder.query<IPayrollEmployee[], void>({
      query: () => ({ url: endpoints.payrollEmployees, method: ApiMethodType.get }),
      providesTags: ["PayrollSalary"],
    }),
    getSalaryHistory: builder.query<ISalary[], number>({
      query: (userId) => ({ url: endpoints.payrollSalary(userId), method: ApiMethodType.get }),
      providesTags: ["PayrollSalary"],
    }),
    saveSalary: builder.mutation<ISalary, ISaveSalaryArgs>({
      query: (body) => ({ url: endpoints.payrollSalaries, method: ApiMethodType.post, body }),
      invalidatesTags: ["PayrollSalary", "PayrollMonth"],
    }),
    deleteSalary: builder.mutation<{ id: number }, number>({
      query: (id) => ({ url: endpoints.payrollSalary(id), method: ApiMethodType.delete }),
      invalidatesTags: ["PayrollSalary", "PayrollMonth"],
    }),
    getPayrollSettings: builder.query<IPayrollSettings, void>({
      query: () => ({ url: endpoints.payrollSettings, method: ApiMethodType.get }),
      providesTags: ["PayrollSettings"],
    }),
    updatePayrollSettings: builder.mutation<IPayrollSettings, IPayrollSettings>({
      query: (body) => ({ url: endpoints.payrollSettings, method: ApiMethodType.PUT, body }),
      invalidatesTags: ["PayrollSettings", "MyPayslips"],
    }),
  }),
});

export const {
  useGetMyPayslipsQuery,
  useGetPayrollMonthQuery,
  usePayrollActionMutation,
  useUpdatePayslipMutation,
  useGetPayrollEmployeesQuery,
  useGetSalaryHistoryQuery,
  useSaveSalaryMutation,
  useDeleteSalaryMutation,
  useGetPayrollSettingsQuery,
  useUpdatePayrollSettingsMutation,
} = payrollApi;

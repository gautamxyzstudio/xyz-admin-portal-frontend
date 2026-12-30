import { BLOG_REGIONS, type BlogRegion } from "../features/blogs/blogRegion";

export const baseUrl = import.meta.env.VITE_API_BASE_URL;

export const endpoints = {
  // Authentication
  login: `${baseUrl}/api/auth/local`,
  register: `${baseUrl}/api/auth/local/register`,
  userDetails: (id: number | string) => `${baseUrl}/api/user/${id}`,
  changePassword: `${baseUrl}/api/change-password`,

  // Forgot Password
  sendOtp: `${baseUrl}/api/forgot-password`,
  verifyOtp: `${baseUrl}/api/verify-reset-otp`,
  resetPassword: `${baseUrl}/api/reset-password`,
  resendOtp: `${baseUrl}/api/resend-reset-otp`,

  // Employee
  activeEmployees: `${baseUrl}/api/employees/active-employees`,
  info: `${baseUrl}/api/emp-details/?populate=*&sort=id`,
  addinfo: `${baseUrl}/api/emp-details/?populate=*`,
  infoEdit: (id: number | string) =>
    `${baseUrl}/api/emp-details/${id}/?populate=*`,
  employeeDetails: `${baseUrl}/api/emp-details`,
  nextEmployeeCode: `${baseUrl}/api/emp-details/next-code`,
  updateEmployeeDetails: (id: string | number) =>
    `${baseUrl}/api/emp-details/${id}`,
  employeeList: (user_type: string, search?: string) => {
    let url = `${baseUrl}/api/users/${user_type}`;
    if (search) {
      url += `?search=${search}`;
    }
    return url;
  },
  deleteUser: (id: string | number) => `${baseUrl}/api/users/${id}`,
  updateUser: (id: string | number) => `${baseUrl}/api/users/${id}`,
  getNoTaskEmailSettings: (id: string | number) =>
    `${baseUrl}/api/user/${id}/no-task-email-settings`,
  updateNoTaskEmailSettings: (id: string | number) =>
    `${baseUrl}/api/user/${id}/no-task-email-settings`,
  deleteEmployee: (id: string | number) => `${baseUrl}/api/emp-details/${id}`,

  // File Upload
  uploadFiles: `${baseUrl}/api/upload`,
  uploadImg: `${baseUrl}/api/upload`,
  getuploadImg: (id: number | string) => `${baseUrl}/api/upload/files/${id}`,
  UPLOAD_IMAGE: `${baseUrl}/api/upload`,

  // Activity Log
  ActivityLog: `${baseUrl}/api/activity-logs`,

  // Tasks
  getTodayTasks: `${baseUrl}/api/task-assigned/today`,
  createTask: `${baseUrl}/api/task-items`,
  deleteTask: (id: string | number) => `${baseUrl}/api/task-items/${id}`,
  updateTask: (id: string | number) => `${baseUrl}/api/task-items/${id}`,
  getAllTasks: `${baseUrl}/api/task-assigneds`,
  taskBoard: `${baseUrl}/api/task-board`,
  taskBoardEmployees: `${baseUrl}/api/task-board/employees`,

  // Form submissions (website enquiries, Management only)
  formSubmissions: `${baseUrl}/api/form-submissions`,
  formSubmissionsUnreadCount: `${baseUrl}/api/form-submissions/unread-count`,
  formSubmissionRead: (id: number | string) => `${baseUrl}/api/form-submissions/${id}/read`,

  // Knowledge Base (per-project documentation)
  kbProjects: `${baseUrl}/api/knowledge-base/projects`,
  kbArticles: (projectId: number | string) =>
    `${baseUrl}/api/knowledge-base/projects/${projectId}/articles`,
  kbArticle: (id: number | string) => `${baseUrl}/api/knowledge-base/articles/${id}`,
  kbUploadDocument: (projectId: number | string) =>
    `${baseUrl}/api/knowledge-base/projects/${projectId}/files`,
  kbArticleFile: (id: number | string) => `${baseUrl}/api/knowledge-base/articles/${id}/file`,
  projectTasks: `${baseUrl}/api/task-items/project`,
  taskLists: `${baseUrl}/api/task-lists`,
  taskList: (id: string | number) => `${baseUrl}/api/task-lists/${id}`,
  moveTasksToList: `${baseUrl}/api/task-lists/move-tasks`,
  locateTask: `${baseUrl}/api/task-lists/locate`,
  taskComments: `${baseUrl}/api/task-comments`,
  mentionableUsers: `${baseUrl}/api/task-comment-mentions/users`,
  taskOvertimes: `${baseUrl}/api/task-overtimes`,
  taskTimeSummary: (id: string | number) => `${baseUrl}/api/task-items/${id}/time-summary`,
  taskManualTime: (id: string | number) => `${baseUrl}/api/task-items/${id}/manual-time`,
  taskManualTimeEntry: (id: string | number, key: string) =>
    `${baseUrl}/api/task-items/${id}/manual-time/${key}`,

  // Attendance
  getAttendanceLegacy: `${baseUrl}/api/daily-attendances/?populate=*&sort=id`,
  postAttendance: `${baseUrl}/api/daily-attendances`,
  editAttendance: (id: number | string) =>
    `${baseUrl}/api/daily-attendances/${id}/?populate=*`,
  deleteAttendance: (id: number | string) =>
    `${baseUrl}/api/daily-attendances/${id}`,
  filterDateRange: (startDate: string, endDate: string) =>
    `${baseUrl}/api/daily-attendances/?populate=*&sort=id&filters[Date][$gte]=${startDate}&filters[Date][$lte]=${endDate}`,

  getTodayAttendance: (id: number | string) =>
    `${baseUrl}/api/daily-attendance/today/${id}`,
  checkIn: `${baseUrl}/api/daily-attendance/check-in`,
  checkOut: `${baseUrl}/api/daily-attendance/check-out`,
  startBreak: `${baseUrl}/api/daily-attendance/break`,
  getAttendance: (
    id: number | string,
    startDate?: string,
    endDate?: string,
  ) => {
    let url = `${baseUrl}/api/daily-attendance/${id}`;
    if (startDate) {
      url += `?fromDate=${startDate}&toDate=${endDate}`;
    }
    return url;
  },
  attendanceCalendar: (id: number | string) =>
    `${baseUrl}/api/daily-attendance/calendar/${id}`,
  getAllAttendance: (
    page: number,
    pageSize: number,
    startDate?: string,
    endDate?: string,
    search?: string,
  ) => {
    let url = `${baseUrl}/api/daily-attendance/all?page=${page}&pageSize=${pageSize}&sort=id:DESC`;
    if (startDate && endDate) {
      url += `&startDate=${startDate}&endDate=${endDate}`;
    }
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    return url;
  },
  updateAttendance: (id: number | string) =>
    `${baseUrl}/api/daily-attendances/${id}/manual-update`,

  // Leaves
  updateLeave: (id: number | string) => `${baseUrl}/api/leave-statuses/${id}`,
  getUserLeavesLegacy: (id: number | string) =>
    `${baseUrl}/api/users/${id}/?populate=*`, // apiendpoint.getUserLeaves
  getLeavesList: (page?: number, search?: string) => {
    let url = `${baseUrl}/api/leave-statuses?populate=*&pagination[page]=${page ?? 1}&pagination[pageSize]=10`;
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    return url;
  },
  applyLeave: `${baseUrl}/api/leave-statuses`,
  hrAddLeave: `${baseUrl}/api/leave-statuses/hr-add-leave`,
  getUserLeaves: `${baseUrl}/api/leave-statuses/my-leaves`,
  getUserALlLeaves: (page: number, username?: string) => {
    let url = `${baseUrl}/api/leave-statuses/my-leaves?page=${page}&pageSize=10`;
    if (username) {
      url += `&username=${encodeURIComponent(username)}`;
    }
    return url;
  },
  getLeaves: `${baseUrl}/api/leave-statuses`,
  deleteLeave: (id: number | string) => `${baseUrl}/api/leave-statuses/${id}`,
  getLeaveRequests: `${baseUrl}/api/leave-statuses?filters[status][$eq]=pending&populate[user][populate][user_detial][populate]=Photo&sort=id:desc`,
  approveLeave: (id: number | string) =>
    `${baseUrl}/api/leave-status/${id}/approve`,
  rejectLeave: (id: number | string) =>
    `${baseUrl}/api/leave-status/${id}/reject`,
  hrApproveleave: (id: number | string) =>
    `${baseUrl}/api/leave-statuses/${id}/hr-update-and-approve-leave`,
  updateUserLeaveBalance: (id: string | number) =>
    `${baseUrl}/api/user/${id}/leave-balance`,
  getEmployeeLeaveBalance: (id: string | number) =>
    `${baseUrl}/api/user/${id}/leave-balance`,
  getLeaveBalance: `${baseUrl}/api/leave-balance/me`,
  allLeaveBalance: `${baseUrl}/api/leave-balance/all`,

  updateLeaveBalance: (id: number | string) =>
    `${baseUrl}/api/leave-balances/${id}`,

  // Payroll (HR / Management; myPayslips is the logged-in person's own)
  myPayslips: `${baseUrl}/api/payroll/my-payslips`,
  payrollSettings: `${baseUrl}/api/payroll/settings`,
  payrollEmployees: `${baseUrl}/api/payroll/employees`,
  payrollSalaries: `${baseUrl}/api/payroll/salaries`,
  // GET takes the employee's user id, DELETE takes the salary entry id
  payrollSalary: (id: number | string) => `${baseUrl}/api/payroll/salaries/${id}`,
  payrollRun: (month: string) => `${baseUrl}/api/payroll/runs/${month}`,
  payrollRunAction: (month: string, action: string) =>
    `${baseUrl}/api/payroll/runs/${month}/${action}`,
  payrollPayslip: (id: number | string) => `${baseUrl}/api/payroll/payslips/${id}`,

  // Notification
  getNotifications: `${baseUrl}/api/notifications/my`,
  markNotificationRead: (id: number | string) =>
    `${baseUrl}/api/notifications/${id}/read`,
  markAllNotificationsRead: `${baseUrl}/api/notifications/read-all`,
  // time tracker: seconds per user per IST day
  trackedTime: `${baseUrl}/api/work-logs/tracked-time`,

  // Holidays
  getHolidays: `${baseUrl}/api/holiday-lists?pagination[pageSize]=100`,
  getHolidayById: (id: number | string) => `${baseUrl}/api/holiday-lists/${id}`,
  deleteHoliday: (id: number | string) => `${baseUrl}/api/holiday-lists/${id}`,
  postHoliday: `${baseUrl}/api/holiday-lists`,
  patchHoliday: (id: number | string) => `${baseUrl}/api/holiday-lists/${id}`,

  // Blogs
  // region: "india" -> /api/add-blogs (xyz.studio), "canada" -> /api/add-blogs-ca (thexyzstudio.ca)
  getBlogsList: (page?: number, region: BlogRegion = "india") =>
    `${baseUrl}/api/${BLOG_REGIONS[region].apiPath}?populate=*&sort=id:desc&pagination[page]=${page ?? 1}&pagination[pageSize]=10`,
  postBlogs: (region: BlogRegion = "india") =>
    `${baseUrl}/api/${BLOG_REGIONS[region].apiPath}`,
  editBlogs: (id: number | string, region: BlogRegion = "india") =>
    `${baseUrl}/api/${BLOG_REGIONS[region].apiPath}/${id}?populate=*`,
  deleteBlogs: (id: number | string, region: BlogRegion = "india") =>
    `${baseUrl}/api/${BLOG_REGIONS[region].apiPath}/${id}`,

  // Documents
  getDocuments: `${baseUrl}/api/documents?populate=*&sort=id`,
  postDocuments: `${baseUrl}/api/documents?populate=*`,
  editDocuments: (id: number | string) =>
    `${baseUrl}/api/documents/${id}/?populate=*`,
  deleteDocuments: (id: number | string) => `${baseUrl}/api/documents/${id}`,
  getDocumentsByUser: (id: number | string) =>
    `${baseUrl}/api/documents?populate=*&sort=id&filters[user][id][$eq]=${id}`,

  // Announcements
  getAnnouncements: `${baseUrl}/api/announcements?sort=Date:desc`,
  getAnnouncementById: (id: number | string) =>
    `${baseUrl}/api/announcements/${id}`,

  // Stats
  getCelebrations: `${baseUrl}/api/dashboard/celebrations`,
  getDashboardStats: `${baseUrl}/api/dashboard/stats`,
  getPresentEmployees: `${baseUrl}/api/dashboard/stats/present`,
  getAbsentEmployees: `${baseUrl}/api/dashboard/stats/absent`,
  getLeaveEmployees: `${baseUrl}/api/dashboard/stats/leave`,

  // Projects
  getProjects: `${baseUrl}/api/projects?populate=*`,
  postProjects: `${baseUrl}/api/projects`,
  updateProject: (id: number | string) => `${baseUrl}/api/projects/${id}`,
  deleteProject: (id: number | string) => `${baseUrl}/api/projects/${id}`,

  // Time Logs
  // Random screen + webcam snapshots from the Time Tracker app (Management only)
  getWorkSnapshots: (date: string, userId: number | string) =>
    `${baseUrl}/api/work-snapshots?date=${date}&userId=${userId}`,
  getAllWorkSnapshots: (date: string) => `${baseUrl}/api/work-snapshots/all?date=${date}`,
  deleteWorkSnapshot: (id: number) => `${baseUrl}/api/work-snapshots/${id}`,
  getTimeLogs: (startDate: string, endDate: string, search?: string) => {
    let url = `${baseUrl}/api/work-logs/userWorkLogs?startDate=${startDate}&endDate=${endDate}`;
    if (search) {
      url += `&search=${encodeURIComponent(search)}`;
    }
    return url;
  },
 
  // Handbook
  employeeHandbook: `${baseUrl}/api/handbook`,
  updateEmployeeHandbook: (id: number | string) =>
    `${baseUrl}/api/handbook/${id}`,
};

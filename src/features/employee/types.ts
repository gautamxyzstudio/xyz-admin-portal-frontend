export interface IEmployeeSliceInitialState {
  employeeList: IEmployee[];
}

export type IRegisterUserArgs = {
  username: string;
  email: string;
  password: string;
  role: string;
  user_type: string;
};

export type IRegisterUserResponse = {
  jwt: string;
  user: {
    id: number;
    username: string;
    email: string;
    provider: string;
    confirmed: boolean;
    blocked: boolean;
    user_type: "Admin" | "Employee" | "Hr" | "Management";
    createdAt: string;
    updatedAt: string;
    emergency_contact: string;
    relation_of: string;
  };
};

export type IAddEmployeeArgs = {
  department: string | null;
  name: string;
  designation: string;
  /** Leave empty: the backend auto-generates the employee code. */
  empCode?: string;
  email: string;
  phoneNumber: string;
  Photo: string[];
  status: boolean;
  user_detail: string;
  date_of_birth: string;
  active_blogs: boolean;
  joinig_date: string;
  emergency_contact: string;
  relation_of: string;
};

export type IEditEmployeeArgs = {
  department?: string | null;
  /** Send only when it changed: Employee, Hr or Management */
  role?: string;
  name?: string;
  designation?: string;
  empCode?: string;
  phoneNumber?: string;
  Photo?: string[];
  status?: boolean;
  coverImage?: string;
  date_of_birth?: string;
  active_blogs?: boolean;
  joinig_date?: string;
  emergency_contact?: string;
  relation_of?: string;
};

export interface INoTaskEmailSettingsResponse {
  userId: number;
  no_task_email_enabled: boolean;
  disabled_no_task_employee_ids: number[];
}

export interface IUpdateNoTaskEmailSettingsArgs {
  no_task_email_enabled?: boolean;
  disabled_no_task_employee_ids?: number[];
}

export interface IEmployee {
  department: string;
  id: number;
  email: string;
  details_id: number;
  name: string;
  designation: string;
  empCode: string;
  phoneNumber: string;
  joiningDate: string;
  role: string;
  status: boolean;
  image: string;
  imageId: number;
  active_blogs: boolean;
  dateOfBirth: string;
  coverImage: string;
  emergency_contact: string;
  relation_of: string;
  no_task_email_enabled?: boolean;
  disabled_no_task_employee_ids?: number[];
}

export interface IEmployeeFromResponse {
  id: number;
  username: string;
  email: string;
  provider: string;
  password: string;
  resetPasswordToken: string;
  confirmationToken: string;
  confirmed: boolean;
  blocked: boolean;
  user_type: string;
  createdAt: string;
  updatedAt: string;
  checkout_email_enabled: boolean;
  no_task_email_enabled?: boolean;
  disabled_no_task_employee_ids?: number[];
  role: {
    id: number;
    name: string;
    description: string;
    type: string;
    createdAt: string;
    updatedAt: string;
  };
  user_detial: {
    id: number;
    name: string;
    designation: string;
    empCode: string;
    phoneNumber: string;
    status: boolean;
    createdAt: string;
    updatedAt: string;
    publishedAt: string;
    coverImage: string;
    date_of_birth: string;
    active_blogs: boolean;
    joinig_date: string;
    emergency_contact: string;
    relation_of: string;
    Photo: {
      id: number;
      name: string;
      alternativeText: string;
      caption: string;
      width: number;
      height: number;
      hash: string;
      ext: string;
      mime: string;
      size: number;
      url: string;
      previewUrl: string;
      provider: string;
      provider_metadata: string;
      folderPath: string;
    }[];
  };
}

export type IUpdateLeaveBalanceArgs = {
  leave_balance: number;
  unpaid_leave_balance: number;
};

export type ILeaveBalance = {
  year: number;
  el_balance: number;
  cl_balance: number;
  sl_balance: number;
  unpaid_balance: number;
};

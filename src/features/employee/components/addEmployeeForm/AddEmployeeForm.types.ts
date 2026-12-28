export type AddEmployeeFormData = {
  name: string;
  email: string;
  phone: string;
  password: string;
  joiningDate: string;
  avatar: string;
  status: boolean;
  dob: string;
  activeBlog: boolean;
  designation: string;
  /** Not entered by the user any more; the backend auto-generates it. */
  employeeCode?: string;
  role: string;
  department: string;
  emergencyContact: string;
  relationOf: string;
};

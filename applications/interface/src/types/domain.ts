export interface Employee {
  id: number;
  name: string;
  email: string;
  phone: string;
  bio: string;
  kind: string;
  dept: string;
  job: string;
  location: string;
  joined: string;
  manager: number | null;
  active: boolean;
  avatar: number | null;
  photo: boolean;
  rev?: number;
}
export interface Skill {
  id: number;
  employee: number;
  skill: number;
  name: string;
  level: number;
  verified: number | null;
}
export interface ProfileRecord {
  id: number;
  employee: number;
  title: string;
  detail: string;
  start: string | null;
  end: string | null;
}
export interface Career {
  id: number;
  employee: number;
  dept: string;
  job: string;
  location: string;
  manager: string | null;
  kind: string;
  start: string;
  end: string | null;
}
export interface EmployeeFile {
  id: number;
  employee: number;
  name: string;
  category: string;
  type: string;
  size: number;
  expiry: string | null;
  created: string;
  verified: number | null;
}
export interface Account {
  id: number;
  employee: number;
  email: string;
  role: number;
  enabled: boolean;
  hasPassword: boolean;
}
export interface Change {
  id: number;
  employee: number;
  author: number;
  reviewer: number | null;
  before: Record<string, string>;
  after: Record<string, string>;
  status: "pending" | "approved" | "rejected";
  note: string | null;
  created: string;
  reviewed: string | null;
}
export type RecordKey =
  | "educations"
  | "work_experiences"
  | "certifications"
  | "dependents"
  | "emergency_contacts"
  | "employee_addresses";
interface Named {
  name: string;
}
export interface Workspace extends Record<RecordKey, ProfileRecord[]> {
  me: {
    id: number;
    employee: number;
    role: number;
    contractRole?: "ADMIN" | "MEMBER";
  };
  employees: Employee[];
  locations: Named[];
  departments: Named[];
  jobs: Named[];
  employee_skills: Skill[];
  skills: {
    id: number;
    name: string;
    category: number;
    categoryName: string;
  }[];
  categories: { id: number; name: string }[];
  histories: Career[];
  users: Account[];
  roles: { id: number; name: string }[];
  requests: Change[];
  docs: EmployeeFile[];
  notifications: {
    id: number;
    recipient: number;
    message: string;
    created: string;
    seen: boolean;
    target: string | null;
  }[];
  audit: {
    id: number;
    employee: number | null;
    actorName: string;
    created: string;
    action: string;
  }[];
}
export type Command = {
  action:
    | "employee"
    | "archive"
    | "request"
    | "review"
    | "detail"
    | "deleteDetail"
    | "skill"
    | "removeSkill"
    | "verifySkill"
    | "verifyDoc"
    | "deleteDoc"
    | "access"
    | "seen";
  employee?: number;
  id?: number;
  table?: string;
  data?: unknown;
  [k: string]: unknown;
};
export type Result = { id?: number; createdId?: number } | null;
export interface DialogState {
  type: string;
  id?: number;
  back?: string;
  account?: Account;
  field?: "email" | "phone";
  k?: RecordKey;
  item?: Change | Skill | string;
  do?: Command;
  text?: string;
  title?: string;
}

export type AppRole = "admin" | "lecturer" | "student";

export type Profile = {
  user_id: string;
  role: AppRole;
  full_name: string;
  matric_no: string | null;
  staff_no: string | null;
};

export type Course = {
  id: string;
  code: string;
  title: string;
  semester: string | null;
  level: number | null;
  lecturer_id: string;
  is_active: boolean;
};


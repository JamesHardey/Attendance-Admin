import { supabase } from "../supabase/client";

export type EnrollmentRow = {
  id: string;
  course_id: string;
  student_id: string;
  created_at: string;
};

export async function listEnrollments(params: { q?: string; page: number; pageSize: number }) {
  const { q, page, pageSize } = params;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("enrollments")
    .select("id,course_id,student_id,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (q && q.trim()) {
    const term = `%${q.trim()}%`;
    query = query.or(`course_id.ilike.${term},student_id.ilike.${term},id.ilike.${term}`);
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { rows: (data ?? []) as EnrollmentRow[], count: count ?? 0 };
}

export async function deleteEnrollment(enrollmentId: string) {
  const { error } = await supabase.from("enrollments").delete().eq("id", enrollmentId);
  if (error) throw error;
  return true;
}

export async function createEnrollment(courseId: string, studentId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .upsert({ course_id: courseId, student_id: studentId }, { onConflict: "course_id,student_id", ignoreDuplicates: true })
    .select("id,course_id,student_id,created_at")
    .single();
  if (error) throw error;
  return data as EnrollmentRow;
}

export async function updateEnrollment(enrollmentId: string, courseId: string, studentId: string) {
  const { data, error } = await supabase
    .from("enrollments")
    .update({ course_id: courseId, student_id: studentId })
    .eq("id", enrollmentId)
    .select("id,course_id,student_id,created_at")
    .single();
  if (error) throw error;
  return data as EnrollmentRow;
}

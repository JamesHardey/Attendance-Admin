import { supabase } from "../supabase/client";
import { listCourses } from "./courses";
import { listProfiles } from "./profiles";
import { isUuid, normalizeSearchTerm, uuidEqFilter, uuidInFilter } from "./search";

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

  const searchTerm = normalizeSearchTerm(q);
  if (searchTerm) {
    const [courseMatches, studentMatches] = await Promise.all([
      listCourses({ q: searchTerm, page: 0, pageSize: 500 }),
      listProfiles({ role: "student", q: searchTerm, page: 0, pageSize: 500 }),
    ]);
    const filters = [];
    const courseIds = courseMatches.rows.map((course) => course.id);
    const studentIds = studentMatches.rows.map((student) => student.user_id);

    if (isUuid(searchTerm)) {
      filters.push(
        uuidEqFilter("course_id", searchTerm),
        uuidEqFilter("student_id", searchTerm),
        uuidEqFilter("id", searchTerm),
      );
    }

    if (courseIds.length > 0) {
      filters.push(uuidInFilter("course_id", courseIds));
    }

    if (studentIds.length > 0) {
      filters.push(uuidInFilter("student_id", studentIds));
    }

    if (filters.length === 0) {
      return { rows: [], count: 0 };
    }

    query = query.or(filters.join(","));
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

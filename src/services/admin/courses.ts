import { supabase } from "../supabase/client";
import type { Course } from "../supabase/types";
import { ilikeFilter, isUuid, normalizeSearchTerm, uuidEqFilter, uuidInFilter } from "./search";
import { listProfiles } from "./profiles";

export async function listCourses(params: { q?: string; page: number; pageSize: number }) {
  const { q, page, pageSize } = params;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("courses")
    .select("id,code,title,semester,level,lecturer_id,is_active", { count: "exact" })
    .order("code", { ascending: true })
    .range(from, to);

  const searchTerm = normalizeSearchTerm(q);
  if (searchTerm) {
    const filters = [ilikeFilter("code", searchTerm), ilikeFilter("title", searchTerm)];

    if (isUuid(searchTerm)) {
      filters.push(uuidEqFilter("lecturer_id", searchTerm), uuidEqFilter("id", searchTerm));
    }

    const lecturerMatches = await listProfiles({
      role: "lecturer",
      q: searchTerm,
      page: 0,
      pageSize: 500,
    });
    const lecturerIds = lecturerMatches.rows.map((lecturer) => lecturer.user_id);

    if (lecturerIds.length > 0) {
      filters.push(uuidInFilter("lecturer_id", lecturerIds));
    }

    query = query.or(filters.join(","));
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { rows: (data ?? []) as Course[], count: count ?? 0 };
}

export async function createCourse(input: Omit<Course, "id">) {
  const { data, error } = await supabase
    .from("courses")
    .insert(input)
    .select("id,code,title,semester,level,lecturer_id,is_active")
    .single();
  if (error) throw error;
  return data as Course;
}

export async function updateCourse(courseId: string, patch: Partial<Omit<Course, "id">>) {
  const { data, error } = await supabase
    .from("courses")
    .update(patch)
    .eq("id", courseId)
    .select("id,code,title,semester,level,lecturer_id,is_active")
    .single();
  if (error) throw error;
  return data as Course;
}

export async function deleteCourse(courseId: string) {
  const { error } = await supabase.from("courses").delete().eq("id", courseId);
  if (error) throw error;
  return true;
}

export async function enrollStudent(courseId: string, studentId: string) {
  const { error } = await supabase.from("enrollments").upsert(
    { course_id: courseId, student_id: studentId },
    { onConflict: "course_id,student_id", ignoreDuplicates: true },
  );
  if (error) throw error;
  return true;
}

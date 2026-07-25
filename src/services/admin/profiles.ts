import { supabase, adminAuthClient } from "../supabase/client";
import type { AppRole, Profile } from "../supabase/types";
import { ilikeFilter, isUuid, normalizeSearchTerm, uuidEqFilter } from "./search";

export async function listProfiles(params: {
  role?: AppRole;
  q?: string;
  page: number;
  pageSize: number;
}) {
  const { role, q, page, pageSize } = params;
  const from = page * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("profiles")
    .select("user_id,role,full_name,matric_no,staff_no", { count: "exact" })
    .order("full_name", { ascending: true })
    .range(from, to);

  if (role) query = query.eq("role", role);
  const searchTerm = normalizeSearchTerm(q);
  if (searchTerm) {
    const filters = [
      ilikeFilter("full_name", searchTerm),
      ilikeFilter("matric_no", searchTerm),
      ilikeFilter("staff_no", searchTerm),
    ];

    if (isUuid(searchTerm)) {
      filters.push(uuidEqFilter("user_id", searchTerm));
    }

    query = query.or(filters.join(","));
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { rows: (data ?? []) as Profile[], count: count ?? 0 };
}

export async function updateProfile(userId: string, patch: Partial<Pick<Profile, "full_name" | "matric_no" | "staff_no" | "role">>) {
  const { data, error } = await supabase
    .from("profiles")
    .update(patch)
    .eq("user_id", userId)
    .select("user_id,role,full_name,matric_no,staff_no")
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function createProfile(input: Profile) {
  const { data, error } = await supabase
    .from("profiles")
    .insert(input)
    .select("user_id,role,full_name,matric_no,staff_no")
    .single();
  if (error) throw error;
  return data as Profile;
}

export async function createUserAndProfile(input: {
  email: string;
  role: AppRole;
  full_name: string;
  matric_no?: string | null;
  staff_no?: string | null;
}) {
  // 1. Create the Auth user via secondary client so we don't log out
  const { data, error } = await adminAuthClient.auth.signUp({
    email: input.email,
    password: "DefaultPassword123!@#", // Default placeholder password
    options: {
      data: {
        full_name: input.full_name,
        matric_no: input.matric_no,
        staff_no: input.staff_no,
      },
    },
  });

  if (error) throw error;
  if (!data.user) throw new Error("Failed to create auth user");

  // 2. The trigger automatically creates a 'student' profile. 
  // If the admin is adding a lecturer or admin, update the profile.
  if (input.role !== "student") {
    return updateProfile(data.user.id, {
      role: input.role,
      staff_no: input.staff_no ?? null,
    });
  }

  return {
    user_id: data.user.id,
    role: "student" as AppRole,
    full_name: input.full_name,
    matric_no: input.matric_no ?? null,
    staff_no: input.staff_no ?? null,
  } as Profile;
}

export async function deleteProfile(userId: string) {
  const { error } = await supabase.from("profiles").delete().eq("user_id", userId);
  if (error) throw error;
  return true;
}

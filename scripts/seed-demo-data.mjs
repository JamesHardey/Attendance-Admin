import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const adminRoot = resolve(__dirname, "..");
const backendRoot = resolve(adminRoot, "..", "backend");

function loadEnvFile(path) {
  if (!existsSync(path)) return;

  const lines = readFileSync(path, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    const rawValue = trimmed.slice(separatorIndex + 1).trim();
    const value = rawValue.replace(/^['"]|['"]$/g, "");

    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnvFile(resolve(backendRoot, ".env"));
loadEnvFile(resolve(adminRoot, ".env"));

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.warn(
    "[seed] Skipping demo seed. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env.",
  );
  process.exit(0);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const demoUsers = [
  {
    email: "admin.demo@attendance.local",
    password: "Admin123!@#",
    user_metadata: { full_name: "Demo Admin", matric_no: "MAT/DEMO/ADMIN" },
  },
  {
    email: "lecturer.demo@attendance.local",
    password: "Lecturer123!@#",
    user_metadata: { full_name: "Demo Lecturer", matric_no: "MAT/DEMO/LECT" },
  },
  {
    email: "student1.demo@attendance.local",
    password: "Student123!@#",
    user_metadata: { full_name: "Demo Student 1", matric_no: "MAT/2026/0001" },
  },
  {
    email: "student2.demo@attendance.local",
    password: "Student123!@#",
    user_metadata: { full_name: "Demo Student 2", matric_no: "MAT/2026/0002" },
  },
];

async function listAllUsers() {
  const users = [];
  const perPage = 1000;

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage });
    if (error) throw error;

    users.push(...data.users);
    if (data.users.length < perPage) return users;
  }
}

async function ensureDemoAuthUsers() {
  const existingUsers = await listAllUsers();
  const usersByEmail = new Map(existingUsers.map((user) => [user.email?.toLowerCase(), user]));

  for (const demoUser of demoUsers) {
    const existingUser = usersByEmail.get(demoUser.email.toLowerCase());

    if (existingUser) {
      const { error } = await supabase.auth.admin.updateUserById(existingUser.id, {
        password: demoUser.password,
        email_confirm: true,
        user_metadata: demoUser.user_metadata,
      });
      if (error) throw error;
      continue;
    }

    const { error } = await supabase.auth.admin.createUser({
      email: demoUser.email,
      password: demoUser.password,
      email_confirm: true,
      user_metadata: demoUser.user_metadata,
    });
    if (error) throw error;
  }
}

try {
  await ensureDemoAuthUsers();
} catch (error) {
  console.error("[seed] Failed to create demo auth users.");
  console.error(`[seed] ${error.message}`);
  process.exit(1);
}

const { data, error } = await supabase.rpc("seed_demo_data");

if (error) {
  console.error("[seed] Failed to seed demo data.");
  console.error(`[seed] ${error.message}`);
  console.error("[seed] Make sure backend/supabase/migrations/004_demo_seed_rpc.sql has been applied or re-applied.");
  process.exit(1);
}

console.log(`[seed] Demo data ready: ${JSON.stringify(data)}`);

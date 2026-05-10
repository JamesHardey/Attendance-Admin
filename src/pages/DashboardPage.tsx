import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { supabase } from "../services/supabase/client";
import { toErrorMessage } from "../utils/errors";

async function countRows(table: string, filters?: { column: string; value: string }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let query = supabase.from(table as any).select("*", { count: "exact", head: true }) as any;
  if (filters) query = query.eq(filters.column, filters.value);

  const { count, error } = await query;
  if (error) throw error;
  return count as number;
}

async function fetchDashboardStats() {
  const [students, lecturers, admins, courses, enrollments, sessions, records] = await Promise.all([
    countRows("profiles", { column: "role", value: "student" }),
    countRows("profiles", { column: "role", value: "lecturer" }),
    countRows("profiles", { column: "role", value: "admin" }),
    countRows("courses"),
    countRows("enrollments"),
    countRows("attendance_sessions"),
    countRows("attendance_records"),
  ]);

  return { students, lecturers, admins, courses, enrollments, sessions, records };
}

function StatCard({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value.toLocaleString()}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

const auditItems = [
  {
    title: "Navigation clarity",
    before: "Plain links did not show where the admin was.",
    after: "Current section is highlighted and grouped in a persistent sidebar.",
  },
  {
    title: "Feedback states",
    before: "Tables jumped from blank to loaded content.",
    after: "Shared loading, empty, and error states reduce uncertainty.",
  },
  {
    title: "Visual system",
    before: "Inline styles caused inconsistent spacing and colors.",
    after: "Design tokens now control color, radius, spacing, shadows, and controls.",
  },
];

export function DashboardPage() {
  const statsQuery = useQuery({ queryKey: ["dashboard", "stats"], queryFn: fetchDashboardStats });

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h2 className="page-title">Admin dashboard</h2>
          <p className="page-description">
            Monitor the core attendance setup and jump into the workflows admins use most often.
          </p>
        </div>
        <div className="toolbar">
          <Link className="button button-secondary" to="/students">
            Manage students
          </Link>
          <Link className="button button-primary" to="/courses">
            Manage courses
          </Link>
        </div>
      </header>

      {statsQuery.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(statsQuery.error)}
        </div>
      ) : null}

      <section className="grid-3" aria-label="System totals">
        {statsQuery.isLoading || !statsQuery.data ? (
          Array.from({ length: 6 }).map((_, index) => (
            <div className="card stat-card" key={index}>
              <div className="skeleton" style={{ width: "42%" }} />
              <div className="skeleton" style={{ width: "28%", height: 28 }} />
              <div className="skeleton" style={{ width: "72%" }} />
            </div>
          ))
        ) : (
          <>
            <StatCard label="Students" value={statsQuery.data.students} note="Learners with attendance profiles" />
            <StatCard label="Lecturers" value={statsQuery.data.lecturers} note="Staff assigned to courses" />
            <StatCard label="Admins" value={statsQuery.data.admins} note="Users with dashboard access" />
            <StatCard label="Courses" value={statsQuery.data.courses} note="Active and inactive course records" />
            <StatCard label="Enrollments" value={statsQuery.data.enrollments} note="Student-course assignments" />
            <StatCard label="Attendance" value={statsQuery.data.records} note={`${statsQuery.data.sessions} sessions recorded`} />
          </>
        )}
      </section>

      <section className="grid-3" aria-label="UX audit summary">
        {auditItems.map((item) => (
          <article className="card audit-panel" key={item.title}>
            <h3>{item.title}</h3>
            <p>
              <strong>Before:</strong> {item.before}
            </p>
            <p>
              <strong>After:</strong> {item.after}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}

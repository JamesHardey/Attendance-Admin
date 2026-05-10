import { useQuery } from "@tanstack/react-query";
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

async function fetchAnalytics() {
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

export function AnalyticsPage() {
  const analyticsQuery = useQuery({ queryKey: ["analytics", "v2"], queryFn: fetchAnalytics });
  const a = analyticsQuery.data;
  const totalPeople = a ? a.students + a.lecturers + a.admins : 0;
  const attendanceRate = a && a.enrollments > 0 ? Math.min(100, Math.round((a.records / a.enrollments) * 100)) : 0;

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Reporting</p>
          <h2 className="page-title">Analytics</h2>
          <p className="page-description">
            A lightweight operational snapshot for accounts, courses, enrollments, and attendance activity.
          </p>
        </div>
      </header>

      {analyticsQuery.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(analyticsQuery.error)}
        </div>
      ) : null}

      <div className="grid-3">
        {analyticsQuery.isLoading || !analyticsQuery.data ? (
          Array.from({ length: 7 }).map((_, index) => (
            <div className="card stat-card" key={index}>
              <div className="skeleton" style={{ width: "46%" }} />
              <div className="skeleton" style={{ width: "30%", height: 28 }} />
              <div className="skeleton" style={{ width: "78%" }} />
            </div>
          ))
        ) : (
          <>
            <StatCard label="Students" value={analyticsQuery.data.students} note="Role-filtered profile count" />
            <StatCard label="Lecturers" value={analyticsQuery.data.lecturers} note="Role-filtered profile count" />
            <StatCard label="Admins" value={analyticsQuery.data.admins} note="Dashboard operators" />
            <StatCard label="Courses" value={analyticsQuery.data.courses} note="Course catalog size" />
            <StatCard label="Enrollments" value={analyticsQuery.data.enrollments} note="Total registrations" />
            <StatCard label="Sessions" value={analyticsQuery.data.sessions} note="Attendance sessions created" />
            <StatCard label="Records" value={analyticsQuery.data.records} note="Attendance scans recorded" />
          </>
        )}
      </div>

      {a ? (
        <div className="grid-2">
          <section className="card analytics-card">
            <p className="eyebrow">Role distribution</p>
            <h3 style={{ marginTop: 0 }}>People by role</h3>
            <div className="bar-list">
              {[
                ["Students", a.students],
                ["Lecturers", a.lecturers],
                ["Admins", a.admins],
              ].map(([label, value]) => (
                <div className="bar-row" key={label}>
                  <div className="bar-meta">
                    <span>{label}</span>
                    <span>{Number(value).toLocaleString()}</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${totalPeople ? (Number(value) / totalPeople) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="card analytics-card">
            <p className="eyebrow">Attendance health</p>
            <h3 style={{ marginTop: 0 }}>Coverage estimate</h3>
            <div className="stat-value">{attendanceRate}%</div>
            <div className="bar-track" style={{ margin: "16px 0" }}>
              <div className="bar-fill" style={{ width: `${attendanceRate}%` }} />
            </div>
            <p className="page-description">
              Based on attendance records compared with total enrollments. Add per-course views next for richer trend
              analytics.
            </p>
          </section>
        </div>
      ) : null}
    </div>
  );
}

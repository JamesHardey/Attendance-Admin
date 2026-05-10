import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "../components/DataTable";
import { Button, FormField, Select, TextInput } from "../components/FormField";
import { Modal } from "../components/Modal";
import { toErrorMessage } from "../utils/errors";
import { createEnrollment, deleteEnrollment, listEnrollments, updateEnrollment, type EnrollmentRow } from "../services/admin/enrollments";
import { listCourses } from "../services/admin/courses";
import { listProfiles } from "../services/admin/profiles";

export function EnrollmentsPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<EnrollmentRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [courseId, setCourseId] = useState("");
  const [studentId, setStudentId] = useState("");
  const pageSize = 10;
  const qc = useQueryClient();

  const enrollmentsQuery = useQuery({
    queryKey: ["enrollments", q, page],
    queryFn: () => listEnrollments({ q, page, pageSize }),
  });
  const coursesQuery = useQuery({
    queryKey: ["courses", "enrollmentSelect"],
    queryFn: () => listCourses({ q: "", page: 0, pageSize: 500 }),
  });
  const studentsQuery = useQuery({
    queryKey: ["profiles", "studentsForEnrollmentSelect"],
    queryFn: () => listProfiles({ role: "student", q: "", page: 0, pageSize: 500 }),
  });

  const courseLabelById = useMemo(
    () => new Map((coursesQuery.data?.rows ?? []).map((course) => [course.id, `${course.code} - ${course.title}`])),
    [coursesQuery.data?.rows],
  );
  const studentLabelById = useMemo(
    () => new Map((studentsQuery.data?.rows ?? []).map((student) => [student.user_id, `${student.full_name} (${student.matric_no ?? "no matric"})`])),
    [studentsQuery.data?.rows],
  );

  const closeEditor = () => {
    setCreating(false);
    setEditing(null);
    setCourseId("");
    setStudentId("");
  };

  const createMutation = useMutation({
    mutationFn: () => createEnrollment(courseId, studentId),
    onSuccess: async () => {
      closeEditor();
      await qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("No enrollment selected");
      return updateEnrollment(editing.id, courseId, studentId);
    },
    onSuccess: async () => {
      closeEditor();
      await qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => deleteEnrollment(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const columns = useMemo<ColumnDef<EnrollmentRow>[]>(
    () => [
      {
        header: "Created",
        accessorKey: "created_at",
        cell: (ctx) => new Date(String(ctx.getValue())).toLocaleString(),
      },
      {
        header: "Course",
        accessorKey: "course_id",
        cell: (ctx) => courseLabelById.get(String(ctx.getValue())) ?? <code>{String(ctx.getValue()).slice(0, 8)}...</code>,
      },
      {
        header: "Student",
        accessorKey: "student_id",
        cell: (ctx) => studentLabelById.get(String(ctx.getValue())) ?? <code>{String(ctx.getValue()).slice(0, 8)}...</code>,
      },
      {
        header: "Actions",
        cell: ({ row }) => (
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              variant="secondary"
              onClick={() => {
                setCreating(false);
                setEditing(row.original);
                setCourseId(row.original.course_id);
                setStudentId(row.original.student_id);
              }}
            >
              Edit
            </Button>
            <Button
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (window.confirm("Remove this enrollment?")) void deleteMutation.mutateAsync(row.original.id);
              }}
            >
              Remove
            </Button>
          </div>
        ),
      },
    ],
    [courseLabelById, deleteMutation, studentLabelById],
  );

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Registration</p>
          <h2 className="page-title">Enrollments</h2>
          <p className="page-description">Enroll students into courses, transfer enrollment, or remove duplicates.</p>
        </div>
        <div className="toolbar">
          <Button
            onClick={() => {
              closeEditor();
              setCreating(true);
            }}
          >
            Add enrollment
          </Button>
          <FormField label="Search" htmlFor="enrollment-search">
            <TextInput
              id="enrollment-search"
              value={q}
              onChange={(e) => {
                setPage(0);
                setQ(e.target.value);
              }}
              placeholder="Course UUID, student UUID..."
              className="search-field"
            />
          </FormField>
        </div>
      </header>

      {enrollmentsQuery.isError ? <div className="alert alert-error">{toErrorMessage(enrollmentsQuery.error)}</div> : null}
      {deleteMutation.isError ? <div className="alert alert-error">{toErrorMessage(deleteMutation.error)}</div> : null}

      <DataTable
        rows={enrollmentsQuery.data?.rows ?? []}
        columns={columns}
        pageSize={pageSize}
        loading={enrollmentsQuery.isLoading || coursesQuery.isLoading || studentsQuery.isLoading}
        emptyMessage="No enrollments match your search."
      />

      <div className="table-footer card">
        <div style={{ color: "var(--muted)" }}>
          Total: {enrollmentsQuery.data?.count ?? 0} | Page: {page + 1}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>Prev</Button>
          <Button
            variant="secondary"
            disabled={(enrollmentsQuery.data?.rows?.length ?? 0) < pageSize}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Modal title={creating ? "Add enrollment" : "Edit enrollment"} open={creating || Boolean(editing)} onClose={closeEditor} footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button variant="secondary" onClick={closeEditor}>Cancel</Button>
          <Button
            disabled={(creating ? createMutation.isPending : updateMutation.isPending) || !courseId || !studentId}
            onClick={() => void (creating ? createMutation.mutateAsync() : updateMutation.mutateAsync())}
          >
            {creating ? (createMutation.isPending ? "Adding..." : "Add enrollment") : updateMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      }>
        <div className="section">
          <FormField label="Course" htmlFor="enrollment-course">
            <Select id="enrollment-course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">Select course...</option>
              {(coursesQuery.data?.rows ?? []).map((course) => (
                <option key={course.id} value={course.id}>
                  {course.code} - {course.title}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Student" htmlFor="enrollment-student">
            <Select id="enrollment-student" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">Select student...</option>
              {(studentsQuery.data?.rows ?? []).map((student) => (
                <option key={student.user_id} value={student.user_id}>
                  {student.full_name} ({student.matric_no ?? student.user_id.slice(0, 8)})
                </option>
              ))}
            </Select>
          </FormField>
          {(creating ? createMutation.isError : updateMutation.isError) ? (
            <div className="alert alert-error">{toErrorMessage(creating ? createMutation.error : updateMutation.error)}</div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

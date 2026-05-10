import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import type { Course } from "../services/supabase/types";
import { createCourse, deleteCourse, enrollStudent, listCourses, updateCourse } from "../services/admin/courses";
import { listProfiles } from "../services/admin/profiles";
import { toErrorMessage } from "../utils/errors";
import { DataTable } from "../components/DataTable";
import { Button, FormField, Select, TextInput } from "../components/FormField";
import { Modal } from "../components/Modal";

export function CoursesPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Course | null>(null);
  const [creating, setCreating] = useState(false);
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [semester, setSemester] = useState("");
  const [level, setLevel] = useState("");
  const [lecturerId, setLecturerId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [enrollCourse, setEnrollCourse] = useState<Course | null>(null);
  const [studentId, setStudentId] = useState("");

  const qc = useQueryClient();
  const pageSize = 10;

  const coursesQuery = useQuery({
    queryKey: ["courses", q, page],
    queryFn: () => listCourses({ q, page, pageSize }),
  });
  const lecturersQuery = useQuery({
    queryKey: ["profiles", "lecturersForSelect"],
    queryFn: () => listProfiles({ role: "lecturer", q: "", page: 0, pageSize: 500 }),
  });
  const studentsQuery = useQuery({
    queryKey: ["profiles", "studentsForSelect"],
    queryFn: () => listProfiles({ role: "student", q: "", page: 0, pageSize: 500 }),
  });

  const lecturerNameById = useMemo(
    () => new Map((lecturersQuery.data?.rows ?? []).map((lecturer) => [lecturer.user_id, lecturer.full_name])),
    [lecturersQuery.data?.rows],
  );

  const resetCourseForm = () => {
    setCreating(false);
    setEditing(null);
    setCode("");
    setTitle("");
    setSemester("");
    setLevel("");
    setLecturerId("");
    setIsActive(true);
  };

  const createMutation = useMutation({
    mutationFn: async () =>
      createCourse({
        code,
        title,
        semester: semester || null,
        level: level ? Number(level) : null,
        lecturer_id: lecturerId,
        is_active: isActive,
      }),
    onSuccess: async () => {
      resetCourseForm();
      await qc.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("No course selected");
      return updateCourse(editing.id, {
        code,
        title,
        semester: semester || null,
        level: level ? Number(level) : null,
        lecturer_id: lecturerId,
        is_active: isActive,
      });
    },
    onSuccess: async () => {
      resetCourseForm();
      await qc.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (courseId: string) => deleteCourse(courseId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["courses"] });
      await qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const enrollMutation = useMutation({
    mutationFn: async () => {
      if (!enrollCourse) throw new Error("No course selected");
      return enrollStudent(enrollCourse.id, studentId);
    },
    onSuccess: async () => {
      setEnrollCourse(null);
      setStudentId("");
      await qc.invalidateQueries({ queryKey: ["enrollments"] });
    },
  });

  const columns = useMemo<ColumnDef<Course>[]>(
    () => [
      { header: "Code", accessorKey: "code" },
      { header: "Title", accessorKey: "title" },
      { header: "Semester", accessorKey: "semester", cell: (ctx) => ctx.getValue<string | null>() ?? "-" },
      { header: "Level", accessorKey: "level", cell: (ctx) => ctx.getValue<number | null>() ?? "-" },
      {
        header: "Lecturer",
        accessorKey: "lecturer_id",
        cell: (ctx) => lecturerNameById.get(String(ctx.getValue())) ?? <code>{String(ctx.getValue()).slice(0, 8)}...</code>,
      },
      {
        header: "Status",
        accessorKey: "is_active",
        cell: (ctx) => (
          <span className={`status-pill ${ctx.getValue<boolean>() ? "success" : "muted"}`}>
            {ctx.getValue<boolean>() ? "Active" : "Inactive"}
          </span>
        ),
      },
      {
        header: "Actions",
        cell: ({ row }) => (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              variant="secondary"
              onClick={() => {
                const course = row.original;
                setCreating(false);
                setEditing(course);
                setCode(course.code);
                setTitle(course.title);
                setSemester(course.semester ?? "");
                setLevel(course.level?.toString() ?? "");
                setLecturerId(course.lecturer_id);
                setIsActive(Boolean(course.is_active));
              }}
            >
              Edit
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                setEnrollCourse(row.original);
                setStudentId("");
              }}
            >
              Enroll
            </Button>
            <Button
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (window.confirm(`Delete ${row.original.code}? This also removes related sessions/enrollments where allowed.`)) {
                  void deleteMutation.mutateAsync(row.original.id);
                }
              }}
            >
              Delete
            </Button>
          </div>
        ),
      },
    ],
    [deleteMutation, lecturerNameById],
  );

  const openCreate = () => {
    resetCourseForm();
    setCreating(true);
  };

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">Academics</p>
          <h2 className="page-title">Courses</h2>
          <p className="page-description">Create courses, assign lecturers, update status, and enroll students.</p>
        </div>
        <div className="toolbar">
          <Button onClick={openCreate}>Add course</Button>
          <FormField label="Search" htmlFor="course-search">
            <TextInput
              id="course-search"
              value={q}
              onChange={(e) => {
                setPage(0);
                setQ(e.target.value);
              }}
              placeholder="Code, title, lecturer UUID..."
              className="search-field"
            />
          </FormField>
        </div>
      </header>

      {coursesQuery.isError ? <div className="alert alert-error">{toErrorMessage(coursesQuery.error)}</div> : null}
      {deleteMutation.isError ? <div className="alert alert-error">{toErrorMessage(deleteMutation.error)}</div> : null}

      <DataTable
        rows={coursesQuery.data?.rows ?? []}
        columns={columns}
        pageSize={pageSize}
        loading={coursesQuery.isLoading || lecturersQuery.isLoading}
        emptyMessage="No courses match your search."
      />

      <div className="table-footer card">
        <div style={{ color: "var(--muted)" }}>
          Total: {coursesQuery.data?.count ?? 0} | Page: {page + 1}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
            Prev
          </Button>
          <Button
            variant="secondary"
            disabled={(coursesQuery.data?.rows?.length ?? 0) < pageSize}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Modal title={creating ? "Add course" : "Edit course"} open={creating || Boolean(editing)} onClose={resetCourseForm} footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button variant="secondary" onClick={resetCourseForm}>Cancel</Button>
          <Button
            disabled={(creating ? createMutation.isPending : updateMutation.isPending) || !code || !title || !lecturerId}
            onClick={() => void (creating ? createMutation.mutateAsync() : updateMutation.mutateAsync())}
          >
            {creating ? (createMutation.isPending ? "Adding..." : "Add course") : updateMutation.isPending ? "Saving..." : "Save"}
          </Button>
        </div>
      }>
        <div className="section">
          <FormField label="Code" htmlFor="course-code">
            <TextInput id="course-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="CSC101" />
          </FormField>
          <FormField label="Title" htmlFor="course-title">
            <TextInput id="course-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Intro to Computer Science" />
          </FormField>
          <div className="grid-2">
            <FormField label="Semester" htmlFor="course-semester">
              <TextInput id="course-semester" value={semester} onChange={(e) => setSemester(e.target.value)} placeholder="2026-S1" />
            </FormField>
            <FormField label="Level" htmlFor="course-level">
              <TextInput id="course-level" value={level} onChange={(e) => setLevel(e.target.value)} placeholder="100" inputMode="numeric" />
            </FormField>
          </div>
          <FormField label="Assigned lecturer" htmlFor="course-lecturer">
            <Select id="course-lecturer" value={lecturerId} onChange={(e) => setLecturerId(e.target.value)}>
              <option value="">Select lecturer...</option>
              {(lecturersQuery.data?.rows ?? []).map((lecturer) => (
                <option key={lecturer.user_id} value={lecturer.user_id}>
                  {lecturer.full_name} ({lecturer.staff_no ?? lecturer.user_id.slice(0, 8)})
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Course status" htmlFor="course-active">
            <Select id="course-active" value={isActive ? "true" : "false"} onChange={(e) => setIsActive(e.target.value === "true")}>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </Select>
          </FormField>
          {(creating ? createMutation.isError : updateMutation.isError) ? (
            <div className="alert alert-error">{toErrorMessage(creating ? createMutation.error : updateMutation.error)}</div>
          ) : null}
        </div>
      </Modal>

      <Modal title={`Enroll student${enrollCourse ? ` in ${enrollCourse.code}` : ""}`} open={Boolean(enrollCourse)} onClose={() => setEnrollCourse(null)} footer={
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
          <Button variant="secondary" onClick={() => setEnrollCourse(null)}>Cancel</Button>
          <Button disabled={enrollMutation.isPending || !studentId} onClick={() => void enrollMutation.mutateAsync()}>
            {enrollMutation.isPending ? "Enrolling..." : "Enroll student"}
          </Button>
        </div>
      }>
        <div className="section">
          <FormField label="Student" htmlFor="enroll-student">
            <Select id="enroll-student" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">Select student...</option>
              {(studentsQuery.data?.rows ?? []).map((student) => (
                <option key={student.user_id} value={student.user_id}>
                  {student.full_name} ({student.matric_no ?? student.user_id.slice(0, 8)})
                </option>
              ))}
            </Select>
          </FormField>
          {enrollMutation.isError ? <div className="alert alert-error">{toErrorMessage(enrollMutation.error)}</div> : null}
        </div>
      </Modal>
    </div>
  );
}

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import type { AppRole, Profile } from "../services/supabase/types";
import { createUserAndProfile, deleteProfile, listProfiles, updateProfile } from "../services/admin/profiles";
import { toErrorMessage } from "../utils/errors";
import { DataTable } from "../components/DataTable";
import { Button, FormField, Select, TextInput } from "../components/FormField";
import { Modal } from "../components/Modal";

export function LecturersPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [staffNo, setStaffNo] = useState("");
  const [role, setRole] = useState<AppRole>("lecturer");

  const qc = useQueryClient();
  const pageSize = 10;

  const lecturersQuery = useQuery({
    queryKey: ["profiles", "lecturer", q, page],
    queryFn: () => listProfiles({ role: "lecturer", q, page, pageSize }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("No lecturer selected");
      return updateProfile(editing.user_id, { full_name: fullName, staff_no: staffNo, role });
    },
    onSuccess: async () => {
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["profiles", "lecturer"] });
    },
  });

  const closeEditor = () => {
    setCreating(false);
    setEditing(null);
    setEmail("");
    setFullName("");
    setStaffNo("");
    setRole("lecturer");
  };

  const createMutation = useMutation({
    mutationFn: async () =>
      createUserAndProfile({
        email,
        role,
        full_name: fullName,
        staff_no: staffNo,
        matric_no: null,
      }),
    onSuccess: async () => {
      closeEditor();
      await qc.invalidateQueries({ queryKey: ["profiles", "lecturer"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProfile(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profiles", "lecturer"] });
    },
  });

  const columns = useMemo<ColumnDef<Profile>[]>(
    () => [
      { header: "Name", accessorKey: "full_name" },
      { header: "Staff No", accessorKey: "staff_no", cell: (ctx) => ctx.getValue<string | null>() ?? "-" },
      {
        header: "User ID",
        accessorKey: "user_id",
        cell: (ctx) => <code>{String(ctx.getValue()).slice(0, 8)}...</code>,
      },
      {
        header: "Actions",
        cell: ({ row }) => (
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              variant="secondary"
              onClick={() => {
                const lecturer = row.original;
                setCreating(false);
                setEditing(lecturer);
                setEmail(""); // Email is not editable for existing users here
                setFullName(lecturer.full_name ?? "");
                setStaffNo(lecturer.staff_no ?? "");
                setRole(lecturer.role);
              }}
            >
              Edit
            </Button>
            <Button
              variant="danger"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (window.confirm(`Delete ${row.original.full_name}?`)) {
                  void deleteMutation.mutateAsync(row.original.user_id);
                }
              }}
            >
              Delete
            </Button>
          </div>
        ),
      },
    ],
    [deleteMutation],
  );

  return (
    <div className="page-stack">
      <header className="page-header">
        <div>
          <p className="eyebrow">People</p>
          <h2 className="page-title">Lecturers</h2>
          <p className="page-description">Manage staff records, staff numbers, and lecturer role assignments.</p>
        </div>
        <div className="toolbar">
          <Button
            onClick={() => {
              closeEditor();
              setCreating(true);
            }}
          >
            Add lecturer
          </Button>
          <FormField label="Search" htmlFor="lecturer-search">
            <TextInput
              id="lecturer-search"
              value={q}
              onChange={(e) => {
                setPage(0);
                setQ(e.target.value);
              }}
              placeholder="Name, staff no, UUID..."
              className="search-field"
            />
          </FormField>
        </div>
      </header>

      {lecturersQuery.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(lecturersQuery.error)}
        </div>
      ) : null}
      {deleteMutation.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(deleteMutation.error)}
        </div>
      ) : null}

      <DataTable
        rows={lecturersQuery.data?.rows ?? []}
        columns={columns}
        pageSize={pageSize}
        loading={lecturersQuery.isLoading}
        emptyMessage="No lecturers match your search."
      />

      <div className="table-footer card">
        <div style={{ color: "var(--muted)" }}>
          Total: {lecturersQuery.data?.count ?? 0} | Page: {page + 1}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button variant="secondary" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
            Prev
          </Button>
          <Button
            variant="secondary"
            disabled={(lecturersQuery.data?.rows?.length ?? 0) < pageSize}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Modal
        title={creating ? "Add lecturer profile" : "Edit lecturer"}
        open={creating || Boolean(editing)}
        onClose={closeEditor}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="secondary" onClick={closeEditor}>
              Cancel
            </Button>
            <Button
              disabled={
                creating
                  ? createMutation.isPending || !email || !fullName || !staffNo
                  : updateMutation.isPending || !fullName || (role === "lecturer" && !staffNo)
              }
              onClick={() => void (creating ? createMutation.mutateAsync() : updateMutation.mutateAsync())}
            >
              {creating ? (createMutation.isPending ? "Adding..." : "Add lecturer") : updateMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        }
      >
        <div className="section">
          {creating ? (
            <FormField label="Email" hint="An account will be created automatically with a default password." htmlFor="lecturer-email">
              <TextInput id="lecturer-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </FormField>
          ) : null}
          <FormField label="Full name" htmlFor="lecturer-full-name">
            <TextInput id="lecturer-full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </FormField>
          <FormField label="Staff no" htmlFor="lecturer-staff-no">
            <TextInput id="lecturer-staff-no" value={staffNo} onChange={(e) => setStaffNo(e.target.value)} />
          </FormField>
          <FormField label="Role" hint="Only admins can change roles." htmlFor="lecturer-role">
            <Select id="lecturer-role" value={role} onChange={(e) => setRole(e.target.value as AppRole)}>
              <option value="student">student</option>
              <option value="lecturer">lecturer</option>
              <option value="admin">admin</option>
            </Select>
          </FormField>
          {(creating ? createMutation.isError : updateMutation.isError) ? (
            <div className="alert alert-error" role="alert">
              {toErrorMessage(creating ? createMutation.error : updateMutation.error)}
            </div>
          ) : null}
        </div>
      </Modal>
    </div>
  );
}

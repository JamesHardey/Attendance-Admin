import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import type { AppRole, Profile } from "../services/supabase/types";
import {
  createUserAndProfile,
  deleteProfile,
  listProfiles,
  updateProfile,
} from "../services/admin/profiles";
import { toErrorMessage } from "../utils/errors";
import { DataTable } from "../components/DataTable";
import { Button, FormField, Select, TextInput } from "../components/FormField";
import { Modal } from "../components/Modal";
import QRCode from "react-qr-code";

export function StudentsPage() {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [editing, setEditing] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);
  const [viewingId, setViewingId] = useState<Profile | null>(null);
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [matricNo, setMatricNo] = useState("");
  const [role, setRole] = useState<AppRole>("student");

  const qc = useQueryClient();
  const pageSize = 10;

  const studentsQuery = useQuery({
    queryKey: ["profiles", "student", q, page],
    queryFn: () => listProfiles({ role: "student", q, page, pageSize }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editing) throw new Error("No student selected");
      return updateProfile(editing.user_id, {
        full_name: fullName,
        matric_no: matricNo,
        role,
      });
    },
    onSuccess: async () => {
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["profiles", "student"] });
    },
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      createUserAndProfile({
        email,
        role,
        full_name: fullName,
        matric_no: matricNo,
        staff_no: null,
      }),
    onSuccess: async () => {
      closeEditor();
      await qc.invalidateQueries({ queryKey: ["profiles", "student"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteProfile(id),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["profiles", "student"] });
    },
  });

  const closeEditor = () => {
    setCreating(false);
    setEditing(null);
    setEmail("");
    setFullName("");
    setMatricNo("");
    setRole("student");
  };

  const openCreate = () => {
    closeEditor();
    setCreating(true);
  };

  const columns = useMemo<ColumnDef<Profile>[]>(
    () => [
      { header: "Name", accessorKey: "full_name" },
      {
        header: "Matric",
        accessorKey: "matric_no",
        cell: (ctx) => ctx.getValue<string | null>() ?? "-",
      },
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
              onClick={() => setViewingId(row.original)}
            >
              View ID
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                const s = row.original;
                setCreating(false);
                setEditing(s);
                setEmail(""); // Email is not editable for existing users here
                setFullName(s.full_name ?? "");
                setMatricNo(s.matric_no ?? "");
                setRole(s.role);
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
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #print-id-card, #print-id-card * {
            visibility: visible;
          }
          #print-id-card {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
          }
        }
      `}</style>

      <header className="page-header">
        <div>
          <p className="eyebrow">People</p>
          <h2 className="page-title">Students</h2>
          <p className="page-description">
            Manage learner profiles, matric numbers, and role transitions.
          </p>
        </div>
        <div className="toolbar">
          <Button onClick={openCreate}>Add student</Button>
          <FormField label="Search" htmlFor="student-search">
            <TextInput
              id="student-search"
              value={q}
              onChange={(e) => {
                setPage(0);
                setQ(e.target.value);
              }}
              placeholder="Name, matric, UUID..."
              className="search-field"
            />
          </FormField>
        </div>
      </header>

      {studentsQuery.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(studentsQuery.error)}
        </div>
      ) : null}
      {deleteMutation.isError ? (
        <div className="alert alert-error" role="alert">
          {toErrorMessage(deleteMutation.error)}
        </div>
      ) : null}

      <DataTable
        rows={studentsQuery.data?.rows ?? []}
        columns={columns}
        pageSize={pageSize}
        loading={studentsQuery.isLoading}
        emptyMessage="No students match your search."
      />

      <div className="table-footer card">
        <div style={{ color: "var(--muted)" }}>
          Total: {studentsQuery.data?.count ?? 0} | Page: {page + 1}
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Button
            variant="secondary"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            Prev
          </Button>
          <Button
            variant="secondary"
            disabled={(studentsQuery.data?.rows?.length ?? 0) < pageSize}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      <Modal
        title={creating ? "Add student profile" : "Edit student"}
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
                  ? createMutation.isPending || !email || !fullName || !matricNo
                  : updateMutation.isPending ||
                    !fullName ||
                    (role === "student" && !matricNo)
              }
              onClick={() =>
                void (creating
                  ? createMutation.mutateAsync()
                  : updateMutation.mutateAsync())
              }
            >
              {creating
                ? createMutation.isPending
                  ? "Adding..."
                  : "Add student"
                : updateMutation.isPending
                  ? "Saving..."
                  : "Save"}
            </Button>
          </div>
        }
      >
        <div className="section">
          {creating ? (
            <FormField
              label="Email"
              hint="An account will be created automatically with a default password."
              htmlFor="student-email"
            >
              <TextInput
                id="student-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </FormField>
          ) : null}
          <FormField label="Full name" htmlFor="student-full-name">
            <TextInput
              id="student-full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </FormField>
          <FormField label="Matric no" htmlFor="student-matric-no">
            <TextInput
              id="student-matric-no"
              value={matricNo}
              onChange={(e) => setMatricNo(e.target.value)}
            />
          </FormField>
          <FormField
            label="Role"
            hint="Changing role moves the user between lists."
            htmlFor="student-role"
          >
            <Select
              id="student-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AppRole)}
            >
              <option value="student">student</option>
              <option value="lecturer">lecturer</option>
              <option value="admin">admin</option>
            </Select>
          </FormField>
          {(creating ? createMutation.isError : updateMutation.isError) ? (
            <div className="alert alert-error" role="alert">
              {toErrorMessage(
                creating ? createMutation.error : updateMutation.error,
              )}
            </div>
          ) : null}
        </div>
      </Modal>

      {/* ID Card Modal */}
      <Modal
        title="Student ID Card"
        open={Boolean(viewingId)}
        onClose={() => setViewingId(null)}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="secondary" onClick={() => setViewingId(null)}>
              Close
            </Button>
            <Button onClick={() => window.print()}>Print ID</Button>
          </div>
        }
      >
        {viewingId && (
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              padding: "20px",
            }}
          >
            <div
              id="print-id-card"
              style={{
                width: "300px",
                height: "450px",
                border: "2px solid #e2e8f0",
                borderRadius: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                background: "linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "100%",
                  background: "#0f172a",
                  padding: "16px",
                  textAlign: "center",
                  color: "white",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "18px" }}>LAUTECH</h3>
                <p
                  style={{ margin: "4px 0 0", fontSize: "12px", opacity: 0.8 }}
                >
                  Student Identity Card
                </p>
              </div>

              <div
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "20px",
                  width: "100%",
                  padding: "20px",
                }}
              >
                <div
                  style={{
                    background: "white",
                    padding: "12px",
                    borderRadius: "8px",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.05)",
                  }}
                >
                  <QRCode value={viewingId.user_id} size={150} />
                </div>

                <div style={{ textAlign: "center", width: "100%" }}>
                  <h2
                    style={{
                      margin: "0 0 8px 0",
                      fontSize: "20px",
                      color: "#0f172a",
                    }}
                  >
                    {viewingId.full_name}
                  </h2>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderBottom: "1px solid #cbd5e1",
                        paddingBottom: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          fontWeight: "bold",
                        }}
                      >
                        MATRIC NO
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          color: "#0f172a",
                          fontWeight: "500",
                        }}
                      >
                        {viewingId.matric_no ?? "N/A"}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        borderBottom: "1px solid #cbd5e1",
                        paddingBottom: "4px",
                        paddingTop: "4px",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "12px",
                          color: "#64748b",
                          fontWeight: "bold",
                        }}
                      >
                        ROLE
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          color: "#0f172a",
                          fontWeight: "500",
                          textTransform: "capitalize",
                        }}
                      >
                        {viewingId.role}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

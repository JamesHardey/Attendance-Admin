import React, { useEffect } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import toast from "react-hot-toast";

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { session, profile, loading, signOut } = useAuth();
  const loc = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile && profile.role !== "admin") {
      toast.error("Not authorized (admin only).");
      void signOut();
      navigate("/login", { replace: true });
    }
  }, [profile, signOut, navigate]);

  if (loading) return <div style={{ padding: 24 }}>Loading…</div>;
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (profile && profile.role !== "admin") return null;
  return <>{children}</>;
}


import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
export function Guard({
  children,
  publicOnly = false,
}: {
  children: ReactNode;
  publicOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner">Restoring your workspace…</div>;
  if (publicOnly && user) return <Navigate to="/app" replace />;
  if (!publicOnly && !user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { LoadingState } from "@/components/shared/LoadingState";
import { getRoleHomePath, useAuth } from "@/features/auth";
import type { UserRole } from "@/features/auth";

type ProtectedRouteProps = {
  allowedRoles?: UserRole[];
};

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isLoading, role, session } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState />;
  }

  if (!session || !role) {
    return <Navigate replace state={{ from: location }} to="/login" />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate replace to={getRoleHomePath(role)} />;
  }

  return <Outlet />;
}

export function GuestRoute() {
  const { isLoading, role, session } = useAuth();

  if (isLoading) {
    return <LoadingState />;
  }

  if (session && role) {
    return <Navigate replace to={getRoleHomePath(role)} />;
  }

  return <Outlet />;
}

import { Navigate } from "react-router-dom";
import { LoadingState } from "@/components/shared/LoadingState";
import { getRoleHomePath, useAuth } from "@/features/auth";

export function AuthRedirectPage() {
  const { isLoading, role } = useAuth();

  if (isLoading || !role) {
    return <LoadingState />;
  }

  return <Navigate replace to={getRoleHomePath(role)} />;
}

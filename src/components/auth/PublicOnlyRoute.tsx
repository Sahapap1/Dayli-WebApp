import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import { AuthLoadingScreen } from "./AuthLoadingScreen";

export default function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <AuthLoadingScreen />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

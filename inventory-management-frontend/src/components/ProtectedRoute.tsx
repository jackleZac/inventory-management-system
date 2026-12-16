import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

import { selectIsAuthenticated, selectRole } from "../redux/auth/AuthSlice";
import type { Role } from "../redux/auth/AuthSlice";

function ProtectedRoute({ allow }: { allow?: Role[] }) {
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const role = useSelector(selectRole);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allow && (role === null || !allow.includes(role))) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
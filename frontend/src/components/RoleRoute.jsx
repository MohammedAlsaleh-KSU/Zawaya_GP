import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ROLES } from "../utils/roles";

function RoleRoute({ allow }) {
  const { user } = useAuth();

  if (!user?.role || !allow.includes(user.role)) {
    if (user?.role === ROLES.VENDOR) {
      return <Navigate to="/vendor" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export default RoleRoute;

import { Navigate, Outlet } from "react-router-dom";
import { useSelector } from "react-redux";

function ProtectedRoute({ role }) {
  const user = useSelector((state) => state.auth.user);
  const userRole = useSelector((state) => state.auth.role);

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (role && userRole !== role) {
    return <Navigate to={userRole === "admin" ? "/" : "/home"} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

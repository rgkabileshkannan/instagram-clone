import { Navigate, Outlet } from "react-router-dom";

function ProtectedRoute({ role }) {
  const user = localStorage.getItem("user");
  const userRole = localStorage.getItem("role");

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (role && userRole !== role) {
    return <Navigate to={userRole === "admin" ? "/" : "/home"} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;

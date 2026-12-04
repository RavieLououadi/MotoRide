
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/useAuth";
import { rolePaths } from "../routes/role-paths";

function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useAuth();

  // 1. Utilisateur non connecté
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // 2. Utilisateur connecté mais rôle insuffisant
  if (!allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to={rolePaths[user.role] || "/login"}
        replace
      />
    );
  }

  // 3. Accès autorisé
  return <Outlet />;
}

export default ProtectedRoute;

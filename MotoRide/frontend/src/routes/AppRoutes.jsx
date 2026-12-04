
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router";

import { useAuth } from "../context/useAuth";

import RideRequestPage from "../pages/RideRequestPage";
import RideHistory from "../pages/RideHistory";
import RideTrackingPage from "../pages/RideTrackingPage";
import ProfilePage from "../pages/ProfilePage";
import DriverProfilePage from "../pages/DriverProfilePage";
import DriverEvaluationsPage from "../pages/DriverEvaluationsPage";
import DriverHistoryPage from "../pages/DriverHistoryPage";
import DriverStatisticsPage from "../pages/DriverStatisticsPage";
import DriverMotosPage from "../pages/DriverMotosPage";

import ProtectedRoute, {
} from "../components/ProtectedRoute";
import { rolePaths } from "./role-paths";

import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import ClientDashboard from "../pages/ClientDashboard";
import DriverDashboard from "../pages/DriverDashboard";
import AdminDashboard from "../pages/AdminDashboard";

import AdminUsersPage from "../pages/AdminUsersPage";
import AdminDriversPage from "../pages/AdminDriversPage";
import AdminMotosPage from "../pages/AdminMotosPage";
import AppShell from "../components/AppShell";
import LandingPage from "../pages/LandingPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import VerifyEmailPage from "../pages/VerifyEmailPage";

function HomeRedirect({ showLanding = false }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return showLanding ? <LandingPage /> : <Navigate to="/login" replace />;
  }

  return (
    <Navigate
      to={rolePaths[user.role] || "/login"}
      replace
    />
  );
}

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect showLanding />} />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />

        {/* Routes CLIENT */}
        <Route element={<ProtectedRoute allowedRoles={["CLIENT"]} />}>
          <Route element={<AppShell role="CLIENT" />}>
            <Route path="/client" element={<ClientDashboard />} />
            <Route path="/client/profile" element={<ProfilePage />} />

            <Route path="/rides/new" element={<RideRequestPage />} />
            <Route path="/rides/history" element={<RideHistory />} />
            <Route path="/rides/:id" element={<RideTrackingPage />} />
          </Route>
        </Route>

        {/* Routes CONDUCTEUR */}
        <Route element={<ProtectedRoute allowedRoles={["CONDUCTEUR"]} />}>
          <Route element={<AppShell role="CONDUCTEUR" />}>
            <Route path="/driver" element={<DriverDashboard />} />
            <Route path="/driver/profile" element={<DriverProfilePage />} />

            <Route path="/driver/history" element={<DriverHistoryPage />} />

            <Route path="/driver/evaluations" element={<DriverEvaluationsPage />} />

            <Route path="/driver/statistics" element={<DriverStatisticsPage />} />

            <Route path="/driver/motos" element={<DriverMotosPage />} />
          </Route>
        </Route>

        {/* Routes ADMIN */}
        <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
          <Route element={<AppShell role="ADMIN" />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/drivers" element={<AdminDriversPage />} />
            <Route path="/admin/motos" element={<AdminMotosPage />} />
          </Route>
        </Route>

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;

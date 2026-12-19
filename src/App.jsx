import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeModeProvider } from "./context/ThemeModeContext";
import { LanguageProvider } from "./context/LanguageContext";
import { NotificationProvider } from "./context/NotificationContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import LoginPage from "./pages/auth/LoginPage";
import DashboardPage from "./pages/super/DashboardPage";
import CondosListPage from "./pages/super/CondosListPage";
import PromotionsPage from "./pages/super/PromotionsPage";
import RevenuePage from "./pages/super/RevenuePage";
import AuditLogPage from "./pages/super/AuditLogPage";
import ResidentsPage from "./pages/super/ResidentsPage";
import PaymentsPage from "./pages/super/PaymentsPage";
import EqubPage from "./pages/super/EqubPage";
import IddirPage from "./pages/super/IddirPage";
import AnnouncementsPage from "./pages/super/AnnouncementsPage";
import CommunityPage from "./pages/super/CommunityPage";
import ReportsPage from "./pages/super/ReportsPage";

export default function App() {
  return (
    <ThemeModeProvider>
      <AuthProvider>
        <LanguageProvider>
          <NotificationProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />

                <Route
                  path="/super/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/condos"
                  element={
                    <ProtectedRoute>
                      <CondosListPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/promotions"
                  element={
                    <ProtectedRoute>
                      <PromotionsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/revenue"
                  element={
                    <ProtectedRoute>
                      <RevenuePage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/audit-log"
                  element={
                    <ProtectedRoute>
                      <AuditLogPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/residents"
                  element={
                    <ProtectedRoute>
                      <ResidentsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/payments"
                  element={
                    <ProtectedRoute>
                      <PaymentsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/equb"
                  element={
                    <ProtectedRoute>
                      <EqubPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/iddir"
                  element={
                    <ProtectedRoute>
                      <IddirPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/announcements"
                  element={
                    <ProtectedRoute>
                      <AnnouncementsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/community"
                  element={
                    <ProtectedRoute>
                      <CommunityPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/super/reports"
                  element={
                    <ProtectedRoute>
                      <ReportsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </BrowserRouter>
          </NotificationProvider>
        </LanguageProvider>
      </AuthProvider>
    </ThemeModeProvider>
  );
}
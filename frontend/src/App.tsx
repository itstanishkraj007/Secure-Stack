import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import AppLayout from './components/layout/AppLayout';
import { AccessibilityProvider } from './context/AccessibilityContext';
import { AuthProvider, ROLE_HOME_ROUTES, useAuth } from './context/AuthContext';
import { PortalDataProvider } from './context/PortalDataContext';
import AuditLedger from './pages/audit/AuditLedger';
import ClearanceHub from './pages/clearance/ClearanceHub';
import ExecutiveDashboard from './pages/executive/ExecutiveDashboard';
import InstitutionDashboard from './pages/institution/InstitutionDashboard';
import SubmitFDR from './pages/institution/SubmitFDR';
import LifecycleDashboard from './pages/lifecycle/LifecycleDashboard';
import AccessibilityPage from './pages/public/AccessibilityPage';
import FeaturesPage from './pages/public/FeaturesPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import NotFoundPage from './pages/public/NotFoundPage';
import CaseDetail from './pages/scrutiny/CaseDetail';
import ScrutinyQueue from './pages/scrutiny/ScrutinyQueue';
import type { UserRole } from './types';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      refetchOnWindowFocus: false,
    },
  },
});

function DashboardWrapper({ children }: { children: ReactNode }) {
  const { user, role, isAuthenticated, loginAs } = useAuth();
  const navigate = useNavigate();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const handleRoleChange = (nextRole: UserRole) => {
    loginAs(nextRole);
    navigate(ROLE_HOME_ROUTES[nextRole] || '/institution/dashboard');
  };

  return (
    <AppLayout user={user} activeRole={role} onRoleChange={handleRoleChange}>
      {children}
    </AppLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AccessibilityProvider>
          <AuthProvider>
            <PortalDataProvider>
              <BrowserRouter>
                <Routes>
                  {/* Public Website Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/features" element={<FeaturesPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/accessibility" element={<AccessibilityPage />} />

                  {/* Authenticated Role Desk Routes */}
                  <Route
                    path="/institution/dashboard"
                    element={
                      <DashboardWrapper>
                        <InstitutionDashboard />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/institution/submit"
                    element={
                      <DashboardWrapper>
                        <SubmitFDR />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/scrutiny/queue"
                    element={
                      <DashboardWrapper>
                        <ScrutinyQueue />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/scrutiny/cases/:id"
                    element={
                      <DashboardWrapper>
                        <CaseDetail />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/lifecycle"
                    element={
                      <DashboardWrapper>
                        <LifecycleDashboard />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/clearance"
                    element={
                      <DashboardWrapper>
                        <ClearanceHub />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/executive"
                    element={
                      <DashboardWrapper>
                        <ExecutiveDashboard />
                      </DashboardWrapper>
                    }
                  />
                  <Route
                    path="/audit"
                    element={
                      <DashboardWrapper>
                        <AuditLedger />
                      </DashboardWrapper>
                    }
                  />

                  {/* Legacy /portal/* Route Aliases */}
                  <Route
                    path="/portal/institution/dashboard"
                    element={<Navigate to="/institution/dashboard" replace />}
                  />
                  <Route
                    path="/portal/institution/submit"
                    element={<Navigate to="/institution/submit" replace />}
                  />
                  <Route path="/portal/scrutiny/queue" element={<Navigate to="/scrutiny/queue" replace />} />
                  <Route
                    path="/portal/scrutiny/cases/:id"
                    element={<Navigate to="/scrutiny/cases/SCR-2024-089" replace />}
                  />
                  <Route path="/portal/lifecycle" element={<Navigate to="/lifecycle" replace />} />
                  <Route path="/portal/clearance" element={<Navigate to="/clearance" replace />} />
                  <Route path="/portal/executive" element={<Navigate to="/executive" replace />} />
                  <Route path="/portal/audit" element={<Navigate to="/audit" replace />} />

                  {/* Explicit 404 Page */}
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </BrowserRouter>
            </PortalDataProvider>
          </AuthProvider>
        </AccessibilityProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

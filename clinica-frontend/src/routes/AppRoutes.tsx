import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { SettingsModal } from '../components/common/SettingsModal';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES } from './routes';
import { useSettingsStore } from '../store/useSettingsStore';
import { useAuthStore } from '../features/auth/store/authStore';

import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../features/auth/pages/LoginPage';
import { ForgotPasswordPage } from '../features/auth/pages/ForgotPasswordPage';
import { DashboardPage } from '../features/dashboard/pages/DashboardPage';
import { UsersPage } from '../features/users/pages/UsersPage';
import { DashboardSubPage } from '../features/dashboard/pages/DashboardSubPage';
import { DoctorsPage } from '../features/doctors/pages/DoctorsPage';
import { PatientsPage } from '../features/patients/pages/PatientsPage';
import { OdontogramPage } from '../features/odontogram/pages/OdontogramPage';
import { SucursalesPage } from '../features/sucursales/pages/SucursalesPage';
import { CitasPage } from '../features/citas/pages/CitasPage';
import { ServiciosPage } from '../features/services/pages/ServiciosPage';
import { PiezasDentalesPage } from '../features/dientes/pages/PiezasDentalesPage';
import { BoletasPage } from '../features/boletas/pages/BoletasPage';
import { ReportesPage } from '../features/reportes/pages/ReportesPage';
import { ExpedientesPage } from '../features/expedientes/pages/ExpedientesPage';
import { ConsejosPage } from '../features/consejos/pages/ConsejosPage';
import { LandingConfigPage } from '../features/landing-config/pages/LandingConfigPage';
import { LandingFaqsPage } from '../features/landing-faqs/pages/LandingFaqsPage';
import { LandingDestacadosPage } from '../features/landing-destacados/pages/LandingDestacadosPage';
import { ProformasPage } from '../features/proformas/pages/ProformasPage';
import { BackupsPage } from '../features/backups/pages/BackupsPage';
import { SupportPage } from '../features/support/pages/SupportPage';

interface RouteErrorBoundaryState {
  hasError: boolean;
}

class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  RouteErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): RouteErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('[Render Error]', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] w-full p-6 text-center">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 mb-3">
            No se pudo cargar este módulo.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-sm bg-[#0077D4] hover:bg-[#0840A8] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export const AppRoutes: React.FC = () => {
  const theme = useSettingsStore((state) => state.theme);
  const validateSession = useAuthStore((state) => state.validateSession);

  useEffect(() => {
    void validateSession();
  }, [validateSession]);

  const toasterTheme = theme === 'system'
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : theme;

  return (
    <BrowserRouter>
      <Toaster position="top-right" richColors theme={toasterTheme} />
      <SettingsModal />
      <RouteErrorBoundary>
        <Routes>
          {/* PUBLIC ROUTES (ONLY Landing Page, Login & Forgot Password) */}
          <Route path={ROUTES.HOME} element={<LandingPage />} />
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />

          {/* PROTECTED PRIVATE DASHBOARD ROUTES */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
              <Route path="/dashboard/appointments" element={<CitasPage />} />
              <Route path="/dashboard/patients" element={<PatientsPage />} />
              <Route path="/dashboard/records" element={<ExpedientesPage />} />
              <Route path="/dashboard/treatments" element={<ServiciosPage />} />
              <Route path="/dashboard/servicios" element={<ServiciosPage />} />
              <Route path="/dashboard/branches" element={<SucursalesPage />} />
              <Route path="/dashboard/billing" element={<BoletasPage />} />
              <Route path="/dashboard/boletas" element={<BoletasPage />} />
              <Route path="/dashboard/proformas" element={<ProformasPage />} />
              <Route path="/dashboard/presupuestos" element={<ProformasPage />} />
              <Route path="/dashboard/users" element={<UsersPage />} />

              {/* Rutas exclusivas para Doctores */}
              <Route element={<ProtectedRoute allowedRoles={['Doctor']} />}>
                <Route path="/dashboard/odontogram" element={<OdontogramPage />} />
              </Route>

              {/* Rutas exclusivas para Administradores */}
              <Route element={<ProtectedRoute allowedRoles={['Administrador']} />}>
                <Route path="/dashboard/piezas-dentales" element={<PiezasDentalesPage />} />
                <Route path="/dashboard/landing/ajustes" element={<LandingConfigPage />} />
                <Route path="/dashboard/landing/articulos" element={<ConsejosPage />} />
                <Route path="/dashboard/landing/faqs" element={<LandingFaqsPage />} />
                <Route path="/dashboard/landing/destacados" element={<LandingDestacadosPage />} />
                <Route path="/dashboard/consejos" element={<ConsejosPage />} />
                <Route path="/dashboard/doctors" element={<DoctorsPage />} />
                <Route path="/dashboard/analytics" element={<ReportesPage />} />
                <Route path="/dashboard/reportes" element={<ReportesPage />} />
                <Route path="/dashboard/backups" element={<BackupsPage />} />
              </Route>
              <Route
                path="/dashboard/settings"
                element={
                  <DashboardSubPage
                    title="Configuración de Sistema"
                    description="Ajustes de clínica, permisos de usuarios, notificaciones y backups."
                    category="Sistema"
                  />
                }
              />
              <Route path="/dashboard/support" element={<SupportPage />} />
            </Route>
          </Route>

          {/* FALLBACK REDIRECT FOR UNMATCHED ROUTES */}
          <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
        </Routes>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
};


import React from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { AppShell } from './components/AppShell';
import { LandingPageScreen } from './screens/LandingPageScreen';
import { LoginPortalScreen } from './screens/LoginPortalScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { ImporterPortalScreen } from './screens/ImporterPortalScreen';
import { DauWizardScreen } from './screens/DauWizardScreen';
import { DeclarationsScreen } from './screens/DeclarationsScreen';
import { TaxSimulatorScreen } from './screens/TaxSimulatorScreen';
import { BescScreen } from './screens/BescScreen';
import { TrackingScreen } from './screens/TrackingScreen';
import { ManifestsScreen } from './screens/ManifestsScreen';
import { PaymentsScreen } from './screens/PaymentsScreen';
import { TreasuryBankScreen } from './screens/TreasuryBankScreen';
import { InspectionScreen } from './screens/InspectionScreen';
import { RiskPcaScreen } from './screens/RiskPcaScreen';
import { OverridesScreen } from './screens/OverridesScreen';
import { PgaGuceScreen } from './screens/PgaGuceScreen';
import { ExemptionsTransitScreen } from './screens/ExemptionsTransitScreen';
import { BorderEdgeScreen } from './screens/BorderEdgeScreen';
import { RegistryMandatesScreen } from './screens/RegistryMandatesScreen';
import { ControlTowerScreen } from './screens/ControlTowerScreen';
import { TariffAuditScreen } from './screens/TariffAuditScreen';
import { SecurityAuditScreen } from './screens/SecurityAuditScreen';
import { SystemAdminScreen } from './screens/SystemAdminScreen';
import { DocumentsScreen } from './screens/DocumentsScreen';

const AuthenticatedRouter: React.FC = () => {
  const { screen, activeRoleConfig } = useApp();

  const allowed = activeRoleConfig?.allowedScreens;
  const effectiveScreen =
    allowed && allowed.length > 0 && !allowed.includes(screen)
      ? activeRoleConfig.defaultScreen || allowed[0]
      : screen;

  switch (effectiveScreen) {
    case 'importer_portal':
      return <ImporterPortalScreen />;
    case 'dashboard':
      return <DashboardScreen />;
    case 'dau_wizard':
      return <DauWizardScreen />;
    case 'declarations':
      return <DeclarationsScreen />;
    case 'tax_simulator':
      return <TaxSimulatorScreen />;
    case 'besc':
      return <BescScreen />;
    case 'tracking':
      return <TrackingScreen />;
    case 'manifests':
      return <ManifestsScreen />;
    case 'payments':
      return <PaymentsScreen />;
    case 'treasury_bank':
      return <TreasuryBankScreen />;
    case 'inspection':
      return <InspectionScreen />;
    case 'risk_pca':
      return <RiskPcaScreen />;
    case 'overrides':
      return <OverridesScreen />;
    case 'pga_guce':
      return <PgaGuceScreen />;
    case 'exemptions_transit':
      return <ExemptionsTransitScreen />;
    case 'border_edge':
      return <BorderEdgeScreen />;
    case 'registry_mandates':
      return <RegistryMandatesScreen />;
    case 'control_tower':
      return <ControlTowerScreen />;
    case 'tariff_audit':
      return <TariffAuditScreen />;
    case 'security_audit':
      return <SecurityAuditScreen />;
    case 'system_admin':
      return <SystemAdminScreen />;
    case 'documents':
      return <DocumentsScreen />;
    default:
      return <DashboardScreen />;
  }
};

const RootRouter: React.FC = () => {
  const { authView } = useApp();

  if (authView === 'landing') return <LandingPageScreen />;
  if (authView === 'login') return <LoginPortalScreen />;

  return (
    <AppShell>
      <AuthenticatedRouter />
    </AppShell>
  );
};

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(err: Error) {
    return { hasError: true, message: err?.message ?? 'Unexpected error' };
  }
  componentDidCatch(err: Error) {
    console.error('eDouanes RCA UI Error:', err);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F2F5F8] p-6">
          <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-6 space-y-3 text-center">
            <div className="text-sm font-bold text-sovereign-900">Une erreur d’affichage est survenue</div>
            <p className="text-xs text-slate-500 font-mono break-words">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
            >
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => (
  <AppErrorBoundary>
    <AppProvider>
      <RootRouter />
    </AppProvider>
  </AppErrorBoundary>
);

export default App;

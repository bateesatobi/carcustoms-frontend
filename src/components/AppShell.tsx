import React, { useState } from 'react';
import {
  BookOpenCheck,
  Briefcase,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  Receipt,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Truck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { I18N, ROLE_LABELS_SG, tr } from '../i18n';
import { ROLE_DEFINITIONS } from '../config/rbac';
import { Language, ScreenId } from '../types';
import { CommandPalette } from './CommandPalette';
import { TranslatedRegion } from './TranslatedRegion';
import { CarFlag } from './CarFlag';

/** Mini Sovereign Star & Shield Emblem matching the national portal crest (Avocado Green & Gold) */
const MiniSovereignCrest: React.FC = () => (
  <svg viewBox="0 0 40 40" className="w-8 h-8 shrink-0" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path
      d="M20 2.5L34 8V19.2C34 28.1 28.1 34.8 20 37.5C11.9 34.8 6 28.1 6 19.2V8L20 2.5Z"
      fill="#122614"
      stroke="#C89B3C"
      strokeWidth="1.6"
    />
    <path
      d="M20 11L21.9 16.3L27.5 16.5L23.1 19.9L24.7 25.3L20 22.1L15.3 25.3L16.9 19.9L12.5 16.5L18.1 16.3L20 11Z"
      fill="#DFB654"
    />
  </svg>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    lang,
    setLang,
    currentUser,
    role,
    activeRoleConfig,
    logout,
    screen,
    setScreen,
    edgeOfflineMode,
    setEdgeOfflineMode,
    setCommandOpen,
    assessments,
    overrides,
    declarations,
    tracking,
    pcaCases,
    documents,
    goBackendOnline,
    toasts,
    dismissToast,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const t = I18N[lang];
  const fallbackDef = ROLE_DEFINITIONS[role];
  const allowedScreens: ScreenId[] =
    activeRoleConfig?.allowedScreens ?? fallbackDef?.allowedScreens ?? ['dashboard'];
  const defaultScreen: ScreenId =
    activeRoleConfig?.defaultScreen ?? fallbackDef?.defaultScreen ?? allowedScreens[0] ?? 'dashboard';

  const currentRoleLabel =
    lang === 'en'
      ? activeRoleConfig?.labelEn ?? fallbackDef?.labelEn ?? role
      : lang === 'sg'
      ? activeRoleConfig?.labelSg ?? ROLE_LABELS_SG[role as keyof typeof ROLE_LABELS_SG] ?? activeRoleConfig?.labelFr ?? role
      : activeRoleConfig?.labelFr ?? fallbackDef?.labelFr ?? role;

  const displayName = currentUser?.fullName ?? fallbackDef?.userDisplay ?? 'Utilisateur';
  const displayOrg = currentUser?.organization ?? fallbackDef?.orgDisplay ?? '';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const pendingNups = assessments.filter((a) => a.status === 'PENDING').length;
  const pendingOverrides = overrides.filter((o) => o.status === 'PENDING').length;
  const pendingPgas = declarations.reduce(
    (sum, d) => sum + d.pgaHolds.filter((p) => p.status === 'PENDING').length,
    0
  );
  const activeInspections = declarations.filter((d) => d.status === 'UNDER_INSPECTION').length;
  const trackAlerts = tracking.filter((tr) => tr.eSealStatus === 'TAMPER_ALERT' || tr.slaStatus === 'OVERDUE_ALERT').length;
  const openPca = pcaCases.filter((p) => p.status === 'OPEN').length;

  const allNavGroups: {
    title: string;
    items: { id: ScreenId; label: string; icon: React.ReactNode; badge?: number }[];
  }[] = [
    {
      title: t.groupTrade,
      items: [
        { id: 'importer_portal', label: t.navImporterPortal, icon: <Briefcase className="w-4 h-4" /> },
        { id: 'dashboard', label: t.navDashboard, icon: <LayoutDashboard className="w-4 h-4" /> },
        { id: 'dau_wizard', label: t.navDauWizard, icon: <FilePlus2 className="w-4 h-4" /> },
        { id: 'declarations', label: t.navDeclarations, icon: <FileSpreadsheet className="w-4 h-4" />, badge: declarations.length },
        { id: 'tax_simulator', label: t.navTaxSimulator, icon: <Calculator className="w-4 h-4" /> },
        { id: 'payments', label: t.navPayments, icon: <Receipt className="w-4 h-4" />, badge: pendingNups || undefined },
        { id: 'treasury_bank', label: t.navTreasuryBank, icon: <Landmark className="w-4 h-4" /> },
      ],
    },
    {
      title: t.groupPreArrival,
      items: [
        { id: 'tracking', label: t.navTracking, icon: <MapPin className="w-4 h-4" />, badge: trackAlerts || undefined },
        { id: 'besc', label: t.navBesc, icon: <PackageCheck className="w-4 h-4" /> },
        { id: 'manifests', label: t.navManifests, icon: <Truck className="w-4 h-4" /> },
        { id: 'exemptions_transit', label: t.navExemptions, icon: <ShieldCheck className="w-4 h-4" /> },
        { id: 'documents', label: t.navDocuments, icon: <FolderOpen className="w-4 h-4" />, badge: documents.length || undefined },
      ],
    },
    {
      title: t.groupEnforcement,
      items: [
        { id: 'inspection', label: t.navInspection, icon: <FileCheck2 className="w-4 h-4" />, badge: activeInspections || undefined },
        { id: 'risk_pca', label: t.navRiskPca, icon: <Sliders className="w-4 h-4" />, badge: openPca || undefined },
        { id: 'overrides', label: t.navOverrides, icon: <ShieldAlert className="w-4 h-4" />, badge: pendingOverrides || undefined },
        { id: 'pga_guce', label: t.navPga, icon: <Building2 className="w-4 h-4" />, badge: pendingPgas || undefined },
      ],
    },
    {
      title: t.groupOperations,
      items: [
        { id: 'border_edge', label: t.navEdge, icon: <QrCode className="w-4 h-4" /> },
        { id: 'registry_mandates', label: t.navRegistry, icon: <Users className="w-4 h-4" /> },
        { id: 'control_tower', label: t.navControlTower, icon: <Compass className="w-4 h-4" /> },
        { id: 'tariff_audit', label: t.navTariffAudit, icon: <BookOpenCheck className="w-4 h-4" /> },
        { id: 'security_audit', label: t.navSecurityAudit, icon: <History className="w-4 h-4" /> },
        { id: 'system_admin', label: t.navSystemAdmin, icon: <Server className="w-4 h-4" /> },
      ],
    },
  ];

  // Strict dynamic RBAC navigation bar driven by activeRoleConfig.allowedScreens
  const visibleNavGroups = allNavGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => allowedScreens.includes(item.id)),
    }))
    .filter((group) => group.items.length > 0);

  const canLaunchDau = allowedScreens.includes('dau_wizard');

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col bg-canvas text-[#102030]">
      <div className="h-[3px] w-full car-ribbon shrink-0" />

      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* Mobile Backdrop Drawer Overlay (< lg) */}
        {mobileMenuOpen && (
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-40 bg-sovereign-950/60 backdrop-blur-xs lg:hidden"
          />
        )}

        {/* Sovereign Institutional Left Navigation Rail (Avocado Green & Gold) */}
        <aside
          className={`${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          } fixed lg:static inset-y-0 left-0 z-50 ${
            collapsed ? 'w-[272px] lg:w-[72px]' : 'w-[272px]'
          } h-full bg-gradient-to-b from-[#0E1E10] via-[#1B3B1E] to-[#234926] text-emerald-50 flex flex-col shrink-0 transition-all duration-200 border-r border-white/[0.08] shadow-xl shadow-sovereign-950/25 select-none`}
        >
          {/* Institutional Brand Crest Header */}
          <div className={`h-16 shrink-0 ${collapsed ? 'px-4 lg:px-2 justify-between lg:justify-center' : 'px-4 justify-between'} flex items-center border-b border-white/[0.08]`}>
            <button
              onClick={() => {
                setScreen(defaultScreen);
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left group"
              title={t.appName}
            >
              <MiniSovereignCrest />
              <div className={`min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <div className="flex items-center gap-1.5 font-condensed font-bold text-[16px] text-white tracking-wide leading-tight truncate">
                  <span>{t.appName}</span>
                  <CarFlag size="sm" className="w-5 h-3.5" />
                </div>
                <div className="text-[10.5px] text-emerald-200/75 truncate mt-0.5">
                  {tr(lang, 'Douanes Centrafricaines', 'Central African Customs', 'Duâne tî Bêafrika')}
                </div>
              </div>
            </button>
            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            {/* Desktop Collapse Button */}
            {!collapsed && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                aria-label="Collapse sidebar"
                className="hidden lg:inline-flex p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {collapsed && (
            <div className="hidden lg:flex justify-center py-2 border-b border-white/[0.06]">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label="Expand sidebar"
                className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Dynamic RBAC Navigation Modules */}
          <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
            {visibleNavGroups.map((group, gIdx) => (
              <div key={group.title} className={gIdx > 0 && collapsed ? 'lg:pt-3 lg:border-t lg:border-white/[0.07]' : ''}>
                <div className={`${collapsed ? 'lg:hidden' : ''} px-3 mb-2 text-[11px] font-medium tracking-wide text-slate-400/80`}>
                  {group.title}
                </div>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setScreen(item.id);
                          setMobileMenuOpen(false);
                        }}
                        title={collapsed ? item.label : undefined}
                        className={`relative w-full flex items-center ${
                          collapsed ? 'justify-between lg:justify-center gap-2.5 lg:gap-0 px-3 lg:px-0 py-2 lg:py-2.5' : 'justify-between gap-2.5 px-3 py-2'
                        } rounded-lg text-[13px] transition-all group ${
                          active
                            ? 'bg-white/[0.11] text-white font-semibold shadow-sm ring-1 ring-white/[0.10]'
                            : 'text-slate-300/90 hover:bg-white/[0.05] hover:text-white font-normal'
                        }`}
                      >
                        {/* Precision Gold Left Indicator on Active Module */}
                        {active && (
                          <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-gold-500" />
                        )}

                        <span className={`flex items-center ${collapsed ? 'gap-3 lg:gap-0 min-w-0' : 'gap-3 min-w-0'}`}>
                          <span
                            className={`transition-colors shrink-0 ${
                              active ? 'text-gold-400' : 'text-slate-400 group-hover:text-slate-200'
                            }`}
                          >
                            {item.icon}
                          </span>
                          <span className={`truncate ${collapsed ? 'lg:hidden' : ''}`}>{item.label}</span>
                        </span>

                        {item.badge !== undefined && (
                          <span
                            className={`${collapsed ? 'lg:hidden' : ''} px-1.5 py-0.5 rounded-full font-mono text-[10px] font-semibold leading-none ${
                              active
                                ? 'bg-gold-500/20 text-gold-300 ring-1 ring-gold-400/30'
                                : 'bg-white/[0.07] text-slate-300'
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>

          {/* Anchored Institutional Controls, Account & Status Footer */}
          <div className="shrink-0 border-t border-white/[0.08] bg-[#0D1C0F]/85">
            {collapsed && (
              <div className="hidden lg:flex py-3 flex-col items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEdgeOfflineMode(!edgeOfflineMode)}
                  title={edgeOfflineMode ? t.statusOffline : t.statusOnline}
                  className={`p-1.5 rounded-md border transition-colors ${
                    edgeOfflineMode
                      ? 'bg-[#3B2800] text-[#FFD54F] border-[#6B4A00]'
                      : 'bg-emerald-500/10 text-emerald-300 border-emerald-400/25 hover:bg-emerald-500/20'
                  }`}
                >
                  {edgeOfflineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setLang(lang === 'fr' ? 'en' : lang === 'en' ? 'sg' : 'fr')}
                  title={tr(lang, 'Changer de langue', 'Change language', 'Gbiâ yângâ')}
                  className="px-1.5 py-0.5 rounded bg-white/[0.08] hover:bg-white/[0.15] text-[10px] font-bold text-slate-200 transition-colors"
                >
                  {lang === 'sg' ? 'SG' : lang.toUpperCase()}
                </button>
                <div
                  title={`${displayName} — ${currentRoleLabel}`}
                  className="w-9 h-9 rounded-full bg-sovereign-800 border border-gold-500/45 text-gold-400 font-condensed font-bold text-xs flex items-center justify-center"
                >
                  {initials || 'RC'}
                </div>
                <button
                  onClick={logout}
                  title={t.logout}
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 hover:bg-white/[0.07] transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className={`${collapsed ? 'lg:hidden' : ''} p-3.5 space-y-3`}>
                {/* Online / Edge Status Tag + Language Settings */}
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setEdgeOfflineMode(!edgeOfflineMode)}
                    className={`w-full inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors ${
                      edgeOfflineMode
                        ? 'bg-[#3B2800] text-[#FFD54F] border-[#6B4A00]'
                        : 'bg-emerald-500/10 text-emerald-300 border-emerald-400/20 hover:bg-emerald-500/15'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      {edgeOfflineMode ? <WifiOff className="w-3.5 h-3.5 shrink-0" /> : <Wifi className="w-3.5 h-3.5 shrink-0" />}
                      <span className="truncate">{edgeOfflineMode ? t.statusOffline : t.statusOnline}</span>
                    </span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                        edgeOfflineMode ? 'bg-amber-400' : goBackendOnline ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                    />
                  </button>

                  <div className="grid grid-cols-3 rounded-lg border border-white/10 bg-white/[0.04] p-0.5 text-[11px] font-medium">
                    {(['fr', 'en', 'sg'] as Language[]).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setLang(code)}
                        className={`py-1 rounded-md transition-all text-center ${
                          lang === code
                            ? 'bg-white text-sovereign-950 font-bold shadow-sm'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {code === 'sg' ? 'Sängö' : code.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Authenticated Identity Card + Sign Out */}
                <div className="pt-2.5 border-t border-white/[0.08] space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-sovereign-800 border border-gold-500/45 text-gold-400 font-condensed font-bold text-xs flex items-center justify-center shrink-0 shadow-inner">
                      {initials || 'RC'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate leading-tight">{displayName}</div>
                      <div className="text-[11px] text-gold-400 font-medium truncate mt-0.5">{currentRoleLabel}</div>
                      {displayOrg && (
                        <TranslatedRegion lang={lang}>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">{displayOrg}</div>
                        </TranslatedRegion>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={logout}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-rose-500/20 border border-white/[0.08] hover:border-rose-400/30 text-[11.5px] font-medium text-slate-200 hover:text-white transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5 text-rose-400" />
                    <span>{t.logout}</span>
                  </button>
                </div>
              </div>
          </div>
        </aside>

        {/* Main Workspace Canvas (Independently Scrollable Full-Width Body) */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <header className="h-14 bg-white border-b border-[#D8E0E8] px-3.5 sm:px-5 flex items-center gap-2.5 sm:gap-3 shrink-0 z-20">
            {/* Mobile Drawer Trigger (< lg) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg border border-[#D8E0E8] bg-[#F4F7FA] hover:bg-[#EBF1F6] text-sovereign-900 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2.5 flex-1 min-w-0 w-full px-3 sm:px-3.5 py-2 rounded-lg bg-[#F4F7FA] hover:bg-[#EBF1F6] border border-[#D8E0E8] text-left transition-colors"
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="text-xs text-slate-500 truncate flex-1">{t.searchPlaceholder}</span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-[10px] text-slate-500">
                ⌘K
              </kbd>
            </button>

            {canLaunchDau && (
              <button
                type="button"
                onClick={() => setScreen('dau_wizard')}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-lg bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-medium shadow-sm transition-colors shrink-0"
              >
                <FilePlus2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.newDau}</span>
              </button>
            )}
          </header>

          {edgeOfflineMode && (
            <div className="bg-[#3B2800] text-[#FFD54F] px-4 sm:px-5 py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-[#6B4A00]">
              <div className="flex items-center gap-2 font-medium">
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>
                  <strong>{t.offlineBannerTitle}</strong> — {t.offlineBannerDesc}
                </span>
              </div>
              <button onClick={() => setScreen('border_edge')} className="underline font-semibold hover:text-white shrink-0">
                {t.openEdgeKiosk}
              </button>
            </div>
          )}

          <main className="flex-1 overflow-y-auto p-3.5 sm:p-5 lg:p-6">
            <div className="w-full animate-view" key={`${lang}-${role}-${screen}`}>
              <TranslatedRegion lang={lang}>{children}</TranslatedRegion>
            </div>
          </main>
        </div>
      </div>

      <CommandPalette />

      {/* Native Toast Stack */}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 space-y-2 sm:w-full sm:max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-lg p-3.5 shadow-panel border bg-white flex items-start gap-3 animate-view ${
              toast.tone === 'error' ? 'border-red-300' : toast.tone === 'warning' ? 'border-amber-300' : 'border-emerald-300'
            }`}
          >
            <div className={`mt-0.5 shrink-0 ${toast.tone === 'error' ? 'text-red-600' : toast.tone === 'warning' ? 'text-amber-600' : 'text-emerald-600'}`}>
              {toast.tone === 'error' || toast.tone === 'warning' ? <ShieldAlert className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-sovereign-900">{toast.title}</div>
              {toast.detail && <div className="text-[11px] text-slate-600 mt-0.5">{toast.detail}</div>}
            </div>
            <button onClick={() => dismissToast(toast.id)} className="text-slate-400 hover:text-slate-700">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

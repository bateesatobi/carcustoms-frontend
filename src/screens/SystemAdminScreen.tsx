import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  Copy,
  Cpu,
  Edit3,
  Eye,
  EyeOff,
  Globe2,
  KeyRound,
  Lock,
  Plus,
  Power,
  RefreshCw,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { I18N } from '../i18n';
import { RBACRoleConfig, ScreenId, SystemUserAccount } from '../types';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

const NAV_MODULE_GROUPS: { groupFr: string; items: { id: ScreenId; key: string }[] }[] = [
  {
    groupFr: 'Commerce & Fiscalité',
    items: [
      { id: 'importer_portal', key: 'navImporterPortal' },
      { id: 'dashboard', key: 'navDashboard' },
      { id: 'dau_wizard', key: 'navDauWizard' },
      { id: 'declarations', key: 'navDeclarations' },
      { id: 'tax_simulator', key: 'navTaxSimulator' },
      { id: 'payments', key: 'navPayments' },
      { id: 'treasury_bank', key: 'navTreasuryBank' },
    ],
  },
  {
    groupFr: 'Corridor, Suivi & Stockage',
    items: [
      { id: 'tracking', key: 'navTracking' },
      { id: 'besc', key: 'navBesc' },
      { id: 'manifests', key: 'navManifests' },
      { id: 'exemptions_transit', key: 'navExemptions' },
      { id: 'documents', key: 'navDocuments' },
    ],
  },
  {
    groupFr: 'DGDDI · Risque & GUCE',
    items: [
      { id: 'inspection', key: 'navInspection' },
      { id: 'risk_pca', key: 'navRiskPca' },
      { id: 'overrides', key: 'navOverrides' },
      { id: 'pga_guce', key: 'navPga' },
    ],
  },
  {
    groupFr: 'Frontières & Gouvernance',
    items: [
      { id: 'border_edge', key: 'navEdge' },
      { id: 'registry_mandates', key: 'navRegistry' },
      { id: 'control_tower', key: 'navControlTower' },
      { id: 'tariff_audit', key: 'navTariffAudit' },
      { id: 'security_audit', key: 'navSecurityAudit' },
      { id: 'system_admin', key: 'navSystemAdmin' },
    ],
  },
];

const ACTION_PERMISSIONS: { code: string; labelFr: string }[] = [
  { code: 'canCreateDau', labelFr: 'Créer / Déposer des DAU' },
  { code: 'canEditDau', labelFr: 'Modifier / Rectifier des DAU' },
  { code: 'canCreateBesc', labelFr: 'Émettre des certificats BESC' },
  { code: 'canManageManifests', labelFr: 'Gérer manifestes & entrepôts IM7' },
  { code: 'canPayNup', labelFr: 'Effectuer des règlements NUP' },
  { code: 'canReconcileTreasury', labelFr: 'Certifier rapprochements Trésor / BEAC' },
  { code: 'canInspect', labelFr: 'Effectuer visites physiques & redressements' },
  { code: 'canApproveLpco', labelFr: 'Approuver / Rejeter permis GUCE (LPCO)' },
  { code: 'canApprove4Eyes', labelFr: 'Valider dérogations 4-Yeux (Checker)' },
  { code: 'canManageRisk', labelFr: 'Gérer règles de risque & dossiers PCA' },
  { code: 'canScanBorder', labelFr: 'Scanner QR & sorties barrières frontières' },
  { code: 'canAcquitTransit', labelFr: 'Apurer transits T1 & scellés ECTS' },
  { code: 'canUploadDocuments', labelFr: 'Téléverser & gérer pièces justificatives' },
  { code: 'canDeleteRecords', labelFr: 'Supprimer / Annuler des dossiers' },
  { code: 'canManageUsers', labelFr: 'Créer & suspendre des comptes utilisateurs' },
  { code: 'canManageRoles', labelFr: 'Créer & modifier les rôles et permissions' },
];

export const SystemAdminScreen: React.FC = () => {
  const {
    lang,
    roles,
    edgeNodes,
    systemUsers,
    apiCerts,
    declarations,
    bescs,
    interopLogs,
    transitAcquittals,
    activeHsmKid,
    rotateHsmKey,
    pushCrlToEdge,
    toggleUserStatus,
    addSystemUser,
    updateSystemUser,
    resetUserPassword,
    deleteSystemUser,
    createRole,
    updateRole,
    deleteRole,
    syncDeclarationAsycuda,
    syncCamcisTransit,
    dispatchOriginAcquittal,
  } = useApp();

  const [selectedAsycudaDau, setSelectedAsycudaDau] = useState<string>('');
  const [selectedCamcisRef, setSelectedCamcisRef] = useState<string>('');
  const [previewXml, setPreviewXml] = useState<string>('');

  const t = I18N[lang];
  const [tab, setTab] = useState<'ROLES' | 'IAM' | 'EDGE' | 'HSM' | 'API'>('ROLES');
  const [extConnectors, setExtConnectors] = useState<
    {
      id: string;
      name: string;
      category: string;
      mode: 'LIVE' | 'ADAPTER_READY' | 'SOVEREIGN_MOU_REQUIRED';
      endpoint: string;
      envKey?: string;
      detail: string;
      lastSynced?: string;
    }[]
  >([]);

  // Role modal state (create or edit)
  const [roleModalMode, setRoleModalMode] = useState<'CLOSED' | 'CREATE' | 'EDIT'>('CLOSED');
  const [roleBusy, setRoleBusy] = useState(false);
  const [rCode, setRCode] = useState('');
  const [rLabelFr, setRLabelFr] = useState('');
  const [rLabelEn, setRLabelEn] = useState('');
  const [rLabelSg, setRLabelSg] = useState('');
  const [rDesc, setRDesc] = useState('');
  const [rTrack, setRTrack] = useState<'EXTERNAL' | 'SOVEREIGN' | 'TREASURY'>('SOVEREIGN');
  const [rScreens, setRScreens] = useState<ScreenId[]>(['dashboard', 'declarations', 'documents']);
  const [rDefaultScreen, setRDefaultScreen] = useState<ScreenId>('dashboard');
  const [rPerms, setRPerms] = useState<Record<string, boolean>>({});

  // User edit modal state
  const [editingUser, setEditingUser] = useState<SystemUserAccount | null>(null);
  const [euFullName, setEuFullName] = useState('');
  const [euRole, setEuRole] = useState('');
  const [euOrg, setEuOrg] = useState('');

  // Password reset modal state
  const [pwdUser, setPwdUser] = useState<SystemUserAccount | null>(null);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);

  const [newUser, setNewUser] = useState({
    username: '',
    fullName: '',
    password: '',
    role: 'CUSTOMS_OFFICER',
    organization: 'DGDDI · CFBG Bangui M’Poko',
    authMethod: 'FIDO2 + Géofence' as SystemUserAccount['authMethod'],
  });

  const screenLabel = (id: ScreenId): string => {
    for (const grp of NAV_MODULE_GROUPS) {
      const found = grp.items.find((i) => i.id === id);
      if (found) return t[found.key] ?? id;
    }
    return id;
  };

  const roleTitle = (r: RBACRoleConfig) =>
    lang === 'en' ? r.labelEn : lang === 'sg' ? r.labelSg : r.labelFr;

  const openCreateRole = (template?: RBACRoleConfig) => {
    setRoleModalMode('CREATE');
    if (template) {
      setRCode(`${template.roleCode}_CUSTOM`);
      setRLabelFr(`${template.labelFr} (Personnalisé)`);
      setRLabelEn(`${template.labelEn} (Custom)`);
      setRLabelSg(template.labelSg);
      setRDesc(template.description);
      setRTrack(template.track);
      setRScreens([...template.allowedScreens]);
      setRDefaultScreen(template.defaultScreen);
      setRPerms({ ...template.permissions });
    } else {
      setRCode('');
      setRLabelFr('');
      setRLabelEn('');
      setRLabelSg('');
      setRDesc('');
      setRTrack('SOVEREIGN');
      setRScreens(['dashboard', 'declarations', 'tracking', 'documents']);
      setRDefaultScreen('dashboard');
      setRPerms({ canUploadDocuments: true });
    }
  };

  const openEditRole = (r: RBACRoleConfig) => {
    setRoleModalMode('EDIT');
    setRCode(r.roleCode);
    setRLabelFr(r.labelFr);
    setRLabelEn(r.labelEn);
    setRLabelSg(r.labelSg);
    setRDesc(r.description);
    setRTrack(r.track);
    setRScreens([...r.allowedScreens]);
    setRDefaultScreen(r.defaultScreen);
    setRPerms({ ...r.permissions });
  };

  const toggleScreenSelection = (id: ScreenId) => {
    setRScreens((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        if (rCode === 'SYSTEM_ADMIN' && id === 'system_admin') return prev;
        const next = prev.filter((x) => x !== id);
        if (rDefaultScreen === id && next.length > 0) setRDefaultScreen(next[0]);
        return next;
      }
      const next = [...prev, id];
      if (prev.length === 0) setRDefaultScreen(id);
      return next;
    });
  };

  const toggleGroupScreens = (ids: ScreenId[]) => {
    const allSelected = ids.every((id) => rScreens.includes(id));
    if (allSelected) {
      setRScreens((prev) => {
        const next = prev.filter((id) => !ids.includes(id) || (rCode === 'SYSTEM_ADMIN' && id === 'system_admin'));
        if (next.length > 0 && !next.includes(rDefaultScreen)) setRDefaultScreen(next[0]);
        return next;
      });
    } else {
      setRScreens((prev) => Array.from(new Set([...prev, ...ids])));
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rScreens.length === 0) return;
    setRoleBusy(true);
    const effectiveDefault = rScreens.includes(rDefaultScreen) ? rDefaultScreen : rScreens[0];
    let ok = false;
    if (roleModalMode === 'CREATE') {
      ok = await createRole({
        roleCode: rCode.toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
        labelFr: rLabelFr.trim(),
        labelEn: rLabelEn.trim() || rLabelFr.trim(),
        labelSg: rLabelSg.trim() || rLabelFr.trim(),
        description: rDesc.trim(),
        track: rTrack,
        defaultScreen: effectiveDefault,
        allowedScreens: rScreens,
        permissions: rPerms,
      });
    } else if (roleModalMode === 'EDIT') {
      ok = await updateRole(rCode, {
        labelFr: rLabelFr.trim(),
        labelEn: rLabelEn.trim() || rLabelFr.trim(),
        labelSg: rLabelSg.trim() || rLabelFr.trim(),
        description: rDesc.trim(),
        track: rTrack,
        defaultScreen: effectiveDefault,
        allowedScreens: rScreens,
        permissions: rPerms,
      });
    }
    setRoleBusy(false);
    if (ok) setRoleModalMode('CLOSED');
  };

  const rolesTable = useTableState(roles, {
    initialPageSize: 10,
    searchFn: (r, q) =>
      r.roleCode.toLowerCase().includes(q) ||
      r.labelFr.toLowerCase().includes(q) ||
      r.labelEn.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q),
    filterFn: (r, f) => {
      if (f === 'CUSTOM') return !r.isSystem;
      if (f === 'SYSTEM') return r.isSystem;
      return r.track === f;
    },
  });

  const edgeTable = useTableState(edgeNodes, {
    initialPageSize: 10,
    searchFn: (n, q) =>
      n.officeCode.toLowerCase().includes(q) ||
      n.stationName.toLowerCase().includes(q) ||
      n.wanLink.toLowerCase().includes(q) ||
      n.crlVersion.toLowerCase().includes(q),
    filterFn: (n, f) => n.status === f,
  });

  const userTable = useTableState(systemUsers, {
    initialPageSize: 10,
    searchFn: (u, q) =>
      u.fullName.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      u.organization.toLowerCase().includes(q),
    filterFn: (u, f) => {
      if (f === 'ACTIVE' || f === 'SUSPENDED') return u.status === f;
      return u.role === f;
    },
  });

  const certTable = useTableState(apiCerts, {
    initialPageSize: 10,
    searchFn: (c, q) =>
      c.partnerName.toLowerCase().includes(q) ||
      c.protocol.toLowerCase().includes(q) ||
      c.certSerial.toLowerCase().includes(q),
    filterFn: (c, f) => c.status === f,
  });

  const loadConnectors = async () => {
    const res = await goApi.integrationsStatus();
    if (res.ok && res.data) setExtConnectors(res.data.connectors);
  };

  useEffect(() => {
    if (tab === 'API') void loadConnectors();
  }, [tab]);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.username.trim() || !newUser.fullName.trim()) return;
    await addSystemUser({
      username: newUser.username.trim(),
      fullName: newUser.fullName.trim(),
      role: newUser.role,
      organization: newUser.organization.trim(),
      authMethod: newUser.authMethod,
      status: 'ACTIVE',
      ...(newUser.password.trim() ? { password: newUser.password.trim() } : {}),
    });
    setNewUser((u) => ({ ...u, username: '', fullName: '', password: '' }));
  };

  const handleSaveUserEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    const ok = await updateSystemUser(editingUser.id, {
      fullName: euFullName,
      role: euRole,
      organization: euOrg,
    });
    if (ok) setEditingUser(null);
  };

  const generateStrongPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#%!';
    let out = 'Rca@';
    for (let i = 0; i < 8; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
    setNewPwd(out);
    setConfirmPwd(out);
    setShowPwd(true);
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwdUser || newPwd.length < 8 || newPwd !== confirmPwd) return;
    setPwdBusy(true);
    const ok = await resetUserPassword(pwdUser.id, newPwd);
    setPwdBusy(false);
    if (ok) {
      setPwdUser(null);
      setNewPwd('');
      setConfirmPwd('');
      setShowPwd(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Administration de la Plateforme (Rôles · Comptes · Postes Frontières · Sécurité)
          </h1>
          <p className="text-xs text-slate-500">
            Séparation des tâches : création de rôles personnalisés, contrôle des modules de navigation, gestion des comptes et supervision des postes frontières
          </p>
        </div>
        {tab === 'ROLES' && (
          <button
            onClick={() => openCreateRole()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Créer un Nouveau Rôle
          </button>
        )}
      </div>

      {/* Separation of Duties Guardrail Banner */}
      <div className="rounded-lg bg-sovereign-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 border border-sovereign-800 text-xs">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-5 h-5 text-gold-500 shrink-0" />
          <span>
            <strong>SÉPARATION DES TÂCHES ENFORCÉE :</strong> Le profil Administrateur Système ne peut{' '}
            <strong>ni modifier une DAU, ni éditer un tarif CEMAC, ni altérer le grand-livre fiscal</strong>{' '}
            (journal d’audit immuable et signature certifiée).
          </span>
        </div>
        <span className="font-mono text-[10px] text-emerald-400 font-bold">ISO 27001 · WCO SAFE</span>
      </div>

      {/* Admin Sub-Tabs */}
      <div className="inline-flex flex-wrap gap-1 rounded-md bg-white border border-[#CFD9E3] p-1 text-xs font-semibold">
        {[
          { id: 'ROLES', label: `Rôles & Permissions (${roles.length})`, icon: <Shield className="w-3.5 h-3.5" /> },
          { id: 'IAM', label: `Utilisateurs & Comptes (${systemUsers.length})`, icon: <Users className="w-3.5 h-3.5" /> },
          { id: 'EDGE', label: `Postes Frontières (${edgeNodes.length})`, icon: <Server className="w-3.5 h-3.5" /> },
          { id: 'HSM', label: 'Clés & Certificats PKI', icon: <KeyRound className="w-3.5 h-3.5" /> },
          { id: 'API', label: `Passerelles Partenaires (${apiCerts.length})`, icon: <Cpu className="w-3.5 h-3.5" /> },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`px-3 py-1.5 rounded inline-flex items-center gap-1.5 ${
              tab === item.id ? 'bg-sovereign-900 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {item.icon} {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: DYNAMIC ROLES & NAVIGATION BAR PERMISSIONS */}
      {tab === 'ROLES' && (
        <div className="bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-sovereign-900">
                Matrice des Rôles, Barre de Navigation &amp; Habilitations
              </h2>
              <p className="text-[11px] text-slate-500">
                Définissez exactement quels modules apparaissent dans la barre de navigation latérale et quelles actions sont autorisées pour chaque profil.
              </p>
            </div>
          </div>

          <TableToolbar
            search={rolesTable.search}
            onSearchChange={rolesTable.setSearch}
            placeholder="Rechercher code rôle, libellé, description…"
            filter={rolesTable.filter}
            onFilterChange={rolesTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Tous les rôles' },
              { value: 'SOVEREIGN', label: 'Administration / DGDDI' },
              { value: 'EXTERNAL', label: 'Opérateurs / Commerce' },
              { value: 'TREASURY', label: 'Trésor / Banques' },
              { value: 'CUSTOM', label: 'Rôles personnalisés' },
            ]}
            totalCount={rolesTable.totalItems}
          />

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase text-slate-500">
                  <th className="py-2.5 px-4">Rôle &amp; Code</th>
                  <th className="py-2.5 px-4">Type</th>
                  <th className="py-2.5 px-4">Modules Visibles (Barre de Navigation)</th>
                  <th className="py-2.5 px-4">Écran d’Accueil</th>
                  <th className="py-2.5 px-4 text-right">Utilisateurs</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rolesTable.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Aucun rôle trouvé.
                    </td>
                  </tr>
                ) : (
                  rolesTable.pageItems.map((r) => {
                    const userCount = systemUsers.filter((u) => u.role === r.roleCode).length;
                    const permCount = Object.values(r.permissions ?? {}).filter(Boolean).length;
                    return (
                      <tr key={r.roleCode} className="hover:bg-sovereign-50/40">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-sovereign-900">{roleTitle(r)}</div>
                          <div className="font-mono text-[10px] text-slate-500 mt-0.5">{r.roleCode}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                              r.isSystem
                                ? 'bg-sovereign-50 text-sovereign-900 border-sovereign-200'
                                : 'bg-amber-50 text-amber-900 border-amber-200'
                            }`}
                          >
                            {r.isSystem ? 'Standard' : 'Personnalisé'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-md">
                            {r.allowedScreens.slice(0, 4).map((sc) => (
                              <span
                                key={sc}
                                className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium"
                              >
                                {screenLabel(sc)}
                              </span>
                            ))}
                            {r.allowedScreens.length > 4 && (
                              <span className="px-1.5 py-0.5 rounded bg-sovereign-100 text-sovereign-900 font-mono text-[10px] font-semibold">
                                +{r.allowedScreens.length - 4}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">
                            {r.allowedScreens.length} module(s) · {permCount} permission(s)
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] font-medium text-sovereign-800">
                          {screenLabel(r.defaultScreen)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-sovereign-900">
                          {userCount}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <RowActionsMenu
                            items={[
                              {
                                label: 'Configurer Navigation & Permissions',
                                icon: <Edit3 className="w-3.5 h-3.5" />,
                                onClick: () => openEditRole(r),
                              },
                              {
                                label: 'Dupliquer comme nouveau rôle',
                                icon: <Copy className="w-3.5 h-3.5" />,
                                onClick: () => openCreateRole(r),
                              },
                              ...(!r.isSystem
                                ? [
                                    {
                                      label: 'Supprimer le rôle',
                                      icon: <Trash2 className="w-3.5 h-3.5" />,
                                      danger: true,
                                      onClick: () => {
                                        if (window.confirm(`Supprimer le rôle personnalisé "${r.labelFr}" (${r.roleCode}) ?`)) {
                                          void deleteRole(r.roleCode);
                                        }
                                      },
                                    },
                                  ]
                                : []),
                            ]}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <TablePagination
            page={rolesTable.page}
            totalPages={rolesTable.totalPages}
            pageSize={rolesTable.pageSize}
            totalItems={rolesTable.totalItems}
            onPageChange={rolesTable.setPage}
            onPageSizeChange={rolesTable.setPageSize}
          />
        </div>
      )}

      {/* TAB 2: IAM USERS & ACCOUNTS */}
      {tab === 'IAM' && (
        <div className="space-y-4">
          <form onSubmit={handleProvision} className="bg-white rounded-lg shadow-native p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end text-xs">
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nom Complet</label>
              <input
                value={newUser.fullName}
                onChange={(e) => setNewUser({ ...newUser, fullName: e.target.value })}
                placeholder="ex: Insp. B. Ngbalé"
                className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                required
              />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Identifiant</label>
              <input
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                placeholder="ex: b.ngbale"
                className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5"
                required
              />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Mot de passe initial</label>
              <input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="Par défaut Dgddi@2026!"
                className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Rôle Assigné</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
              >
                {roles.map((r) => (
                  <option key={r.roleCode} value={r.roleCode}>
                    {roleTitle(r)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Affectation / Poste</label>
              <input
                value={newUser.organization}
                onChange={(e) => setNewUser({ ...newUser, organization: e.target.value })}
                className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                required
              />
            </div>
            <button type="submit" className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold">
              <Plus className="w-3.5 h-3.5" /> Créer le Compte
            </button>
          </form>

          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <TableToolbar
              search={userTable.search}
              onSearchChange={userTable.setSearch}
              placeholder="Rechercher nom, identifiant, rôle, affectation…"
              filter={userTable.filter}
              onFilterChange={userTable.setFilter}
              filterOptions={[
                { value: 'ALL', label: 'Tous les comptes' },
                { value: 'ACTIVE', label: 'Actifs' },
                { value: 'SUSPENDED', label: 'Suspendus' },
                ...roles.map((r) => ({ value: r.roleCode, label: roleTitle(r) })),
              ]}
              totalCount={userTable.totalItems}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase text-slate-500">
                    <th className="py-2.5 px-4">Utilisateur / Matricule</th>
                    <th className="py-2.5 px-4">Rôle Attribué</th>
                    <th className="py-2.5 px-4">Authentification</th>
                    <th className="py-2.5 px-4">Dernière Connexion</th>
                    <th className="py-2.5 px-4">Statut</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userTable.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400">
                        Aucun utilisateur trouvé.
                      </td>
                    </tr>
                  ) : (
                    userTable.pageItems.map((u) => {
                      const matchedRole = roles.find((r) => r.roleCode === u.role);
                      return (
                        <tr key={u.id} className="hover:bg-sovereign-50/40">
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-sovereign-900">{u.fullName}</div>
                            <div className="font-mono text-[10px] text-slate-500">
                              {u.username} · {u.organization}
                            </div>
                          </td>
                          <td className="py-2.5 px-4">
                            <div className="font-semibold text-sovereign-900 text-[11px]">
                              {matchedRole ? roleTitle(matchedRole) : u.role}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">{u.role}</div>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">{u.authMethod}</td>
                          <td className="py-2.5 px-4 text-slate-500">{u.lastLogin}</td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                u.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-rose-50 text-rose-800 border-rose-200'
                              }`}
                            >
                              {u.status === 'ACTIVE' ? 'Actif' : 'Suspendu'}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <RowActionsMenu
                              items={[
                                {
                                  label: 'Modifier le rôle / affectation',
                                  icon: <Edit3 className="w-3.5 h-3.5" />,
                                  onClick: () => {
                                    setEditingUser(u);
                                    setEuFullName(u.fullName);
                                    setEuRole(u.role);
                                    setEuOrg(u.organization);
                                  },
                                },
                                {
                                  label: 'Changer le mot de passe',
                                  icon: <KeyRound className="w-3.5 h-3.5" />,
                                  onClick: () => {
                                    setPwdUser(u);
                                    setNewPwd('');
                                    setConfirmPwd('');
                                    setShowPwd(false);
                                  },
                                },
                                {
                                  label: u.status === 'ACTIVE' ? 'Suspendre le compte' : 'Réactiver le compte',
                                  icon: <Power className="w-3.5 h-3.5" />,
                                  danger: u.status === 'ACTIVE',
                                  onClick: () => toggleUserStatus(u.id),
                                },
                                {
                                  label: 'Supprimer le compte',
                                  icon: <Trash2 className="w-3.5 h-3.5" />,
                                  danger: true,
                                  onClick: () => {
                                    if (window.confirm(`Supprimer définitivement le compte "${u.fullName}" (${u.username}) ?`)) {
                                      void deleteSystemUser(u.id);
                                    }
                                  },
                                },
                              ]}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={userTable.page}
              totalPages={userTable.totalPages}
              pageSize={userTable.pageSize}
              totalItems={userTable.totalItems}
              onPageChange={userTable.setPage}
              onPageSizeChange={userTable.setPageSize}
            />
          </div>
        </div>
      )}

      {/* TAB 3: BORDER EDGE APPLIANCES */}
      {tab === 'EDGE' && (
        <div className="bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-sovereign-900">
                Supervision des 8 Boîtiers Frontières Durcis (Solaire + Fibre / 4G / Starlink)
              </h2>
              <p className="text-[11px] text-slate-500">
                Clé active JWKS : <span className="font-mono font-bold text-sovereign-800">{activeHsmKid}</span>
              </p>
            </div>
            <button
              onClick={() => pushCrlToEdge()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Pousser Delta CRL &amp; JWKS (Tous les Postes)
            </button>
          </div>
          <TableToolbar
            search={edgeTable.search}
            onSearchChange={edgeTable.setSearch}
            placeholder="Rechercher poste douanier, code bureau, liaison WAN, CRL…"
            filter={edgeTable.filter}
            onFilterChange={edgeTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Tous les boîtiers' },
              { value: 'ONLINE', label: 'En ligne' },
              { value: 'ISLAND_MODE', label: 'Mode Îlotage' },
            ]}
            totalCount={edgeTable.totalItems}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase text-slate-500">
                  <th className="py-2.5 px-4">Poste Douanier</th>
                  <th className="py-2.5 px-4">Liaison WAN</th>
                  <th className="py-2.5 px-4">UPS Solaire</th>
                  <th className="py-2.5 px-4">CRL &amp; JWKS</th>
                  <th className="py-2.5 px-4 text-right">File Locale</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {edgeTable.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Aucun boîtier Edge trouvé.
                    </td>
                  </tr>
                ) : (
                  edgeTable.pageItems.map((n) => (
                    <tr key={n.id} className="hover:bg-sovereign-50/40">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-sovereign-900">
                          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-sovereign-100 mr-1.5">{n.officeCode}</span>
                          {n.stationName}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">Dernière sync : {n.lastSync}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                            n.status === 'ISLAND_MODE' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800'
                          }`}
                        >
                          {n.status === 'ISLAND_MODE' ? <WifiOff className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
                          {n.wanLink}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] font-semibold text-sovereign-900">{n.solarUpsPct}%</td>
                      <td className="py-3 px-4 font-mono text-[10px] text-slate-600">
                        <div>{n.crlVersion}</div>
                        <div className="text-sovereign-800 font-semibold">{n.jwksKid}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold">
                        <span className={n.queuedEvents > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                          {n.queuedEvents} evt
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <RowActionsMenu
                          items={[
                            {
                              label: 'Forcer Sync & Pousser CRL',
                              icon: <RefreshCw className="w-3.5 h-3.5" />,
                              onClick: () => pushCrlToEdge(n.id),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={edgeTable.page}
            totalPages={edgeTable.totalPages}
            pageSize={edgeTable.pageSize}
            totalItems={edgeTable.totalItems}
            onPageChange={edgeTable.setPage}
            onPageSizeChange={edgeTable.setPageSize}
          />
        </div>
      )}

      {/* TAB 4: PKI & KEYS */}
      {tab === 'HSM' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          <div className="bg-white rounded-lg shadow-native p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-sovereign-900">
                <Lock className="w-4 h-4 text-gold-600" />
                Hiérarchie de Certification Souveraine (PKI)
              </div>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                ACTIF
              </span>
            </div>
            <div className="space-y-2">
              {[
                { ca: 'Autorité Racine Souveraine RCA (Coffre Hors-Ligne)', state: 'Hors-Ligne (Double Garde)', ok: true },
                { ca: 'Certificats Agents DGDDI', state: 'En ligne · 412 certificats actifs', ok: true },
                { ca: 'Certificats Opérateurs & Commissionnaires (CDA)', state: 'En ligne · 128 certificats CDA actifs', ok: true },
                { ca: `Signature QR Codes Frontières (Clé: ${activeHsmKid})`, state: 'Clé protégée · Diffusion automatique aux postes', ok: true },
              ].map((row) => (
                <div key={row.ca} className="p-3 rounded border border-slate-200 bg-slate-50/70 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sovereign-900">{row.ca}</div>
                    <div className="text-[11px] text-slate-500">{row.state}</div>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-native p-5 space-y-4">
            <h2 className="text-sm font-bold text-sovereign-900">Rotation des Clés de Signature QR (Double Garde)</h2>
            <p className="text-slate-600 leading-relaxed">
              La rotation génère une nouvelle clé de signature, conserve l’ancienne clé publique durant 60 jours pour vérifier les BESC en transit, et synchronise automatiquement tous les postes frontières.
            </p>
            <div className="p-3.5 rounded bg-sovereign-50 border border-sovereign-100 font-mono text-[11px] space-y-1">
              <div>Clé active actuelle : <strong className="text-sovereign-900">{activeHsmKid}</strong></div>
              <div>Signature QR Frontières : <strong>Ed25519 (Vérification hors-ligne)</strong></div>
            </div>
            <button
              onClick={rotateHsmKey}
              className="w-full py-2.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Exécuter Rotation des Clés (Quorum 2/3)
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: ASYCUDAWORLD, CAMCIS & PARTNER INTEROPERABILITY BRIDGE (F-09 + F-10) */}
      {tab === 'API' && (
        <div className="space-y-5">
          {/* F-10: Live ASYCUDAWorld RCA (live since 2023) + CAMCIS Cameroon Bridge */}
          <div className="bg-white rounded-lg shadow-native overflow-hidden border border-sovereign-200">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Globe2 className="w-4 h-4 text-gold-400" />
                Pont d’Interopérabilité ASYCUDAWorld RCA (en production depuis 2023) &amp; CAMCIS Cameroun
              </div>
              <span className="px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 font-mono text-[10px] font-bold">
                ● EDI XML / API ACTIF
              </span>
            </div>

            <div className="p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
              {/* 1. ASYCUDAWorld SAD XML Bridge */}
              <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/50 p-3.5 space-y-2.5">
                <div className="font-bold text-sovereign-900">1. Synchronisation SYDONIA / ASYCUDAWorld RCA</div>
                <p className="text-[11px] text-slate-600">
                  Interopérabilité directe avec le cœur national ASYCUDAWorld (WCO DM 4.1 / SAD XML) — évite tout système parallèle.
                </p>
                <select
                  value={selectedAsycudaDau || declarations[0]?.dauRef || ''}
                  onChange={(e) => setSelectedAsycudaDau(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[11px]"
                >
                  {declarations.map((d) => (
                    <option key={d.id} value={d.dauRef}>
                      {d.dauRef} · {d.officeCode} ({d.regime})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const target = selectedAsycudaDau || declarations[0]?.dauRef;
                    if (!target) return;
                    const res = await syncDeclarationAsycuda(target, 'OUTBOUND');
                    if (res?.xmlPayload) setPreviewXml(res.xmlPayload);
                  }}
                  className="w-full py-2 px-3 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold"
                >
                  Exporter &amp; Pousser XML ASYCUDAWorld
                </button>
              </div>

              {/* 2. CAMCIS Cameroon Transit Exchange */}
              <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/50 p-3.5 space-y-2.5">
                <div className="font-bold text-sovereign-900">2. Échange Transit CAMCIS (Douanes Cameroun)</div>
                <p className="text-[11px] text-slate-600">
                  Réception des manifestes T1 Douala → Garoua-Boulaï → Beloko et rapprochement automatique avec le BESC.
                </p>
                <select
                  value={selectedCamcisRef || bescs[0]?.bescNumber || 'BESC-2026-CMDOU-004192'}
                  onChange={(e) => setSelectedCamcisRef(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[11px]"
                >
                  {bescs.map((b) => (
                    <option key={b.id} value={b.bescNumber}>
                      {b.bescNumber} ({b.portOfLoading} → {b.entryOffice})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    const ref = selectedCamcisRef || bescs[0]?.bescNumber || 'BESC-2026-CMDOU-004192';
                    const res = await syncCamcisTransit(ref);
                    if (res?.xmlPayload) setPreviewXml(res.xmlPayload);
                  }}
                  className="w-full py-2 px-3 rounded bg-gold-600 hover:bg-gold-700 text-white font-semibold"
                >
                  Synchroniser Manifeste T1 CAMCIS
                </button>
              </div>

              {/* 3. F-09 Origin Authority Transit Acquittal */}
              <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/50 p-3.5 space-y-2.5">
                <div className="font-bold text-sovereign-900">3. Apurement Autorité d’Origine (CAMCIS / Congo)</div>
                <p className="text-[11px] text-slate-600">
                  Envoi d’un avis d’arrivée signé Ed25519 à l’autorité exportatrice (Douala / Pointe-Noire) pour libérer la caution transit.
                </p>
                <div className="text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 rounded px-2.5 py-1.5">
                  {transitAcquittals.length} apurement(s) signé(s) transmis
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const ref = selectedCamcisRef || bescs[0]?.bescNumber || 'BESC-2026-CMDOU-004192';
                    await dispatchOriginAcquittal({ bescNumber: ref, borderOffice: 'CFBEL' });
                  }}
                  className="w-full py-2 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                >
                  Transmettre Avis d’Apurement Signé
                </button>
              </div>
            </div>

            {previewXml && (
              <div className="px-4 pb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-condensed uppercase text-[10px] font-bold text-slate-500">
                    Aperçu Flux XML / EDI Échangé
                  </span>
                  <button onClick={() => setPreviewXml('')} className="text-[11px] text-slate-500 hover:text-slate-800">
                    Fermer
                  </button>
                </div>
                <pre className="bg-sovereign-950 text-emerald-200 rounded-lg p-3 text-[10.5px] font-mono overflow-x-auto max-h-48">
                  {previewXml}
                </pre>
              </div>
            )}

            {/* Recent Interop & Acquittal Exchanges */}
            <div className="border-t border-slate-100 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F6F8FA] border-b border-slate-200 font-condensed text-[11px] uppercase text-slate-500">
                    <th className="py-2 px-4">Système Partenaire</th>
                    <th className="py-2 px-4">Message / Sens</th>
                    <th className="py-2 px-4">Référence &amp; Corrélation</th>
                    <th className="py-2 px-4">Résumé</th>
                    <th className="py-2 px-4">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {interopLogs.slice(0, 8).map((log) => (
                    <tr key={log.id} className="hover:bg-sovereign-50/40">
                      <td className="py-2.5 px-4 font-bold text-sovereign-900">{log.partnerSystem}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600">
                        {log.messageType} · {log.direction}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        <div className="text-sovereign-900 font-semibold">{log.referenceId}</div>
                        <div className="text-[10px] text-slate-400">{log.correlationId}</div>
                      </td>
                      <td className="py-2.5 px-4 text-[11px] text-slate-600">{log.summary}</td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-bold">
                          {log.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Globe2 className="w-4 h-4 text-gold-500" />
                Interconnexions Externes (Taux BEAC · Sanctions ONU · Ports · Partenaires)
              </div>
              <button
                onClick={() => void loadConnectors()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-[11px] font-semibold"
              >
                <RefreshCw className="w-3 h-3" /> Actualiser Statut
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {extConnectors.map((c) => (
                <div key={c.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 hover:bg-sovereign-50/40">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sovereign-900">{c.name}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{c.detail}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold shrink-0 ${
                      c.mode === 'LIVE'
                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                        : c.mode === 'ADAPTER_READY'
                        ? 'bg-sky-50 text-sky-900 border border-sky-200'
                        : 'bg-amber-50 text-amber-900 border border-amber-200'
                    }`}
                  >
                    {c.mode === 'LIVE'
                      ? '● CONNECTÉ'
                      : c.mode === 'ADAPTER_READY'
                      ? 'PRÊT À ACTIVER'
                      : 'PROTOCOLE REQUIS'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] font-bold text-sm text-sovereign-900">
              Certificats Partenaires &amp; Quotas d’Échanges (Banques · GIMAC · CAMCIS · DGID)
            </div>
            <TableToolbar
              search={certTable.search}
              onSearchChange={certTable.setSearch}
              placeholder="Rechercher partenaire, protocole, numéro de certificat…"
              filter={certTable.filter}
              onFilterChange={certTable.setFilter}
              filterOptions={[
                { value: 'ALL', label: 'Tous les certificats' },
                { value: 'ACTIVE', label: 'Actifs' },
                { value: 'EXPIRING_SOON', label: 'Expire bientôt' },
              ]}
              totalCount={certTable.totalItems}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase text-slate-500">
                    <th className="py-2.5 px-4">Partenaire B2B</th>
                    <th className="py-2.5 px-4">Protocole</th>
                    <th className="py-2.5 px-4">Numéro de Certificat</th>
                    <th className="py-2.5 px-4 text-right">Quota</th>
                    <th className="py-2.5 px-4">Expiration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certTable.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Aucun certificat trouvé.
                      </td>
                    </tr>
                  ) : (
                    certTable.pageItems.map((c) => (
                      <tr key={c.id} className="hover:bg-sovereign-50/40">
                        <td className="py-3 px-4 font-semibold text-sovereign-900">{c.partnerName}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{c.protocol}</td>
                        <td className="py-3 px-4 font-mono text-[11px] text-sovereign-800">{c.certSerial}</td>
                        <td className="py-3 px-4 text-right font-mono">{c.rateLimitRpm} req/min</td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                              c.status === 'EXPIRING_SOON' ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {c.expiresAt}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <TablePagination
              page={certTable.page}
              totalPages={certTable.totalPages}
              pageSize={certTable.pageSize}
              totalItems={certTable.totalItems}
              onPageChange={certTable.setPage}
              onPageSizeChange={certTable.setPageSize}
            />
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT ROLE & NAVIGATION BAR PERMISSIONS */}
      {roleModalMode !== 'CLOSED' && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-modal w-full max-w-4xl overflow-hidden my-6">
            <div className="px-6 py-4 bg-sovereign-900 text-white flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">
                  {roleModalMode === 'CREATE'
                    ? 'Créer un Nouveau Rôle & Configurer sa Barre de Navigation'
                    : `Configurer Navigation & Permissions — ${rLabelFr} (${rCode})`}
                </h2>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Les modules cochés ci-dessous apparaissent immédiatement dans la barre de navigation des utilisateurs de ce rôle.
                </p>
              </div>
              <button onClick={() => setRoleModalMode('CLOSED')} className="text-slate-300 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto text-xs">
              {/* Role Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Code Rôle (Unique)
                  </label>
                  <input
                    value={rCode}
                    onChange={(e) => setRCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'))}
                    disabled={roleModalMode === 'EDIT'}
                    placeholder="ex: CHEF_BUREAU_BELOKO"
                    className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 disabled:bg-slate-100 disabled:text-slate-500"
                    required
                  />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Catégorie
                  </label>
                  <select
                    value={rTrack}
                    onChange={(e) => setRTrack(e.target.value as 'EXTERNAL' | 'SOVEREIGN' | 'TREASURY')}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                  >
                    <option value="SOVEREIGN">Administration / DGDDI</option>
                    <option value="EXTERNAL">Opérateurs / Commerce</option>
                    <option value="TREASURY">Trésor / Banques</option>
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Écran d’Accueil par Défaut
                  </label>
                  <select
                    value={rScreens.includes(rDefaultScreen) ? rDefaultScreen : rScreens[0] ?? 'dashboard'}
                    onChange={(e) => setRDefaultScreen(e.target.value as ScreenId)}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-medium"
                  >
                    {rScreens.map((sc) => (
                      <option key={sc} value={sc}>
                        {screenLabel(sc)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Libellé (Français)
                  </label>
                  <input
                    value={rLabelFr}
                    onChange={(e) => setRLabelFr(e.target.value)}
                    placeholder="ex: Chef de Bureau Frontière"
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                    required
                  />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Libellé (English)
                  </label>
                  <input
                    value={rLabelEn}
                    onChange={(e) => setRLabelEn(e.target.value)}
                    placeholder="e.g. Border Station Chief"
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Libellé (Sängö)
                  </label>
                  <input
                    value={rLabelSg}
                    onChange={(e) => setRLabelSg(e.target.value)}
                    placeholder="ex: Kötä Zo tî Yângâ-Ködörö"
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                  />
                </div>
              </div>

              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                  Description du Rôle
                </label>
                <input
                  value={rDesc}
                  onChange={(e) => setRDesc(e.target.value)}
                  placeholder="Responsabilités et périmètre fonctionnel de ce rôle…"
                  className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                />
              </div>

              {/* Navigation Bar Modules Selector */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2 font-bold text-sovereign-900">
                    <CheckSquare className="w-4 h-4 text-sovereign-800" />
                    Modules Visibles sur la Barre de Navigation ({rScreens.length} sélectionné(s))
                  </div>
                  <span className="text-[11px] text-slate-500">Au moins 1 module requis</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {NAV_MODULE_GROUPS.map((grp) => {
                    const grpIds = grp.items.map((i) => i.id);
                    const allChecked = grpIds.every((id) => rScreens.includes(id));
                    return (
                      <div key={grp.groupFr} className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 space-y-2">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                          <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-900">
                            {grp.groupFr}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleGroupScreens(grpIds)}
                            className="text-[10px] font-semibold text-sovereign-700 hover:underline"
                          >
                            {allChecked ? 'Tout décocher' : 'Tout cocher'}
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {grp.items.map((item) => {
                            const checked = rScreens.includes(item.id);
                            const locked = rCode === 'SYSTEM_ADMIN' && item.id === 'system_admin';
                            return (
                              <label
                                key={item.id}
                                className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer transition-colors ${
                                  checked ? 'bg-sovereign-100/70 text-sovereign-950 font-medium' : 'text-slate-600 hover:bg-white'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={locked}
                                  onChange={() => toggleScreenSelection(item.id)}
                                  className="rounded accent-sovereign-800"
                                />
                                <span>{t[item.key] ?? item.id}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Granular Action Permissions */}
              <div className="space-y-2.5">
                <div className="font-bold text-sovereign-900 border-b border-slate-200 pb-2">
                  Permissions Fonctionnelles &amp; Droits d’Action
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ACTION_PERMISSIONS.map((perm) => (
                    <label
                      key={perm.code}
                      className="flex items-center gap-2 p-2 rounded border border-slate-200 bg-white hover:bg-sovereign-50/40 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(rPerms[perm.code])}
                        onChange={(e) => setRPerms({ ...rPerms, [perm.code]: e.target.checked })}
                        className="rounded accent-sovereign-800"
                      />
                      <span className="text-[11px] text-slate-700">{perm.labelFr}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setRoleModalMode('CLOSED')}
                  className="px-4 py-2 rounded border border-slate-300 text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={roleBusy || rScreens.length === 0}
                  className="px-4 py-2 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold disabled:opacity-50"
                >
                  {roleBusy ? 'Enregistrement…' : roleModalMode === 'CREATE' ? 'Créer le Rôle' : 'Enregistrer les Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT USER ROLE & ORGANIZATION */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-modal w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Modifier le Compte — {editingUser.username}</div>
              <button onClick={() => setEditingUser(null)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveUserEdit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nom Complet</label>
                <input
                  value={euFullName}
                  onChange={(e) => setEuFullName(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                  required
                />
              </div>
              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Rôle Assigné</label>
                <select
                  value={euRole}
                  onChange={(e) => setEuRole(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white"
                >
                  {roles.map((r) => (
                    <option key={r.roleCode} value={r.roleCode}>
                      {roleTitle(r)} ({r.roleCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Affectation / Poste</label>
                <input
                  value={euOrg}
                  onChange={(e) => setEuOrg(e.target.value)}
                  className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3.5 py-1.5 rounded border border-slate-300 text-slate-600"
                >
                  Annuler
                </button>
                <button type="submit" className="px-4 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold">
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* MODAL: ADMIN CHANGE USER PASSWORD */}
      {pwdUser && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-modal w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <KeyRound className="w-4 h-4 text-gold-400" />
                Changer le mot de passe
              </div>
              <button onClick={() => setPwdUser(null)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSavePassword} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-sovereign-50 border border-sovereign-100">
                <div className="font-semibold text-sovereign-950">{pwdUser.fullName}</div>
                <div className="font-mono text-[11px] text-slate-600 mt-0.5">
                  {pwdUser.username} · {pwdUser.organization}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-condensed uppercase text-[10px] font-bold text-slate-600">
                    Nouveau mot de passe (min. 8 caractères)
                  </label>
                  <button
                    type="button"
                    onClick={generateStrongPassword}
                    className="text-[11px] font-semibold text-sovereign-800 hover:underline"
                  >
                    Générer un mot de passe fort
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={newPwd}
                    onChange={(e) => setNewPwd(e.target.value)}
                    minLength={8}
                    required
                    placeholder="••••••••••••"
                    className="w-full font-mono border border-slate-300 rounded px-3 py-2 pr-9"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd(!showPwd)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-sovereign-900"
                  >
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600 mb-1">
                  Confirmer le nouveau mot de passe
                </label>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  minLength={8}
                  required
                  placeholder="••••••••••••"
                  className="w-full font-mono border border-slate-300 rounded px-3 py-2"
                />
                {confirmPwd && newPwd !== confirmPwd && (
                  <p className="text-[11px] text-rose-700 mt-1 font-medium">
                    Les mots de passe ne correspondent pas.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPwdUser(null)}
                  className="px-3.5 py-1.5 rounded border border-slate-300 text-slate-600"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={pwdBusy || newPwd.length < 8 || newPwd !== confirmPwd}
                  className="px-4 py-1.5 rounded bg-sovereign-900 hover:bg-sovereign-800 text-white font-semibold disabled:opacity-50"
                >
                  {pwdBusy ? 'Enregistrement…' : 'Mettre à jour le mot de passe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

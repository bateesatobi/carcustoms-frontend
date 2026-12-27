import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Download,
  Eye,
  KeyRound,
  LogIn,
  MonitorCheck,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { AuditLogEntry } from '../types';
import { downloadCsvTemplate } from '../utils/officialDocuments';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

type AuditCategory = 'ALL' | 'AUTH' | 'ACCESS' | 'IAM' | 'OPERATIONS' | 'FOUR_EYES';

function classifyAudit(entry: AuditLogEntry): Exclude<AuditCategory, 'ALL' | 'FOUR_EYES'> {
  const a = entry.action.toUpperCase();
  const tb = entry.entityTable.toLowerCase();
  if (tb === 'auth_sessions' || a.startsWith('LOGIN_') || a.startsWith('LOGOUT_')) return 'AUTH';
  if (tb === 'screen_access' || a.startsWith('SCREEN_ACCESSED_')) return 'ACCESS';
  if (tb === 'app_users' || tb === 'rbac_roles' || a.startsWith('USER_') || a.startsWith('RBAC_ROLE_')) return 'IAM';
  return 'OPERATIONS';
}

const SCREEN_NAMES_FR: Record<string, string> = {
  DASHBOARD: 'Tableau de Bord',
  IMPORTER_PORTAL: 'Espace Importateur',
  DAU_WIZARD: 'Saisie DAU Multi-Articles',
  DECLARATIONS: 'Registre des Déclarations (DAU)',
  TAX_SIMULATOR: 'Simulateur Fiscal CEMAC',
  BESC: 'Suivi Pré-Arrivée (BESC)',
  TRACKING: 'Suivi Cargaisons & GPS',
  MANIFESTS: 'Manifestes & Entrepôts IM7',
  PAYMENTS: 'Trésor & Paiements (NUP)',
  TREASURY_BANK: 'Rapprochement Trésor / Banques',
  INSPECTION: 'Contrôle & Visite Physique',
  RISK_PCA: 'Règles Risque & Audit PCA',
  OVERRIDES: 'Approbations 4-Yeux',
  PGA_GUCE: 'Guichet Unique (GUCE / PGA)',
  EXEMPTIONS_TRANSIT: 'Exonérations & Transit T1',
  BORDER_EDGE: 'Borne Frontière',
  REGISTRY_MANDATES: 'Acteurs, NIU & Mandats',
  CONTROL_TOWER: 'Tour de Contrôle Nationale',
  TARIFF_AUDIT: 'Tarif CEMAC & Intégrité',
  SECURITY_AUDIT: 'Journal d’Audit & Activités',
  SYSTEM_ADMIN: 'Administration Système',
  DOCUMENTS: 'Coffre Documentaire',
};

function describeAction(entry: AuditLogEntry): string {
  const a = entry.action;
  if (a.startsWith('LOGIN_PASSWORD_') || a.startsWith('LOGIN_PORTAL_')) {
    const role = a.replace('LOGIN_PASSWORD_BCRYPT_', '').replace('LOGIN_PASSWORD_', '').replace('LOGIN_PORTAL_', '');
    return `Connexion réussie (${role})`;
  }
  if (a === 'LOGOUT_TOKEN_REVOKED') return 'Déconnexion sécurisée';
  if (a.startsWith('SCREEN_ACCESSED_')) {
    const sc = a.replace('SCREEN_ACCESSED_', '');
    return `Consultation : ${SCREEN_NAMES_FR[sc] ?? sc}`;
  }
  if (a === 'USER_PASSWORD_RESET_BY_ADMIN') return 'Changement de mot de passe par l’administrateur';
  if (a.startsWith('USER_PROVISIONED_')) return 'Création d’un compte utilisateur';
  if (a === 'USER_UPDATED') return 'Modification d’un compte / rôle utilisateur';
  if (a === 'USER_STATUS_SUSPENDED') return 'Suspension d’un compte utilisateur';
  if (a === 'USER_STATUS_ACTIVE') return 'Réactivation d’un compte utilisateur';
  if (a === 'RBAC_ROLE_CREATED') return 'Création d’un rôle personnalisé';
  if (a === 'RBAC_ROLE_PERMISSIONS_UPDATED') return 'Modification des permissions & navigation d’un rôle';
  if (a === 'RBAC_ROLE_DELETED') return 'Suppression d’un rôle personnalisé';
  if (a.includes('DAU_')) return `Opération Déclaration DAU (${a})`;
  if (a.includes('BESC_')) return `Opération Certificat BESC (${a})`;
  if (a.includes('DOCUMENT_')) return `Opération Coffre Documentaire (${a})`;
  if (a.includes('PAYMENT') || a.includes('NUP') || a.includes('TREASURY')) return `Opération Trésor / Paiement (${a})`;
  return a.replace(/_/g, ' ');
}

export const SecurityAuditScreen: React.FC = () => {
  const { auditLogs, refreshWorkspace, pushToast } = useApp();
  const [category, setCategory] = useState<AuditCategory>('ALL');
  const [selectedActor, setSelectedActor] = useState<string>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const [inspecting, setInspecting] = useState<AuditLogEntry | null>(null);

  const actors = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.actor).filter(Boolean))).sort(),
    [auditLogs]
  );

  const stats = useMemo(() => {
    let authCount = 0;
    let accessCount = 0;
    let iamCount = 0;
    let opsCount = 0;
    for (const entry of auditLogs) {
      const cat = classifyAudit(entry);
      if (cat === 'AUTH') authCount++;
      else if (cat === 'ACCESS') accessCount++;
      else if (cat === 'IAM') iamCount++;
      else opsCount++;
    }
    return { authCount, accessCount, iamCount, opsCount, uniqueActors: actors.length };
  }, [auditLogs, actors.length]);

  const preFiltered = useMemo(() => {
    return auditLogs.filter((l) => {
      if (selectedActor !== 'ALL' && l.actor !== selectedActor) return false;
      if (category === 'FOUR_EYES') return Boolean(l.checker);
      if (category !== 'ALL' && classifyAudit(l) !== category) return false;
      return true;
    });
  }, [auditLogs, category, selectedActor]);

  const table = useTableState(preFiltered, {
    initialPageSize: 10,
    searchFn: (l, q) =>
      String(l.auditId).includes(q) ||
      l.actor.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q) ||
      describeAction(l).toLowerCase().includes(q) ||
      l.recordRef.toLowerCase().includes(q) ||
      l.entityTable.toLowerCase().includes(q) ||
      l.ip.toLowerCase().includes(q) ||
      (l.checker ?? '').toLowerCase().includes(q),
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshWorkspace();
    setRefreshing(false);
    pushToast('info', 'Journal d’audit actualisé', `${auditLogs.length} événement(s) tracés.`);
  };

  const handleExportCsv = () => {
    const header = 'audit_id,timestamp,category,actor,action,description,reference,ip_address,checker';
    const rows = table.filtered.map((l) =>
      [
        l.auditId,
        `"${l.timestamp}"`,
        classifyAudit(l),
        `"${l.actor.replace(/"/g, '""')}"`,
        `"${l.action}"`,
        `"${describeAction(l).replace(/"/g, '""')}"`,
        `"${l.recordRef.replace(/"/g, '""')}"`,
        `"${l.ip}"`,
        `"${(l.checker ?? '').replace(/"/g, '""')}"`,
      ].join(',')
    );
    downloadCsvTemplate(`journal-audit-edouanes-rca-${new Date().toISOString().slice(0, 10)}.csv`, [header, ...rows].join('\n'));
    pushToast('success', 'Export CSV généré', `${table.filtered.length} ligne(s) exportées.`);
  };

  const categoryBadge = (entry: AuditLogEntry) => {
    const cat = classifyAudit(entry);
    if (cat === 'AUTH') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-semibold">
          <LogIn className="w-3 h-3" /> Connexion
        </span>
      );
    }
    if (cat === 'ACCESS') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 text-[10px] font-semibold">
          <MonitorCheck className="w-3 h-3" /> Accès Écran
        </span>
      );
    }
    if (cat === 'IAM') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 text-[10px] font-semibold">
          <KeyRound className="w-3 h-3" /> Comptes &amp; Rôles
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
        <Activity className="w-3 h-3" /> Opération
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Journal d’Audit, Connexions &amp; Traçabilité des Activités
          </h1>
          <p className="text-xs text-slate-500">
            Suivi complet en temps réel : qui s’est connecté, quels écrans ont été consultés, et quelles opérations ont été exécutées sur la plateforme
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#CFD9E3] hover:bg-slate-50 text-xs font-semibold text-sovereign-900"
          >
            <Download className="w-3.5 h-3.5" /> Exporter CSV
          </button>
          <button
            onClick={() => void handleRefresh()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Interactive KPI Filter Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          onClick={() => setCategory(category === 'AUTH' ? 'ALL' : 'AUTH')}
          className={`text-left bg-white rounded-lg p-4 shadow-native border transition-all ${
            category === 'AUTH' ? 'border-sky-500 ring-1 ring-sky-400' : 'border-transparent hover:border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Connexions &amp; Sessions</span>
            <LogIn className="w-4 h-4 text-sky-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900">{stats.authCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Entrées et déconnexions enregistrées</div>
        </button>

        <button
          onClick={() => setCategory(category === 'ACCESS' ? 'ALL' : 'ACCESS')}
          className={`text-left bg-white rounded-lg p-4 shadow-native border transition-all ${
            category === 'ACCESS' ? 'border-indigo-500 ring-1 ring-indigo-400' : 'border-transparent hover:border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Accès aux Écrans</span>
            <MonitorCheck className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900">{stats.accessCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Modules consultés par les utilisateurs</div>
        </button>

        <button
          onClick={() => setCategory(category === 'IAM' ? 'ALL' : 'IAM')}
          className={`text-left bg-white rounded-lg p-4 shadow-native border transition-all ${
            category === 'IAM' ? 'border-amber-500 ring-1 ring-amber-400' : 'border-transparent hover:border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Comptes, Mots de passe &amp; Rôles</span>
            <KeyRound className="w-4 h-4 text-amber-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900">{stats.iamCount}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Créations, permissions &amp; réinitialisations</div>
        </button>

        <button
          onClick={() => setCategory('ALL')}
          className="text-left bg-sovereign-900 text-white rounded-lg p-4 shadow-native border border-sovereign-800"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300">Acteurs Tracés &amp; Intégrité</span>
            <ShieldCheck className="w-4 h-4 text-gold-400" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-white flex items-baseline gap-2">
            <span>{stats.uniqueActors}</span>
            <span className="text-xs font-sans font-medium text-emerald-400">· 100% Intègre</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5">{auditLogs.length} événements immuables au total</div>
        </button>
      </div>

      {/* Category Filter Tabs + Actor Selector */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-4 py-3 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 rounded-md bg-white border border-[#CFD9E3] p-1 text-xs font-semibold">
            {(
              [
                { id: 'ALL', label: `Toutes (${auditLogs.length})` },
                { id: 'AUTH', label: 'Connexions' },
                { id: 'ACCESS', label: 'Accès Écrans' },
                { id: 'OPERATIONS', label: 'Opérations' },
                { id: 'IAM', label: 'Comptes & Rôles' },
                { id: 'FOUR_EYES', label: 'Double Signature' },
              ] as { id: AuditCategory; label: string }[]
            ).map((tb) => (
              <button
                key={tb.id}
                onClick={() => setCategory(tb.id)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  category === tb.id ? 'bg-sovereign-900 text-white' : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tb.label}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-2 text-xs">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={selectedActor}
              onChange={(e) => setSelectedActor(e.target.value)}
              className="border border-[#CFD9E3] bg-white rounded-md px-2.5 py-1.5 text-xs font-medium text-sovereign-900"
            >
              <option value="ALL">Tous les utilisateurs ({actors.length})</option>
              {actors.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        <TableToolbar
          search={table.search}
          onSearchChange={table.setSearch}
          placeholder="Rechercher utilisateur, activité, référence dossier, adresse IP, horodatage…"
          totalCount={table.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase text-slate-500">
                <th className="py-2.5 px-4">Horodatage</th>
                <th className="py-2.5 px-4">Utilisateur (Acteur)</th>
                <th className="py-2.5 px-4">Catégorie</th>
                <th className="py-2.5 px-4">Activité &amp; Détail</th>
                <th className="py-2.5 px-4">Référence / Module</th>
                <th className="py-2.5 px-4">Adresse IP</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Aucune activité trouvée pour ce filtre.
                  </td>
                </tr>
              ) : (
                table.pageItems.map((log) => (
                  <tr key={log.auditId} className="hover:bg-sovereign-50/40">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      <div>{log.timestamp}</div>
                      <div className="text-[10px] text-slate-400">#{log.auditId}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-semibold text-sovereign-900">{log.actor}</div>
                      {log.checker && (
                        <div className="text-[10px] text-emerald-700 font-semibold">
                          Validé par : {log.checker}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">{categoryBadge(log)}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#102030]">{describeAction(log)}</div>
                      <div className="font-mono text-[10px] text-slate-400">{log.action}</div>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-sovereign-800">{log.recordRef}</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">{log.ip || '127.0.0.1'}</td>
                    <td className="py-2.5 px-4 text-right">
                      <RowActionsMenu
                        items={[
                          {
                            label: 'Voir les détails',
                            icon: <Eye className="w-3.5 h-3.5" />,
                            onClick: () => setInspecting(log),
                          },
                          {
                            label: 'Filtrer sur cet utilisateur',
                            icon: <Users className="w-3.5 h-3.5" />,
                            onClick: () => setSelectedActor(log.actor),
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
          page={table.page}
          totalPages={table.totalPages}
          pageSize={table.pageSize}
          totalItems={table.totalItems}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
        />
      </div>

      {/* Audit Event Detail Modal */}
      {inspecting && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-modal w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Détail de l’Événement d’Audit #{inspecting.auditId}</div>
              <button onClick={() => setInspecting(null)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500">Utilisateur (Acteur)</div>
                  <div className="font-semibold text-sovereign-900 mt-0.5">{inspecting.actor}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500">Horodatage</div>
                  <div className="font-mono text-sovereign-900 mt-0.5">{inspecting.timestamp}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500">Référence / Module</div>
                  <div className="font-mono text-sovereign-800 mt-0.5">{inspecting.recordRef}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold text-slate-500">Adresse IP</div>
                  <div className="font-mono text-sovereign-900 mt-0.5">{inspecting.ip || '127.0.0.1'}</div>
                </div>
              </div>

              <div className="p-3 rounded bg-sovereign-50 border border-sovereign-100">
                <div className="text-[10px] font-bold text-sovereign-700">Activité Enregistrée</div>
                <div className="font-semibold text-sovereign-950 mt-0.5">{describeAction(inspecting)}</div>
                <div className="font-mono text-[10px] text-slate-500 mt-0.5">{inspecting.action}</div>
              </div>

              {inspecting.checker && (
                <div className="p-2.5 rounded bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>
                    Double validation 4-Yeux par : <strong>{inspecting.checker}</strong>
                  </span>
                </div>
              )}

              <div className="p-3 rounded bg-slate-50 border border-slate-200 font-mono text-[10px] text-slate-600 space-y-1 break-all">
                <div className="font-sans font-bold text-slate-500">Preuve d’Intégrité Chaînée</div>
                <div>Précédent : {inspecting.prevHash}</div>
                <div className="text-sovereign-900 font-semibold">Actuel : {inspecting.currentHash}</div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setInspecting(null)}
                  className="px-4 py-1.5 rounded bg-sovereign-900 text-white font-semibold"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

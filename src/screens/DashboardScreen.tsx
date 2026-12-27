import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  FilePlus2,
  Package,
  Printer,
  QrCode,
  Receipt,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatXaf } from '../utils/taxEngine';
import { openOfficialDauBaePdf } from '../utils/officialDocuments';
import { DauStatusBadge, DriftWarningPill, LaneBadge } from '../components/Badges';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const DashboardScreen: React.FC = () => {
  const { declarations, bescs, assessments, setScreen } = useApp();

  const declTable = useTableState(declarations, {
    initialPageSize: 5,
    searchFn: (d, q) =>
      d.dauRef.toLowerCase().includes(q) ||
      d.importerName.toLowerCase().includes(q) ||
      d.importerNiu.toLowerCase().includes(q) ||
      d.hsCode.toLowerCase().includes(q) ||
      d.officeCode.toLowerCase().includes(q) ||
      (d.bescNumber ?? '').toLowerCase().includes(q),
    filterFn: (d, f) => {
      if (f === 'RED' || f === 'YELLOW' || f === 'GREEN' || f === 'BLUE') return d.lane === f;
      if (f === 'RELEASED') return d.status === 'RELEASED' || d.status === 'EXITED';
      if (f === 'PENDING_PAY') return d.status === 'ASSESSED' || d.status === 'SUPPLEMENTARY_ASSESSED';
      return true;
    },
  });

  const pendingAssessments = assessments.filter((a) => a.status === 'PENDING');
  const pendingTotal = pendingAssessments.reduce((s, a) => s + a.amountDueXaf, 0);
  const releasedCount = declarations.filter((d) => d.status === 'RELEASED' || d.status === 'EXITED').length;
  const activeBesc = bescs.find((b) => b.bescNumber === 'BESC-2026-CMDOU-004192') ?? bescs[0];

  const timelineSteps = [
    { label: 'BESC Origine Validé', sub: 'Douala · Signé Ed25519', done: true },
    { label: 'Manifeste & Convoi', sub: 'Garoua-Boulaï → Beloko', done: true },
    { label: 'DAU IM4 Enregistrée', sub: 'Fractionnement Camion 1/2', done: true },
    { label: 'Règlement NUP', sub: 'Ecobank / GIMAC en attente', active: true },
    { label: 'Sélectivité & GUCE', sub: 'Auto-libération si Vert', done: false },
    { label: 'Sortie Barrière QR', sub: 'Beloko Edge (<10 ms)', done: false },
  ];

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900 tracking-tight">
            Tableau de Bord Opérateur · eDouanes RCA
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Vue unifiée Pré-Arrivée (BESC) · Déclarations (DAU) · Guichet Unique (GUCE) · Trésor (NUP)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScreen('besc')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white hover:bg-slate-50 border border-[#CFD9E3] text-xs font-medium text-sovereign-900 shadow-sm"
          >
            <Package className="w-3.5 h-3.5 text-sovereign-800" />
            Demander un BESC
          </button>
          <button
            onClick={() => setScreen('dau_wizard')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-medium shadow-sm"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Nouvelle Déclaration (DAU)
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Déclarations Actives
            </span>
            <Truck className="w-4 h-4 text-sovereign-800" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900 tabular-nums">
            {declarations.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Beloko · Bangui M’Poko · Gamboula
          </div>
        </div>

        <div
          onClick={() => setScreen('payments')}
          className="bg-white rounded-lg p-4 shadow-native cursor-pointer hover:ring-1 hover:ring-amber-400 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              NUP en Attente de Paiement
            </span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-amber-800 tabular-nums">
            {formatXaf(pendingTotal)}
          </div>
          <div className="mt-1 text-[11px] text-amber-700 font-medium">
            {pendingAssessments.length} liquidation(s) à régler →
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Bons à Enlever Libérés
            </span>
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {releasedCount}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700">
            Jetons QR Ed25519 vérifiables hors-ligne
          </div>
        </div>

        <div
          onClick={() => setScreen('inspection')}
          className="bg-white rounded-lg p-4 shadow-native cursor-pointer hover:ring-1 hover:ring-rose-400 transition-all"
        >
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Alertes Risque / Visites
            </span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-rose-700 tabular-nums">
            {declarations.filter((d) => d.valuationDriftFlag || d.lane === 'RED').length}
          </div>
          <div className="mt-1 text-[11px] text-rose-700 font-medium">
            Écart valeur BESC intercepté →
          </div>
        </div>
      </div>

      {/* Unified Shipment Linear Timeline Card */}
      {activeBesc && (
        <div className="bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-800">
                  EXPÉDITION PHARE · CORRIDOR DOUALA – BELOKO – BANGUI
                </span>
                <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-sovereign-900 text-white">
                  {activeBesc.bescNumber}
                </span>
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                {activeBesc.importerName} ({activeBesc.importerNiu}) · B/L{' '}
                <span className="font-mono font-medium">{activeBesc.waybillBl}</span> · Solde BESC fractionné :{' '}
                <strong className="font-mono text-sovereign-900">
                  {activeBesc.remainingPackages} / {activeBesc.totalPackages} colis restants
                </strong>
              </div>
            </div>
            <button
              onClick={() => setScreen('dau_wizard')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sovereign-800 hover:text-sovereign-900"
            >
              Apurer le solde (Camion 2) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="p-5">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
              {timelineSteps.map((st, idx) => (
                <div
                  key={st.label}
                  className={`rounded-md p-3 border relative ${
                    st.done
                      ? 'bg-emerald-50/60 border-emerald-200'
                      : st.active
                      ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[10px] font-bold text-slate-500">0{idx + 1}</span>
                    {st.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    ) : st.active ? (
                      <Clock className="w-4 h-4 text-amber-600" />
                    ) : (
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-sovereign-900 leading-snug">{st.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 leading-tight">{st.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Active Declarations Table */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D8E0E8] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-sovereign-900">Déclarations Douanières Récentes (DAU)</h2>
            <p className="text-[11px] text-slate-500">
              Cliquez sur un dossier pour consulter la liquidation, les permis GUCE ou le Bon à Enlever QR
            </p>
          </div>
          <button
            onClick={() => setScreen('declarations')}
            className="text-xs font-semibold text-sovereign-800 hover:underline flex items-center gap-1"
          >
            Tout voir <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <TableToolbar
          search={declTable.search}
          onSearchChange={declTable.setSearch}
          placeholder="Rechercher DAU, importateur, NIU, code SH, bureau, BESC…"
          filter={declTable.filter}
          onFilterChange={declTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les dossiers' },
            { value: 'PENDING_PAY', label: 'NUP à payer' },
            { value: 'RELEASED', label: 'Mainlevée / BAE' },
            { value: 'RED', label: 'Circuit Rouge' },
            { value: 'YELLOW', label: 'Circuit Jaune' },
            { value: 'GREEN', label: 'Circuit Vert' },
            { value: 'BLUE', label: 'Circuit Bleu' },
          ]}
          totalCount={declTable.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2.5 px-4">Référence DAU</th>
                <th className="py-2.5 px-4">Importateur / NIU</th>
                <th className="py-2.5 px-4">Bureau &amp; Régime</th>
                <th className="py-2.5 px-4">Code SH</th>
                <th className="py-2.5 px-4 text-right">Droits &amp; Taxes (XAF)</th>
                <th className="py-2.5 px-4">Sélectivité</th>
                <th className="py-2.5 px-4">Statut</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {declTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Aucune déclaration trouvée.
                  </td>
                </tr>
              ) : (
                declTable.pageItems.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setScreen('declarations')}
                    className="hover:bg-sovereign-50/70 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="font-mono font-semibold text-sovereign-900">{d.dauRef}</div>
                      {d.bescNumber && (
                        <div className="font-mono text-[10px] text-slate-500">{d.bescNumber}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#102030]">{d.importerName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{d.importerNiu}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-sovereign-900 mr-1.5">
                        {d.officeCode}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-sovereign-700">{d.regime}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-700">{d.hsCode}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-sovereign-900">
                      {formatXaf(d.totalTaxXaf)}
                      {d.exemptedXaf > 0 && (
                        <div className="text-[10px] text-emerald-700 font-normal">
                          Exo: {formatXaf(d.exemptedXaf)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <LaneBadge lane={d.lane} />
                        {d.valuationDriftFlag && d.valuationDriftPct !== undefined && (
                          <DriftWarningPill pct={d.valuationDriftPct} />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <DauStatusBadge status={d.status} />
                    </td>
                    <td className="py-3 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <RowActionsMenu
                        items={[
                          {
                            label: 'Consulter la DAU',
                            icon: <Eye className="w-3.5 h-3.5" />,
                            onClick: () => setScreen('declarations'),
                          },
                          {
                            label: 'Règlement NUP / Trésor',
                            icon: <Receipt className="w-3.5 h-3.5" />,
                            onClick: () => setScreen('payments'),
                          },
                          {
                            label: 'Imprimer PDF A4 Officiel',
                            icon: <Printer className="w-3.5 h-3.5" />,
                            onClick: () => openOfficialDauBaePdf(d),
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
          page={declTable.page}
          totalPages={declTable.totalPages}
          pageSize={declTable.pageSize}
          totalItems={declTable.totalItems}
          onPageChange={declTable.setPage}
          onPageSizeChange={declTable.setPageSize}
        />
      </div>

      {/* Quick Role Shortcut Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <button
          onClick={() => setScreen('border_edge')}
          className="bg-sovereign-900 hover:bg-sovereign-950 text-white rounded-lg p-4 text-left transition-colors flex items-center justify-between"
        >
          <div>
            <div className="font-condensed text-[11px] uppercase tracking-wider text-gold-500 font-bold">
              BORNE FRONTIÈRE HORS-LIGNE
            </div>
            <div className="text-sm font-semibold mt-0.5">Scanner QR Ed25519 (Beloko / Zongo)</div>
            <div className="text-[11px] text-slate-300 mt-0.5">Vérification &lt;10 ms + Mode Sängö DS</div>
          </div>
          <QrCode className="w-8 h-8 text-gold-500 shrink-0" />
        </button>

        <button
          onClick={() => setScreen('overrides')}
          className="bg-white hover:bg-sovereign-50 rounded-lg p-4 shadow-native text-left transition-colors flex items-center justify-between"
        >
          <div>
            <div className="font-condensed text-[11px] uppercase tracking-wider text-rose-700 font-bold">
              ANTI-CORRUPTION · 4-YEUX
            </div>
            <div className="text-sm font-semibold text-sovereign-900 mt-0.5">Console Maker-Checker</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Testez le blocage auto-validation &amp; double signature</div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>

        <button
          onClick={() => setScreen('control_tower')}
          className="bg-white hover:bg-sovereign-50 rounded-lg p-4 shadow-native text-left transition-colors flex items-center justify-between"
        >
          <div>
            <div className="font-condensed text-[11px] uppercase tracking-wider text-emerald-700 font-bold">
              TOUR DE CONTRÔLE NATIONALE
            </div>
            <div className="text-sm font-semibold text-sovereign-900 mt-0.5">Corridor Douala–Beloko–Bangui</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Recettes Trésor XAF, délais &amp; statistiques IMTS</div>
          </div>
          <ArrowRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>
      </div>
    </div>
  );
};

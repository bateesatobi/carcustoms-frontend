import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  KeyRound,
  MapPin,
  PackageCheck,
  Power,
  Printer,
  Receipt,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatXaf } from '../utils/taxEngine';
import { openOfficialDauBaePdf } from '../utils/officialDocuments';
import { DauStatusBadge } from '../components/Badges';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const ImporterPortalScreen: React.FC = () => {
  const {
    declarations,
    bescs,
    tracking,
    assessments,
    mandates,
    exemptions,
    toggleMandateStatus,
    setScreen,
  } = useApp();

  const myNiu = 'CF-NIU-00491827A';
  const myDaus = declarations.filter((d) => d.importerNiu === myNiu || d.regime === 'EXO-UN');
  const myNups = assessments.filter((a) => a.payerNiu === myNiu);
  const myMandates = mandates.filter((m) => m.importerNiu === myNiu);
  const myTracks = tracking.slice(0, 2);

  const dauTable = useTableState(myDaus, {
    initialPageSize: 5,
    searchFn: (d, q) =>
      d.dauRef.toLowerCase().includes(q) ||
      d.goodsDesc.toLowerCase().includes(q) ||
      d.declarantName.toLowerCase().includes(q) ||
      (d.bescNumber ?? '').toLowerCase().includes(q),
    filterFn: (d, f) => {
      if (f === 'RELEASED') return Boolean(d.releaseQrToken);
      if (f === 'PENDING') return !d.releaseQrToken;
      return true;
    },
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-800">
            ESPACE SELF-SERVICE IMPORTATEUR · NIU {myNiu}
          </div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Société Bangui Industrie SA — Mes Expéditions, Mandats &amp; Paiements
          </h1>
          <p className="text-xs text-slate-500">
            Suivez vos cargaisons depuis Douala, gérez vos délégations CDA et réglez directement vos NUP au Trésor (sans intermédiaire)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setScreen('tax_simulator')}
            className="px-3 py-2 rounded-md bg-white border border-[#CFD9E3] text-xs font-semibold text-sovereign-900 hover:bg-slate-50"
          >
            Simuler Droits CEMAC
          </button>
          <button
            onClick={() => setScreen('payments')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
          >
            <Receipt className="w-3.5 h-3.5" /> Payer mes NUP
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">Cargaisons en Transit</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-sovereign-900">{myTracks.length}</div>
          <div className="text-[11px] text-slate-500">Douala → Beloko → Bangui</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">BESC Actifs</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-700">
            {bescs.filter((b) => b.importerNiu === myNiu).length}
          </div>
          <div className="text-[11px] text-emerald-700">Solde fractionné suivi en ligne</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">NUP à Régler</div>
          <div className="mt-1.5 font-mono text-xl font-bold text-amber-800">
            {formatXaf(myNups.filter((n) => n.status === 'PENDING').reduce((s, n) => s + n.amountDueXaf, 0))}
          </div>
          <div className="text-[11px] text-amber-700">Paiement direct banque / GIMAC</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">Mandats CDA Actifs</div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-sovereign-900">
            {myMandates.filter((m) => m.status === 'ACTIVE').length}
          </div>
          <div className="text-[11px] text-slate-500">Révocable en 1 clic (MFA)</div>
        </div>
      </div>

      {/* Live Shipments & Mandates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-sovereign-900">
              <MapPin className="w-4 h-4 text-sovereign-800" />
              Mes Expéditions &amp; Déclarations DAU (Lecture Temps Réel)
            </div>
            <button onClick={() => setScreen('tracking')} className="text-xs font-semibold text-sovereign-800 hover:underline flex items-center gap-1">
              Carte GPS <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <TableToolbar
            search={dauTable.search}
            onSearchChange={dauTable.setSearch}
            placeholder="Rechercher DAU, marchandise, CDA, BESC…"
            filter={dauTable.filter}
            onFilterChange={dauTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Toutes les expéditions' },
              { value: 'RELEASED', label: 'Bon à Enlever prêt' },
              { value: 'PENDING', label: 'En cours / NUP à régler' },
            ]}
            totalCount={dauTable.totalItems}
          />
          <div className="divide-y divide-slate-100 text-xs">
            {dauTable.pageItems.length === 0 ? (
              <div className="py-8 text-center text-slate-400">Aucune expédition trouvée.</div>
            ) : (
              dauTable.pageItems.map((d) => (
                <div key={d.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sovereign-900">{d.dauRef}</span>
                      <DauStatusBadge status={d.status} />
                    </div>
                    <div className="text-slate-600 mt-0.5">{d.goodsDesc}</div>
                    <div className="font-mono text-[10px] text-slate-500 mt-0.5">
                      CDA : {d.declarantName} · BESC : {d.bescNumber ?? '—'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-mono font-bold text-sovereign-900">{formatXaf(d.totalTaxXaf)}</div>
                      {d.releaseQrToken ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Bon à Enlever Prêt
                        </span>
                      ) : (
                        <span className="text-[11px] text-amber-700 font-medium">NUP en attente</span>
                      )}
                    </div>
                    <RowActionsMenu
                      items={[
                        {
                          label: 'Consulter la DAU',
                          icon: <Eye className="w-3.5 h-3.5" />,
                          onClick: () => setScreen('declarations'),
                        },
                        ...(!d.releaseQrToken
                          ? [
                              {
                                label: 'Régler le NUP',
                                icon: <Receipt className="w-3.5 h-3.5" />,
                                onClick: () => setScreen('payments'),
                              },
                            ]
                          : []),
                        {
                          label: 'Imprimer PDF A4 Officiel',
                          icon: <Printer className="w-3.5 h-3.5" />,
                          onClick: () => openOfficialDauBaePdf(d),
                        },
                      ]}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
          <TablePagination
            page={dauTable.page}
            totalPages={dauTable.totalPages}
            pageSize={dauTable.pageSize}
            totalItems={dauTable.totalItems}
            onPageChange={dauTable.setPage}
            onPageSizeChange={dauTable.setPageSize}
          />
        </div>

        {/* Right: Digital Broker Mandates & Exemption Quotas */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm text-sovereign-900">
                <KeyRound className="w-4 h-4 text-sovereign-800" />
                Mes Délégations CDA (Mandats)
              </div>
              <button onClick={() => setScreen('registry_mandates')} className="text-xs font-semibold text-sovereign-800 hover:underline">
                Gérer
              </button>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {myMandates.map((m) => (
                <div key={m.id} className="p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-sovereign-900">{m.brokerName}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      {m.brokerLicense} · Régimes : {m.allowedRegimes.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        m.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-rose-50 text-rose-800 border-rose-200'
                      }`}
                    >
                      {m.status === 'ACTIVE' ? 'Actif' : 'Révoqué'}
                    </span>
                    <RowActionsMenu
                      items={[
                        {
                          label: m.status === 'ACTIVE' ? 'Révoquer le mandat' : 'Réactiver le mandat',
                          icon: <Power className="w-3.5 h-3.5" />,
                          danger: m.status === 'ACTIVE',
                          onClick: () => toggleMandateStatus(m.id),
                        },
                      ]}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-native p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-bold text-sovereign-900">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Quotas Exonérations Actifs (ONU / Code Investissements)
            </div>
            {exemptions.slice(0, 2).map((e) => (
              <div key={e.id} className="p-2.5 rounded border border-slate-200 bg-slate-50/70">
                <div className="flex justify-between font-semibold text-sovereign-900">
                  <span>{e.instrumentRef}</span>
                  <span className="font-mono text-emerald-700">{formatXaf(e.remainingCifXaf)}</span>
                </div>
                <div className="text-[11px] text-slate-500">{e.beneficiary} · Éch. {e.validUntil}</div>
              </div>
            ))}
            <div className="pt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
              <PackageCheck className="w-3.5 h-3.5 text-sovereign-800" />
              Espace strictement isolé RBAC — la saisie technique DAU est réservée aux CDA mandatés.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

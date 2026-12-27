import React from 'react';
import { AlertTriangle, ShieldCheck, Truck } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatXaf } from '../utils/taxEngine';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';

export const ExemptionsTransitScreen: React.FC = () => {
  const { exemptions, bonds } = useApp();

  const exemptionTable = useTableState(exemptions, {
    initialPageSize: 6,
    searchFn: (e, q) =>
      e.beneficiary.toLowerCase().includes(q) ||
      e.instrumentRef.toLowerCase().includes(q) ||
      e.niu.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q),
    filterFn: (e, f) => e.category === f,
  });

  const bondTable = useTableState(bonds, {
    initialPageSize: 5,
    searchFn: (b, q) =>
      b.bondRef.toLowerCase().includes(q) ||
      b.traderName.toLowerCase().includes(q) ||
      b.guarantorBank.toLowerCase().includes(q),
    filterFn: (b, f) => b.status === f,
  });

  const categories = Array.from(new Set(exemptions.map((e) => e.category)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-sovereign-900">
          Quotas d’Exonérations (ONU / MINUSCA / ONG) &amp; Cautions Transit Régional (T1)
        </h1>
        <p className="text-xs text-slate-500">
          Traçabilité intégrale du manque à gagner fiscal et apurement automatique des cautions bancaires tournantes CEMAC
        </p>
      </div>

      {/* Section 1: Exemptions */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Registre Numérique des Quotas d’Exonération Statutaire (MFB / DGDDI)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">Validation 4-Yeux obligatoire</span>
        </div>

        <TableToolbar
          search={exemptionTable.search}
          onSearchChange={exemptionTable.setSearch}
          placeholder="Rechercher bénéficiaire, instrument MFB, NIU, catégorie…"
          filter={exemptionTable.filter}
          onFilterChange={exemptionTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Toutes les catégories' },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
          totalCount={exemptionTable.totalItems}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5">
          {exemptionTable.pageItems.length === 0 ? (
            <div className="md:col-span-3 py-8 text-center text-xs text-slate-400">
              Aucun quota d’exonération trouvé.
            </div>
          ) : (
            exemptionTable.pageItems.map((e) => {
              const usedPct = Math.round(((e.maxCifXaf - e.remainingCifXaf) / e.maxCifXaf) * 100);
              return (
                <div key={e.id} className="rounded-lg border border-[#D8E0E8] p-4 space-y-3 bg-white">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-sovereign-100 text-sovereign-900 font-condensed text-[10px] uppercase font-bold">
                      {e.category}
                    </span>
                    <span className="font-mono text-[10px] text-emerald-700 font-semibold">Éch. {e.validUntil}</span>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-sovereign-900">{e.beneficiary}</div>
                    <div className="font-mono text-[11px] text-sovereign-700 mt-0.5">{e.instrumentRef}</div>
                    <div className="font-mono text-[10px] text-slate-500">NIU: {e.niu}</div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-500">Solde Quota CAF</span>
                      <span className="font-mono font-bold text-sovereign-900">{usedPct}% consommé</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${usedPct}%` }} />
                    </div>
                    <div className="mt-1.5 flex justify-between font-mono text-[10px] text-slate-600">
                      <span>Dispo: {formatXaf(e.remainingCifXaf)}</span>
                      <span>Plafond: {formatXaf(e.maxCifXaf)}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <TablePagination
          page={exemptionTable.page}
          totalPages={exemptionTable.totalPages}
          pageSize={exemptionTable.pageSize}
          totalItems={exemptionTable.totalItems}
          onPageChange={exemptionTable.setPage}
          onPageSizeChange={exemptionTable.setPageSize}
        />
      </div>

      {/* Section 2: Revolving Security Bonds */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-sovereign-800" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Cautions Bancaires Tournantes · Régimes Suspensifs (Transit T1 &amp; Entrepôts IM7)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-slate-500">Plafond garanti contrôlé automatiquement</span>
        </div>

        <TableToolbar
          search={bondTable.search}
          onSearchChange={bondTable.setSearch}
          placeholder="Rechercher réf. caution, commissionnaire, banque garante…"
          filter={bondTable.filter}
          onFilterChange={bondTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Toutes les cautions' },
            { value: 'ACTIVE', label: 'Conformes' },
            { value: 'ALERT_OVERDUE', label: 'Transit hors délai' },
          ]}
          totalCount={bondTable.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Réf. Caution</th>
                <th className="py-2.5 px-4">Commissionnaire &amp; Banque Garante</th>
                <th className="py-2.5 px-4 text-right">Plafond Principal</th>
                <th className="py-2.5 px-4 text-right">Engagé (T1 Actifs)</th>
                <th className="py-2.5 px-4">Utilisation</th>
                <th className="py-2.5 px-4">Statut Apurement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bondTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucune caution bancaire trouvée.
                  </td>
                </tr>
              ) : (
                bondTable.pageItems.map((b) => {
                  const pct = Math.round((b.encumberedXaf / b.principalXaf) * 100);
                  return (
                    <tr key={b.id} className="hover:bg-sovereign-50/50">
                      <td className="py-3 px-4 font-mono font-bold text-sovereign-900">{b.bondRef}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#102030]">{b.traderName}</div>
                        <div className="text-[11px] text-slate-500">{b.guarantorBank} · Exp. {b.expiresAt}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold">{formatXaf(b.principalXaf)}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-sovereign-900">
                        {formatXaf(b.encumberedXaf)}
                        <div className="text-[10px] font-normal text-slate-500">{b.activeT1Count} T1 en cours</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="w-32 h-2 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${pct > 80 ? 'bg-rose-600' : 'bg-sovereign-800'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="font-mono text-[10px] text-slate-600 mt-0.5">{pct}% engagé</div>
                      </td>
                      <td className="py-3 px-4">
                        {b.status === 'ALERT_OVERDUE' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold text-[11px]">
                            <AlertTriangle className="w-3 h-3" /> 1 Transit Hors Délai
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">
                            Conforme
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={bondTable.page}
          totalPages={bondTable.totalPages}
          pageSize={bondTable.pageSize}
          totalItems={bondTable.totalItems}
          onPageChange={bondTable.setPage}
          onPageSizeChange={bondTable.setPageSize}
        />
      </div>
    </div>
  );
};

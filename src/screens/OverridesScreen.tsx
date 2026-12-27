import React, { useState } from 'react';
import { CheckCircle2, FileText, Lock, ShieldAlert, XCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';

export const OverridesScreen: React.FC = () => {
  const { overrides, resolveOverride } = useApp();
  const [simulateSameUser, setSimulateSameUser] = useState(false);

  const overrideTable = useTableState(overrides, {
    initialPageSize: 5,
    searchFn: (o, q) =>
      o.dauRef.toLowerCase().includes(q) ||
      o.type.toLowerCase().includes(q) ||
      o.makerName.toLowerCase().includes(q) ||
      o.justification.toLowerCase().includes(q),
    filterFn: (o, f) => o.status === f,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Console Dérogations 4-Yeux (Maker-Checker · Anti-Corruption)
          </h1>
          <p className="text-xs text-slate-500">
            Rétrogradation Circuit Rouge, rectification post-enregistrement et exonération exigent 2 signatures FIDO2 indépendantes
          </p>
        </div>

        {/* Interactive Security Demo Switch */}
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md bg-rose-50 border border-rose-200 text-xs font-medium text-rose-900 cursor-pointer">
          <input
            type="checkbox"
            checked={simulateSameUser}
            onChange={(e) => setSimulateSameUser(e.target.checked)}
            className="rounded border-rose-400"
          />
          Tester tentative auto-validation (Maker = Checker)
        </label>
      </div>

      {simulateSameUser && (
        <div className="rounded-lg bg-[#FCE8E6] border border-[#F5B7B1] px-4 py-3 text-xs text-[#7F1D1D] flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>
            <strong>Simulation active :</strong> Cliquer sur « Approuver » simule une approbation par le même agent / même poste. La règle de double contrôle indépendant (4-Yeux) bloquera l’opération et alertera l’Inspection Interne.
          </span>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <TableToolbar
          search={overrideTable.search}
          onSearchChange={overrideTable.setSearch}
          placeholder="Rechercher DAU, type dérogation, initiateur, motif…"
          filter={overrideTable.filter}
          onFilterChange={overrideTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Toutes les dérogations' },
            { value: 'PENDING', label: 'En attente' },
            { value: 'APPROVED', label: 'Approuvées' },
            { value: 'REJECTED', label: 'Rejetées' },
          ]}
          totalCount={overrideTable.totalItems}
        />
      </div>

      <div className="space-y-4">
        {overrideTable.pageItems.length === 0 ? (
          <div className="bg-white rounded-lg shadow-native py-10 text-center text-xs text-slate-400">
            Aucune demande de dérogation trouvée.
          </div>
        ) : (
          overrideTable.pageItems.map((o) => (
          <div key={o.id} className="bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-sovereign-900 text-white">
                  {o.type}
                </span>
                <span className="font-mono text-sm font-bold text-sovereign-900">{o.dauRef}</span>
                <span className="text-[11px] text-slate-500">· Soumis le {o.createdAt}</span>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  o.status === 'PENDING'
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : o.status === 'APPROVED'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-red-50 text-red-800 border-red-200'
                }`}
              >
                {o.status === 'PENDING' ? 'En attente Checker Indépendant' : o.status}
              </span>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {/* Side-by-Side Diff */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-md border border-rose-200 bg-rose-50/40 p-3">
                  <div className="font-condensed text-[10px] uppercase tracking-wider font-bold text-rose-800">
                    VALEUR AVANT (ÉTAT ACTUEL)
                  </div>
                  <div className="mt-1 font-medium text-rose-950 line-through decoration-rose-400">
                    {o.beforeVal}
                  </div>
                </div>
                <div className="rounded-md border border-emerald-200 bg-emerald-50/40 p-3">
                  <div className="font-condensed text-[10px] uppercase tracking-wider font-bold text-emerald-800">
                    VALEUR PROPOSÉE PAR LE MAKER
                  </div>
                  <div className="mt-1 font-semibold text-emerald-950">{o.proposedVal}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-50 rounded-md p-3 border border-slate-200">
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">
                    Initiateur (Maker · Signé FIDO2)
                  </div>
                  <div className="font-semibold text-sovereign-900 mt-0.5">
                    {o.makerName} ({o.makerId})
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {o.makerStation} · IP {o.makerIp}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">
                    Pièce Justificative Obligatoire
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-sovereign-800 mt-0.5">
                    <FileText className="w-3.5 h-3.5" /> {o.evidenceDoc}
                  </div>
                </div>
              </div>

              <div className="text-slate-700">
                <strong className="text-sovereign-900">Justification : </strong>
                {o.justification}
              </div>

              {o.status === 'PENDING' ? (
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2">
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-sovereign-800" />
                    Valideur actif :{' '}
                    <strong className="text-sovereign-900">
                      {simulateSameUser ? `${o.makerName} (MÊME AGENT ⚠)` : 'Dir. Rég. H. Touadéra (Bangui HQ)'}
                    </strong>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => resolveOverride(o.id, 'REJECTED', false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-rose-300 text-rose-800 hover:bg-rose-50 font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Rejeter
                    </button>
                    <button
                      onClick={() => resolveOverride(o.id, 'APPROVED', simulateSameUser)}
                      className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approuver &amp; Signer (FIDO2)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="pt-2 border-t border-slate-100 text-[11px] text-emerald-800 font-medium">
                  ✓ Résolu par Checker indépendant : <strong>{o.checkerName}</strong>
                </div>
              )}
            </div>
          </div>
        ))
        )}
      </div>

      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <TablePagination
          page={overrideTable.page}
          totalPages={overrideTable.totalPages}
          pageSize={overrideTable.pageSize}
          totalItems={overrideTable.totalItems}
          onPageChange={overrideTable.setPage}
          onPageSizeChange={overrideTable.setPageSize}
        />
      </div>
    </div>
  );
};

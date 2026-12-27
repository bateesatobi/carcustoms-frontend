import React from 'react';
import { Building2, CheckCircle2, Clock, Eye, XCircle } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DauStatusBadge, LaneBadge } from '../components/Badges';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const PgaGuceScreen: React.FC = () => {
  const { declarations, approveLpco, setScreen } = useApp();

  const lpcoRows = declarations.flatMap((d) =>
    d.pgaHolds.map((p) => ({
      dau: d,
      lpco: p,
    }))
  );

  const table = useTableState(lpcoRows, {
    initialPageSize: 10,
    searchFn: (r, q) =>
      r.lpco.agencyName.toLowerCase().includes(q) ||
      r.lpco.pgaCode.toLowerCase().includes(q) ||
      r.lpco.certRef.toLowerCase().includes(q) ||
      r.dau.dauRef.toLowerCase().includes(q) ||
      r.dau.importerName.toLowerCase().includes(q) ||
      r.dau.hsCode.toLowerCase().includes(q),
    filterFn: (r, f) => r.lpco.status === f,
  });

  const pendingCount = lpcoRows.filter((r) => r.lpco.status === 'PENDING').length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Guichet Unique du Commerce Extérieur (GUCE · Agences Partenaires PGA)
          </h1>
          <p className="text-xs text-slate-500">
            Permis électroniques (LPCO) : Commerce DPIV · BEAC Domiciliation FX · Mines Kimberley · Eaux &amp; Forêts FLEGT · Santé · Agriculture
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5" /> {pendingCount} permis en attente d’approbation
        </span>
      </div>

      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <TableToolbar
          search={table.search}
          onSearchChange={table.setSearch}
          placeholder="Rechercher agence PGA, certificat LPCO, DAU, importateur, SH…"
          filter={table.filter}
          onFilterChange={table.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les permis' },
            { value: 'PENDING', label: 'En attente' },
            { value: 'APPROVED', label: 'Approuvés' },
            { value: 'REJECTED', label: 'Rejetés' },
          ]}
          totalCount={table.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2.5 px-4">Agence Partenaire (PGA)</th>
                <th className="py-2.5 px-4">Réf. Certificat LPCO</th>
                <th className="py-2.5 px-4">DAU &amp; Marchandise (SH)</th>
                <th className="py-2.5 px-4">Statut DAU / Circuit</th>
                <th className="py-2.5 px-4">Décision PGA</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucun permis LPCO trouvé.
                  </td>
                </tr>
              ) : (
                table.pageItems.map(({ dau, lpco }) => (
                  <tr key={lpco.id} className="hover:bg-sovereign-50/50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2 font-semibold text-sovereign-900">
                        <Building2 className="w-3.5 h-3.5 text-sovereign-700" />
                        {lpco.agencyName}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">{lpco.pgaCode}</div>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-sovereign-900">
                      {lpco.certRef}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-[11px] font-semibold text-sovereign-800">{dau.dauRef}</div>
                      <div className="text-[11px] text-slate-600 truncate max-w-[230px]">
                        SH {dau.hsCode} · {dau.importerName}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <DauStatusBadge status={dau.status} />
                        <LaneBadge lane={dau.lane} />
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {lpco.status === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> Approuvé
                        </span>
                      ) : lpco.status === 'REJECTED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-50 text-red-800 border border-red-200 font-semibold text-[11px]">
                          <XCircle className="w-3 h-3" /> Rejeté
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[11px]">
                          <Clock className="w-3 h-3" /> Bloque Mainlevée
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <RowActionsMenu
                        items={[
                          ...(lpco.status === 'PENDING'
                            ? [
                                {
                                  label: 'Approuver le permis',
                                  icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                                  onClick: () => approveLpco(dau.id, lpco.id, 'APPROVED'),
                                },
                                {
                                  label: 'Rejeter le permis',
                                  icon: <XCircle className="w-3.5 h-3.5" />,
                                  danger: true,
                                  onClick: () => approveLpco(dau.id, lpco.id, 'REJECTED'),
                                },
                              ]
                            : []),
                          {
                            label: 'Consulter la DAU',
                            icon: <Eye className="w-3.5 h-3.5" />,
                            onClick: () => setScreen('declarations'),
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
    </div>
  );
};

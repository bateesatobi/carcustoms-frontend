import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Plus, Power, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { TradeEntity } from '../types';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const RegistryMandatesScreen: React.FC = () => {
  const { entities, mandates, registerEntity, toggleMandateStatus, createMandate } = useApp();
  const [legalName, setLegalName] = useState('Oubangui Solar Distribution SARL');
  const [niu, setNiu] = useState('CF-NIU-00948120D');
  const [rccm, setRccm] = useState('CF-BGF-2026-B-0842');
  const [role, setRole] = useState<TradeEntity['role']>('IMPORTER');
  const [showAdd, setShowAdd] = useState(false);

  const entityTable = useTableState(entities, {
    initialPageSize: 5,
    searchFn: (e, q) =>
      e.niu.toLowerCase().includes(q) ||
      e.rccm.toLowerCase().includes(q) ||
      e.legalName.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q) ||
      (e.licenseNo ?? '').toLowerCase().includes(q) ||
      (e.territory ?? '').toLowerCase().includes(q),
    filterFn: (e, f) => e.role === f,
  });

  const mandateTable = useTableState(mandates, {
    initialPageSize: 5,
    searchFn: (m, q) =>
      m.importerName.toLowerCase().includes(q) ||
      m.importerNiu.toLowerCase().includes(q) ||
      m.brokerName.toLowerCase().includes(q) ||
      m.brokerLicense.toLowerCase().includes(q),
    filterFn: (m, f) => m.status === f,
  });

  const handleOnboard = (e: React.FormEvent) => {
    e.preventDefault();
    registerEntity({
      niu,
      rccm,
      legalName,
      role,
      country: 'CF',
      dgidStatus: 'ACTIVE',
    });
    setShowAdd(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Registre Unifié des Acteurs, Validation NIU (DGID/GUFE) &amp; Mandats CDA
          </h1>
          <p className="text-xs text-slate-500">
            Immatriculation NIU temps réel · Agréments Commissionnaires (CDA) · Territoires Mandataires BESC · Délégations numériques
          </p>
        </div>
        <button
          onClick={() => setShowAdd(!showAdd)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
        >
          <Plus className="w-3.5 h-3.5" /> Immatriculer un Opérateur (Vérif. DGID)
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleOnboard} className="bg-white rounded-lg shadow-native p-5 border border-sovereign-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs">
          <div className="sm:col-span-2">
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Raison Sociale</label>
            <input value={legalName} onChange={(e) => setLegalName(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">NIU DGID</label>
            <input value={niu} onChange={(e) => setNiu(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Rôle</label>
            <select value={role} onChange={(e) => setRole(e.target.value as TradeEntity['role'])} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white">
              <option value="IMPORTER">Importateur</option>
              <option value="EXPORTER">Exportateur</option>
              <option value="BROKER_CDA">Commissionnaire (CDA)</option>
              <option value="MANDATAIRE_BESC">Mandataire BESC</option>
              <option value="DIPLOMATIC_UN">ONU / Diplomatique</option>
            </select>
          </div>
          <button type="submit" className="py-2 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold">
            Valider NIU &amp; Activer
          </button>
        </form>
      )}

      {/* Entities Table */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex items-center gap-2">
          <Users className="w-4 h-4 text-sovereign-800" />
          <h2 className="text-sm font-bold text-sovereign-900">Opérateurs Économiques, CDA &amp; Mandataires ({entities.length})</h2>
        </div>
        <TableToolbar
          search={entityTable.search}
          onSearchChange={entityTable.setSearch}
          placeholder="Rechercher NIU, RCCM, raison sociale, agrément CDA…"
          filter={entityTable.filter}
          onFilterChange={entityTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les rôles' },
            { value: 'IMPORTER', label: 'Importateur' },
            { value: 'EXPORTER', label: 'Exportateur' },
            { value: 'BROKER_CDA', label: 'Commissionnaire (CDA)' },
            { value: 'MANDATAIRE_BESC', label: 'Mandataire BESC' },
            { value: 'DIPLOMATIC_UN', label: 'ONU / Diplomatique' },
          ]}
          totalCount={entityTable.totalItems}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">NIU / RCCM</th>
                <th className="py-2.5 px-4">Raison Sociale</th>
                <th className="py-2.5 px-4">Rôle &amp; Agrément / Territoire</th>
                <th className="py-2.5 px-4">Statut DGID</th>
                <th className="py-2.5 px-4 text-right">Score Risque</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entityTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Aucun opérateur trouvé.
                  </td>
                </tr>
              ) : (
                entityTable.pageItems.map((e) => (
                  <tr key={e.id} className="hover:bg-sovereign-50/40">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-sovereign-900">{e.niu}</div>
                      <div className="font-mono text-[10px] text-slate-500">{e.rccm}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#102030]">{e.legalName}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-sovereign-100 text-sovereign-900 font-mono text-[10px] font-semibold">
                        {e.role}
                      </span>
                      {(e.licenseNo || e.territory) && (
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {e.licenseNo} {e.territory ? `· ${e.territory}` : ''}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" /> {e.dgidStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold">
                      <span className={e.riskScore > 60 ? 'text-rose-700' : 'text-emerald-700'}>{e.riskScore}/100</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={entityTable.page}
          totalPages={entityTable.totalPages}
          pageSize={entityTable.pageSize}
          totalItems={entityTable.totalItems}
          onPageChange={entityTable.setPage}
          onPageSizeChange={entityTable.setPageSize}
        />
      </div>

      {/* Digital Broker Mandates */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-sovereign-800" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Mandats Numériques Importateur → Commissionnaire en Douane Agréé (CDA)
            </h2>
          </div>
          <button
            onClick={() =>
              createMandate({
                importerNiu: 'CF-NIU-00491827A',
                importerName: 'Société Bangui Industrie SA',
                brokerName: 'Lobaye Transit Agréé',
                brokerLicense: 'CDA-RCA-2026-022',
                allowedRegimes: ['EX1', 'T1'],
                validFrom: '2026-12-24',
                validTo: '2027-12-31',
              })
            }
            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
          >
            <UserCheck className="w-3.5 h-3.5" /> Accorder Nouveau Mandat
          </button>
        </div>

        <TableToolbar
          search={mandateTable.search}
          onSearchChange={mandateTable.setSearch}
          placeholder="Rechercher importateur, CDA, agrément…"
          filter={mandateTable.filter}
          onFilterChange={mandateTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les mandats' },
            { value: 'ACTIVE', label: 'Actifs' },
            { value: 'REVOKED', label: 'Révoqués' },
          ]}
          totalCount={mandateTable.totalItems}
        />

        <div className="divide-y divide-slate-100 text-xs">
          {mandateTable.pageItems.length === 0 ? (
            <div className="py-8 text-center text-slate-400">Aucun mandat trouvé.</div>
          ) : (
            mandateTable.pageItems.map((m) => (
              <div key={m.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-sovereign-900">
                    {m.importerName} <span className="text-slate-400">→</span> {m.brokerName}{' '}
                    <span className="font-mono text-[11px] text-sovereign-700">({m.brokerLicense})</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-mono">
                    Régimes : {m.allowedRegimes.join(', ')} · Validité : {m.validFrom} → {m.validTo}
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-2 py-0.5 rounded font-semibold text-[11px] border ${
                      m.status === 'ACTIVE'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {m.status === 'ACTIVE' ? 'Mandat Actif' : 'Révoqué'}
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
            ))
          )}
        </div>

        <TablePagination
          page={mandateTable.page}
          totalPages={mandateTable.totalPages}
          pageSize={mandateTable.pageSize}
          totalItems={mandateTable.totalItems}
          onPageChange={mandateTable.setPage}
          onPageSizeChange={mandateTable.setPageSize}
        />

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center gap-2 text-[11px] text-slate-600">
          <ShieldCheck className="w-4 h-4 text-sovereign-800 shrink-0" />
          <span>
            Tout dépôt de DAU par un CDA sans mandat actif ou sur un régime non autorisé est bloqué automatiquement par le système.
          </span>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Building2, CheckCircle2, CreditCard, Landmark, Lock, Printer, RefreshCw, Smartphone } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { NupAssessment } from '../types';
import { formatXaf } from '../utils/taxEngine';
import { openOfficialNupReceiptPdf } from '../utils/officialDocuments';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const PaymentsScreen: React.FC = () => {
  const { assessments, settleNup, simulateDuplicateWebhook } = useApp();
  const [payingNup, setPayingNup] = useState<NupAssessment | null>(null);
  const [channel, setChannel] = useState<NonNullable<NupAssessment['channel']>>('ECOBANK_RTGS');

  const table = useTableState(assessments, {
    initialPageSize: 10,
    searchFn: (a, q) =>
      a.nup.toLowerCase().includes(q) ||
      a.refNumber.toLowerCase().includes(q) ||
      a.payerName.toLowerCase().includes(q) ||
      a.payerNiu.toLowerCase().includes(q) ||
      (a.bankTxRef ?? '').toLowerCase().includes(q),
    filterFn: (a, f) => a.status === f || a.type === f,
  });

  const totalCollected = assessments
    .filter((a) => a.status === 'SETTLED')
    .reduce((s, a) => s + a.amountDueXaf, 0);
  const totalPending = assessments
    .filter((a) => a.status === 'PENDING')
    .reduce((s, a) => s + a.amountDueXaf, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Trésor Public, Liquidations &amp; Paiements Électroniques (NUP · ISO 20022)
          </h1>
          <p className="text-xs text-slate-500">
            Règlements idempotents Banques Commerciales · GIMAC · BEAC RTGS · Crédit d’Enlèvement · Ventilation DGDDI / DGID / CEMAC
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-sovereign-900 text-white font-mono text-[11px]">
          <Lock className="w-3 h-3 text-gold-500" /> Grand-Livre Immuable Protégé
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
            Recettes Encaissées (Trésor RCA)
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {formatXaf(totalCollected)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Quittances certifiées ISO 20022 camt.054</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
            Liquidations NUP en Attente
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-amber-800 tabular-nums">
            {formatXaf(totalPending)}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">Sélectivité déclenchée dès encaissement</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
            Solde Crédit d’Enlèvement (CDA-014)
          </div>
          <div className="mt-1.5 font-mono text-2xl font-bold text-sovereign-900 tabular-nums">
            32 400 000 XAF
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Garanti Ecobank Centrafrique · Actif</div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <TableToolbar
          search={table.search}
          onSearchChange={table.setSearch}
          placeholder="Rechercher NUP, DAU, redevable, NIU, réf. banque…"
          filter={table.filter}
          onFilterChange={table.setFilter}
          filterOptions={[
            { value: 'ALL', label: `Toutes (${assessments.length})` },
            { value: 'PENDING', label: 'En attente' },
            { value: 'SETTLED', label: 'Encaissé' },
            { value: 'DAU_PRIMARY', label: 'DAU Primaire' },
            { value: 'DAU_SUPPLEMENTARY', label: 'Redressement' },
            { value: 'PCA_RECOVERY', label: 'Recouvrement PCA' },
          ]}
          totalCount={table.totalItems}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                <th className="py-2.5 px-4">Numéro Unique de Paiement (NUP)</th>
                <th className="py-2.5 px-4">Type &amp; Référence</th>
                <th className="py-2.5 px-4">Redevable</th>
                <th className="py-2.5 px-4 text-right">Montant (XAF)</th>
                <th className="py-2.5 px-4">Ventilation Trésor</th>
                <th className="py-2.5 px-4">Statut / Canal</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.paginated.map((a) => (
                <tr key={a.id} className="hover:bg-sovereign-50/50">
                  <td className="py-3 px-4">
                    <div className="font-mono font-bold text-sovereign-900">{a.nup}</div>
                    <div className="text-[10px] text-slate-500">Éch. {a.expiresAt}</div>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold ${
                        a.type === 'DAU_SUPPLEMENTARY' || a.type === 'PCA_RECOVERY'
                          ? 'bg-orange-100 text-orange-900'
                          : 'bg-sovereign-100 text-sovereign-900'
                      }`}
                    >
                      {a.type}
                    </span>
                    <div className="font-mono text-[11px] text-slate-600 mt-0.5">{a.refNumber}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#102030]">{a.payerName}</div>
                    <div className="font-mono text-[10px] text-slate-500">{a.payerNiu}</div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-bold tabular-nums text-sovereign-900">
                    {formatXaf(a.amountDueXaf)}
                  </td>
                  <td className="py-3 px-4 text-[10px] font-mono text-slate-600">
                    <div>DGDDI: {formatXaf(a.split.dgddiXaf)}</div>
                    {a.split.dgidIsXaf ? <div>DGID IS: {formatXaf(a.split.dgidIsXaf)}</div> : null}
                    {a.split.cemacTciXaf > 0 && <div>CEMAC TCI: {formatXaf(a.split.cemacTciXaf)}</div>}
                  </td>
                  <td className="py-3 px-4">
                    {a.status === 'SETTLED' ? (
                      <div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" /> Encaissé
                        </span>
                        <div className="font-mono text-[10px] text-slate-500 mt-0.5">{a.bankTxRef}</div>
                      </div>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold text-[11px]">
                        En attente
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <RowActionsMenu
                      items={[
                        {
                          label: 'Quittance / Avis PDF A4',
                          icon: <Printer className="w-3.5 h-3.5" />,
                          onClick: () => openOfficialNupReceiptPdf(a),
                        },
                        ...(a.status === 'PENDING'
                          ? [
                              {
                                label: 'Simuler Paiement',
                                icon: <CreditCard className="w-3.5 h-3.5" />,
                                onClick: () => setPayingNup(a),
                              },
                            ]
                          : [
                              {
                                label: 'Vérifier Protection Doublon',
                                icon: <RefreshCw className="w-3.5 h-3.5" />,
                                onClick: () => simulateDuplicateWebhook(a.nup),
                              },
                            ]),
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <TablePagination
          page={table.page}
          totalPages={table.totalPages}
          totalItems={table.totalItems}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
        />
      </div>

      {payingNup && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/45 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-modal border border-slate-200 w-full max-w-md overflow-hidden animate-view">
            <div className="bg-sovereign-900 text-white px-5 py-3.5">
              <div className="font-condensed text-[10px] uppercase tracking-widest text-gold-500 font-bold">
                PASSERELLE TRÉSOR · ISO 20022 CAMT.054
              </div>
              <div className="font-mono text-sm font-bold mt-0.5">{payingNup.nup}</div>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="rounded-lg bg-sovereign-50 border border-sovereign-100 p-3.5 flex items-center justify-between">
                <div>
                  <div className="text-slate-600">{payingNup.payerName}</div>
                  <div className="font-mono text-[11px] text-slate-500">{payingNup.refNumber}</div>
                </div>
                <div className="font-mono text-base font-bold text-sovereign-900">
                  {formatXaf(payingNup.amountDueXaf)}
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { id: 'ECOBANK_RTGS', label: 'Ecobank Centrafrique · BEAC RTGS (ISO 20022)', icon: <Landmark className="w-4 h-4" /> },
                  { id: 'BGFI_COUNTER', label: 'BGFI Bank / CBCA · Guichet Bancaire mTLS', icon: <Building2 className="w-4 h-4" /> },
                  { id: 'GIMAC_MOBILE', label: 'GIMAC Interbancaire / Mobile Money', icon: <Smartphone className="w-4 h-4" /> },
                  { id: 'CREDIT_ENLEVEMENT', label: 'Compte Prépayé / Crédit d’Enlèvement CDA', icon: <CreditCard className="w-4 h-4" /> },
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className={`flex items-center gap-3 p-3 rounded-md border cursor-pointer transition-colors ${
                      channel === opt.id
                        ? 'border-sovereign-800 bg-sovereign-50 text-sovereign-900 font-semibold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="channel"
                      checked={channel === opt.id}
                      onChange={() => setChannel(opt.id as NonNullable<NupAssessment['channel']>)}
                    />
                    <span className="text-sovereign-800">{opt.icon}</span>
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button onClick={() => setPayingNup(null)} className="px-3.5 py-2 rounded border border-slate-300 text-slate-600">
                  Annuler
                </button>
                <button
                  onClick={() => {
                    settleNup(payingNup.nup, channel);
                    setPayingNup(null);
                  }}
                  className="px-4 py-2 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                >
                  Confirmer le Règlement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

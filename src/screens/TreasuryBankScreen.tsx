import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Code2,
  CreditCard,
  Download,
  Landmark,
  Lock,
  RefreshCw,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { formatXaf } from '../utils/taxEngine';
import { downloadCsvTemplate } from '../utils/officialDocuments';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const TreasuryBankScreen: React.FC = () => {
  const { assessments, bonds, reconcileTreasuryBatch, simulateDuplicateWebhook, refreshWorkspace, pushToast } = useApp();
  const [showXml, setShowXml] = useState(false);
  const [csvBank, setCsvBank] = useState('Ecobank Centrafrique');
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvReport, setCsvReport] = useState<{
    bankName: string;
    totalRows: number;
    settledCount: number;
    duplicateCount: number;
    errorCount: number;
    results: { line: number; nup: string; status: string; detail?: string }[];
  } | null>(null);

  const handleBankCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvBusy(true);
    const res = await goApi.importPaymentsCsv(csvBank, text);
    setCsvBusy(false);
    e.target.value = '';
    if (!res.ok || !res.data) {
      pushToast('error', 'Erreur Import CSV Bancaire', res.error ?? 'Format CSV invalide.');
      return;
    }
    setCsvReport(res.data);
    await refreshWorkspace();
    pushToast(
      'success',
      `Relevé CSV rapproché (${res.data.settledCount} payé(s), ${res.data.duplicateCount} doublon(s))`,
      `${res.data.bankName} — Contrôle anti-doublon et grand-livre Trésor vérifiés.`
    );
  };

  const handleDownloadBankTemplate = () => {
    const pending = assessments.find((a) => a.status === 'PENDING');
    const sampleNup = pending?.nup ?? 'NUP-2026-CFBEL-0098412';
    const sampleAmt = pending?.amountDueXaf ?? 12500000;
    const csv = [
      'nup,bank_tx_reference,channel,amount_xaf',
      `${sampleNup},ECO-CSV-2026-${Date.now().toString().slice(-5)},ECOBANK_RTGS,${sampleAmt}`,
    ].join('\n');
    downloadCsvTemplate('modele-releve-bancaire-sigd-rca.csv', csv);
  };

  const settled = assessments.filter((a) => a.status === 'SETTLED');
  const sumDgddi = settled.reduce((s, a) => s + a.split.dgddiXaf, 0);
  const sumTci = settled.reduce((s, a) => s + a.split.cemacTciXaf, 0);
  const sumDgid = settled.reduce((s, a) => s + (a.split.dgidIsXaf ?? 0), 0);
  const sumCcc = settled.reduce((s, a) => s + a.split.cccBarcXaf, 0);

  const bankBatches = [
    { bank: 'Ecobank Centrafrique (BEAC RTGS)', count: 42, totalXaf: 214850000, varianceXaf: 0, status: 'PRÊT_RAPPROCHEMENT' },
    { bank: 'BGFI Bank Centrafrique (mTLS)', count: 29, totalXaf: 168420000, varianceXaf: 0, status: 'PRÊT_RAPPROCHEMENT' },
    { bank: 'GIMAC Switch Régional / Mobile Money', count: 118, totalXaf: 41950000, varianceXaf: 0, status: 'RAPPROCHÉ' },
    { bank: 'CBCA & BSIC Guichets Bangui', count: 19, totalXaf: 57280000, varianceXaf: 0, status: 'PRÊT_RAPPROCHEMENT' },
  ];

  const batchTable = useTableState(bankBatches, {
    initialPageSize: 5,
    searchFn: (b, q) => b.bank.toLowerCase().includes(q) || b.status.toLowerCase().includes(q),
    filterFn: (b, f) => b.status === f,
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Console Trésor Public, Banques Commerciales &amp; Rapprochement BEAC (ISO 20022)
          </h1>
          <p className="text-xs text-slate-500">
            Rapprochement quotidien camt.054 · Ventilation multi-comptes (DGDDI / DGID / CEMAC TCI / CCC-BARC) · Cautions &amp; Crédits d’Enlèvement
          </p>
        </div>
        <button
          onClick={() => setShowXml(!showXml)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#CFD9E3] text-xs font-mono font-semibold text-sovereign-900 hover:bg-slate-50"
        >
          <Code2 className="w-3.5 h-3.5" /> {showXml ? 'Masquer' : 'Inspecter'} ISO 20022 camt.054 XML
        </button>
      </div>

      {/* Multi-Account Beneficiary Split Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-sovereign-900 text-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase tracking-wider text-gold-500 font-bold">
            Compte Trésor / DGDDI (BEAC)
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold">{formatXaf(sumDgddi + 382400000)}</div>
          <div className="text-[10px] font-mono text-slate-300 mt-0.5">CF-BEAC-TRESOR-001</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">
            Compte DGID (Précompte IS)
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-sovereign-900">{formatXaf(sumDgid + 31200000)}</div>
          <div className="text-[10px] font-mono text-slate-500 mt-0.5">CF-DGID-ASDI-004</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">
            Compte CEMAC (TCI 1%)
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-sovereign-900">{formatXaf(sumTci + 12450000)}</div>
          <div className="text-[10px] font-mono text-slate-500 mt-0.5">CEMAC-TCI-BEAC-880</div>
        </div>
        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="font-condensed text-[11px] uppercase font-bold text-slate-500">
            CCC / BARC &amp; CEEAC-OHADA
          </div>
          <div className="mt-1.5 font-mono text-xl font-bold text-sovereign-900">{formatXaf(sumCcc + 8640000)}</div>
          <div className="text-[10px] font-mono text-slate-500 mt-0.5">Ventilation auto NUP</div>
        </div>
      </div>

      {showXml && (
        <div className="bg-sovereign-950 text-emerald-300 rounded-lg p-4 font-mono text-[11px] overflow-x-auto border border-sovereign-800">
          <div className="text-gold-500 font-bold mb-2">
            // Dernier Avis Bancaire ISO 20022 camt.054 (Signature Certifiée)
          </div>
          <pre>{`<Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.054.001.08">
  <BkToCstmrDbtCdtNtfctn><Ntfctn><Ntry>
    <Amt Ccy="XAF">14875250</Amt><CdtDbtInd>CRDT</CdtDbtInd><Sts><Cd>BOOK</Cd></Sts>
    <NtryDtls><TxDtls>
      <Refs><EndToEndId>ECO-CF-ISO20022-884920</EndToEndId></Refs>
      <RmtInf><Strd><CdtrRefInf><Ref>NUP-2026-CFBEL-0098390</Ref></CdtrRefInf></Strd></RmtInf>
    </TxDtls></NtryDtls>
  </Ntry></Ntfctn></BkToCstmrDbtCdtNtfctn>
</Document>`}</pre>
        </div>
      )}

      {/* Helper 1: Day-1 Zero-API Bank Settlement CSV Bulk Import */}
      <div className="bg-white rounded-lg shadow-native p-4 border border-sovereign-100 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-sovereign-900 flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-sovereign-800" />
              Import Relevé Bancaire CSV / Excel (Mode Jour-1 Sans API Banque)
            </div>
            <div className="text-[11px] text-slate-500">
              Importez le fichier journalier Ecobank / BGFI / GIMAC (<code className="font-mono">nup,bank_tx_reference,channel,amount_xaf</code>) pour rapprocher en masse sans risque de doublon.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={csvBank}
              onChange={(e) => setCsvBank(e.target.value)}
              className="border border-slate-300 rounded px-2.5 py-1.5 bg-white font-semibold text-sovereign-900"
            >
              <option>Ecobank Centrafrique</option>
              <option>BGFI Bank Centrafrique</option>
              <option>GIMAC / Mobile Money</option>
              <option>CBCA / Trésor Public</option>
            </select>
            <button
              type="button"
              onClick={handleDownloadBankTemplate}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CFD9E3] bg-slate-50 hover:bg-slate-100 font-semibold text-sovereign-900"
            >
              <Download className="w-3.5 h-3.5" /> Modèle CSV
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold cursor-pointer">
              <UploadCloud className="w-3.5 h-3.5" />
              {csvBusy ? 'Import en cours…' : 'Importer CSV'}
              <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void handleBankCsvUpload(e)} className="hidden" />
            </label>
          </div>
        </div>

        {csvReport && (
          <div className="rounded-md bg-slate-50 border border-slate-200 p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="font-bold text-sovereign-900">{csvReport.bankName} · {csvReport.totalRows} ligne(s)</span>
              <div className="flex items-center gap-3">
                <span className="text-emerald-700 font-bold">Encaissés: {csvReport.settledCount}</span>
                <span className="text-amber-700 font-bold">Doublons ignorés: {csvReport.duplicateCount}</span>
                <span className="text-rose-700 font-bold">Erreurs: {csvReport.errorCount}</span>
              </div>
            </div>
            <div className="max-h-28 overflow-y-auto divide-y divide-slate-200 text-[11px] font-mono">
              {csvReport.results.map((r) => (
                <div key={`${r.line}-${r.nup}`} className="py-1 flex justify-between">
                  <span>L{r.line} · {r.nup}</span>
                  <span className={r.status === 'SETTLED' ? 'text-emerald-700 font-bold' : r.status === 'ALREADY_PROCESSED' ? 'text-amber-700' : 'text-rose-700'}>
                    {r.status} {r.detail ? `(${r.detail})` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Daily Bank Reconciliation Batches */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-sovereign-900">
            <Landmark className="w-4 h-4 text-sovereign-800" />
            Rapprochement Journalier des Flux Bancaires &amp; GIMAC vs. Grand-Livre Immuable
          </div>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-700 font-bold">
            <Lock className="w-3.5 h-3.5" /> Écart Global : 0 XAF
          </span>
        </div>
        <TableToolbar
          search={batchTable.search}
          onSearchChange={batchTable.setSearch}
          placeholder="Rechercher banque partenaire, switch GIMAC, statut…"
          filter={batchTable.filter}
          onFilterChange={batchTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les lots' },
            { value: 'PRÊT_RAPPROCHEMENT', label: 'Prêt au rapprochement' },
            { value: 'RAPPROCHÉ', label: 'Rapproché BEAC' },
          ]}
          totalCount={batchTable.totalItems}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Banque / Switch Partenaire</th>
                <th className="py-2.5 px-4 text-right">Quittances (Jour)</th>
                <th className="py-2.5 px-4 text-right">Montant Cumulé (XAF)</th>
                <th className="py-2.5 px-4 text-right">Écart BEAC</th>
                <th className="py-2.5 px-4">Statut</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batchTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucun lot bancaire trouvé.
                  </td>
                </tr>
              ) : (
                batchTable.pageItems.map((b) => (
                  <tr key={b.bank} className="hover:bg-sovereign-50/40">
                    <td className="py-3 px-4 font-semibold text-sovereign-900 flex items-center gap-2">
                      <Building2 className="w-3.5 h-3.5 text-sovereign-700" />
                      {b.bank}
                    </td>
                    <td className="py-3 px-4 text-right font-mono">{b.count}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-sovereign-900">{formatXaf(b.totalXaf)}</td>
                    <td className="py-3 px-4 text-right font-mono text-emerald-700 font-bold">{formatXaf(b.varianceXaf)}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          b.status === 'RAPPROCHÉ'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {b.status === 'RAPPROCHÉ' ? 'Rapproché' : 'En attente'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <RowActionsMenu
                        items={[
                          {
                            label: 'Certifier Lot BEAC',
                            icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                            onClick: () => reconcileTreasuryBatch(b.bank),
                          },
                          {
                            label: 'Inspecter XML ISO 20022',
                            icon: <Code2 className="w-3.5 h-3.5" />,
                            onClick: () => setShowXml(true),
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
          page={batchTable.page}
          totalPages={batchTable.totalPages}
          pageSize={batchTable.pageSize}
          totalItems={batchTable.totalItems}
          onPageChange={batchTable.setPage}
          onPageSizeChange={batchTable.setPageSize}
        />
      </div>

      {/* Revolving Bonds & Credit Facilities Oversight */}
      <div className="bg-white rounded-lg shadow-native p-5 space-y-3 text-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-sovereign-900">
            <CreditCard className="w-4 h-4 text-sovereign-800" />
            Garanties Bancaires Actives (Cautions Transit T1 &amp; Crédits d’Enlèvement)
          </div>
          {settled[0] && (
            <button
              onClick={() => simulateDuplicateWebhook(settled[0].nup)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 text-[11px] font-mono text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3 h-3" /> Vérifier Protection Anti-Doublon
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {bonds.map((b) => (
            <div key={b.id} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 flex items-center justify-between">
              <div>
                <div className="font-mono font-bold text-sovereign-900">{b.bondRef}</div>
                <div className="font-semibold text-[#102030]">{b.traderName}</div>
                <div className="text-[11px] text-slate-500">{b.guarantorBank} · {b.activeT1Count} T1 actifs</div>
              </div>
              <div className="text-right font-mono">
                <div className="font-bold text-sovereign-900">{formatXaf(b.encumberedXaf)}</div>
                <div className="text-[10px] text-slate-500">/ {formatXaf(b.principalXaf)}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Download, FilePlus2, GitFork, PackageMinus, Plane, Shield, Truck, UploadCloud, Warehouse, Waves, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { formatNumber, formatXaf } from '../utils/taxEngine';
import { downloadCsvTemplate } from '../utils/officialDocuments';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const ManifestsScreen: React.FC = () => {
  const { manifests, warehouseLots, splitManifestWaybill, exWarehouseLot, setScreen, refreshWorkspace, pushToast } = useApp();
  const [tab, setTab] = useState<'MANIFESTS' | 'WAREHOUSE'>('MANIFESTS');
  const [showImport, setShowImport] = useState(false);
  const [carrierName, setCarrierName] = useState('Trans-CEMAC Corridor Express');
  const [mode, setMode] = useState<'ROAD' | 'AIR' | 'RIVER'>('ROAD');
  const [conveyanceId, setConveyanceId] = useState('CA-8820-BG / REM-204');
  const [officeCode, setOfficeCode] = useState('CFBEL');
  const [csvBusy, setCsvBusy] = useState(false);

  const manifestTable = useTableState(manifests, {
    initialPageSize: 5,
    searchFn: (m, q) =>
      m.manifestNumber.toLowerCase().includes(q) ||
      m.carrierName.toLowerCase().includes(q) ||
      m.conveyanceId.toLowerCase().includes(q) ||
      m.officeCode.toLowerCase().includes(q) ||
      m.waybills.some(
        (w) =>
          w.bolNumber.toLowerCase().includes(q) ||
          w.consignee.toLowerCase().includes(q) ||
          w.description.toLowerCase().includes(q)
      ),
    filterFn: (m, f) => m.mode === f,
  });

  const warehouseTable = useTableState(warehouseLots, {
    initialPageSize: 5,
    searchFn: (l, q) =>
      l.warehouseCode.toLowerCase().includes(q) ||
      l.im7DauRef.toLowerCase().includes(q) ||
      l.importerName.toLowerCase().includes(q) ||
      l.hsCode.toLowerCase().includes(q) ||
      l.goodsDesc.toLowerCase().includes(q),
    filterFn: (l, f) => {
      if (f === 'IN_STOCK') return l.remainingPackages > 0;
      if (f === 'CLEARED') return l.remainingPackages === 0;
      return true;
    },
  });

  const handleDownloadManifestTemplate = () => {
    const csv = [
      'bol_number,consignee,packages,gross_weight_kg,description,besc_number',
      'BOL-CSV-2026-001,Société Bangui Industrie SA,120,8400,Onduleurs solaires 10 kVA,BESC-2026-CMDOU-004192',
      'BOL-CSV-2026-002,Central Agro Import SARL,250,12500,Riz blanchi en sacs 50 kg,BESC-2026-CMDOU-004215',
    ].join('\n');
    downloadCsvTemplate('modele-manifeste-cargaison-sigd-rca.csv', csv);
  };

  const handleManifestCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvBusy(true);
    const res = await goApi.importManifestCsv({
      carrierName,
      mode,
      conveyanceId,
      officeCode,
      csvText: text,
    });
    setCsvBusy(false);
    e.target.value = '';
    if (!res.ok || !res.data) {
      pushToast('error', 'Erreur Import Manifeste CSV', res.error ?? 'Vérifiez les colonnes bol_number, consignee, packages, gross_weight_kg.');
      return;
    }
    await refreshWorkspace();
    setShowImport(false);
    pushToast(
      'success',
      `Manifeste ${res.data.manifest.manifestNumber} importé`,
      `${res.data.waybillsCount} connaissement(s) enregistrés avec succès.`
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Manifestes Multimodaux, Déconsolidation &amp; Entrepôts Sous Douane (IM7)
          </h1>
          <p className="text-xs text-slate-500">
            WCO CRI / UN-EDIFACT CUSCAR · Fractionnement Master → House B/L · Comptabilité matières entrepôts Bangui PK26 &amp; Beloko
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowImport(!showImport)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold shadow-sm"
          >
            <UploadCloud className="w-3.5 h-3.5" /> Importer Manifeste CSV
          </button>
          <div className="inline-flex rounded-md bg-white border border-[#CFD9E3] p-1 text-xs font-semibold">
            <button
              onClick={() => setTab('MANIFESTS')}
              className={`px-3 py-1 rounded ${tab === 'MANIFESTS' ? 'bg-sovereign-900 text-white' : 'text-slate-600'}`}
            >
              Manifestes &amp; Convois ({manifests.length})
            </button>
            <button
              onClick={() => setTab('WAREHOUSE')}
              className={`px-3 py-1 rounded ${tab === 'WAREHOUSE' ? 'bg-sovereign-900 text-white' : 'text-slate-600'}`}
            >
              Entrepôts Sous Douane IM7 ({warehouseLots.length})
            </button>
          </div>
        </div>
      </div>

      {showImport && (
        <div className="bg-white rounded-lg shadow-native p-4 border border-sovereign-200 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <div className="font-bold text-sovereign-900">Import en Masse de Manifeste Cargo (CSV / Excel — Mode Jour-1 Sans EDI)</div>
            <button onClick={() => setShowImport(false)} className="text-slate-400 hover:text-slate-700"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Transporteur</label>
              <input value={carrierName} onChange={(e) => setCarrierName(e.target.value)} className="mt-0.5 w-full border border-slate-300 rounded px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as 'ROAD' | 'AIR' | 'RIVER')} className="mt-0.5 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-mono">
                <option value="ROAD">ROAD (Camion)</option>
                <option value="AIR">AIR (Vol Cargo)</option>
                <option value="RIVER">RIVER (Barge Oubangui)</option>
              </select>
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Immatriculation / Vol / Barge</label>
              <input value={conveyanceId} onChange={(e) => setConveyanceId(e.target.value)} className="mt-0.5 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Bureau Douane</label>
              <select value={officeCode} onChange={(e) => setOfficeCode(e.target.value)} className="mt-0.5 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-mono">
                <option value="CFBEL">CFBEL — Beloko</option>
                <option value="CFPK26">CFPK26 — Bangui PK26</option>
                <option value="CFBG">CFBG — M’Poko</option>
                <option value="CFBGF">CFBGF — Port Fluvial</option>
              </select>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <span className="font-mono text-[10px] text-slate-500">
              Colonnes : bol_number, consignee, packages, gross_weight_kg, description, besc_number
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadManifestTemplate}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#CFD9E3] bg-slate-50 hover:bg-slate-100 font-semibold text-sovereign-900"
              >
                <Download className="w-3.5 h-3.5" /> Modèle CSV
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold cursor-pointer">
                <UploadCloud className="w-3.5 h-3.5" />
                {csvBusy ? 'Import…' : 'Choisir fichier CSV'}
                <input type="file" accept=".csv,text/csv,text/plain" onChange={(e) => void handleManifestCsvUpload(e)} className="hidden" />
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === 'MANIFESTS' ? (
        <div className="space-y-4">
          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <TableToolbar
              search={manifestTable.search}
              onSearchChange={manifestTable.setSearch}
              placeholder="Rechercher manifeste, transporteur, connaissement B/L, destinataire…"
              filter={manifestTable.filter}
              onFilterChange={manifestTable.setFilter}
              filterOptions={[
                { value: 'ALL', label: 'Tous les modes' },
                { value: 'ROAD', label: 'Route (Camion)' },
                { value: 'AIR', label: 'Aérien (Vol Cargo)' },
                { value: 'RIVER', label: 'Fluvial (Oubangui)' },
              ]}
              totalCount={manifestTable.totalItems}
            />
          </div>

          {manifestTable.pageItems.length === 0 ? (
            <div className="bg-white rounded-lg shadow-native py-10 text-center text-xs text-slate-400">
              Aucun manifeste trouvé.
            </div>
          ) : (
            manifestTable.pageItems.map((m) => (
              <div key={m.id} className="bg-white rounded-lg shadow-native overflow-hidden">
                <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-md bg-sovereign-900 text-gold-500 flex items-center justify-center">
                      {m.mode === 'AIR' ? <Plane className="w-4 h-4" /> : m.mode === 'RIVER' ? <Waves className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-sm font-bold text-sovereign-900">{m.manifestNumber}</span>
                        <span className="px-2 py-0.5 rounded bg-sovereign-100 text-sovereign-900 font-mono text-[10px] font-bold">{m.officeCode}</span>
                        {m.convoyRef && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px] font-semibold">
                            <Shield className="w-3 h-3" /> {m.convoyRef}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {m.carrierName} · Moyen: <span className="font-mono font-medium">{m.conveyanceId}</span> · Arrivée : {m.arrivalDate}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded text-[11px] font-semibold bg-white border border-slate-200 text-sovereign-900">
                    {m.status}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                        <th className="py-2 px-4">Connaissement / LTA</th>
                        <th className="py-2 px-4">BESC Lié</th>
                        <th className="py-2 px-4">Destinataire &amp; Marchandises</th>
                        <th className="py-2 px-4 text-right">Solde Colis</th>
                        <th className="py-2 px-4 text-right">Solde Poids</th>
                        <th className="py-2 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {m.waybills.map((w) => (
                        <tr key={w.bolNumber} className="hover:bg-sovereign-50/50">
                          <td className="py-2.5 px-4 font-mono font-semibold text-sovereign-900">
                            <div className="flex items-center gap-1.5">
                              {w.isSplit && <GitFork className="w-3.5 h-3.5 text-sovereign-700" />}
                              {w.bolNumber}
                            </div>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-sovereign-700">{w.bescNumber ?? '—'}</td>
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-[#102030]">{w.consignee}</div>
                            <div className="text-[11px] text-slate-500">{w.description}</div>
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono font-semibold">{w.remainingPackages} / {w.totalPackages}</td>
                          <td className="py-2.5 px-4 text-right font-mono">{formatNumber(w.remainingWeightKg)} kg</td>
                          <td className="py-2.5 px-4 text-right">
                            {w.remainingPackages > 0 ? (
                              <RowActionsMenu
                                items={[
                                  ...(w.remainingPackages >= 100
                                    ? [
                                        {
                                          label: 'Déconsolider (House B/L)',
                                          icon: <GitFork className="w-3.5 h-3.5" />,
                                          onClick: () => splitManifestWaybill(m.id, w.bolNumber, Math.floor(w.remainingPackages / 2)),
                                        },
                                      ]
                                    : []),
                                  {
                                    label: 'Apurer via Nouvelle DAU',
                                    icon: <FilePlus2 className="w-3.5 h-3.5" />,
                                    onClick: () => setScreen('dau_wizard'),
                                  },
                                ]}
                              />
                            ) : (
                              <span className="text-[11px] font-semibold text-emerald-700">Apuré 100%</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}

          <div className="bg-white rounded-lg shadow-native overflow-hidden">
            <TablePagination
              page={manifestTable.page}
              totalPages={manifestTable.totalPages}
              pageSize={manifestTable.pageSize}
              totalItems={manifestTable.totalItems}
              onPageChange={manifestTable.setPage}
              onPageSizeChange={manifestTable.setPageSize}
            />
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex items-center gap-2">
            <Warehouse className="w-4 h-4 text-sovereign-800" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Comptabilité Matières des Entrepôts Sous Douane (Régime IM7 → Sortie IM4)
            </h2>
          </div>
          <TableToolbar
            search={warehouseTable.search}
            onSearchChange={warehouseTable.setSearch}
            placeholder="Rechercher entrepôt, réf. IM7, titulaire, code SH, marchandise…"
            filter={warehouseTable.filter}
            onFilterChange={warehouseTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Tous les lots' },
              { value: 'IN_STOCK', label: 'En stock' },
              { value: 'CLEARED', label: 'Soldés 100%' },
            ]}
            totalCount={warehouseTable.totalItems}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-4">Entrepôt &amp; Réf. IM7</th>
                  <th className="py-2.5 px-4">Titulaire &amp; Marchandise</th>
                  <th className="py-2.5 px-4 text-right">Stock Restant</th>
                  <th className="py-2.5 px-4 text-right">Valeur Stockée</th>
                  <th className="py-2.5 px-4">Échéance Séjour</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {warehouseTable.pageItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Aucun lot en entrepôt trouvé.
                    </td>
                  </tr>
                ) : (
                  warehouseTable.pageItems.map((l) => (
                    <tr key={l.id} className="hover:bg-sovereign-50/40">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-sovereign-900">{l.warehouseCode}</div>
                        <div className="font-mono text-[10px] text-sovereign-700">{l.im7DauRef}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-[#102030]">{l.importerName}</div>
                        <div className="text-[11px] text-slate-500">SH {l.hsCode} · {l.goodsDesc}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-sovereign-900">
                        {l.remainingPackages} / {l.initialPackages}
                      </td>
                      <td className="py-3 px-4 text-right font-mono">{formatXaf(l.storedValueXaf)}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">{l.expiryDate}</td>
                      <td className="py-3 px-4 text-right">
                        {l.remainingPackages > 0 ? (
                          <RowActionsMenu
                            items={[
                              {
                                label: `Sortir ${Math.min(40, l.remainingPackages)} u. (IM4)`,
                                icon: <PackageMinus className="w-3.5 h-3.5" />,
                                onClick: () => exWarehouseLot(l.id, Math.min(40, l.remainingPackages)),
                              },
                              {
                                label: 'Nouvelle DAU IM4',
                                icon: <FilePlus2 className="w-3.5 h-3.5" />,
                                onClick: () => setScreen('dau_wizard'),
                              },
                            ]}
                          />
                        ) : (
                          <span className="text-emerald-700 font-semibold">Soldé 100%</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={warehouseTable.page}
            totalPages={warehouseTable.totalPages}
            pageSize={warehouseTable.pageSize}
            totalItems={warehouseTable.totalItems}
            onPageChange={warehouseTable.setPage}
            onPageSizeChange={warehouseTable.setPageSize}
          />
        </div>
      )}
    </div>
  );
};

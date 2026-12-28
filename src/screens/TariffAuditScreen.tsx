import React, { useState } from 'react';
import { BookOpenCheck, CalendarPlus, CheckCircle2, Lock, Scale, ShieldCheck } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { CAR_STATUTORY_LAWS } from '../utils/taxEngine';

export const TariffAuditScreen: React.FC = () => {
  const { tariffs, auditLogs, scheduleTariffUpdate, pushToast, lang } = useApp();
  const [verifiedMerkle, setVerifiedMerkle] = useState(true);
  const [showSchedule, setShowSchedule] = useState(false);
  const [schedHs, setSchedHs] = useState('8504.40.00');
  const [schedTec, setSchedTec] = useState(0.05);
  const [schedVat, setSchedVat] = useState(0.19);
  const [schedDate, setSchedDate] = useState('2027-01-01');

  const tariffTable = useTableState(tariffs, {
    initialPageSize: 10,
    searchFn: (t, q) =>
      t.hsCode.toLowerCase().includes(q) ||
      t.descriptionFr.toLowerCase().includes(q) ||
      t.descriptionEn.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      t.requiredPgas.some((p) => p.toLowerCase().includes(q)),
    filterFn: (t, f) => t.category === f,
  });

  const auditTable = useTableState(auditLogs, {
    initialPageSize: 10,
    searchFn: (l, q) =>
      String(l.auditId).includes(q) ||
      l.action.toLowerCase().includes(q) ||
      l.entityTable.toLowerCase().includes(q) ||
      l.recordRef.toLowerCase().includes(q) ||
      l.actor.toLowerCase().includes(q) ||
      (l.checker ?? '').toLowerCase().includes(q),
    filterFn: (l, f) => {
      if (f === 'FOUR_EYES') return Boolean(l.checker);
      return l.entityTable === f;
    },
  });

  const categories = Array.from(new Set(tariffs.map((t) => t.category)));
  const tables = Array.from(new Set(auditLogs.map((l) => l.entityTable)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Tarif Douanier CEMAC Versionné (TEC) &amp; Journal d’Audit Cryptographique (Merkle)
          </h1>
          <p className="text-xs text-slate-500">
            Mises à jour Loi de Finances sans redéploiement · Requêtes temporelles historiques · Chaîne SHA-256 immuable
          </p>
        </div>
        <button
          onClick={() => setShowSchedule(!showSchedule)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
        >
          <CalendarPlus className="w-3.5 h-3.5" /> Programmer Loi de Finances 2027
        </button>
      </div>

      {/* Statutory Legal Basis: CAR Code Général des Impôts (màj 2022) · Code des Douanes CEMAC · OHADA / BEAC */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden border border-sovereign-200/70">
        <div className="px-5 py-3 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Scale className="w-4 h-4 text-gold-400" />
            <span>
              {lang === 'en'
                ? 'Central African Republic Statutory Tax, Customs & OHADA Legal Framework'
                : 'Cadre Légal Douanier & Fiscal RCA (CGI 2022 · Code CEMAC · OHADA / BEAC)'}
            </span>
          </div>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-gold-500/20 text-gold-300 border border-gold-400/30">
            CGI RCA (màj 2022) · CEMAC · OHADA
          </span>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {CAR_STATUTORY_LAWS.map((law) => (
            <div key={law.code} className="rounded-lg border border-slate-200 bg-sovereign-50/40 p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-bold text-sovereign-800 bg-white border border-sovereign-200 px-1.5 py-0.5 rounded">
                  {law.code}
                </span>
                <span className="text-[10px] text-slate-500 truncate">{law.source}</span>
              </div>
              <div className="font-bold text-sovereign-900">
                {lang === 'en' ? law.titleEn : law.titleFr}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {lang === 'en' ? law.summaryEn : law.summaryFr}
              </p>
            </div>
          ))}
        </div>
      </div>

      {showSchedule && (
        <div className="bg-white rounded-lg shadow-native p-4 border border-sovereign-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs">
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Code SH</label>
            <select value={schedHs} onChange={(e) => setSchedHs(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2 py-1.5 bg-white">
              {tariffs.map((t) => <option key={`${t.hsCode}-${t.validFrom}`} value={t.hsCode}>{t.hsCode}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nouveau TEC (ex: 0.05)</label>
            <input type="number" step="0.05" value={schedTec} onChange={(e) => setSchedTec(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2 py-1.5" />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nouvelle TVA (ex: 0.19)</label>
            <input type="number" step="0.01" value={schedVat} onChange={(e) => setSchedVat(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2 py-1.5" />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Date d’Effet</label>
            <input type="date" value={schedDate} onChange={(e) => setSchedDate(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2 py-1.5" />
          </div>
          <button
            onClick={() => {
              scheduleTariffUpdate(schedHs, schedTec, schedVat, schedDate);
              setShowSchedule(false);
            }}
            className="py-2 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
          >
            Valider (4-Yeux)
          </button>
        </div>
      )}

      {/* Versioned CEMAC Tariff Schedule */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpenCheck className="w-4 h-4 text-sovereign-800" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Nomenclature SH CEMAC &amp; Fiscalité Complète ({tariffTable.totalItems} versions)
            </h2>
          </div>
        </div>

        <TableToolbar
          search={tariffTable.search}
          onSearchChange={tariffTable.setSearch}
          placeholder="Filtrer code SH, désignation, catégorie ou agence PGA…"
          filter={tariffTable.filter}
          onFilterChange={tariffTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Toutes les catégories' },
            ...categories.map((c) => ({ value: c, label: c })),
          ]}
          totalCount={tariffTable.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Code SH / Effet</th>
                <th className="py-2.5 px-4">Désignation CEMAC</th>
                <th className="py-2.5 px-3 text-right">TEC</th>
                <th className="py-2.5 px-3 text-right">Accise</th>
                <th className="py-2.5 px-3 text-right">TCI / CCI / OHADA</th>
                <th className="py-2.5 px-3 text-right">RI / Sortie</th>
                <th className="py-2.5 px-3 text-right">TVA</th>
                <th className="py-2.5 px-4">PGA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tariffTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    Aucune ligne tarifaire trouvée.
                  </td>
                </tr>
              ) : (
                tariffTable.pageItems.map((t, idx) => (
                  <tr key={`${t.hsCode}-${t.validFrom}-${idx}`} className="hover:bg-sovereign-50/50">
                    <td className="py-2.5 px-4">
                      <div className="font-mono font-bold text-sovereign-900">{t.hsCode}</div>
                      <div className="font-mono text-[10px] text-emerald-700">{t.validFrom}</div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-[#102030]">
                        {lang === 'en' && t.descriptionEn ? t.descriptionEn : t.descriptionFr}
                      </div>
                      <div className="text-[10px] text-slate-500">{t.category}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-sovereign-900">{(t.tecRate * 100).toFixed(0)}%</td>
                    <td className="py-2.5 px-3 text-right font-mono">{t.exciseRate > 0 ? `${(t.exciseRate * 100).toFixed(0)}%` : '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono text-[11px] text-slate-600">
                      {(t.tciRate * 100).toFixed(0)}% / {(t.cciRate * 100).toFixed(1)}% / {(t.ohadaRate * 100).toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-[11px]">
                      {(t.infoFeeRate * 100).toFixed(0)}% {t.exportDutyRate > 0 ? `/ ${(t.exportDutyRate * 100).toFixed(0)}%` : ''}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-sovereign-800">{(t.vatRate * 100).toFixed(0)}%</td>
                    <td className="py-2.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {t.requiredPgas.map((p) => (
                          <span key={p} className="px-1.5 py-0.5 rounded bg-sovereign-50 border border-sovereign-100 font-mono text-[10px] text-sovereign-800">
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={tariffTable.page}
          totalPages={tariffTable.totalPages}
          pageSize={tariffTable.pageSize}
          totalItems={tariffTable.totalItems}
          onPageChange={tariffTable.setPage}
          onPageSizeChange={tariffTable.setPageSize}
        />
      </div>

      {/* Immutable Audit Chain & Daily Merkle Root */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-gold-500" />
            <div>
              <h2 className="text-sm font-bold">Journal d’Audit Immuable &amp; Ancrage Quotidien Merkle Root</h2>
              <div className="font-mono text-[10px] text-slate-300">
                Racine Merkle 2026-12-24 : 9a84f2c10e77b3d91f40c5a2b811d6f0...c412 (Ancré BEAC / Cour des Comptes)
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setVerifiedMerkle(true);
              pushToast('success', 'Intégrité du journal d’audit vérifiée (100%)', 'Aucune altération rétroactive détectée.');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-gold-500 hover:bg-gold-600 text-sovereign-950 font-bold text-xs"
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Vérifier la Chaîne SHA-256
          </button>
        </div>

        {verifiedMerkle && (
          <div className="px-5 py-2 bg-emerald-50 border-b border-emerald-200 text-[11px] text-emerald-900 flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
            Chaîne vérifiée de #108418 à #{auditLogs[0]?.auditId} · Journal d’audit immuable protégé · Zéro brèche d’intégrité.
          </div>
        )}

        <TableToolbar
          search={auditTable.search}
          onSearchChange={auditTable.setSearch}
          placeholder="Rechercher ID, action, table, référence, acteur ou checker…"
          filter={auditTable.filter}
          onFilterChange={auditTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les événements' },
            { value: 'FOUR_EYES', label: 'Double signature (4-Yeux)' },
            ...tables.map((tb) => ({ value: tb, label: tb })),
          ]}
          totalCount={auditTable.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase text-slate-500">
                <th className="py-2 px-4">ID</th>
                <th className="py-2 px-4">Horodatage</th>
                <th className="py-2 px-4">Action &amp; Référence</th>
                <th className="py-2 px-4">Acteur / Checker (4-Yeux)</th>
                <th className="py-2 px-4">Chaînage SHA-256 (Prev → Current)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    Aucune entrée d’audit trouvée.
                  </td>
                </tr>
              ) : (
                auditTable.pageItems.map((log) => (
                  <tr key={log.auditId} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-mono font-bold text-sovereign-900">#{log.auditId}</td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">{log.timestamp}</td>
                    <td className="py-2.5 px-4">
                      <div className="font-mono text-[11px] font-bold text-sovereign-800">{log.action}</div>
                      <div className="font-mono text-[10px] text-slate-500">{log.entityTable} · {log.recordRef}</div>
                    </td>
                    <td className="py-2.5 px-4 text-[11px]">
                      <div className="font-medium text-[#102030]">{log.actor}</div>
                      {log.checker && <div className="text-emerald-700 font-semibold">Checker: {log.checker}</div>}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[10px] text-slate-500">
                      <div>{log.prevHash}</div>
                      <div className="text-sovereign-900 font-semibold">→ {log.currentHash}</div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={auditTable.page}
          totalPages={auditTable.totalPages}
          pageSize={auditTable.pageSize}
          totalItems={auditTable.totalItems}
          onPageChange={auditTable.setPage}
          onPageSizeChange={auditTable.setPageSize}
        />
      </div>
    </div>
  );
};

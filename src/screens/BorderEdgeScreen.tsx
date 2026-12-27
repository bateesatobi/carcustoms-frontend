import React, { useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Smartphone,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { QrGraphic } from '../components/QrGraphic';
import { formatXaf } from '../utils/taxEngine';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';

type SimCardType = 'VALID_BAE' | 'FORGED_QR' | 'REPLAY_GATE2' | 'SPLIT_BRAIN';

export const BorderEdgeScreen: React.FC = () => {
  const { edgeOfflineMode, setEdgeOfflineMode, offlineScans, recordOfflineScan, syncEdgeLogs, createSimpleDs } =
    useApp();

  const scanTable = useTableState(offlineScans, {
    initialPageSize: 5,
    searchFn: (s, q) =>
      s.tokenRef.toLowerCase().includes(q) ||
      s.plate.toLowerCase().includes(q) ||
      s.gate.toLowerCase().includes(q) ||
      s.outcome.toLowerCase().includes(q),
    filterFn: (s, f) => {
      if (f === 'SYNCED') return s.synced;
      if (f === 'QUEUED') return !s.synced;
      return s.outcome === f;
    },
  });

  const [tab, setTab] = useState<'SCANNER' | 'DS_SANGO'>('SCANNER');
  const [scanResult, setScanResult] = useState<{
    status: 'IDLE' | 'VALID' | 'FORGED' | 'DUPLICATE' | 'SPLIT_BRAIN';
    ref: string;
    plate: string;
    detail: string;
    ms: number;
  }>({
    status: 'IDLE',
    ref: '',
    plate: '',
    detail: 'Sélectionnez un scénario de scan QR ci-dessous pour tester le Boîtier Edge hors-ligne.',
    ms: 0,
  });

  // Simplified Small-Trader DS (Bangui-Zongo) state
  const [dsCommodity, setDsCommodity] = useState('Produits vivriers / Manioc & Huile');
  const [dsValue, setDsValue] = useState(240000);
  const [dsPhone, setDsPhone] = useState('+236 75 42 18 09');

  const unsyncedCount = offlineScans.filter((s) => !s.synced).length;

  const runScan = (kind: SimCardType) => {
    const start = performance.now();
    const elapsed = Math.max(4, Math.round(performance.now() - start + 5));

    if (kind === 'VALID_BAE') {
      setScanResult({
        status: 'VALID',
        ref: '2026-CFBG-IM4-000911',
        plate: 'UN-RCA-0418',
        detail: 'Signature Ed25519 valide · Clé publique locale JWKS vérifiée · Jeton verrouillé LOCAL_CONSUMED sur LAN Beloko.',
        ms: elapsed,
      });
      recordOfflineScan({
        tokenRef: '2026-CFBG-IM4-000911',
        tokenType: 'BAE',
        gate: 'CFBEL — Barrière Sortie 1',
        plate: 'UN-RCA-0418',
        outcome: 'VERIFIED_RELEASED',
        verifyMs: elapsed,
        synced: !edgeOfflineMode,
      });
    } else if (kind === 'FORGED_QR') {
      setScanResult({
        status: 'FORGED',
        ref: '2026-CFBEL-IM4-FAKE99',
        plate: 'CM-0011-XX',
        detail: 'Échec cryptographique Ed25519 : valeur CAF ou poids altérés sur le PDF papier. Sortie strictement bloquée.',
        ms: elapsed,
      });
      recordOfflineScan({
        tokenRef: '2026-CFBEL-IM4-FAKE99',
        tokenType: 'BAE',
        gate: 'CFBEL — Barrière Sortie 1',
        plate: 'CM-0011-XX',
        outcome: 'REJECTED_FORGED',
        verifyMs: elapsed,
        synced: !edgeOfflineMode,
      });
    } else if (kind === 'REPLAY_GATE2') {
      setScanResult({
        status: 'DUPLICATE',
        ref: '2026-CFBEL-IM4-001465',
        plate: 'CA-7710-BG (Copie)',
        detail: 'Jeton déjà consommé à la Barrière 1 (LOCAL_CONSUMED sur serveur Edge LAN). Tentative de photocopie bloquée sans Internet.',
        ms: elapsed,
      });
      recordOfflineScan({
        tokenRef: '2026-CFBEL-IM4-001465',
        tokenType: 'BAE',
        gate: 'CFBEL — Barrière Sortie 2',
        plate: 'CA-7710-BG',
        outcome: 'REJECTED_DUPLICATE_LOCAL',
        verifyMs: elapsed,
        synced: !edgeOfflineMode,
      });
    } else {
      setScanResult({
        status: 'SPLIT_BRAIN',
        ref: '2026-CFBEL-IM4-001479',
        plate: 'CM-LT-8924-K',
        detail: 'Révoqué au HQ pendant coupure WAN : journal physique conservé + alerte d’interception brigade mobile générée.',
        ms: elapsed,
      });
      recordOfflineScan({
        tokenRef: '2026-CFBEL-IM4-001479',
        tokenType: 'BAE',
        gate: 'CFBEL — Barrière Sortie 1',
        plate: 'CM-LT-8924-K',
        outcome: 'SPLIT_BRAIN_ALERT',
        verifyMs: elapsed,
        synced: false,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Borne Frontière Edge (Mode Hors-Ligne Ed25519) &amp; Kiosque DS Sängö
          </h1>
          <p className="text-xs text-slate-500">
            Vérification QR &lt; 10 ms sans connexion WAN · Verrou LAN anti-rejeu · Interface haute visibilité plein soleil (Beloko / Port Fluvial / Zongo)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setEdgeOfflineMode(!edgeOfflineMode)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold border ${
              edgeOfflineMode
                ? 'bg-[#3B2800] text-[#FFD54F] border-[#6B4A00]'
                : 'bg-white text-sovereign-900 border-[#CFD9E3]'
            }`}
          >
            {edgeOfflineMode ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5 text-emerald-600" />}
            {edgeOfflineMode ? 'Coupure WAN Simulée (Actif)' : 'Simuler Coupure Fibre WAN'}
          </button>
          <button
            onClick={syncEdgeLogs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Sync Edge ({unsyncedCount} en file)
          </button>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="inline-flex rounded-md bg-white border border-[#CFD9E3] p-1 text-xs font-semibold">
        <button
          onClick={() => setTab('SCANNER')}
          className={`px-3.5 py-1.5 rounded ${tab === 'SCANNER' ? 'bg-sovereign-900 text-white' : 'text-slate-600'}`}
        >
          1. Scanner Barrière Ed25519 (Beloko)
        </button>
        <button
          onClick={() => setTab('DS_SANGO')}
          className={`px-3.5 py-1.5 rounded ${tab === 'DS_SANGO' ? 'bg-sovereign-900 text-white' : 'text-slate-600'}`}
        >
          2. Déclaration Simplifiée DS · Sängö / FR (Bangui–Zongo)
        </button>
      </div>

      {tab === 'SCANNER' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Rugged Mobile Scanner Mockup */}
          <div className="lg:col-span-5 bg-[#0B1726] rounded-2xl p-4 shadow-modal border-4 border-[#1F3147] text-white space-y-3.5">
            <div
              className={`rounded-lg px-3 py-2 flex items-center justify-between text-xs font-bold ${
                edgeOfflineMode ? 'bg-[#3B2800] text-[#FFD54F]' : 'bg-emerald-950 text-emerald-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                {edgeOfflineMode ? <WifiOff className="w-4 h-4" /> : <Wifi className="w-4 h-4" />}
                {edgeOfflineMode ? 'MODE HORS-LIGNE (EDGE LOCAL)' : 'CONNECTÉ · BELOKO GATE 1'}
              </span>
              <span className="font-mono text-[10px]">TPM 2.0 OK</span>
            </div>

            {/* High-Contrast Sunlit Result Card */}
            <div
              className={`rounded-xl p-5 text-center space-y-2.5 border-2 ${
                scanResult.status === 'VALID'
                  ? 'bg-[#0F5132] border-emerald-400'
                  : scanResult.status === 'FORGED' || scanResult.status === 'DUPLICATE'
                  ? 'bg-[#842029] border-rose-400'
                  : scanResult.status === 'SPLIT_BRAIN'
                  ? 'bg-[#664D03] border-amber-400'
                  : 'bg-[#13263E] border-white/15'
              }`}
            >
              {scanResult.status === 'VALID' && <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-300" />}
              {(scanResult.status === 'FORGED' || scanResult.status === 'DUPLICATE') && (
                <XCircle className="w-12 h-12 mx-auto text-rose-200" />
              )}
              {scanResult.status === 'SPLIT_BRAIN' && <ShieldAlert className="w-12 h-12 mx-auto text-amber-300" />}

              <div className="font-condensed text-xl uppercase tracking-wide font-bold">
                {scanResult.status === 'IDLE' && 'PRÊT À SCANNER UN QR CODE'}
                {scanResult.status === 'VALID' && '✓ VALIDE — OUVRIR BARRIÈRE'}
                {scanResult.status === 'FORGED' && '⛔ REJETÉ — FAUX DOCUMENT'}
                {scanResult.status === 'DUPLICATE' && '⛔ BLOQUÉ — DÉJÀ UTILISÉ (LAN)'}
                {scanResult.status === 'SPLIT_BRAIN' && '⚠ CONFLIT RÉVOCATION HORS-LIGNE'}
              </div>

              {scanResult.ms > 0 && (
                <div className="font-mono text-xs bg-black/25 inline-block px-2.5 py-0.5 rounded">
                  Ed25519 vérifié en {scanResult.ms} ms · {scanResult.ref}
                </div>
              )}

              <p className="text-xs text-white/90 leading-relaxed">{scanResult.detail}</p>
            </div>

            {/* Interactive Simulation Buttons */}
            <div className="space-y-2 pt-1">
              <div className="text-[10px] font-condensed uppercase tracking-widest text-slate-400 font-bold">
                Simuler un Scan Camion à Beloko
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <button
                  onClick={() => runScan('VALID_BAE')}
                  className="py-2.5 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-semibold text-left"
                >
                  ✓ Bon à Enlever Valide
                </button>
                <button
                  onClick={() => runScan('REPLAY_GATE2')}
                  className="py-2.5 px-3 rounded-lg bg-rose-800 hover:bg-rose-700 font-semibold text-left"
                >
                  ⛔ Copie Barrière 2
                </button>
                <button
                  onClick={() => runScan('FORGED_QR')}
                  className="py-2.5 px-3 rounded-lg bg-red-900 hover:bg-red-800 font-semibold text-left"
                >
                  ⛔ PDF / QR Falsifié
                </button>
                <button
                  onClick={() => runScan('SPLIT_BRAIN')}
                  className="py-2.5 px-3 rounded-lg bg-amber-800 hover:bg-amber-700 font-semibold text-left"
                >
                  ⚠ Alerte Split-Brain
                </button>
              </div>
            </div>
          </div>

          {/* Local Edge Outbox Log */}
          <div className="lg:col-span-7 bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-sovereign-900">
                  Journal Local des Passages Frontières (Mode Hors-Ligne)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Sauvegarde locale sécurisée sur batterie solaire (autonomie 8h) · Synchronisation automatique vers Bangui
                </p>
              </div>
              <span className="font-mono text-[11px] text-sovereign-800 font-semibold">
                JWKS: dgddi-rca-hsm-2026-k1
              </span>
            </div>

            <TableToolbar
              search={scanTable.search}
              onSearchChange={scanTable.setSearch}
              placeholder="Rechercher jeton BAE, plaque, barrière, statut Ed25519…"
              filter={scanTable.filter}
              onFilterChange={scanTable.setFilter}
              filterOptions={[
                { value: 'ALL', label: 'Tous les scans' },
                { value: 'VERIFIED_RELEASED', label: 'Valides (Libérés)' },
                { value: 'REJECTED_FORGED', label: 'Rejetés (Falsifiés)' },
                { value: 'REJECTED_DUPLICATE_LOCAL', label: 'Doublons LAN' },
                { value: 'SPLIT_BRAIN_ALERT', label: 'Alertes Split-Brain' },
                { value: 'QUEUED', label: 'En file Edge' },
              ]}
              totalCount={scanTable.totalItems}
            />

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase text-slate-500">
                    <th className="py-2 px-4">Jeton / Plaque</th>
                    <th className="py-2 px-4">Barrière</th>
                    <th className="py-2 px-4">Résultat Ed25519</th>
                    <th className="py-2 px-4 text-right">Latence</th>
                    <th className="py-2 px-4">Sync HQ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {scanTable.pageItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Aucun scan Edge trouvé.
                      </td>
                    </tr>
                  ) : (
                    scanTable.pageItems.map((s) => (
                      <tr key={s.id}>
                        <td className="py-2.5 px-4">
                          <div className="font-mono font-semibold text-sovereign-900">{s.tokenRef}</div>
                          <div className="font-mono text-[10px] text-slate-500">{s.plate} · {s.scannedAt}</div>
                        </td>
                        <td className="py-2.5 px-4 text-[11px] text-slate-600">{s.gate}</td>
                        <td className="py-2.5 px-4">
                          <span
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold ${
                              s.outcome === 'VERIFIED_RELEASED'
                                ? 'bg-emerald-50 text-emerald-800'
                                : s.outcome === 'SPLIT_BRAIN_ALERT'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {s.outcome}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-sovereign-900">{s.verifyMs} ms</td>
                        <td className="py-2.5 px-4">
                          {s.synced ? (
                            <span className="text-[11px] text-emerald-700 font-semibold">✓ Synchronisé</span>
                          ) : (
                            <span className="text-[11px] text-amber-700 font-semibold">⏳ File Edge</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={scanTable.page}
              totalPages={scanTable.totalPages}
              pageSize={scanTable.pageSize}
              totalItems={scanTable.totalItems}
              onPageChange={scanTable.setPage}
              onPageSizeChange={scanTable.setPageSize}
            />
          </div>
        </div>
      ) : (
        /* Simplified Small-Trader Regime (DS) in French / Sängö */
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-6 bg-white rounded-xl shadow-panel border border-[#CFD9E3] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-800">
                  RÉGIME SIMPLIFIÉ PETITS COMMERÇANTS (≤ 1 500 000 XAF)
                </div>
                <h2 className="text-base font-bold text-sovereign-900">
                  Mbëtï tî Fûtä · Traversée Bangui – Zongo (DS)
                </h2>
              </div>
              <Smartphone className="w-6 h-6 text-sovereign-800" />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-sovereign-900 mb-1">
                  1. Kûngbä / Catégorie de Marchandise
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    'Produits vivriers / Manioc & Huile',
                    'Textiles / Pagnes & Chaussures',
                    'Pièces Moto & Quincaillerie',
                    'Poissons fumés & Produits locaux',
                  ].map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setDsCommodity(c)}
                      className={`p-2.5 rounded-md border text-left font-medium ${
                        dsCommodity === c
                          ? 'bg-sovereign-900 text-white border-sovereign-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-sovereign-900 mb-1">
                    2. Ngêrê tî Kûngbä / Valeur (XAF)
                  </label>
                  <input
                    type="number"
                    value={dsValue}
                    onChange={(e) => setDsValue(Number(e.target.value))}
                    className="w-full font-mono font-bold border border-slate-300 rounded px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-sovereign-900 mb-1">
                    Téléphone Mobile Money / SMS
                  </label>
                  <input
                    value={dsPhone}
                    onChange={(e) => setDsPhone(e.target.value)}
                    className="w-full font-mono border border-slate-300 rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-emerald-950">Droit Forfaitaire Simplifié (8%)</div>
                  <div className="text-[11px] text-emerald-800">Fûtä na Mobile Money (GIMAC / Orange / Telecel)</div>
                </div>
                <div className="font-mono text-lg font-bold text-emerald-900">
                  {formatXaf(Math.round(dsValue * 0.08))}
                </div>
              </div>

              <button
                onClick={() => createSimpleDs(dsCommodity, dsValue, dsPhone)}
                className="w-full py-3 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white font-bold text-sm"
              >
                3. Encaisser Mobile Money &amp; Imprimer Reçu QR (Sängö/FR)
              </button>
            </div>
          </div>

          <div className="md:col-span-6 bg-white rounded-xl shadow-native p-5 flex items-center gap-4">
            <QrGraphic seed={`DS-${dsPhone}-${dsValue}`} size={116} />
            <div className="space-y-1.5 text-xs">
              <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-emerald-700">
                APERÇU REÇU THERMIQUE &amp; SMS SÄNGÖ
              </div>
              <div className="font-bold text-sovereign-900 text-sm">DGDDI RCA · Mbëtï tî Fûtä (DS)</div>
              <p className="text-slate-600">
                « Sîngîla! Fûtä tî mo ({formatXaf(Math.round(dsValue * 0.08))}) agä na Trésor. Mo lîngbi tî hon na kûngbä tî mo na Zongo–Bangui. »
              </p>
              <div className="font-mono text-[10px] text-slate-500">
                Élimine les perceptions informelles en espèces aux débarcadères fluviaux.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

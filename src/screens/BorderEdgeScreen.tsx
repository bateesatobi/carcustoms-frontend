import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { QrGraphic } from '../components/QrGraphic';
import { formatXaf } from '../utils/taxEngine';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { tamperSignedJwtPayload, verifyEd25519JwtOffline, WebCryptoVerifyResult } from '../utils/webCryptoVerify';
import { goApi } from '../api/goClient';

export const BorderEdgeScreen: React.FC = () => {
  const {
    edgeOfflineMode,
    setEdgeOfflineMode,
    offlineScans,
    recordOfflineScan,
    syncEdgeLogs,
    createSimpleDs,
    declarations,
    bescs,
    jwks,
    dispatchOriginAcquittal,
    transitAcquittals,
  } = useApp();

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

  // Collect real Ed25519-signed JWTs from live released declarations & validated BESCs
  const liveSignedTokens = useMemo(() => {
    const items: { label: string; type: 'BAE' | 'BESC'; ref: string; plate: string; besc: string; office: string; token: string }[] = [];
    declarations.forEach((d) => {
      if (d.releaseQrToken && d.releaseQrToken.split('.').length === 3) {
        items.push({
          label: `BAE · ${d.dauRef} (${d.officeCode})`,
          type: 'BAE',
          ref: d.dauRef,
          plate: d.truckPlate || 'CA-4821-BG',
          besc: d.bescNumber || d.dauRef,
          office: d.officeCode || 'CFBEL',
          token: d.releaseQrToken,
        });
      }
    });
    bescs.forEach((b) => {
      if (b.qrToken && b.qrToken.split('.').length === 3) {
        items.push({
          label: `BESC · ${b.bescNumber} (${b.entryOffice})`,
          type: 'BESC',
          ref: b.bescNumber,
          plate: b.containerNo || b.waybillBl,
          besc: b.bescNumber,
          office: b.entryOffice || 'CFBEL',
          token: b.qrToken,
        });
      }
    });
    return items;
  }, [declarations, bescs]);

  const [tab, setTab] = useState<'SCANNER' | 'DS_SANGO'>('SCANNER');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [lastVerifiedToken, setLastVerifiedToken] = useState<string>('');
  const [consumedLocalTokens, setConsumedLocalTokens] = useState<string[]>([]);
  const [acquittalSentRef, setAcquittalSentRef] = useState<string>('');
  const [acquittalLoading, setAcquittalLoading] = useState<boolean>(false);

  const [scanResult, setScanResult] = useState<{
    status: 'IDLE' | 'VALID' | 'FORGED' | 'DUPLICATE';
    ref: string;
    besc: string;
    office: string;
    plate: string;
    detail: string;
    ms: number;
    method: string;
    kid: string;
  }>({
    status: 'IDLE',
    ref: '',
    besc: '',
    office: 'CFBEL',
    plate: '',
    detail: 'Collez un jeton QR signé Ed25519 ou chargez un certificat réel ci-dessous pour exécuter la vérification cryptographique hors-ligne.',
    ms: 0,
    method: '',
    kid: '',
  });

  // Simplified Small-Trader DS (Bangui-Zongo) state
  const [dsCommodity, setDsCommodity] = useState('Produits vivriers / Manioc & Huile');
  const [dsValue, setDsValue] = useState(240000);
  const [dsPhone, setDsPhone] = useState('+236 75 42 18 09');

  const unsyncedCount = offlineScans.filter((s) => !s.synced).length;

  // F-02: Real cryptographic Ed25519 verification via WebCrypto (0% WAN offline) with server fallback only if browser lacks Ed25519
  const verifyRealToken = async (rawToken: string, checkReplay = true) => {
    setAcquittalSentRef('');
    const trimmed = rawToken.trim();
    if (!trimmed) return;

    let res: WebCryptoVerifyResult = await verifyEd25519JwtOffline(trimmed, jwks);

    // Fallback to Go Core Ed25519 verifier only if the browser WebCrypto runtime does not support Ed25519 AND online
    if (!res.valid && !edgeOfflineMode && (res.reason?.includes('WEBCRYPTO') || res.reason?.includes('Unrecognized') || res.reason?.includes('not supported'))) {
      const srv = await goApi.verifyQr(trimmed);
      if (srv.ok && srv.data) {
        const d = srv.data.data as Record<string, unknown> | undefined;
        res = {
          valid: srv.data.valid,
          reason: srv.data.reason,
          verifyMs: Number(((srv.data.verifyUs ?? 0) / 1000).toFixed(2)),
          method: 'SERVER_ED25519_FALLBACK',
          kid: jwks?.activeKid,
          payload: d
            ? {
                type: String(d.type ?? ''),
                ref: String(d.ref ?? ''),
                besc: String(d.besc ?? ''),
                office: String(d.office ?? 'CFBEL'),
                plate: String(d.plate ?? ''),
              }
            : undefined,
        };
      }
    }

    const ref = res.payload?.ref || 'TOKEN-INCONNU';
    const bescRef = res.payload?.besc || ref;
    const office = res.payload?.office || 'CFBEL';
    const plate = res.payload?.plate || 'N/A';

    if (res.valid && checkReplay && consumedLocalTokens.includes(ref)) {
      setScanResult({
        status: 'DUPLICATE',
        ref,
        besc: bescRef,
        office,
        plate,
        detail: `Signature Ed25519 authentique, mais le jeton ${ref} est déjà marqué LOCAL_CONSUMED sur la barrière locale (rejeu bloqué sans Internet).`,
        ms: res.verifyMs,
        method: res.method,
        kid: res.kid ?? '',
      });
      void recordOfflineScan({
        tokenRef: ref,
        tokenType: (res.payload?.type as 'BAE' | 'BESC') || 'BAE',
        gate: `${office} — Barrière Sortie 2`,
        plate,
        outcome: 'REJECTED_DUPLICATE_LOCAL',
        verifyMs: res.verifyMs,
        synced: !edgeOfflineMode,
      });
      return;
    }

    if (res.valid) {
      setLastVerifiedToken(trimmed);
      setConsumedLocalTokens((prev) => (prev.includes(ref) ? prev : [...prev, ref]));
      setScanResult({
        status: 'VALID',
        ref,
        besc: bescRef,
        office,
        plate,
        detail: `Signature cryptographique Ed25519 vérifiée (${res.method}) · Clé publique ${res.kid ?? 'JWKS'} · Passage autorisé & apurement autorité d’origine prêt.`,
        ms: res.verifyMs,
        method: res.method,
        kid: res.kid ?? '',
      });
      void recordOfflineScan({
        tokenRef: ref,
        tokenType: (res.payload?.type as 'BAE' | 'BESC') || 'BAE',
        gate: `${office} — Barrière Sortie 1`,
        plate,
        outcome: 'VERIFIED_RELEASED',
        verifyMs: res.verifyMs,
        synced: !edgeOfflineMode,
      });
    } else {
      setLastVerifiedToken('');
      setScanResult({
        status: 'FORGED',
        ref,
        besc: bescRef,
        office,
        plate,
        detail: `Échec cryptographique Ed25519 réel (${res.reason ?? 'TAMPERED_OR_FORGED_QR'}). Document falsifié, expiré ou altéré : sortie strictement bloquée.`,
        ms: res.verifyMs,
        method: res.method,
        kid: res.kid ?? '',
      });
      void recordOfflineScan({
        tokenRef: ref,
        tokenType: 'BAE',
        gate: `${office} — Barrière Sortie 1`,
        plate,
        outcome: 'REJECTED_FORGED',
        verifyMs: res.verifyMs,
        synced: !edgeOfflineMode,
      });
    }
  };

  const handleDispatchAcquittal = async () => {
    if (!lastVerifiedToken || scanResult.status !== 'VALID') return;
    setAcquittalLoading(true);
    const acq = await dispatchOriginAcquittal({
      bescNumber: scanResult.besc,
      dauRef: scanResult.ref,
      borderOffice: scanResult.office,
      verifiedToken: lastVerifiedToken,
    });
    setAcquittalLoading(false);
    if (acq) {
      setAcquittalSentRef(`${acq.messageRef} → ${acq.originAuthority}`);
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
                  : 'bg-[#163219] border-white/15'
              }`}
            >
              {scanResult.status === 'VALID' && <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-300" />}
              {(scanResult.status === 'FORGED' || scanResult.status === 'DUPLICATE') && (
                <XCircle className="w-12 h-12 mx-auto text-rose-200" />
              )}
              {scanResult.status === 'IDLE' && <ShieldCheck className="w-10 h-10 mx-auto text-gold-400" />}

              <div className="font-condensed text-xl uppercase tracking-wide font-bold">
                {scanResult.status === 'IDLE' && 'PRÊT — VÉRIFICATION ED25519 HORS-LIGNE'}
                {scanResult.status === 'VALID' && '✓ AUTHENTIQUE — OUVRIR BARRIÈRE'}
                {scanResult.status === 'FORGED' && '⛔ REJETÉ — SIGNATURE INVALIDE'}
                {scanResult.status === 'DUPLICATE' && '⛔ BLOQUÉ — REJEU DÉTECTÉ (LAN)'}
              </div>

              {scanResult.ms > 0 && (
                <div className="font-mono text-xs bg-black/25 inline-block px-2.5 py-0.5 rounded">
                  Temps réel WebCrypto : {scanResult.ms} ms · {scanResult.ref}
                </div>
              )}

              <p className="text-xs text-white/90 leading-relaxed">{scanResult.detail}</p>

              {/* F-09: Notify Origin Authority (CAMCIS Cameroon / DGDDI Congo) upon verified arrival */}
              {scanResult.status === 'VALID' && (
                <div className="pt-2 border-t border-white/15 space-y-2">
                  <button
                    type="button"
                    disabled={acquittalLoading}
                    onClick={() => void handleDispatchAcquittal()}
                    className="w-full py-2 px-3 rounded-lg bg-gold-500 hover:bg-gold-600 text-sovereign-950 font-bold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {acquittalLoading
                      ? 'Transmission de l’apurement…'
                      : 'Notifier l’Autorité d’Origine (CAMCIS / Congo)'}
                  </button>
                  {acquittalSentRef && (
                    <div className="text-[11px] font-mono text-emerald-200 bg-black/25 rounded px-2 py-1">
                      ✓ {acquittalSentRef}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Real Ed25519 Signed Token Input + Live Test Controls */}
            <div className="space-y-2.5 pt-1">
              <div className="text-[10px] font-condensed uppercase tracking-widest text-gold-400 font-bold">
                Vérificateur Cryptographique Réel (JWKS {jwks?.activeKid ?? 'en cache'})
              </div>
              <textarea
                rows={2}
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Collez un jeton JWT Ed25519 (HEADER.PAYLOAD.SIGNATURE)…"
                className="w-full rounded-lg bg-black/35 border border-white/20 px-2.5 py-2 font-mono text-[10px] text-white placeholder:text-slate-400"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void verifyRealToken(tokenInput, true)}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-600 font-semibold text-xs"
                >
                  Vérifier Signature Ed25519
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const src = tokenInput.trim() || liveSignedTokens[0]?.token || '';
                    const tampered = tamperSignedJwtPayload(src);
                    setTokenInput(tampered);
                    void verifyRealToken(tampered, false);
                  }}
                  className="py-2 px-3 rounded-lg bg-rose-800 hover:bg-rose-700 font-semibold text-xs"
                >
                  Altérer 1 Octet (Test)
                </button>
              </div>
              {liveSignedTokens.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] text-slate-300">Certificats réels signés par la DGDDI :</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {liveSignedTokens.slice(0, 3).map((item) => (
                      <button
                        key={item.ref}
                        type="button"
                        onClick={() => {
                          setTokenInput(item.token);
                          void verifyRealToken(item.token, true);
                        }}
                        className="py-1.5 px-2.5 rounded bg-white/10 hover:bg-white/20 text-left text-[11px] font-mono truncate"
                      >
                        ✓ {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {transitAcquittals.length > 0 && (
                <div className="pt-2 border-t border-white/10 text-[10px] text-slate-300">
                  Dernier apurement origine : <strong className="text-gold-400">{transitAcquittals[0].messageRef}</strong> ({transitAcquittals[0].originCountry})
                </div>
              )}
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

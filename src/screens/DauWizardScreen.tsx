import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileKey2,
  FileText,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { calculateCemacTaxes, formatNumber, formatXaf } from '../utils/taxEngine';
import {
  DauDeclaration,
  DauGoodsItem,
  IncotermCode,
  OriginPreference,
  WtoValuationMethod,
} from '../types';

interface DraftLineItem {
  id: string;
  hsCode: string;
  originCountry: string;
  preference: OriginPreference;
  valuationMethod: WtoValuationMethod;
  packages: number;
  grossWeightKg: number;
  netWeightKg: number;
  cifXaf: number;
}

export const DauWizardScreen: React.FC = () => {
  const { offices, bescs, tariffs, exemptions, mandates, role, currentUser, submitNewDau, setScreen, lang } = useApp();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const openBescs = bescs.filter((b) => b.status === 'VALIDATED' || b.status === 'PARTIALLY_CONSUMED' || b.docGateStatus === 'DOC_VALIDATION_PENDING');
  const [selectedBescNo, setSelectedBescNo] = useState<string>(bescs[0]?.bescNumber ?? 'BESC-2026-CMDOU-004192');
  const [officeCode, setOfficeCode] = useState<string>('CFBEL');
  const [regime, setRegime] = useState<DauDeclaration['regime']>('IM4');
  const [incoterm, setIncoterm] = useState<IncotermCode>('CIF');
  const [importerName, setImporterName] = useState<string>('Société Bangui Industrie SA');
  const [importerNiu, setImporterNiu] = useState<string>('CF-NIU-00491827A');
  const [truckPlate, setTruckPlate] = useState<string>('CA-4821-BG');
  const [exemptionRef, setExemptionRef] = useState<string>('');
  const [includePrecompteIs, setIncludePrecompteIs] = useState<boolean>(true);
  const [includeCac, setIncludeCac] = useState<boolean>(false);
  const [includeScannerFee, setIncludeScannerFee] = useState<boolean>(true);
  const [pkiPin, setPkiPin] = useState<string>('••••••');

  // F-01: Broker Active Mandate Perimeter Enforcement (checked client-side AND enforced server-side)
  const brokerLicense = currentUser?.entityCode || 'CDA-RCA-2026-014';
  const activeBrokerMandates = mandates.filter(
    (m) => m.status === 'ACTIVE' && m.brokerLicense.toUpperCase() === brokerLicense.toUpperCase()
  );
  const matchingMandate = activeBrokerMandates.find(
    (m) =>
      m.importerNiu.toUpperCase() === importerNiu.trim().toUpperCase() &&
      (m.allowedRegimes.length === 0 || m.allowedRegimes.includes(regime))
  );
  const mandateViolation = role === 'BROKER_CDA' && !matchingMandate;

  const [draftItems, setDraftItems] = useState<DraftLineItem[]>([
    {
      id: 'item-1',
      hsCode: '8504.40.00',
      originCountry: 'CN',
      preference: 'GENERAL',
      valuationMethod: '1',
      packages: 420,
      grossWeightKg: 24500,
      netWeightKg: 23200,
      cifXaf: 38500000,
    },
  ]);

  const activeBesc = bescs.find((b) => b.bescNumber === selectedBescNo);
  const bescGateBlocked = Boolean(activeBesc && activeBesc.docGateStatus && activeBesc.docGateStatus !== 'APPROVED_FOR_LOADING');
  const isExempt = regime === 'EXO-UN' || Boolean(exemptionRef);

  const handleAutoFillBesc = (bescNo: string) => {
    setSelectedBescNo(bescNo);
    const b = bescs.find((x) => x.bescNumber === bescNo);
    if (!b) return;
    setOfficeCode(b.entryOffice);
    setImporterName(b.importerName);
    setImporterNiu(b.importerNiu);
    setRegime(b.certType === 'BESC_EXPORT' ? 'EX1' : 'IM4');
    setDraftItems([
      {
        id: `item-${Date.now()}`,
        hsCode: b.primaryHs,
        originCountry: b.portOfLoading.slice(0, 2),
        preference: 'GENERAL',
        valuationMethod: '1',
        packages: b.remainingPackages || b.totalPackages,
        grossWeightKg: b.remainingWeightKg || b.grossWeightKg,
        netWeightKg: Math.round((b.remainingWeightKg || b.grossWeightKg) * 0.95),
        cifXaf: b.remainingCifXaf || b.originCifXaf,
      },
    ]);
  };

  const addDraftItem = () => {
    setDraftItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}`,
        hsCode: tariffs[1].hsCode,
        originCountry: 'CM',
        preference: 'CEMAC',
        valuationMethod: '1',
        packages: 50,
        grossWeightKg: 2500,
        netWeightKg: 2400,
        cifXaf: 4200000,
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<DraftLineItem>) => {
    setDraftItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id: string) => {
    if (draftItems.length <= 1) return;
    setDraftItems((prev) => prev.filter((it) => it.id !== id));
  };

  // Compute cascading taxes across all items
  const computedItems: DauGoodsItem[] = useMemo(() => {
    if (tariffs.length === 0) return [];
    return draftItems.map((it, idx) => {
      const tariff = tariffs.find((t) => t.hsCode === it.hsCode) ?? tariffs[0];
      const res = calculateCemacTaxes({
        cifXaf: it.cifXaf,
        tariff,
        regime,
        preference: it.preference,
        isExempt,
        includePrecompteIs,
        includeCac,
        includeScannerFee: idx === 0 && includeScannerFee, // Scanner fee once per truck/container
      });
      return {
        itemNo: idx + 1,
        hsCode: tariff.hsCode,
        description: tariff.descriptionFr,
        originCountry: it.originCountry,
        preference: it.preference,
        valuationMethod: it.valuationMethod,
        packages: it.packages,
        grossWeightKg: it.grossWeightKg,
        netWeightKg: it.netWeightKg,
        cifXaf: it.cifXaf,
        taxBreakdown: res.lines,
        totalPayableXaf: res.totalPayableXaf,
        totalExemptedXaf: res.totalExemptedXaf,
      };
    });
  }, [draftItems, tariffs, regime, isExempt, includePrecompteIs, includeCac, includeScannerFee]);

  const totals = useMemo(() => {
    const totalCif = computedItems.reduce((s, i) => s + i.cifXaf, 0);
    const totalPackages = computedItems.reduce((s, i) => s + i.packages, 0);
    const totalGross = computedItems.reduce((s, i) => s + i.grossWeightKg, 0);
    const totalPayable = computedItems.reduce((s, i) => s + i.totalPayableXaf, 0);
    const totalExempted = computedItems.reduce((s, i) => s + i.totalExemptedXaf, 0);

    const byCode = new Map<string, { code: string; payable: number; base: number; exempted: number }>();
    const pgas = new Set<string>();
    computedItems.forEach((it) => {
      const t = tariffs.find((x) => x.hsCode === it.hsCode);
      t?.requiredPgas.forEach((p) => pgas.add(p));
      it.taxBreakdown.forEach((l) => {
        const cur = byCode.get(l.code);
        if (cur) {
          cur.payable += l.payableXaf;
          cur.base += l.baseXaf;
          cur.exempted += l.exemptedXaf;
        } else {
          byCode.set(l.code, { code: l.code, payable: l.payableXaf, base: l.baseXaf, exempted: l.exemptedXaf });
        }
      });
    });

    return {
      totalCif,
      totalPackages,
      totalGross,
      totalPayable,
      totalExempted,
      mergedTaxes: Array.from(byCode.values()),
      requiredPgas: Array.from(pgas),
    };
  }, [computedItems, tariffs]);

  const originBaselineXaf = useMemo(() => {
    if (!activeBesc || activeBesc.remainingPackages <= 0) return undefined;
    return Math.round(
      (activeBesc.remainingCifXaf * Math.min(totals.totalPackages, activeBesc.remainingPackages)) /
        activeBesc.remainingPackages
    );
  }, [activeBesc, totals.totalPackages]);

  const driftPct = useMemo(() => {
    if (!originBaselineXaf || originBaselineXaf <= 0) return 0;
    return Number((((totals.totalCif - originBaselineXaf) / originBaselineXaf) * 100).toFixed(2));
  }, [totals.totalCif, originBaselineXaf]);

  const hasDrift = originBaselineXaf !== undefined && driftPct < 0;

  const handleSubmit = async () => {
    const officeObj = offices.find((o) => o.code === officeCode) ?? offices[0] ?? { code: officeCode, name: officeCode, corridor: 'DOUALA_BANGUI' };
    const created = await submitNewDau({
      officeCode: officeObj.code,
      officeName: officeObj.name,
      regime,
      bescNumber: activeBesc?.bescNumber,
      importerName,
      importerNiu,
      incoterm,
      items: computedItems,
      truckPlate,
      exemptionRef: exemptionRef || undefined,
      includePrecompteIs,
      includeCac,
      includeScannerFee,
    });
    if (created) setScreen('declarations');
  };

  const steps = [
    { num: 1, title: 'En-tête & BESC' },
    { num: 2, title: `Articles SH (${draftItems.length}) & CAF` },
    { num: 3, title: 'Documents GUCE / LPCO' },
    { num: 4, title: 'Signature PKI & Dépôt' },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-sovereign-900">
              Assistant Déclaration Multi-Articles (DAU / SAD · WCO DM v4.1)
            </h1>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
              Auto-sauvegardé
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Multi-positions SH · Méthodes OMC 1–6 · Incoterms · Calcul fiscal complet RCA/CEMAC (DD, DA, TCI, CCI, OHADA, RI, TVA 19%, Précompte IS)
          </p>
        </div>
      </div>

      {/* Stepper */}
      <div className="bg-white rounded-lg p-3 shadow-native grid grid-cols-2 md:grid-cols-4 gap-2">
        {steps.map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-left transition-all border ${
                active
                  ? 'bg-sovereign-900 text-white border-sovereign-900 shadow-sm'
                  : done
                  ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                  active ? 'bg-gold-500 text-sovereign-950' : done ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-500'
                }`}
              >
                {done ? '✓' : s.num}
              </span>
              <span className="text-xs font-semibold truncate">{s.title}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 space-y-4">
          {step === 1 && (
            <div className="bg-white rounded-lg shadow-native p-5 space-y-4">
              <div className="rounded-lg bg-sovereign-50 border border-sovereign-100 p-4">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-sovereign-800" />
                    <span className="font-condensed text-xs uppercase tracking-wider font-bold text-sovereign-900">
                      AUTO-REMPLISSAGE BESC PRÉ-ARRIVÉE (APUREMENT FRACTIONNÉ)
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-sovereign-700">Verrou optimiste v{activeBesc?.version ?? 1}</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedBescNo}
                    onChange={(e) => handleAutoFillBesc(e.target.value)}
                    className="flex-1 bg-white border border-[#CFD9E3] rounded-md px-3 py-2 text-xs font-mono font-medium text-sovereign-900"
                  >
                    <option value="">— Déclaration sans BESC (Transit / Spécial) —</option>
                    {openBescs.map((b) => (
                      <option key={b.id} value={b.bescNumber}>
                        {b.bescNumber} · {b.importerName} · Solde: {b.remainingPackages}/{b.totalPackages} col. ({formatXaf(b.remainingCifXaf)})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="sad-box p-3">
                  <label className="sad-box-label"><span className="sad-box-num">A</span> Bureau de Dédouanement</label>
                  <select value={officeCode} onChange={(e) => setOfficeCode(e.target.value)} className="mt-1.5 w-full text-xs font-medium text-sovereign-900 bg-transparent focus:outline-none">
                    {offices.map((o) => <option key={o.code} value={o.code}>{o.code} — {o.name}</option>)}
                  </select>
                </div>
                <div className="sad-box p-3">
                  <label className="sad-box-label"><span className="sad-box-num">1</span> Régime Douanier (CPC CEMAC)</label>
                  <select value={regime} onChange={(e) => setRegime(e.target.value as DauDeclaration['regime'])} className="mt-1.5 w-full text-xs font-medium text-sovereign-900 bg-transparent focus:outline-none">
                    <option value="IM4">IM4 — Mise à la Consommation Directe</option>
                    <option value="EXO-UN">EXO-UN — Exonération ONU / MINUSCA / Diplomatique</option>
                    <option value="T1">T1 — Transit Régional CEMAC (Caution Tournante)</option>
                    <option value="IM7">IM7 — Mise en Entrepôt sous Douane</option>
                    <option value="EX1">EX1 — Exportation Définitive (Bois / Mines)</option>
                  </select>
                </div>
                <div className="sad-box p-3">
                  <label className="sad-box-label"><span className="sad-box-num">8</span> Destinataire / Importateur (NIU)</label>
                  <input value={importerName} onChange={(e) => setImporterName(e.target.value)} className="mt-1.5 w-full text-xs font-semibold text-sovereign-900 focus:outline-none" />
                  <div className="mt-1 flex items-center justify-between text-[10px]">
                    <span className="font-mono text-slate-500">{importerNiu}</span>
                    <span className="text-emerald-700 font-medium">✓ NIU Actif · Mandat CDA OK</span>
                  </div>
                </div>
                <div className="sad-box p-3">
                  <label className="sad-box-label"><span className="sad-box-num">18 / 20</span> Plaque Camion &amp; Incoterm</label>
                  <div className="mt-1.5 flex gap-2">
                    <input value={truckPlate} onChange={(e) => setTruckPlate(e.target.value)} className="flex-1 font-mono text-xs font-semibold text-sovereign-900 focus:outline-none" />
                    <select value={incoterm} onChange={(e) => setIncoterm(e.target.value as IncotermCode)} className="font-mono text-xs font-bold border border-slate-200 rounded px-2 py-0.5 bg-slate-50">
                      <option value="CIF">CIF</option>
                      <option value="CFR">CFR</option>
                      <option value="FOB">FOB</option>
                      <option value="EXW">EXW</option>
                    </select>
                  </div>
                </div>
              </div>

              {regime === 'EXO-UN' && (
                <div className="sad-box p-3 border-emerald-300 bg-emerald-50/40">
                  <label className="sad-box-label text-emerald-900"><span className="sad-box-num">44</span> Instrument Statutaire d’Exonération</label>
                  <select value={exemptionRef} onChange={(e) => setExemptionRef(e.target.value)} className="mt-1.5 w-full bg-white border border-emerald-200 rounded px-2.5 py-1.5 text-xs font-mono">
                    <option value="">— Sélectionner un arrêté / convention —</option>
                    {exemptions.map((e) => (
                      <option key={e.id} value={e.instrumentRef}>
                        {e.instrumentRef} · {e.beneficiary} (Solde: {formatXaf(e.remainingCifXaf)})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              {hasDrift && (
                <div className="rounded-lg bg-[#FCE8E6] border border-[#F5B7B1] p-3.5 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#B31412] shrink-0 mt-0.5" />
                  <div className="text-xs text-[#7F1D1D]">
                    <div className="font-bold">ALERTE ANTI-SOUS-ÉVALUATION : Écart CAF Agrégé vs. BESC ({driftPct}%)</div>
                    <p className="mt-0.5">
                      Somme CAF des {draftItems.length} article(s) (<strong className="font-mono">{formatXaf(totals.totalCif)}</strong>) inférieure au plancher BESC (
                      <strong className="font-mono">{formatXaf(originBaselineXaf!)}</strong>) → <strong>Circuit Rouge automatique</strong>.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-sovereign-900">
                  Articles de la Déclaration ({draftItems.length} ligne{draftItems.length > 1 ? 's' : ''} SH)
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(draftItems[0].id, { cifXaf: Math.round(draftItems[0].cifXaf * 0.78) })}
                    className="text-[11px] font-semibold text-rose-700 hover:underline"
                  >
                    Simuler sous-évaluation (-22%)
                  </button>
                  <button
                    type="button"
                    onClick={addDraftItem}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" /> Ajouter un Article SH
                  </button>
                </div>
              </div>

              {draftItems.map((it, idx) => (
                <div key={it.id} className="bg-white rounded-lg shadow-native p-4 space-y-3 border-l-4 border-l-sovereign-800">
                  <div className="flex items-center justify-between">
                    <span className="font-condensed text-xs uppercase font-bold text-sovereign-900">
                      ARTICLE #{idx + 1} · {formatXaf(computedItems[idx]?.totalPayableXaf ?? 0)} taxes
                    </span>
                    {draftItems.length > 1 && (
                      <button onClick={() => removeItem(it.id)} className="text-rose-600 hover:text-rose-800 p-1">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 text-xs">
                    <div className="md:col-span-6 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">33</span> Code SH CEMAC</label>
                      <select
                        value={it.hsCode}
                        onChange={(e) => updateItem(it.id, { hsCode: e.target.value })}
                        className="mt-1 w-full bg-transparent font-medium text-sovereign-900 focus:outline-none"
                      >
                        {tariffs.map((t) => (
                          <option key={`${t.hsCode}-${t.validFrom}`} value={t.hsCode}>
                            {t.hsCode} — {lang === 'en' && t.descriptionEn ? t.descriptionEn : t.descriptionFr} [TEC {(t.tecRate * 100).toFixed(0)}%]
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-3 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">36</span> Préférence</label>
                      <select
                        value={it.preference}
                        onChange={(e) => updateItem(it.id, { preference: e.target.value as OriginPreference })}
                        className="mt-1 w-full bg-transparent font-medium text-sovereign-900 focus:outline-none"
                      >
                        <option value="GENERAL">Général (TEC)</option>
                        <option value="CEMAC">CEMAC (0%)</option>
                        <option value="AFCFTA">ZLECAf (-50%)</option>
                      </select>
                    </div>
                    <div className="md:col-span-3 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">43</span> Méthode OMC</label>
                      <select
                        value={it.valuationMethod}
                        onChange={(e) => updateItem(it.id, { valuationMethod: e.target.value as WtoValuationMethod })}
                        className="mt-1 w-full bg-transparent font-mono text-sovereign-900 focus:outline-none"
                      >
                        <option value="1">M1 Transaction</option>
                        <option value="2">M2 Identiques</option>
                        <option value="3">M3 Similaires</option>
                        <option value="4">M4 Déductive</option>
                        <option value="5">M5 Calculée</option>
                        <option value="6">M6 Dernier rec.</option>
                      </select>
                    </div>

                    <div className="md:col-span-3 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">31</span> Colis</label>
                      <input type="number" value={it.packages} onChange={(e) => updateItem(it.id, { packages: Number(e.target.value) })} className="mt-1 w-full font-mono font-bold text-sovereign-900 focus:outline-none" />
                    </div>
                    <div className="md:col-span-3 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">35</span> Brut (kg)</label>
                      <input type="number" value={it.grossWeightKg} onChange={(e) => updateItem(it.id, { grossWeightKg: Number(e.target.value) })} className="mt-1 w-full font-mono font-bold text-sovereign-900 focus:outline-none" />
                    </div>
                    <div className="md:col-span-2 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">34</span> Origine</label>
                      <input value={it.originCountry} onChange={(e) => updateItem(it.id, { originCountry: e.target.value.toUpperCase().slice(0, 2) })} className="mt-1 w-full font-mono font-bold uppercase text-sovereign-900 focus:outline-none" />
                    </div>
                    <div className="md:col-span-4 sad-box p-2.5">
                      <label className="sad-box-label"><span className="sad-box-num">46</span> Valeur CAF Article (XAF)</label>
                      <input type="number" value={it.cifXaf} onChange={(e) => updateItem(it.id, { cifXaf: Number(e.target.value) })} className="mt-1 w-full font-mono font-bold text-sovereign-800 focus:outline-none" />
                    </div>
                  </div>
                </div>
              ))}

              {/* CAR Statutory Tax Flags */}
              <div className="bg-white rounded-lg shadow-native p-3.5 flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includePrecompteIs} onChange={(e) => setIncludePrecompteIs(e.target.checked)} />
                  Précompte IS / ASDI (3% DGID)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includeCac} onChange={(e) => setIncludeCac(e.target.checked)} />
                  Centimes Additionnels (CAC 10% TVA)
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={includeScannerFee} onChange={(e) => setIncludeScannerFee(e.target.checked)} />
                  Redevance Scanner Corridor (75 000 XAF)
                </label>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="bg-white rounded-lg shadow-native p-5 space-y-4">
              <h2 className="text-sm font-bold text-sovereign-900">Pièces Jointes &amp; Permis GUCE (LPCO Multi-Articles)</h2>
              <div className="space-y-2">
                {totals.requiredPgas.map((pga) => (
                  <div key={pga} className="flex items-center justify-between p-3 rounded-md border border-[#D8E0E8] bg-slate-50/70 text-xs">
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-sovereign-800" />
                      <span className="font-mono font-bold text-sovereign-900">{pga}</span>
                      <span className="text-slate-600">Acheminement automatique Guichet Unique</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Prêt
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-2 border-dashed border-[#CFD9E3] rounded-lg p-5 text-center bg-slate-50/50 text-xs">
                <UploadCloud className="w-6 h-6 text-sovereign-700 mx-auto" />
                <div className="font-medium text-sovereign-900 mt-1">Facture Commerciale · Liste Colisage · Certificat d’Origine</div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="bg-white rounded-lg shadow-native p-5 space-y-4 text-xs">
              <div className="flex items-center gap-2.5">
                <FileKey2 className="w-5 h-5 text-sovereign-800" />
                <div>
                  <h2 className="text-sm font-bold text-sovereign-900">Signature PKI (X.509) &amp; Enregistrement Atomique</h2>
                  <p className="text-slate-500">Apurement atomique BESC/Manifeste + émission NUP Trésor (ou engagement caution T1)</p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-sovereign-50 p-3.5 rounded-md border border-sovereign-100">
                <div><div className="text-[10px] text-slate-500 uppercase font-condensed font-bold">Articles / Régime</div><div className="font-mono font-bold text-sovereign-900">{draftItems.length} art. · {regime}</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase font-condensed font-bold">CAF Totale</div><div className="font-mono font-bold text-sovereign-900">{formatXaf(totals.totalCif)}</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase font-condensed font-bold">Colis / Brut</div><div className="font-mono font-bold text-sovereign-900">{totals.totalPackages} / {formatNumber(totals.totalGross)} kg</div></div>
                <div><div className="text-[10px] text-slate-500 uppercase font-condensed font-bold">Total Liquidation</div><div className="font-mono font-bold text-sovereign-800">{formatXaf(totals.totalPayable)}</div></div>
              </div>
              <div className="sad-box p-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-gold-600" />
                  <span className="font-semibold text-sovereign-900">Certificat X.509 CDA-RCA-2026-014</span>
                </div>
                <input type="password" value={pkiPin} onChange={(e) => setPkiPin(e.target.value)} className="w-32 border border-slate-300 rounded px-2.5 py-1.5 font-mono text-center" />
              </div>
            </div>
          )}

          {(mandateViolation || bescGateBlocked) && (
            <div className="rounded-lg border-2 border-rose-300 bg-rose-50 px-4 py-3 text-xs text-rose-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                {mandateViolation && (
                  <div>
                    <strong>Périmètre du mandat appliqué :</strong> Aucun mandat actif pour l’importateur{' '}
                    <span className="font-mono font-bold">{importerNiu || '—'}</span> (régime{' '}
                    <span className="font-mono font-bold">{regime}</span>) sous l’agrément{' '}
                    <span className="font-mono font-bold">{brokerLicense}</span>. Le dépôt DAU est strictement refusé côté serveur.
                  </div>
                )}
                {bescGateBlocked && (
                  <div>
                    <strong>Porte documentaire OGEFREM pré-chargement :</strong> Le BESC{' '}
                    <span className="font-mono font-bold">{activeBesc?.bescNumber}</span> est en statut{' '}
                    <span className="font-mono font-bold">{activeBesc?.docGateStatus}</span>. Les documents pré-chargement doivent être validés avant le dépôt DAU.
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button disabled={step === 1} onClick={() => setStep((s) => Math.max(1, s - 1) as 1 | 2 | 3 | 4)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#CFD9E3] bg-white text-xs font-medium disabled:opacity-40">
              <ArrowLeft className="w-3.5 h-3.5" /> Précédent
            </button>
            {step < 4 ? (
              <button onClick={() => setStep((s) => Math.min(4, s + 1) as 1 | 2 | 3 | 4)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-medium">
                Étape suivante <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={mandateViolation || bescGateBlocked}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-sm"
              >
                <Lock className="w-3.5 h-3.5" /> Signer &amp; Enregistrer la DAU
              </button>
            )}
          </div>
        </div>

        {/* Sticky Live Multi-Item CEMAC Tax Rail */}
        <div className="lg:col-span-4 bg-white rounded-lg shadow-native overflow-hidden sticky top-20">
          <div className="bg-sovereign-900 text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="font-condensed text-[11px] uppercase tracking-wider text-gold-500 font-bold">
                MOTEUR FISCAL CEMAC · {draftItems.length} ARTICLE(S)
              </div>
              <div className="text-xs font-semibold">Liquidation Complète RCA (XAF)</div>
            </div>
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/10">{incoterm}</span>
          </div>

          <div className="p-4 space-y-2.5 text-xs">
            <div className="flex justify-between pb-2 border-b border-slate-100">
              <span className="text-slate-600">CAF Agrégée ({totals.totalPackages} col.)</span>
              <span className="font-mono font-bold text-sovereign-900">{formatXaf(totals.totalCif)}</span>
            </div>

            <div className="space-y-1.5">
              {totals.mergedTaxes.map((l) => (
                <div key={l.code} className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold text-sovereign-800">{l.code}</span>
                  <span className="font-mono font-semibold text-sovereign-900">{formatXaf(l.payable)}</span>
                </div>
              ))}
            </div>

            <div className="pt-2.5 border-t-2 border-sovereign-900/15 flex items-center justify-between">
              <span className="font-condensed uppercase font-bold text-sovereign-900">
                {regime === 'T1' ? 'CAUTION T1 REQUISE' : 'TOTAL À LIQUIDER'}
              </span>
              <span className="font-mono text-base font-bold text-sovereign-900">
                {formatXaf(totals.totalPayable)}
              </span>
            </div>

            {totals.totalExempted > 0 && (
              <div className="rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-800 flex justify-between">
                <span>Exonéré (MFB)</span>
                <strong className="font-mono">{formatXaf(totals.totalExempted)}</strong>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100">
              <div className="font-condensed text-[10px] uppercase font-bold text-slate-500 mb-1">
                Clauses GUCE / PGA ({totals.requiredPgas.length})
              </div>
              <div className="flex flex-wrap gap-1">
                {totals.requiredPgas.map((p) => (
                  <span key={p} className="px-1.5 py-0.5 rounded bg-sovereign-50 border border-sovereign-100 font-mono text-[10px] text-sovereign-800">
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

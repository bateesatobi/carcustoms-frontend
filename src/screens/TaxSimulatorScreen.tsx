import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, CheckCircle2, Globe2, Info, Printer, RefreshCw } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { IncotermCode, OriginPreference, WtoValuationMethod } from '../types';
import { BEAC_RATES, calculateCemacTaxes, computeCustomsCafXaf, formatXaf, validateTaxSimulatorInputs } from '../utils/taxEngine';

export const TaxSimulatorScreen: React.FC = () => {
  const { tariffs, pushToast, lang } = useApp();
  const [hsCode, setHsCode] = useState('8504.40.00');
  const [liveFx, setLiveFx] = useState<{ live: boolean; effectiveDate: string; source: string; ratesToXaf: Record<string, string>; ratesFloat: Record<string, number> } | null>(null);

  const loadLiveFx = async (forceRefresh = false) => {
    if (forceRefresh) {
      await goApi.refreshFx();
    }
    const res = await goApi.liveFx();
    if (res.ok && res.data) {
      setLiveFx(res.data);
      if (forceRefresh) {
        pushToast('success', 'Taux de change BEAC / BCE synchronisés', `1 EUR = ${res.data.eurXafParity} XAF · 1 USD = ${res.data.ratesToXaf.USD} XAF`);
      }
    }
  };

  useEffect(() => {
    void loadLiveFx(false);
  }, []);
  const [regime, setRegime] = useState<'IM4' | 'EX1' | 'EXO-UN'>('IM4');
  const [incoterm, setIncoterm] = useState<IncotermCode>('FOB');
  const [wtoMethod, setWtoMethod] = useState<WtoValuationMethod>('1');
  const [preference, setPreference] = useState<OriginPreference>('GENERAL');
  const [currency, setCurrency] = useState('EUR');
  const [invoiceAmt, setInvoiceAmt] = useState(45000);
  const [freightAmt, setFreightAmt] = useState(6200);
  const [insuranceAmt, setInsuranceAmt] = useState(850);
  const [isRegisteredNiu, setIsRegisteredNiu] = useState(true);
  const [includePrecompteIs, setIncludePrecompteIs] = useState(true);
  const [includeCac, setIncludeCac] = useState(false);
  const [includeScannerFee, setIncludeScannerFee] = useState(true);

  const activeTariff = tariffs.find((t) => t.hsCode === hsCode) ?? tariffs[0];
  if (!activeTariff) {
    return <div className="p-8 text-center text-xs text-slate-500">Chargement du tarif douanier CEMAC…</div>;
  }

  const effectiveRate = liveFx?.ratesFloat?.[currency] ?? BEAC_RATES[currency] ?? 1;

  const inputCheck = useMemo(
    () =>
      validateTaxSimulatorInputs({
        invoiceAmount: invoiceAmt,
        freightAmount: incoterm === 'CIF' || incoterm === 'CFR' ? 0 : freightAmt,
        insuranceAmount: incoterm === 'CIF' ? 0 : insuranceAmt,
      }),
    [invoiceAmt, freightAmt, insuranceAmt, incoterm]
  );

  const caf = useMemo(() => {
    if (!inputCheck.valid) {
      return { rate: effectiveRate, fobXaf: 0, freightXaf: 0, insuranceXaf: 0, cafXaf: 0 };
    }
    return computeCustomsCafXaf({
      incoterm,
      currency,
      invoiceAmount: invoiceAmt,
      freightAmount: freightAmt,
      insuranceAmount: insuranceAmt,
      ratesOverride: liveFx?.ratesFloat ?? BEAC_RATES,
    });
  }, [inputCheck.valid, incoterm, currency, invoiceAmt, freightAmt, insuranceAmt, liveFx, effectiveRate]);

  const calc = useMemo(
    () =>
      calculateCemacTaxes({
        cifXaf: caf.cafXaf,
        tariff: activeTariff,
        regime,
        preference,
        isExempt: regime === 'EXO-UN',
        isRegisteredNiu,
        includePrecompteIs,
        includeCac,
        includeScannerFee,
      }),
    [caf.cafXaf, activeTariff, regime, preference, isRegisteredNiu, includePrecompteIs, includeCac, includeScannerFee]
  );

  const effectiveBurdenPct = caf.cafXaf > 0 ? ((calc.totalPayableXaf / caf.cafXaf) * 100).toFixed(2) : '0.00';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Simulateur Fiscal &amp; Valorisation Douanière CEMAC / RCA (Loi de Finances 2026)
          </h1>
          <p className="text-xs text-slate-500">
            Calcul complet en cascade : CAF (Incoterms + Taux BEAC Live) · DD (TEC) · Accise (DA) · TCI · CCI · OHADA · Redevance Info · TVA 19% · Précompte IS · Droit de Sortie
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => void loadLiveFx(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Sync Taux BEAC / BCE
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white border border-[#CFD9E3] text-xs font-semibold text-sovereign-900 hover:bg-slate-50"
          >
            <Printer className="w-3.5 h-3.5" /> Imprimer Pro-Forma Fiscal
          </button>
        </div>
      </div>

      {liveFx && (
        <div className="bg-sovereign-900 text-white rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-gold-500 shrink-0" />
            <span className="font-semibold">
              Cours de Change {liveFx.live ? 'LIVE (BCE + Parité Fixe BEAC)' : 'Statutaire BEAC (Hors-Ligne)'}
            </span>
            <span className="font-mono text-[10px] text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded">
              {liveFx.effectiveDate}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
            <span>EUR: <strong className="text-gold-500">{liveFx.ratesToXaf.EUR}</strong></span>
            <span>USD: <strong className="text-white">{liveFx.ratesToXaf.USD}</strong></span>
            <span>CNY: <strong className="text-white">{liveFx.ratesToXaf.CNY}</strong></span>
            <span>GBP: <strong className="text-white">{liveFx.ratesToXaf.GBP}</strong></span>
            <span>CHF: <strong className="text-white">{liveFx.ratesToXaf.CHF}</strong></span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Input Parameters */}
        <div className="lg:col-span-6 bg-white rounded-lg shadow-native p-5 space-y-4 text-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Calculator className="w-4 h-4 text-sovereign-800" />
            <h2 className="font-bold text-sovereign-900">Paramètres de la Marchandise &amp; Valorisation OMC</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                Position Tarifaire SH CEMAC
              </label>
              <select
                value={hsCode}
                onChange={(e) => setHsCode(e.target.value)}
                className="mt-1 w-full border border-[#CFD9E3] rounded-md px-2.5 py-2 bg-white font-medium"
              >
                {tariffs.map((t) => (
                  <option key={`${t.hsCode}-${t.validFrom}`} value={t.hsCode}>
                    {t.hsCode} — {lang === 'en' && t.descriptionEn ? t.descriptionEn : t.descriptionFr} ({t.category})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Régime Douanier</label>
              <select
                value={regime}
                onChange={(e) => setRegime(e.target.value as typeof regime)}
                className="mt-1 w-full border border-[#CFD9E3] rounded-md px-2.5 py-2 bg-white font-mono"
              >
                <option value="IM4">IM4 — Mise à la Consommation</option>
                <option value="EX1">EX1 — Exportation Définitive</option>
                <option value="EXO-UN">EXO-UN — Exonération Statutaire</option>
              </select>
            </div>

            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Préférence d’Origine</label>
              <select
                value={preference}
                onChange={(e) => setPreference(e.target.value as OriginPreference)}
                className="mt-1 w-full border border-[#CFD9E3] rounded-md px-2.5 py-2 bg-white"
              >
                <option value="GENERAL">Tarif Général Extérieur (TEC)</option>
                <option value="CEMAC">Origine CEMAC Agréée (DD 0% · TCI 0%)</option>
                <option value="AFCFTA">Préférence ZLECAf / AfCFTA (-50% DD)</option>
              </select>
            </div>

            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Incoterm Commercial</label>
              <select
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value as IncotermCode)}
                className="mt-1 w-full border border-[#CFD9E3] rounded-md px-2.5 py-2 bg-white font-mono"
              >
                <option value="FOB">FOB (Ajoute Fret + Assurance)</option>
                <option value="EXW">EXW (Ajoute Transport + Fret + Ass.)</option>
                <option value="CFR">CFR (Ajoute Assurance)</option>
                <option value="CIF">CIF / CAF (Tout compris)</option>
              </select>
            </div>

            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Méthode Valeur OMC</label>
              <select
                value={wtoMethod}
                onChange={(e) => setWtoMethod(e.target.value as WtoValuationMethod)}
                className="mt-1 w-full border border-[#CFD9E3] rounded-md px-2.5 py-2 bg-white"
              >
                <option value="1">Méthode 1 — Valeur Transactionnelle</option>
                <option value="2">Méthode 2 — Marchandises Identiques</option>
                <option value="3">Méthode 3 — Marchandises Similaires</option>
                <option value="4">Méthode 4 — Valeur Déductive</option>
                <option value="5">Méthode 5 — Valeur Calculée</option>
                <option value="6">Méthode 6 — Dernier Recours</option>
              </select>
            </div>
          </div>

          {/* Monetary Inputs (F-04: Validated bounds) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Devise BEAC</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="mt-1 w-full font-mono font-bold border border-slate-300 rounded px-2 py-1.5 bg-white"
              >
                {Object.entries(BEAC_RATES).map(([c, r]) => (
                  <option key={c} value={c}>
                    {c} ({r})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Montant Facture</label>
              <input
                type="number"
                min={1}
                value={Number.isNaN(invoiceAmt) ? '' : invoiceAmt}
                onChange={(e) => setInvoiceAmt(e.target.value === '' ? NaN : Number(e.target.value))}
                className={`mt-1 w-full font-mono font-bold border rounded px-2 py-1.5 bg-white ${
                  !Number.isFinite(invoiceAmt) || invoiceAmt <= 0 ? 'border-rose-500 bg-rose-50 text-rose-900' : 'border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Fret ({currency})</label>
              <input
                type="number"
                min={0}
                disabled={incoterm === 'CIF' || incoterm === 'CFR'}
                value={Number.isNaN(freightAmt) ? '' : freightAmt}
                onChange={(e) => setFreightAmt(e.target.value === '' ? 0 : Number(e.target.value))}
                className={`mt-1 w-full font-mono font-bold border rounded px-2 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-400 ${
                  freightAmt < 0 ? 'border-rose-500 bg-rose-50 text-rose-900' : 'border-slate-300'
                }`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500">Assurance ({currency})</label>
              <input
                type="number"
                min={0}
                disabled={incoterm === 'CIF'}
                value={Number.isNaN(insuranceAmt) ? '' : insuranceAmt}
                onChange={(e) => setInsuranceAmt(e.target.value === '' ? 0 : Number(e.target.value))}
                className={`mt-1 w-full font-mono font-bold border rounded px-2 py-1.5 bg-white disabled:bg-slate-100 disabled:text-slate-400 ${
                  insuranceAmt < 0 ? 'border-rose-500 bg-rose-50 text-rose-900' : 'border-slate-300'
                }`}
              />
            </div>
          </div>

          {!inputCheck.valid && (
            <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-[11px] text-rose-900 font-medium">
              Saisie fiscale invalide : le montant facture doit être strictement supérieur à 0 et les frais (fret, assurance) ne peuvent être négatifs ni dépasser les plafonds réglementaires.
            </div>
          )}

          {/* Statutory CAR Tax Options */}
          <div className="space-y-2 pt-1">
            <div className="font-condensed uppercase text-[10px] font-bold text-slate-500">
              Options Fiscales Statutaires RCA (Loi de Finances)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={isRegisteredNiu} onChange={(e) => setIsRegisteredNiu(e.target.checked)} />
                <span>NIU Actif DGID (Précompte 3% vs 5%)</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={includePrecompteIs} onChange={(e) => setIncludePrecompteIs(e.target.checked)} />
                <span>Inclure Précompte IS / ASDI</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={includeCac} onChange={(e) => setIncludeCac(e.target.checked)} />
                <span>Inclure Centimes Additionnels (CAC 10% TVA)</span>
              </label>
              <label className="flex items-center gap-2 p-2.5 rounded border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={includeScannerFee} onChange={(e) => setIncludeScannerFee(e.target.checked)} />
                <span>Redevance Scanner Non-Intrusif (75 000 XAF)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Full Cascade Breakdown & Treasury Split */}
        <div className="lg:col-span-6 bg-white rounded-lg shadow-native overflow-hidden">
          <div className="bg-sovereign-900 text-white px-5 py-3.5 flex items-center justify-between">
            <div>
              <div className="font-condensed text-[10px] uppercase tracking-widest text-gold-500 font-bold">
                DÉCOMPOSITION EN CASCADE · VALEUR EN DOUANE (CAF)
              </div>
              <div className="font-mono text-lg font-bold mt-0.5">{formatXaf(caf.cafXaf)}</div>
            </div>
            <div className="text-right font-mono text-[11px]">
              <div className="text-slate-300">Pression Fiscale</div>
              <div className="text-gold-500 font-bold text-sm">{effectiveBurdenPct} %</div>
            </div>
          </div>

          <div className="p-5 space-y-4 text-xs">
            <div className="border border-[#D8E0E8] rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[10px] uppercase text-slate-600">
                  <tr>
                    <th className="py-2 px-3">Code &amp; Taxe</th>
                    <th className="py-2 px-3 text-right">Assiette (XAF)</th>
                    <th className="py-2 px-3 text-right">Taux</th>
                    <th className="py-2 px-3 text-right">Net à Payer</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {calc.lines.map((l) => (
                    <tr key={l.code}>
                      <td className="py-2 px-3">
                        <span className="font-mono font-bold text-sovereign-900 mr-1.5">{l.code}</span>
                        <span className="text-slate-700">{l.label}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-500">{formatXaf(l.baseXaf)}</td>
                      <td className="py-2 px-3 text-right font-mono font-semibold text-sovereign-800">
                        {l.rate > 0 ? `${(l.rate * 100).toFixed(2)}%` : 'Forfait'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-sovereign-900">
                        {formatXaf(l.payableXaf)}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-sovereign-50 font-bold text-xs">
                    <td colSpan={3} className="py-2.5 px-3 text-sovereign-900">
                      TOTAL DROITS, TAXES &amp; REDEVANCES (XAF)
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-sovereign-900">
                      {formatXaf(calc.totalPayableXaf)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {calc.totalExemptedXaf > 0 && (
              <div className="rounded bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between text-emerald-900">
                <span className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" /> Total Exonéré Tracé MFB
                </span>
                <span className="font-mono font-bold">{formatXaf(calc.totalExemptedXaf)}</span>
              </div>
            )}

            {/* Treasury Revenue Split */}
            <div>
              <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600 mb-2">
                Ventilation Automatique NUP (Comptes Bénéficiaires BEAC / Trésor)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono text-[11px]">
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-sans text-slate-500">Trésor / DGDDI</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(calc.treasurySplit.dgddiXaf)}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-sans text-slate-500">DGID (Précompte IS)</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(calc.treasurySplit.dgidIsXaf)}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-sans text-slate-500">CEMAC (TCI 1%)</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(calc.treasurySplit.cemacTciXaf)}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-sans text-slate-500">CEEAC &amp; OHADA</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(calc.treasurySplit.ceeacOhadaXaf)}</div>
                </div>
                <div className="p-2.5 rounded bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-sans text-slate-500">Scanner / CCC-BARC</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(calc.treasurySplit.cccBarcXaf)}</div>
                </div>
                <div className="p-2.5 rounded bg-sovereign-50 border border-sovereign-100">
                  <div className="text-[10px] font-sans text-sovereign-700">Coût Rendu Total</div>
                  <div className="font-bold text-sovereign-900 mt-0.5">{formatXaf(caf.cafXaf + calc.totalPayableXaf)}</div>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-1">
              <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sovereign-700" />
              <span>
                Base TVA = CAF + DD + DA conformément au Code Général des Impôts RCA &amp; Code des Douanes CEMAC. Méthode OMC {wtoMethod} appliquée.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  FileText,
  Landmark,
  Lock,
  MapPin,
  Package,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { tr } from '../i18n';
import { IncotermCode, Language, OriginPreference } from '../types';
import { BEAC_RATES, calculateCemacTaxes, computeCustomsCafXaf, formatXaf, validateTaxSimulatorInputs } from '../utils/taxEngine';
import { QrGraphic } from '../components/QrGraphic';
import { CarFlag } from '../components/CarFlag';
import { tamperSignedJwtPayload, verifyEd25519JwtOffline, WebCryptoVerifyResult } from '../utils/webCryptoVerify';

const COPY: Record<
  Language,
  {
    heroTitleLine1: string;
    heroTitleLine2: string;
    heroSub: string;
    signIn: string;
    scrollCta: string;
    tabQr: string;
    tabTrack: string;
    tabTax: string;
    portalsHeading: string;
    gatewaysHeading: string;
  }
> = {
  fr: {
    heroTitleLine1: 'Le guichet souverain',
    heroTitleLine2: 'du commerce extérieur.',
    heroSub: 'Dédouanement DAU · Suivi BESC · Guichet Unique · Frontières Hors-Ligne',
    signIn: 'Connexion Sécurisée',
    scrollCta: 'Vérification QR, Suivi & Simulateur',
    tabQr: 'Vérifier QR / BESC',
    tabTrack: 'Suivre une Cargaison',
    tabTax: 'Estimer les Droits',
    portalsHeading: 'Accès par Espace Métier',
    gatewaysHeading: 'État des Postes Frontières',
  },
  en: {
    heroTitleLine1: 'The sovereign gateway',
    heroTitleLine2: 'for modern trade.',
    heroSub: 'DAU Clearance · Pre-Arrival BESC · Single Window · Offline Border Edge',
    signIn: 'Secure Sign In',
    scrollCta: 'QR Verification, Tracking & Duty Estimator',
    tabQr: 'Verify QR / BESC',
    tabTrack: 'Track Shipment',
    tabTax: 'Estimate Duties',
    portalsHeading: 'Role-Scoped Workspaces',
    gatewaysHeading: 'Live Border Gateways',
  },
  sg: {
    heroTitleLine1: 'Kötä yângâ-da',
    heroTitleLine2: 'tî dêngö-bûzê.',
    heroSub: 'DAU · Mbëtï BESC · Guichet Unique · Yângâ-Ködörö Sân-Internet',
    signIn: 'Lîngö na Sîstême',
    scrollCta: 'Bâa QR, Kâmïyö na Dîko Fûtä',
    tabQr: 'Bâa QR / BESC',
    tabTrack: 'Bâa Kâmïyö',
    tabTax: 'Dîko Fûtä CEMAC',
    portalsHeading: 'Âkua tî Âzo',
    gatewaysHeading: 'Âyângâ-Ködörö',
  },
};

export const LandingPageScreen: React.FC = () => {
  const {
    lang,
    setLang,
    setAuthView,
    tracking,
    tariffs,
    edgeNodes,
    jwks,
    dispatchOriginAcquittal,
  } = useApp();

  const c = COPY[lang];
  const [tool, setTool] = useState<'QR' | 'TRACK'>('QR');
  const [qrQuery, setQrQuery] = useState('');
  const [sampleTokens, setSampleTokens] = useState<{ type: string; ref: string; token: string }[]>([]);
  const [qrCryptoResult, setQrCryptoResult] = useState<WebCryptoVerifyResult | null>(null);
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [acquittalReceipt, setAcquittalReceipt] = useState<string>('');
  const [acquittalBusy, setAcquittalBusy] = useState(false);
  const [trackQuery, setTrackQuery] = useState('BESC-2026-CMDOU-004192');

  // Full Public CEMAC Tax Simulator state
  const [estHs, setEstHs] = useState('8504.40.00');
  const [estRegime, setEstRegime] = useState<'IM4' | 'EX1' | 'EXO-UN'>('IM4');
  const [estPref, setEstPref] = useState<OriginPreference>('GENERAL');
  const [estIncoterm, setEstIncoterm] = useState<IncotermCode>('FOB');
  const [estCurrency, setEstCurrency] = useState('EUR');
  const [estInvoice, setEstInvoice] = useState(25000);
  const [estFreight, setEstFreight] = useState(3200);
  const [estInsurance, setEstInsurance] = useState(450);
  const [estInland, setEstInland] = useState(0);
  const [estHasNiu, setEstHasNiu] = useState(true);
  const [estIncludeIs, setEstIncludeIs] = useState(true);
  const [estIncludeCac, setEstIncludeCac] = useState(true);
  const [estIncludeScanner, setEstIncludeScanner] = useState(true);
  const [liveRates, setLiveRates] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    let active = true;
    void goApi.liveFx().then((res) => {
      if (active && res.ok && res.data?.ratesFloat) {
        setLiveRates(res.data.ratesFloat);
      }
    });
    void goApi.publicSummary().then((res) => {
      if (active && res.ok && res.data?.sampleVerifyItems?.length) {
        setSampleTokens(res.data.sampleVerifyItems);
        setQrQuery((prev) => prev || res.data!.sampleVerifyItems[0].token);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // F-02: Real cryptographic Ed25519 signature verification (WebCrypto offline + server fallback)
  const runRealQrVerification = async (tokenToCheck: string) => {
    const trimmed = tokenToCheck.trim();
    setAcquittalReceipt('');
    if (!trimmed) {
      setQrCryptoResult(null);
      return;
    }
    setVerifyingQr(true);
    let res = await verifyEd25519JwtOffline(trimmed, jwks);
    if (!res.valid && (res.reason?.includes('WEBCRYPTO') || res.reason?.includes('Unrecognized') || res.reason?.includes('not supported'))) {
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
                niu: String(d.niu ?? ''),
                office: String(d.office ?? 'CFBEL'),
              }
            : undefined,
        };
      }
    }
    setQrCryptoResult(res);
    setVerifyingQr(false);
  };

  useEffect(() => {
    if (qrQuery.trim()) {
      void runRealQrVerification(qrQuery);
    }
  }, [qrQuery, jwks]);

  const matchedTrack = tracking.find(
    (t) =>
      t.bescNumber.toLowerCase().includes(trackQuery.trim().toLowerCase()) ||
      t.containerOrPlate.toLowerCase().includes(trackQuery.trim().toLowerCase()) ||
      t.trackingCode.toLowerCase().includes(trackQuery.trim().toLowerCase())
  );

  // F-04: Strict Input Validation on Public CEMAC Tax Simulator
  const simValidation = useMemo(
    () =>
      validateTaxSimulatorInputs({
        invoiceAmount: estInvoice,
        freightAmount: estIncoterm === 'CIF' || estIncoterm === 'CFR' ? 0 : estFreight,
        insuranceAmount: estIncoterm === 'CIF' ? 0 : estInsurance,
        otherAdjustments: estInland,
      }),
    [estInvoice, estFreight, estInsurance, estInland, estIncoterm]
  );

  const estTariff = tariffs.find((t) => t.hsCode === estHs) ?? tariffs[0];
  const fxMap = liveRates ?? BEAC_RATES;
  const estCaf = useMemo(
    () =>
      simValidation.valid
        ? computeCustomsCafXaf({
            incoterm: estIncoterm,
            currency: estCurrency,
            invoiceAmount: estInvoice,
            freightAmount: estFreight,
            insuranceAmount: estInsurance,
            otherAdjustments: estInland,
            ratesOverride: fxMap,
          })
        : { rate: fxMap[estCurrency] ?? 1, fobXaf: 0, freightXaf: 0, insuranceXaf: 0, cafXaf: 0 },
    [simValidation.valid, estIncoterm, estCurrency, estInvoice, estFreight, estInsurance, estInland, fxMap]
  );

  const estTax = useMemo(
    () =>
      estTariff
        ? calculateCemacTaxes({
            cifXaf: estCaf.cafXaf,
            tariff: estTariff,
            regime: estRegime,
            preference: estPref,
            isExempt: estRegime === 'EXO-UN',
            isRegisteredNiu: estHasNiu,
            includePrecompteIs: estIncludeIs,
            includeCac: estIncludeCac,
            includeScannerFee: estIncludeScanner,
          })
        : {
            lines: [],
            totalPayableXaf: 0,
            totalExemptedXaf: 0,
            treasurySplit: { dgddiXaf: 0, cemacTciXaf: 0, ceeacOhadaXaf: 0, dgidIsXaf: 0, communeXaf: 0 },
          },
    [estCaf.cafXaf, estTariff, estRegime, estPref, estHasNiu, estIncludeIs, estIncludeCac, estIncludeScanner]
  );

  const effectiveRatePct =
    estCaf.cafXaf > 0 ? ((estTax.totalPayableXaf / estCaf.cafXaf) * 100).toFixed(1) : '0.0';

  const resetSimulator = () => {
    setEstHs(tariffs[0]?.hsCode ?? '8504.40.00');
    setEstRegime('IM4');
    setEstPref('GENERAL');
    setEstIncoterm('FOB');
    setEstCurrency('EUR');
    setEstInvoice(25000);
    setEstFreight(3200);
    setEstInsurance(450);
    setEstInland(0);
    setEstHasNiu(true);
    setEstIncludeIs(true);
    setEstIncludeCac(true);
    setEstIncludeScanner(true);
  };

  const scrollToServices = () => {
    document.getElementById('public-services')?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollToSimulator = () => {
    document.getElementById('public-tax-simulator')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F3F6F0] text-[#142616]">
      {/* =====================================================================
          FULL-VIEWPORT (100dvh) SOVEREIGN HERO — AVOCADO GREEN & SOVEREIGN GOLD
      ====================================================================== */}
      <section className="relative min-h-[100dvh] flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0E1F10] via-[#1B3B1E] to-[#28532C] text-white">
        {/* Precision 3px CAR Sovereign Top Ribbon */}
        <div className="h-[3px] w-full car-ribbon shrink-0 relative z-20" />

        {/* Architectural Grid + Subtle Corridor Arc Backdrop */}
        <svg
          className="absolute inset-0 w-full h-full opacity-[0.11] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="fullHeroGrid" width="56" height="56" patternUnits="userSpaceOnUse">
              <path d="M 56 0 L 0 0 0 56" fill="none" stroke="white" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#fullHeroGrid)" />
          <path
            d="M -60 620 Q 420 260 880 410 T 1720 180"
            fill="none"
            stroke="#DFB654"
            strokeWidth="1.6"
            strokeDasharray="6 7"
          />
          <circle cx="420" cy="400" r="4" fill="#DFB654" />
          <circle cx="880" cy="410" r="5" fill="#84CC16" />
          <circle cx="1280" cy="295" r="4" fill="#F3D98B" />
        </svg>

        {/* Soft Ambient Avocado & Sovereign Gold Radial Glows */}
        <div
          className="absolute top-[18%] left-1/2 -translate-x-1/2 w-[820px] h-[420px] rounded-full opacity-20 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #6FA852 0%, transparent 70%)' }}
        />
        <div
          className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[520px] h-[220px] rounded-full opacity-18 blur-3xl pointer-events-none"
          style={{ background: 'radial-gradient(circle, #C89B3C 0%, transparent 72%)' }}
        />

        {/* Seamless Floating Top Header inside Full-Screen Hero */}
        <header className="relative z-20 w-full">
          <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 min-h-[80px] py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <CarFlag size="md" />
              <div className="leading-tight">
                <div className="font-condensed font-bold text-[18px] tracking-wide text-white">
                  eDouanes <span className="text-gold-400">RCA</span>
                </div>
                <div className="text-[11px] text-emerald-100/75">
                  {tr(lang, 'Douanes Centrafricaines', 'Central African Customs', 'Duâne tî Bêafrika')}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-2 text-[11px] font-mono text-emerald-100 bg-white/[0.08] px-3.5 py-1.5 rounded-full border border-gold-400/25 backdrop-blur-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-400" />
                <span>1 EUR = 655,957 XAF</span>
              </div>

              <div className="inline-flex rounded-full border border-white/15 bg-white/[0.06] p-0.5 text-[11px] font-medium backdrop-blur-sm">
                {(['fr', 'en', 'sg'] as Language[]).map((code) => (
                  <button
                    key={code}
                    onClick={() => setLang(code)}
                    className={`px-2.5 py-1 rounded-full transition-all ${
                      lang === code ? 'bg-gold-500 text-sovereign-950 font-bold shadow-sm' : 'text-emerald-100/85 hover:text-white'
                    }`}
                  >
                    {code === 'sg' ? 'Sängö' : code.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                onClick={() => setAuthView('login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gold-500 hover:bg-gold-400 text-sovereign-950 text-xs font-bold shadow-sm transition-all"
              >
                <Lock className="w-3.5 h-3.5" />
                {c.signIn}
              </button>
            </div>
          </div>
        </header>

        {/* Vertically Centered Monumental Hero Stage */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 py-10 text-center">
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.08] border border-gold-400/35 text-xs font-medium text-gold-300 backdrop-blur-sm">
              <CarFlag size="sm" />
              <span>
                {tr(
                  lang,
                  'Portail National · Interopérable ASYCUDAWorld & CAMCIS',
                  'National Portal · Interoperable with ASYCUDAWorld & CAMCIS',
                  'Kötä Yângâ-Da · ASYCUDAWorld & CAMCIS'
                )}
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-bold tracking-tight text-white leading-[1.06]">
              {c.heroTitleLine1}
              <br />
              <span className="bg-gradient-to-r from-white via-gold-300 to-gold-500 bg-clip-text text-transparent">
                {c.heroTitleLine2}
              </span>
            </h1>

            <p className="text-sm sm:text-base lg:text-[17px] text-emerald-100/85 font-normal tracking-wide max-w-2xl mx-auto">
              {c.heroSub}
            </p>

            {/* Primary Action Row */}
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-3">
              <button
                onClick={() => setAuthView('login')}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gold-500 hover:bg-gold-400 text-sovereign-950 text-xs sm:text-sm font-bold shadow-xl shadow-black/25 transition-all hover:-translate-y-0.5"
              >
                {c.signIn} <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={scrollToSimulator}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.11] hover:bg-white/[0.18] border border-gold-400/45 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all"
              >
                <Calculator className="w-4 h-4 text-gold-400" />
                {tr(lang, 'Simulateur Fiscal', 'Tax Simulator', 'Dîko Fûtä CEMAC')}
              </button>
              <button
                onClick={scrollToServices}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/20 text-white text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all"
              >
                <QrCode className="w-4 h-4 text-gold-400" />
                {c.tabQr}
              </button>
            </div>
          </div>
        </div>

        {/* Anchored Bottom Glass Metrics Bar + Scroll Cue */}
        <div className="relative z-10 w-full border-t border-gold-400/20 bg-[#0D1E0F]/70 backdrop-blur-md">
          <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-4 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-10 w-full md:w-auto">
              {[
                { val: '99,98%', label: tr(lang, 'Disponibilité nationale', 'National availability', 'Kua tî sîstême') },
                { val: '4,2 h', label: tr(lang, 'Délai moyen à Beloko', 'Avg. Beloko clearance', 'Lêge Beloko') },
                { val: 'Ed25519', label: tr(lang, 'Vérification QR hors-ligne', 'Offline QR verification', 'Bâa QR sân-internet') },
                { val: '8 postes', label: tr(lang, 'Frontières connectées', 'Connected border posts', 'Âyângâ-ködörö 8') },
              ].map((m) => (
                <div key={m.label} className="text-left">
                  <div className="font-mono text-base sm:text-lg font-bold text-gold-300 leading-tight">{m.val}</div>
                  <div className="text-[11px] text-emerald-100/70">{m.label}</div>
                </div>
              ))}
            </div>

            <button
              onClick={scrollToServices}
              className="inline-flex items-center gap-2 text-xs font-medium text-emerald-100 hover:text-gold-400 transition-colors shrink-0 group"
            >
              <span>{c.scrollCta}</span>
              <span className="w-7 h-7 rounded-full border border-gold-400/35 flex items-center justify-center group-hover:border-gold-400 transition-colors">
                <ChevronDown className="w-4 h-4" />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BELOW-THE-FOLD: TAX SIMULATOR, PUBLIC SERVICES & LIVE BORDER PULSE
      ====================================================================== */}
      <main id="public-services" className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-10 sm:py-14 space-y-10 flex-1">
        {/* Dedicated Public CEMAC / CAR Customs Tax Simulator */}
        <section
          id="public-tax-simulator"
          className="bg-white rounded-2xl shadow-panel border border-sovereign-200/80 overflow-hidden scroll-mt-6"
        >
          <div className="px-6 py-5 bg-gradient-to-r from-[#122614] via-[#1B3B1E] to-[#2A582E] text-white flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-gold-400/45 flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5 text-gold-400" />
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-bold tracking-tight">
                  {tr(
                    lang,
                    'Simulateur Officiel des Droits et Taxes Douanières (CEMAC / RCA)',
                    'Official Customs Duty & Tax Simulator (CEMAC / CAR)',
                    'Dîko Fûtä tî Duâne tî Ködörö (CEMAC / RCA)'
                  )}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {tr(
                    lang,
                    'Calculez gratuitement en temps réel la valeur en douane, le tarif extérieur commun, la TVA 19% et le coût rendu total.',
                    'Calculate customs value, CEMAC Common External Tariff, 19% VAT, and total landed cost in real time with no sign-in.',
                    'Dîko ngërë tî kûngbä, fûtä TEC, TVA 19% na ngërë kûê tî Bangui sân-fûtä.'
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetSimulator}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {tr(lang, 'Réinitialiser', 'Reset', 'Kîri')}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-[#d6a844] text-sovereign-950 text-xs font-bold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                {tr(lang, 'Imprimer', 'Print', 'Sîgî')}
              </button>
            </div>
          </div>

          <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Calculator Inputs */}
            <div className="lg:col-span-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                  {tr(lang, 'Marchandise & Position Tarifaire (SH CEMAC)', 'Commodity & CEMAC Tariff Code (HS)', 'Kûngbä & Code Tarifaire (SH)')}
                </label>
                <select
                  value={estHs}
                  onChange={(e) => setEstHs(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 bg-white font-medium text-sovereign-950 focus:outline-none focus:border-sovereign-800 focus:ring-2 focus:ring-sovereign-800/15"
                >
                  {tariffs.map((t) => (
                    <option key={`${t.hsCode}-${t.validFrom}`} value={t.hsCode}>
                      {t.hsCode} — {lang === 'en' && t.descriptionEn ? t.descriptionEn : t.descriptionFr}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Régime Douanier', 'Customs Regime', 'Régime tî Duâne')}
                  </label>
                  <select
                    value={estRegime}
                    onChange={(e) => setEstRegime(e.target.value as 'IM4' | 'EX1' | 'EXO-UN')}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-medium"
                  >
                    <option value="IM4">{tr(lang, 'IM4 — Importation directe', 'IM4 — Direct import', 'IM4 — Lîngö kûngbä')}</option>
                    <option value="EX1">{tr(lang, 'EX1 — Exportation définitive', 'EX1 — Permanent export', 'EX1 — Sïgî kûngbä')}</option>
                    <option value="EXO-UN">{tr(lang, 'EXO-UN — Exonération ONU / ONG', 'EXO-UN — UN / NGO exemption', 'EXO-UN — Exonération ONU')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Préférence d’Origine', 'Origin Preference', 'Lêge tî Ködörö')}
                  </label>
                  <select
                    value={estPref}
                    onChange={(e) => setEstPref(e.target.value as OriginPreference)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-medium"
                  >
                    <option value="GENERAL">{tr(lang, 'Tarif Général (TEC)', 'General Tariff (CET)', 'Tarif Général (TEC)')}</option>
                    <option value="CEMAC">{tr(lang, 'Origine CEMAC (0% droits)', 'CEMAC Origin (0% duty)', 'Ködörö CEMAC (0%)')}</option>
                    <option value="AFCFTA">{tr(lang, 'Préférence ZLECAf (-50%)', 'AfCFTA Preference (-50%)', 'ZLECAf / AfCFTA (-50%)')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Incoterm Commercial', 'Commercial Incoterm', 'Incoterm')}
                  </label>
                  <select
                    value={estIncoterm}
                    onChange={(e) => setEstIncoterm(e.target.value as IncotermCode)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-medium"
                  >
                    <option value="FOB">{tr(lang, 'FOB (Ajoute fret + assurance)', 'FOB (Adds freight + insurance)', 'FOB (Zîa fret + assurance)')}</option>
                    <option value="CIF">{tr(lang, 'CIF / CAF (Tout compris)', 'CIF (All inclusive)', 'CIF / CAF (Kûê)')}</option>
                    <option value="CFR">{tr(lang, 'CFR (Ajoute assurance)', 'CFR (Adds insurance)', 'CFR (Zîa assurance)')}</option>
                    <option value="EXW">{tr(lang, 'EXW (Ajoute transport + fret + ass.)', 'EXW (Adds inland + freight + ins.)', 'EXW (Kûê)')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Devise de Facturation', 'Invoice Currency', 'Nginza tî Facture')}
                  </label>
                  <select
                    value={estCurrency}
                    onChange={(e) => setEstCurrency(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-mono font-semibold"
                  >
                    {['EUR', 'USD', 'XAF', 'CNY', 'GBP'].map((cur) => (
                      <option key={cur} value={cur}>
                        {cur} · 1 {cur} = {(fxMap[cur] ?? 1).toLocaleString('fr-FR')} XAF
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Montant Facture', 'Invoice Amount', 'Ngërë Facture')} ({estCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={estInvoice}
                    onChange={(e) => setEstInvoice(Math.max(0, Number(e.target.value)))}
                    className="w-full font-mono font-bold border border-slate-300 rounded-xl px-3 py-2 text-sovereign-950"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Fret', 'Freight', 'Fret')} ({estCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={estIncoterm === 'CIF' || estIncoterm === 'CFR'}
                    value={estFreight}
                    onChange={(e) => setEstFreight(Math.max(0, Number(e.target.value)))}
                    className="w-full font-mono font-semibold border border-slate-300 rounded-xl px-3 py-2 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Assurance', 'Insurance', 'Assurance')} ({estCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    disabled={estIncoterm === 'CIF'}
                    value={estInsurance}
                    onChange={(e) => setEstInsurance(Math.max(0, Number(e.target.value)))}
                    className="w-full font-mono font-semibold border border-slate-300 rounded-xl px-3 py-2 disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>

              {estIncoterm === 'EXW' && (
                <div>
                  <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                    {tr(lang, 'Transport intérieur étranger', 'Foreign inland transport', 'Transport tî gïgï')} ({estCurrency})
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={estInland}
                    onChange={(e) => setEstInland(Math.max(0, Number(e.target.value)))}
                    className="w-full font-mono font-semibold border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              )}

              {/* Fiscal Options */}
              <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={estHasNiu}
                    onChange={(e) => setEstHasNiu(e.target.checked)}
                    className="rounded accent-sovereign-800"
                  />
                  <span>{tr(lang, 'Importateur immatriculé NIU (IS 3% vs 5%)', 'Registered NIU importer (3% vs 5% IS)', 'NIU actif (IS 3% / 5%)')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={estIncludeIs}
                    onChange={(e) => setEstIncludeIs(e.target.checked)}
                    className="rounded accent-sovereign-800"
                  />
                  <span>{tr(lang, 'Inclure Précompte IS / ASDI', 'Include IS / ASDI withholding', 'Zîa Précompte IS')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={estIncludeCac}
                    onChange={(e) => setEstIncludeCac(e.target.checked)}
                    className="rounded accent-sovereign-800"
                  />
                  <span>{tr(lang, 'Inclure Centimes Additionnels (CAC 10%)', 'Include Municipal Surtax (CAC 10%)', 'Zîa CAC 10% TVA')}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-slate-700">
                  <input
                    type="checkbox"
                    checked={estIncludeScanner}
                    onChange={(e) => setEstIncludeScanner(e.target.checked)}
                    className="rounded accent-sovereign-800"
                  />
                  <span>{tr(lang, 'Redevance scanner corridor (75 000 XAF)', 'Corridor X-ray scanner fee (75,000 XAF)', 'Fûtä scanner (75 000 XAF)')}</span>
                </label>
              </div>
            </div>

            {/* Right: Live Cascading Tax Breakdown */}
            <div className="lg:col-span-6 space-y-4">
              {/* 3 Summary KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200 p-3.5">
                  <div className="text-[11px] font-medium text-slate-500">
                    {tr(lang, 'Valeur en douane (CAF)', 'Customs value (CIF)', 'Ngërë CAF')}
                  </div>
                  <div className="font-mono text-sm font-bold text-sovereign-950 mt-1 tabular-nums">
                    {formatXaf(estCaf.cafXaf)}
                  </div>
                </div>

                <div className="rounded-xl bg-sovereign-900 text-white p-3.5 shadow-sm">
                  <div className="text-[11px] font-medium text-gold-400">
                    {tr(lang, 'Total droits & taxes', 'Total duties & taxes', 'Kûê tî fûtä')}
                  </div>
                  <div className="font-mono text-sm font-bold mt-1 tabular-nums">
                    {formatXaf(estTax.totalPayableXaf)}
                  </div>
                  <div className="text-[10px] text-slate-300 mt-0.5">
                    {tr(lang, 'Pression fiscale', 'Effective rate', 'Taux')} : {effectiveRatePct}%
                  </div>
                </div>

                <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
                  <div className="text-[11px] font-medium text-emerald-800">
                    {tr(lang, 'Coût rendu estimé', 'Estimated landed cost', 'Ngërë kûê Bangui')}
                  </div>
                  <div className="font-mono text-sm font-bold text-emerald-950 mt-1 tabular-nums">
                    {formatXaf(estCaf.cafXaf + estTax.totalPayableXaf)}
                  </div>
                </div>
              </div>

              {/* Line-by-line Tax Cascade Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-sovereign-900">
                    {tr(lang, 'Détail de la liquidation en cascade', 'Cascading tax breakdown', 'Dîko fûtä ôko ôko')}
                  </span>
                  {estTax.totalExemptedXaf > 0 && (
                    <span className="font-mono text-[11px] font-semibold text-emerald-700">
                      {tr(lang, 'Exonéré', 'Exempted', 'Exonéré')} : {formatXaf(estTax.totalExemptedXaf)}
                    </span>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] text-slate-500 bg-white">
                        <th className="py-2 px-3.5 font-semibold">{tr(lang, 'Taxe / Droit', 'Duty / Tax', 'Fûtä')}</th>
                        <th className="py-2 px-3 text-right font-semibold">{tr(lang, 'Taux', 'Rate', 'Taux')}</th>
                        <th className="py-2 px-3.5 text-right font-semibold">{tr(lang, 'Montant (XAF)', 'Amount (XAF)', 'Nginza (XAF)')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {!simValidation.valid ? (
                        <tr>
                          <td colSpan={3} className="py-5 px-4 text-center text-rose-700 bg-rose-50 font-medium">
                            {tr(
                              lang,
                              'Saisie invalide : la valeur facture doit être > 0 et les frais (fret, assurance, ajustements) ne peuvent être négatifs.',
                              'Invalid input: invoice value must be > 0 and freight/insurance/adjustments cannot be negative.',
                              'Saisie ayeke nzönî pêpë : ngërë tî facture adoit ti hon 0.'
                            )}
                          </td>
                        </tr>
                      ) : estTax.lines.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-6 text-center text-slate-400">
                            {tr(lang, 'Chargement du tarif douanier…', 'Loading tariff schedule…', 'Mû tarif…')}
                          </td>
                        </tr>
                      ) : (
                        estTax.lines.map((line) => (
                          <tr key={line.code} className="hover:bg-slate-50/70">
                            <td className="py-2 px-3.5">
                              <span className="font-mono font-bold text-sovereign-900 mr-1.5">{line.code}</span>
                              <span className="text-slate-600">{line.label}</span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono text-slate-600">
                              {line.rate > 0 ? `${(line.rate * 100).toFixed(2).replace(/\.00$/, '')}%` : 'Fixe'}
                            </td>
                            <td className="py-2 px-3.5 text-right font-mono font-semibold text-sovereign-950 tabular-nums">
                              {formatXaf(line.payableXaf)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-sovereign-50 border-t border-slate-200 font-bold text-sovereign-950">
                        <td colSpan={2} className="py-2.5 px-3.5">
                          {tr(lang, 'Total net à payer au Trésor', 'Net total payable to Treasury', 'Kûê tî fûtä na Trésor')}
                        </td>
                        <td className="py-2.5 px-3.5 text-right font-mono tabular-nums">
                          {formatXaf(estTax.totalPayableXaf)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Zero-Login Public Utility Hub (QR Verification & Shipment Tracking) */}
        <section className="bg-white rounded-2xl shadow-panel border border-slate-200/80 overflow-hidden">
          <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-full bg-slate-200/70 p-1 text-xs font-semibold">
              {[
                { id: 'QR', label: c.tabQr, icon: <QrCode className="w-3.5 h-3.5" /> },
                { id: 'TRACK', label: c.tabTrack, icon: <MapPin className="w-3.5 h-3.5" /> },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTool(t.id as typeof tool)}
                  className={`px-3.5 py-1.5 rounded-full inline-flex items-center gap-1.5 transition-all ${
                    tool === t.id
                      ? 'bg-sovereign-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-sovereign-900'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            <span className="text-xs text-slate-500 hidden sm:inline">
              {tr(lang, 'Accès public gratuit · Vérification instantanée', 'Free public access · Instant verification', 'Zîa-sân-fûtä · Bâa hïo')}
            </span>
          </div>

          <div className="p-6">
            {tool === 'QR' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                <div className="md:col-span-6 space-y-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <textarea
                      rows={3}
                      value={qrQuery}
                      onChange={(e) => setQrQuery(e.target.value)}
                      placeholder={tr(
                        lang,
                        'Collez un jeton JWT signé Ed25519 (BESC ou Bon à Enlever)…',
                        'Paste an Ed25519-signed JWT token (BESC or BAE Release Order)…',
                        'Zîa jeton JWT Ed25519 (BESC wala BAE)…'
                      )}
                      className="w-full pl-10 pr-4 py-2.5 font-mono text-xs border border-sovereign-200 rounded-xl text-sovereign-900 focus:outline-none focus:border-sovereign-700 focus:ring-2 focus:ring-sovereign-700/15"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                    {sampleTokens.map((item) => (
                      <button
                        key={item.ref}
                        type="button"
                        onClick={() => setQrQuery(item.token)}
                        className="px-2.5 py-1 rounded-full bg-sovereign-50 hover:bg-sovereign-100 border border-sovereign-200 text-sovereign-900 transition-colors"
                      >
                        ✓ {item.type}: {item.ref}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const base = sampleTokens[0]?.token || qrQuery;
                        setQrQuery(tamperSignedJwtPayload(base));
                      }}
                      className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-800 transition-colors"
                    >
                      ⛔ {tr(lang, 'Tester un jeton altéré (1 octet)', 'Test tampered token (1 byte)', 'Bâa jeton tî wataka')}
                    </button>
                  </div>
                </div>

                <div className="md:col-span-6">
                  {verifyingQr ? (
                    <div className="rounded-xl border border-sovereign-200 bg-sovereign-50/60 p-4 text-xs text-sovereign-800">
                      {tr(lang, 'Vérification cryptographique Ed25519 en cours…', 'Running WebCrypto Ed25519 signature verification…', 'Na bâa sîgî Ed25519…')}
                    </div>
                  ) : qrCryptoResult?.valid ? (
                    <div className="rounded-xl border border-emerald-300 bg-emerald-50/70 p-4 space-y-3">
                      <div className="flex items-center gap-4">
                        <QrGraphic seed={qrCryptoResult.payload?.ref || qrQuery} size={76} />
                        <div className="min-w-0 space-y-1 text-xs flex-1">
                          <div className="inline-flex items-center gap-1.5 text-emerald-900 font-bold">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                            {tr(
                              lang,
                              `Authentique · Ed25519 vérifié en ${qrCryptoResult.verifyMs} ms`,
                              `Authentic · Ed25519 verified in ${qrCryptoResult.verifyMs} ms`,
                              `Tâ Mbëtï · Ed25519 (${qrCryptoResult.verifyMs} ms)`
                            )}
                          </div>
                          <div className="font-mono font-bold text-sovereign-900 truncate">
                            {qrCryptoResult.payload?.type} · {qrCryptoResult.payload?.ref}
                          </div>
                          <div className="text-[11px] text-slate-600 font-mono">
                            {qrCryptoResult.payload?.office} · NIU {qrCryptoResult.payload?.niu || '—'} · Clé {qrCryptoResult.kid}
                          </div>
                        </div>
                      </div>

                      {/* F-09: Direct Origin Authority Acquittal Dispatch upon verified arrival */}
                      <div className="pt-2.5 border-t border-emerald-200/80 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-emerald-900 font-medium">
                          {tr(
                            lang,
                            'Notification d’arrivée à l’autorité exportatrice (CAMCIS / Congo)',
                            'Arrival acquittal notice to origin authority (CAMCIS / Congo)',
                            'Tô mbëtï na CAMCIS / Congo'
                          )}
                        </span>
                        <button
                          type="button"
                          disabled={acquittalBusy}
                          onClick={async () => {
                            setAcquittalBusy(true);
                            const acq = await dispatchOriginAcquittal({ verifiedToken: qrQuery.trim() });
                            setAcquittalBusy(false);
                            if (acq) {
                              setAcquittalReceipt(`${acq.messageRef} · ${acq.originAuthority}`);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sovereign-900 hover:bg-sovereign-800 text-gold-300 font-semibold text-[11px]"
                        >
                          <Send className="w-3.5 h-3.5" />
                          {acquittalBusy
                            ? tr(lang, 'Envoi…', 'Sending…', 'Na tô…')
                            : tr(lang, 'Notifier Autorité d’Origine', 'Notify Origin Authority', 'Tô Apurement')}
                        </button>
                      </div>
                      {acquittalReceipt && (
                        <div className="rounded-lg bg-white border border-emerald-300 px-3 py-1.5 font-mono text-[11px] text-emerald-900">
                          ✓ {acquittalReceipt}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 flex items-center gap-3 text-rose-900 text-xs">
                      <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-bold">
                          {tr(
                            lang,
                            'Signature Ed25519 rejetée — Document falsifié ou invalide',
                            'Ed25519 signature rejected — Forged or invalid document',
                            'Sîgî Ed25519 ake pêpë — Mbëtï tî wataka'
                          )}
                        </div>
                        <div className="text-rose-700 font-mono text-[11px] mt-0.5">
                          {qrCryptoResult?.reason ?? 'INVALID_OR_UNSIGNED_TOKEN'}
                          {qrCryptoResult ? ` · ${qrCryptoResult.verifyMs} ms` : ''}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {tool === 'TRACK' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                <div className="md:col-span-5 space-y-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      value={trackQuery}
                      onChange={(e) => setTrackQuery(e.target.value)}
                      placeholder={tr(lang, 'BESC, Conteneur ou Plaque…', 'BESC, Container or Truck Plate…', 'BESC, Conteneur wala Kâmïyö…')}
                      className="w-full pl-10 pr-4 py-2.5 font-mono text-sm border border-slate-300 rounded-xl text-sovereign-900 focus:outline-none focus:border-sovereign-800"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                    {['BESC-2026-CMDOU-004192', 'CMAU5589102', 'BARGE-OUBANGUI-04'].map((ex) => (
                      <button
                        key={ex}
                        onClick={() => setTrackQuery(ex)}
                        className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-sovereign-100 text-sovereign-900"
                      >
                        {ex}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-7">
                  {matchedTrack ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-sovereign-900">{matchedTrack.containerOrPlate}</span>
                        <span className="font-mono font-bold text-sovereign-800">{matchedTrack.progressPct}%</span>
                      </div>
                      <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                        <div className="h-full bg-sovereign-800 rounded-full" style={{ width: `${matchedTrack.progressPct}%` }} />
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 text-slate-600">
                        <span>{matchedTrack.currentLocationName}</span>
                        <span className="font-mono text-sovereign-800">{matchedTrack.etaText}</span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 text-xs text-slate-500">
                      {tr(lang, 'Aucun suivi trouvé.', 'No shipment found.', 'Kâmïyö ôko ayeke pêpë.')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 4 Refined Workspace Entry Cards */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-sovereign-900">
              {c.portalsHeading}
            </h2>
            <button
              onClick={() => setAuthView('login')}
              className="text-xs font-semibold text-sovereign-800 hover:underline inline-flex items-center gap-1"
            >
              {tr(lang, 'Portail de connexion', 'Sign-In Portal', 'Yângâ-Da tî Lîngö')} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                title: tr(lang, 'Importateurs & CDA', 'Importers & Brokers', 'Âzo tî Vö & CDA'),
                caption: tr(lang, 'DAU, Mandats, NUP & ONU', 'DAU, Mandates, NUP & UN', 'DAU, Mandat, NUP & ONU'),
                icon: <FileText className="w-5 h-5 text-sovereign-800" />,
                bg: 'bg-sovereign-50',
                go: () => setAuthView('login'),
              },
              {
                title: tr(lang, 'Chargeurs & BESC', 'Carriers & BESC', 'Kâmïyö & BESC'),
                caption: tr(lang, 'BESC, Manifestes & GPS', 'BESC, Manifests & GPS', 'BESC, Manifeste & GPS'),
                icon: <Package className="w-5 h-5 text-emerald-700" />,
                bg: 'bg-emerald-50',
                go: () => setAuthView('login'),
              },
              {
                title: tr(lang, 'DGDDI & Frontières', 'DGDDI & Borders', 'DGDDI & Yângâ-Ködörö'),
                caption: tr(lang, 'Visite, 4-Yeux, Edge & GUCE', 'Inspection, 4-Eyes, Edge & GUCE', 'Visite, Lê-4, Edge & GUCE'),
                icon: <ShieldCheck className="w-5 h-5 text-sky-700" />,
                bg: 'bg-sky-50',
                go: () => setAuthView('login'),
              },
              {
                title: tr(lang, 'Trésor, DG & DSI', 'Treasury, DG & IT', 'Trésor, DG & DSI'),
                caption: tr(lang, 'BEAC, Tour de Contrôle & Audit', 'BEAC, Control Tower & Audit', 'BEAC, Bâa-Lêge & Audit'),
                icon: <Landmark className="w-5 h-5 text-amber-700" />,
                bg: 'bg-amber-50',
                go: () => setAuthView('login'),
              },
            ].map((card) => (
              <button
                key={card.title}
                onClick={card.go}
                className="group bg-white rounded-2xl p-5 shadow-native hover:shadow-panel hover:-translate-y-0.5 transition-all text-left flex flex-col justify-between gap-4 border border-transparent hover:border-sovereign-200"
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl ${card.bg} flex items-center justify-center`}>
                    {card.icon}
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-sovereign-800 transition-colors" />
                </div>
                <div>
                  <div className="text-sm font-bold text-sovereign-900">{card.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{card.caption}</div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Minimal Single-Row Live Border Post Pulse */}
        <section className="bg-white rounded-2xl px-5 py-4 shadow-native flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-bold text-sovereign-900">
            {c.gatewaysHeading}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {edgeNodes.slice(0, 6).map((n) => (
              <span
                key={n.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-[11px] font-medium text-sovereign-900"
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    n.status === 'ONLINE' ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                />
                <span className="font-mono font-bold text-[10px] text-sovereign-700">{n.officeCode}</span>
                <span>{n.stationName.split(' (')[0]}</span>
              </span>
            ))}
          </div>
        </section>
      </main>

      {/* Ultra-Clean Minimal Sovereign Footer (Avocado Green & Gold + CAR Flag) */}
      <footer className="border-t border-gold-500/30 bg-sovereign-950 text-[11px] text-emerald-100/80 py-5">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CarFlag size="sm" />
            <span>{tr(lang, '© 2026 DGDDI · République Centrafricaine', '© 2026 DGDDI · Central African Republic', '© 2026 DGDDI · Ködörösêse tî Bêafrika')}</span>
          </div>
          <span className="font-mono text-gold-300/90">WCO DM v4.1 · ISO 20022 · CEMAC · CGI 2022 · OHADA · ASYCUDAWorld</span>
        </div>
      </footer>
    </div>
  );
};

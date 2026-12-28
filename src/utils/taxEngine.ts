import { IncotermCode, OriginPreference, TariffLine, TaxBreakdownLine } from '../types';

export const BEAC_EUR_TO_XAF = 655.957;

export const BEAC_RATES: Record<string, number> = {
  XAF: 1,
  EUR: 655.957,
  USD: 612.45,
  CNY: 84.6,
  GBP: 774.2,
};

export function formatXaf(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} XAF`;
}

export function formatNumber(val: number, decimals = 0): string {
  const fixed = val.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return decPart ? `${formattedInt},${decPart}` : formattedInt;
}

export const MAX_SIMULATOR_AMOUNT = 100_000_000_000;

export interface TaxInputValidation {
  valid: boolean;
  errors: string[];
}

/**
 * F-04: Strict input validation with sane bounds — never computes duties on negative,
 * zero/empty invoice, NaN, Infinity, or out-of-range figures.
 */
export function validateTaxSimulatorInputs(params: {
  invoiceAmount: number;
  freightAmount: number;
  insuranceAmount: number;
  otherAdjustments?: number;
  penaltyXaf?: number;
}): TaxInputValidation {
  const errors: string[] = [];
  const checkFinite = (n: number) => typeof n === 'number' && Number.isFinite(n);

  if (!checkFinite(params.invoiceAmount) || params.invoiceAmount <= 0) {
    errors.push('INVOICE_MUST_BE_POSITIVE');
  } else if (params.invoiceAmount > MAX_SIMULATOR_AMOUNT) {
    errors.push('INVOICE_EXCEEDS_LIMIT');
  }
  if (!checkFinite(params.freightAmount) || params.freightAmount < 0) {
    errors.push('FREIGHT_NEGATIVE');
  } else if (params.freightAmount > MAX_SIMULATOR_AMOUNT) {
    errors.push('FREIGHT_EXCEEDS_LIMIT');
  }
  if (!checkFinite(params.insuranceAmount) || params.insuranceAmount < 0) {
    errors.push('INSURANCE_NEGATIVE');
  } else if (params.insuranceAmount > MAX_SIMULATOR_AMOUNT) {
    errors.push('INSURANCE_EXCEEDS_LIMIT');
  }
  const adj = params.otherAdjustments ?? 0;
  if (!checkFinite(adj) || adj < 0) {
    errors.push('ADJUSTMENTS_NEGATIVE');
  } else if (adj > MAX_SIMULATOR_AMOUNT) {
    errors.push('ADJUSTMENTS_EXCEEDS_LIMIT');
  }
  const pen = params.penaltyXaf ?? 0;
  if (!checkFinite(pen) || pen < 0) {
    errors.push('PENALTY_NEGATIVE');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Statutory Legal References for CAR Customs, Code Général des Impôts (2017, màj 2022 — Refworld 149688),
 * CEMAC Customs Code, and OHADA / BEAC Investment & FX Framework (UGGC Africa).
 */
export const CAR_STATUTORY_LAWS = [
  {
    code: 'CGI-2022-L2-TVA',
    source: 'Code Général des Impôts RCA (màj 2022 · Livre II)',
    titleFr: 'Taxe sur la Valeur Ajoutée (TVA) à l’importation — 19 %',
    titleEn: 'Import Value Added Tax (VAT) — 19%',
    summaryFr:
      'Taux normal 19 % exigible au cordon douanier avant enlèvement (seuil d’assujettissement CA 30 000 000 XAF). Exonérations strictement limitées aux régimes suspensifs, conventions diplomatiques/ONU et paiements différés industriels visés DGID/MFB.',
    summaryEn:
      'Standard 19% rate due at the customs border prior to release (annual turnover registration threshold: 30,000,000 XAF). Exemptions strictly scoped to suspensive regimes, UN/diplomatic conventions, and DGID/MFB-approved industrial deferrals.',
  },
  {
    code: 'CGI-2022-L2-DA',
    source: 'Code Général des Impôts RCA (màj 2022 · Livre II) & CEMAC',
    titleFr: 'Droits d’Accises (DA) & Minimum de Perception',
    titleEn: 'Excise Duties (DA) & Minimum Perception Floor',
    summaryFr:
      'Frappe boissons alcoolisées, tabacs, cosmétiques et véhicules de luxe sur la base CAF + DD (taux ad valorem ≥ 25 % pour tabacs/alcools), couplé au minimum de perception forfaitaire garanti par la Loi de Finances.',
    summaryEn:
      'Applies to alcoholic beverages, tobacco, cosmetics, and luxury vehicles on CAF + DD base (ad valorem ≥ 25% on tobacco/alcohol), backed by statutory Finance Law minimum perception floors.',
  },
  {
    code: 'CGI-2022-L1-IS',
    source: 'Code Général des Impôts RCA (màj 2022 · Livre I)',
    titleFr: 'Précompte IS / ASDI à l’importation & Impôt sur les Sociétés',
    titleEn: 'Import Income Tax Advance (Précompte IS) & CIT',
    summaryFr:
      'IS standard 30 % (20 % secteur agricole). Précompte IS liquidé au cordon douanier ou au GCT sur la valeur en douane majorée de tous droits et taxes hors TVA : 3 % (NIU au régime du réel) ou 5 % (IGU / occasionnel).',
    summaryEn:
      'Standard CIT 30% (20% agriculture). Import advance tax liquidated at customs on CAF + all duties excluding VAT: 3% for registered NIU taxpayers (régime du réel) or 5% for occasional / IGU importers.',
  },
  {
    code: 'CEMAC-TEC-TCI',
    source: 'Code des Douanes CEMAC · Tarif Extérieur Commun',
    titleFr: 'Droits de Douane (TEC), TCI (1 %), CCI (0,4 %), OHADA (0,05 %) & RI (1 %)',
    titleEn: 'CEMAC External Tariff (TEC), TCI (1%), CCI (0.4%), OHADA (0.05%) & RI (1%)',
    summaryFr:
      'Tranches TEC 0 / 5 / 10 / 20 / 30 % (0 % origine CEMAC agréée). Taxes communautaires liquidées sur CAF : TCI CEMAC 1 %, CCI CEEAC 0,4 %, Prélèvement OHADA 0,05 %, Redevance Informatique/Statistique 1 % et Centimes Additionnels (10 % de la TVA).',
    summaryEn:
      'TEC brackets 0 / 5 / 10 / 20 / 30% (0% certified CEMAC origin). Community levies on CAF: CEMAC TCI 1%, CEEAC CCI 0.4%, OHADA 0.05%, IT/Statistical Fee 1%, plus Municipal CAC (10% of VAT).',
  },
  {
    code: 'OHADA-BEAC-FX',
    source: 'Actes Uniformes OHADA & Règlement Changes BEAC (UGGC Africa)',
    titleFr: 'Conformité OHADA (RCCM, SA/SAS, CCJA) & Rapatriement Devises BEAC',
    titleEn: 'OHADA Business Law (RCCM, SA/SAS, CCJA) & BEAC FX Compliance',
    summaryFr:
      'Immatriculation RCCM & SYSCOHADA obligatoire (SA capital min. 10 000 000 XAF ; SAS capital libre ; arbitrage CCJA). Domiciliation bancaire et traçabilité BEAC (1 EUR = 655,957 XAF) requises pour importations, exportations (bois FLEGT, diamants Kimberley, or) et rapatriement de fonds.',
    summaryEn:
      'Mandatory RCCM & SYSCOHADA compliance (SA min capital 10,000,000 XAF; SAS flexible capital; CCJA arbitration). Bank domiciliation and traceable BEAC FX compliance (1 EUR = 655.957 XAF) required for imports, exports (FLEGT timber, Kimberley diamonds, gold) and capital repatriation.',
  },
];

/**
 * Computes statutory Customs Value (CAF / CIF in XAF) from Incoterms & BEAC exchange rate.
 * Under CEMAC Customs Code, CIF/CAF always includes FOB + International Freight + Insurance up to entry.
 */
export function computeCustomsCafXaf(params: {
  incoterm: IncotermCode;
  currency: string;
  invoiceAmount: number;
  freightAmount: number;
  insuranceAmount: number;
  otherAdjustments?: number;
  ratesOverride?: Record<string, number>;
}): {
  rate: number;
  fobXaf: number;
  freightXaf: number;
  insuranceXaf: number;
  cafXaf: number;
} {
  const rate = params.ratesOverride?.[params.currency] ?? BEAC_RATES[params.currency] ?? 1;
  const inv = Number.isFinite(params.invoiceAmount) && params.invoiceAmount > 0 ? Math.min(params.invoiceAmount, MAX_SIMULATOR_AMOUNT) : 0;
  const frt = Number.isFinite(params.freightAmount) && params.freightAmount >= 0 ? Math.min(params.freightAmount, MAX_SIMULATOR_AMOUNT) : 0;
  const insAmt = Number.isFinite(params.insuranceAmount) && params.insuranceAmount >= 0 ? Math.min(params.insuranceAmount, MAX_SIMULATOR_AMOUNT) : 0;
  const adj = Number.isFinite(params.otherAdjustments ?? 0) && (params.otherAdjustments ?? 0) >= 0 ? Math.min(params.otherAdjustments ?? 0, MAX_SIMULATOR_AMOUNT) : 0;

  if (inv <= 0) {
    return { rate, fobXaf: 0, freightXaf: 0, insuranceXaf: 0, cafXaf: 0 };
  }

  if (params.incoterm === 'CIF') {
    const caf = Math.round((inv + adj) * rate);
    return {
      rate,
      fobXaf: Math.round(caf * 0.88),
      freightXaf: Math.round(caf * 0.1),
      insuranceXaf: Math.round(caf * 0.02),
      cafXaf: caf,
    };
  }
  if (params.incoterm === 'CFR') {
    const ins = Math.round(insAmt * rate);
    const base = Math.round((inv + adj) * rate);
    return {
      rate,
      fobXaf: Math.round(base * 0.9),
      freightXaf: Math.round(base * 0.1),
      insuranceXaf: ins,
      cafXaf: base + ins,
    };
  }
  // FOB or EXW -> add freight + insurance + ex-works inland transport adjustments
  const fobXaf = Math.round((inv + adj) * rate);
  const freightXaf = Math.round(frt * rate);
  const insuranceXaf = Math.round(insAmt * rate);
  return {
    rate,
    fobXaf,
    freightXaf,
    insuranceXaf,
    cafXaf: fobXaf + freightXaf + insuranceXaf,
  };
}

/**
 * Complete Central African Republic (CAR) & CEMAC Cascading Customs Tax Engine.
 * Covers: DD (TEC), DA (Excise), TCI (1%), CCI (0.4%), OHADA (0.05%),
 * Redevance Informatique/Statistique (RI 1%), TVA (19%), Centimes Additionnels (CAC),
 * Précompte IS / ASDI (3% registered NIU vs 5% occasional), Scanning/BESC Fee,
 * Export Duties (EX1), and Statutory Exemptions.
 */
export function calculateCemacTaxes(params: {
  cifXaf: number;
  tariff: TariffLine;
  regime?: 'IM4' | 'EX1' | 'T1' | 'EXO-UN' | 'IM7' | 'DS';
  preference?: OriginPreference;
  isCemacOrigin?: boolean;
  isExempt?: boolean;
  isRegisteredNiu?: boolean;
  includePrecompteIs?: boolean;
  includeCac?: boolean;
  includeScannerFee?: boolean;
  penaltyXaf?: number;
}): {
  lines: TaxBreakdownLine[];
  totalPayableXaf: number;
  totalExemptedXaf: number;
  treasurySplit: {
    dgddiXaf: number;
    cemacTciXaf: number;
    ceeacOhadaXaf: number;
    dgidIsXaf: number;
    cccBarcXaf: number;
  };
} {
  const {
    cifXaf,
    tariff,
    regime = 'IM4',
    preference,
    isCemacOrigin = false,
    isExempt = false,
    isRegisteredNiu = true,
    includePrecompteIs = true,
    includeCac = false,
    includeScannerFee = false,
    penaltyXaf = 0,
  } = params;

  const effPref: OriginPreference = preference ?? (isCemacOrigin ? 'CEMAC' : 'GENERAL');
  const lines: TaxBreakdownLine[] = [];

  // F-04 Guard: never compute taxes on zero, negative, or non-finite CAF values
  if (!Number.isFinite(cifXaf) || cifXaf <= 0) {
    return {
      lines: [],
      totalPayableXaf: 0,
      totalExemptedXaf: 0,
      treasurySplit: { dgddiXaf: 0, cemacTciXaf: 0, ceeacOhadaXaf: 0, dgidIsXaf: 0, cccBarcXaf: 0 },
    };
  }

  // Export Regime (EX1) — Controlled commodities (Timber, Diamonds, Gold)
  if (regime === 'EX1') {
    const expCalc = Math.round(cifXaf * tariff.exportDutyRate);
    const expEx = isExempt ? expCalc : 0;
    if (tariff.exportDutyRate > 0) {
      lines.push({
        code: 'EXPORT_DROIT',
        label: `Droit de Sortie / Redevance Export (${(tariff.exportDutyRate * 100).toFixed(1)}%)`,
        baseXaf: cifXaf,
        rate: tariff.exportDutyRate,
        calculatedXaf: expCalc,
        exemptedXaf: expEx,
        payableXaf: expCalc - expEx,
        beneficiary: 'DGDDI_TRESOR',
      });
    }
    const riCalc = Math.round(cifXaf * tariff.infoFeeRate);
    const riEx = isExempt ? riCalc : 0;
    lines.push({
      code: 'RI',
      label: `Redevance Informatique & Statistique (${(tariff.infoFeeRate * 100).toFixed(1)}%)`,
      baseXaf: cifXaf,
      rate: tariff.infoFeeRate,
      calculatedXaf: riCalc,
      exemptedXaf: riEx,
      payableXaf: riCalc - riEx,
      beneficiary: 'DGDDI_TRESOR',
    });
    const cciCalc = Math.round(cifXaf * tariff.cciRate);
    lines.push({
      code: 'CCI',
      label: `Contribution Communautaire CEEAC (${(tariff.cciRate * 100).toFixed(1)}%)`,
      baseXaf: cifXaf,
      rate: tariff.cciRate,
      calculatedXaf: cciCalc,
      exemptedXaf: isExempt ? cciCalc : 0,
      payableXaf: isExempt ? 0 : cciCalc,
      beneficiary: 'CEEAC_OHADA',
    });
  } else {
    // Import / Home Use / Suspense Valuation Calculation
    const ddRate =
      effPref === 'CEMAC'
        ? 0
        : effPref === 'AFCFTA'
        ? Number((tariff.tecRate * 0.5).toFixed(4))
        : tariff.tecRate;
    const ddCalc = Math.round(cifXaf * ddRate);
    const ddEx = isExempt ? ddCalc : 0;

    lines.push({
      code: 'DD',
      label:
        effPref === 'CEMAC'
          ? 'Droit de Douane (Origine CEMAC — 0%)'
          : effPref === 'AFCFTA'
          ? `Droit de Douane (Préférence ZLECAf/AfCFTA ${(ddRate * 100).toFixed(1)}%)`
          : `Droit de Douane (TEC CEMAC ${(ddRate * 100).toFixed(0)}%)`,
      baseXaf: cifXaf,
      rate: ddRate,
      calculatedXaf: ddCalc,
      exemptedXaf: ddEx,
      payableXaf: ddCalc - ddEx,
      beneficiary: 'DGDDI_TRESOR',
    });

    // Excise Duty (Droit d'Accise) on (CAF + DD)
    const daBase = cifXaf + ddCalc;
    const daCalc = Math.round(daBase * tariff.exciseRate);
    const daEx = isExempt ? daCalc : 0;
    if (tariff.exciseRate > 0) {
      lines.push({
        code: 'DA',
        label: `Droit d’Accise (${(tariff.exciseRate * 100).toFixed(0)}%)`,
        baseXaf: daBase,
        rate: tariff.exciseRate,
        calculatedXaf: daCalc,
        exemptedXaf: daEx,
        payableXaf: daCalc - daEx,
        beneficiary: 'DGDDI_TRESOR',
      });
    }

    // TCI (1% CEMAC Community Integration Tax — non-CEMAC imports)
    const tciRate = effPref === 'CEMAC' ? 0 : tariff.tciRate;
    const tciCalc = Math.round(cifXaf * tciRate);
    const tciEx = isExempt ? tciCalc : 0;
    lines.push({
      code: 'TCI',
      label: 'Taxe Communautaire d’Intégration (CEMAC 1%)',
      baseXaf: cifXaf,
      rate: tciRate,
      calculatedXaf: tciCalc,
      exemptedXaf: tciEx,
      payableXaf: tciCalc - tciEx,
      beneficiary: 'CEMAC_TCI',
    });

    // CCI (0.4% CEEAC) & OHADA (0.05%)
    const cciCalc = Math.round(cifXaf * tariff.cciRate);
    const cciEx = isExempt ? cciCalc : 0;
    lines.push({
      code: 'CCI',
      label: 'Contribution Communautaire CEEAC (0,4%)',
      baseXaf: cifXaf,
      rate: tariff.cciRate,
      calculatedXaf: cciCalc,
      exemptedXaf: cciEx,
      payableXaf: cciCalc - cciEx,
      beneficiary: 'CEEAC_OHADA',
    });

    const ohadaCalc = Math.round(cifXaf * tariff.ohadaRate);
    const ohadaEx = isExempt ? ohadaCalc : 0;
    lines.push({
      code: 'OHADA',
      label: 'Prélèvement Communautaire OHADA (0,05%)',
      baseXaf: cifXaf,
      rate: tariff.ohadaRate,
      calculatedXaf: ohadaCalc,
      exemptedXaf: ohadaEx,
      payableXaf: ohadaCalc - ohadaEx,
      beneficiary: 'CEEAC_OHADA',
    });

    // Redevance Informatique & Statistique (RI 1%)
    const riCalc = Math.round(cifXaf * tariff.infoFeeRate);
    const riEx = isExempt ? riCalc : 0;
    lines.push({
      code: 'RI',
      label: 'Redevance Informatique & Statistique (eDouanes 1%)',
      baseXaf: cifXaf,
      rate: tariff.infoFeeRate,
      calculatedXaf: riCalc,
      exemptedXaf: riEx,
      payableXaf: riCalc - riEx,
      beneficiary: 'DGDDI_TRESOR',
    });

    // TVA (19% standard CAR on CAF + DD + DA)
    const tvaBase = cifXaf + ddCalc + daCalc;
    const tvaCalc = Math.round(tvaBase * tariff.vatRate);
    const tvaEx = isExempt ? tvaCalc : 0;
    lines.push({
      code: 'TVA',
      label: `Taxe sur la Valeur Ajoutée (${(tariff.vatRate * 100).toFixed(0)}%)`,
      baseXaf: tvaBase,
      rate: tariff.vatRate,
      calculatedXaf: tvaCalc,
      exemptedXaf: tvaEx,
      payableXaf: tvaCalc - tvaEx,
      beneficiary: 'DGDDI_TRESOR',
    });

    // Optional Centimes Additionnels Communaux (CAC — 10% sur TVA)
    if (includeCac && tvaCalc > 0) {
      const cacCalc = Math.round(tvaCalc * 0.1);
      const cacEx = isExempt ? cacCalc : 0;
      lines.push({
        code: 'CAC',
        label: 'Centimes Additionnels Communaux (10% s/TVA)',
        baseXaf: tvaCalc,
        rate: 0.1,
        calculatedXaf: cacCalc,
        exemptedXaf: cacEx,
        payableXaf: cacCalc - cacEx,
        beneficiary: 'COMMUNE',
      });
    }

    // Précompte IS / ASDI (Advance Income Tax collected at customs for DGID: 3% active NIU, 5% occasional)
    if (includePrecompteIs && regime !== 'T1' && regime !== 'IM7') {
      const isRate = isRegisteredNiu ? 0.03 : 0.05;
      const isCalc = Math.round(cifXaf * isRate);
      const isEx = isExempt ? isCalc : 0;
      lines.push({
        code: 'PRECOMPTE_IS',
        label: isRegisteredNiu
          ? 'Acompte / Précompte IS-BIC (NIU Actif 3% · DGID)'
          : 'Acompte / Précompte IS-BIC (Importateur Occasionnel 5%)',
        baseXaf: cifXaf,
        rate: isRate,
        calculatedXaf: isCalc,
        exemptedXaf: isEx,
        payableXaf: isCalc - isEx,
        beneficiary: 'DGID_IS',
      });
    }

    // Non-Intrusive Scanner / Corridor Security Fee (flat 75,000 XAF per container/truck)
    if (includeScannerFee) {
      const scanFee = 75000;
      lines.push({
        code: 'SCAN',
        label: 'Redevance Scanner Non-Intrusif & Sécurité Corridor',
        baseXaf: cifXaf,
        rate: 0,
        calculatedXaf: scanFee,
        exemptedXaf: isExempt ? scanFee : 0,
        payableXaf: isExempt ? 0 : scanFee,
        beneficiary: 'CCC_BARC',
      });
    }
  }

  if (penaltyXaf > 0) {
    lines.push({
      code: 'PENALTY',
      label: 'Amende Contentieuse / Redressement Douanier',
      baseXaf: cifXaf,
      rate: 0,
      calculatedXaf: penaltyXaf,
      exemptedXaf: 0,
      payableXaf: penaltyXaf,
      beneficiary: 'DGDDI_TRESOR',
    });
  }

  const totalPayableXaf = lines.reduce((sum, l) => sum + l.payableXaf, 0);
  const totalExemptedXaf = lines.reduce((sum, l) => sum + l.exemptedXaf, 0);

  const treasurySplit = {
    dgddiXaf: lines
      .filter((l) => l.beneficiary === 'DGDDI_TRESOR' || l.beneficiary === 'COMMUNE')
      .reduce((s, l) => s + l.payableXaf, 0),
    cemacTciXaf: lines.filter((l) => l.beneficiary === 'CEMAC_TCI').reduce((s, l) => s + l.payableXaf, 0),
    ceeacOhadaXaf: lines.filter((l) => l.beneficiary === 'CEEAC_OHADA').reduce((s, l) => s + l.payableXaf, 0),
    dgidIsXaf: lines.filter((l) => l.beneficiary === 'DGID_IS').reduce((s, l) => s + l.payableXaf, 0),
    cccBarcXaf: lines.filter((l) => l.beneficiary === 'CCC_BARC').reduce((s, l) => s + l.payableXaf, 0),
  };

  return { lines, totalPayableXaf, totalExemptedXaf, treasurySplit };
}

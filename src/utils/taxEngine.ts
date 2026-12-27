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
  const adj = params.otherAdjustments ?? 0;

  if (params.incoterm === 'CIF') {
    const caf = Math.round((params.invoiceAmount + adj) * rate);
    return {
      rate,
      fobXaf: Math.round(caf * 0.88),
      freightXaf: Math.round(caf * 0.1),
      insuranceXaf: Math.round(caf * 0.02),
      cafXaf: caf,
    };
  }
  if (params.incoterm === 'CFR') {
    const ins = Math.round(params.insuranceAmount * rate);
    const base = Math.round((params.invoiceAmount + adj) * rate);
    return {
      rate,
      fobXaf: Math.round(base * 0.9),
      freightXaf: Math.round(base * 0.1),
      insuranceXaf: ins,
      cafXaf: base + ins,
    };
  }
  // FOB or EXW -> add freight + insurance + ex-works inland transport adjustments
  const fobXaf = Math.round((params.invoiceAmount + adj) * rate);
  const freightXaf = Math.round(params.freightAmount * rate);
  const insuranceXaf = Math.round(params.insuranceAmount * rate);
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

export type Language = 'fr' | 'en' | 'sg';

export type BuiltInRole =
  | 'IMPORTER_EXPORTER'
  | 'BROKER_CDA'
  | 'CARRIER_MANDATAIRE'
  | 'CUSTOMS_OFFICER'
  | 'BORDER_EDGE_OFFICER'
  | 'SUPERVISOR_PCA'
  | 'PGA_OFFICER'
  | 'TREASURY_BANK'
  | 'EXECUTIVE'
  | 'SYSTEM_ADMIN';

export type WorkspaceRole = BuiltInRole | (string & {});

export interface RBACRoleConfig {
  roleCode: string;
  labelFr: string;
  labelEn: string;
  labelSg: string;
  description: string;
  track: 'EXTERNAL' | 'SOVEREIGN' | 'TREASURY';
  defaultScreen: ScreenId;
  allowedScreens: ScreenId[];
  permissions: Record<string, boolean>;
  isSystem: boolean;
  updatedAt?: string;
}

export type ScreenId =
  | 'dashboard'
  | 'importer_portal'
  | 'dau_wizard'
  | 'declarations'
  | 'tax_simulator'
  | 'besc'
  | 'tracking'
  | 'manifests'
  | 'payments'
  | 'treasury_bank'
  | 'inspection'
  | 'risk_pca'
  | 'overrides'
  | 'pga_guce'
  | 'exemptions_transit'
  | 'border_edge'
  | 'registry_mandates'
  | 'control_tower'
  | 'tariff_audit'
  | 'security_audit'
  | 'system_admin'
  | 'documents'
  | 'login';

export interface CustomsOffice {
  code: string;
  name: string;
  corridor: string;
}

export interface CustomsDocument {
  id: string;
  entityType: 'DAU' | 'BESC' | 'INSPECTION' | 'MANIFEST' | 'OVERRIDE' | 'ENTITY' | 'EXEMPTION' | 'GENERAL';
  entityRef: string;
  docType: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  sha256Hash: string;
  contentBase64?: string;
  notes: string;
  uploadedBy: string;
  updatedBy?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionUser {
  id: string;
  username: string;
  fullName: string;
  role: WorkspaceRole;
  organization: string;
  authMethod?: string;
  mustChangePassword?: boolean;
  mfaEnabled?: boolean;
  entityCode?: string;
}

export interface TransitAcquittal {
  id: string;
  trackingId: string;
  bescNumber: string;
  dauRef: string;
  originAuthority: string;
  originCountry: string;
  borderOffice: string;
  status: string;
  messageRef: string;
  payloadJson?: Record<string, unknown>;
  ed25519Sig: string;
  hsmKeyId: string;
  dispatchedBy: string;
  dispatchedAt: string;
}

export interface AsycudaInteropLog {
  id: string;
  partnerSystem: string;
  direction: string;
  messageType: string;
  referenceId: string;
  correlationId: string;
  status: string;
  xmlPayload?: string;
  summary: string;
  initiatedBy: string;
  createdAt: string;
}

export type AuthView = 'landing' | 'login' | 'app';

export interface EdgeApplianceNode {
  id: string;
  officeCode: string;
  stationName: string;
  wanLink: 'FIBER_PRIMARY' | 'STARLINK_LEO' | 'LTE_4G' | 'OFFLINE_ISLAND';
  solarUpsPct: number;
  queuedEvents: number;
  crlVersion: string;
  jwksKid: string;
  lastSync: string;
  status: 'ONLINE' | 'DEGRADED' | 'ISLAND_MODE';
}

export interface SystemUserAccount {
  id: string;
  username: string;
  fullName: string;
  role: WorkspaceRole;
  organization: string;
  authMethod: string;
  status: 'ACTIVE' | 'SUSPENDED';
  lastLogin: string;
  mustChangePassword?: boolean;
  mfaEnabled?: boolean;
  entityCode?: string;
}

export interface ApiPartnerCert {
  id: string;
  partnerName: string;
  protocol: string;
  certSerial: string;
  expiresAt: string;
  rateLimitRpm: number;
  status: 'ACTIVE' | 'EXPIRING_SOON';
}

export type SelectivityLane = 'GREEN' | 'YELLOW' | 'RED' | 'BLUE';

export type DauStatus =
  | 'DRAFT'
  | 'REGISTERED'
  | 'ASSESSED'
  | 'PAID'
  | 'ROUTED'
  | 'UNDER_INSPECTION'
  | 'SUPPLEMENTARY_ASSESSED'
  | 'RELEASED'
  | 'EXITED'
  | 'CANCELLED';

export type BescStatus =
  | 'DRAFT'
  | 'INVOICED'
  | 'PAID'
  | 'VALIDATED'
  | 'PARTIALLY_CONSUMED'
  | 'CONSUMED'
  | 'REVOKED';

export type IncotermCode = 'CIF' | 'CFR' | 'FOB' | 'EXW';
export type WtoValuationMethod = '1' | '2' | '3' | '4' | '5' | '6';
export type OriginPreference = 'GENERAL' | 'CEMAC' | 'AFCFTA';

export interface TariffLine {
  hsCode: string;
  descriptionFr: string;
  descriptionEn: string;
  unit: string;
  tecRate: number;        // Droit de Douane (CEMAC TEC: 0, 5, 10, 20, 30%)
  exciseRate: number;     // Droit d'Accise (DA)
  tciRate: number;        // Taxe Communautaire d'Intégration (1%)
  cciRate: number;        // Contribution Communautaire d'Intégration CEEAC (0.4%)
  ohadaRate: number;      // Prélèvement OHADA (0.05%)
  infoFeeRate: number;    // Redevance Informatique & Statistique (1%)
  vatRate: number;        // TVA CAR (19% standard, 0% essential meds)
  exportDutyRate: number; // Droit de Sortie (EX1 Timber / Diamonds / Gold)
  requiredPgas: string[];
  validFrom: string;
  validTo?: string;
  financeLawYear: number;
  category: string;
}

export interface TaxBreakdownLine {
  code:
    | 'DD'
    | 'DA'
    | 'TCI'
    | 'CCI'
    | 'OHADA'
    | 'RI'
    | 'TVA'
    | 'CAC'
    | 'PRECOMPTE_IS'
    | 'SCAN'
    | 'EXPORT_DROIT'
    | 'PENALTY';
  label: string;
  baseXaf: number;
  rate: number;
  calculatedXaf: number;
  exemptedXaf: number;
  payableXaf: number;
  beneficiary: 'DGDDI_TRESOR' | 'CEMAC_TCI' | 'CEEAC_OHADA' | 'CCC_BARC' | 'DGID_IS' | 'COMMUNE';
}

export interface DauGoodsItem {
  itemNo: number;
  hsCode: string;
  description: string;
  originCountry: string;
  preference: OriginPreference;
  valuationMethod: WtoValuationMethod;
  packages: number;
  grossWeightKg: number;
  netWeightKg: number;
  cifXaf: number;
  taxBreakdown: TaxBreakdownLine[];
  totalPayableXaf: number;
  totalExemptedXaf: number;
}

export interface BescRecord {
  id: string;
  bescNumber: string;
  certType: 'BESC_IMPORT' | 'BESC_EXPORT' | 'TRANSIT_ATTEST';
  status: BescStatus;
  consignor: string;
  importerName: string;
  importerNiu: string;
  mode: 'ROAD' | 'AIR' | 'RIVER' | 'SEA_TRANSIT';
  corridor: string;
  portOfLoading: string;
  entryOffice: string;
  waybillBl: string;
  containerNo?: string;
  primaryHs: string;
  totalPackages: number;
  remainingPackages: number;
  grossWeightKg: number;
  remainingWeightKg: number;
  originCifXaf: number;
  remainingCifXaf: number;
  levyXaf: number;
  nupRef: string;
  issuedAt: string;
  version: number;
  qrToken: string;
  hsmKeyId?: string;
  docGateStatus?: 'DOC_VALIDATION_PENDING' | 'APPROVED_FOR_LOADING' | 'REJECTED_DOCS' | string;
  docGateDocs?: string[];
  docGateReviewer?: string;
  docGateNotes?: string;
  docGateReviewedAt?: string;
}

export interface ConsignmentTrack {
  id: string;
  trackingCode: string;
  bescNumber: string;
  dauRef?: string;
  containerOrPlate: string;
  importerName: string;
  corridorId: 'DOUALA_BANGUI' | 'POINTE_NOIRE_BANGUI' | 'WEST_TIMBER' | 'AIR_MPOKO';
  corridorLabel: string;
  convoyRef?: string;
  eSealId: string;
  eSealStatus: 'SEALED' | 'TAMPER_ALERT' | 'DISARMED_EXIT';
  currentNodeId: 'CMDOU' | 'CMGBL' | 'CFBEL' | 'CFBOU' | 'CFPK26' | 'CGPNR' | 'CFBGF' | 'CFGAM' | 'CFBG';
  currentLocationName: string;
  gpsCoords: string;
  progressPct: number;
  speedKmh: number;
  etaText: string;
  slaStatus: 'ON_TIME' | 'DELAYED' | 'OVERDUE_ALERT';
  regime: 'IM4' | 'T1' | 'EX1' | 'EXO-UN';
  bondRef?: string;
  bondEncumberedXaf?: number;
  milestones: {
    timestamp: string;
    location: string;
    event: string;
    actor: string;
    gps: string;
  }[];
}

export interface ManifestRecord {
  id: string;
  manifestNumber: string;
  carrierName: string;
  mode: 'ROAD' | 'AIR' | 'RIVER';
  conveyanceId: string;
  convoyRef?: string;
  officeCode: string;
  arrivalDate: string;
  status: 'REGISTERED' | 'DECONSOLIDATED' | 'CLOSED';
  waybills: {
    bolNumber: string;
    parentBol?: string;
    bescNumber?: string;
    consignee: string;
    totalPackages: number;
    remainingPackages: number;
    grossWeightKg: number;
    remainingWeightKg: number;
    description: string;
    isSplit?: boolean;
  }[];
}

export interface BondedWarehouseLot {
  id: string;
  warehouseCode: string;
  warehouseName: string;
  im7DauRef: string;
  importerName: string;
  hsCode: string;
  goodsDesc: string;
  initialPackages: number;
  remainingPackages: number;
  storedValueXaf: number;
  expiryDate: string;
  status: 'IN_BOND' | 'PARTIAL_EX_WAREHOUSE' | 'CLEARED';
}

export interface DauDeclaration {
  id: string;
  dauRef: string;
  officeCode: string;
  officeName: string;
  regime: 'IM4' | 'EX1' | 'T1' | 'EXO-UN' | 'IM7' | 'DS';
  declarantName: string;
  importerName: string;
  importerNiu: string;
  bescNumber?: string;
  waybillBl: string;
  incoterm?: IncotermCode;
  hsCode: string;
  goodsDesc: string;
  originCountry: string;
  packages: number;
  grossWeightKg: number;
  netWeightKg: number;
  cifXaf: number;
  originBescCifXaf?: number;
  valuationDriftPct?: number;
  valuationDriftFlag: boolean;
  totalTaxXaf: number;
  exemptedXaf: number;
  taxBreakdown: TaxBreakdownLine[];
  items?: DauGoodsItem[];
  status: DauStatus;
  lane?: SelectivityLane;
  nup?: string;
  deltaNup?: string;
  deltaTaxXaf?: number;
  amendmentCount?: number;
  pgaHolds: {
    id: string;
    pgaCode: string;
    agencyName: string;
    certRef: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
  }[];
  truckPlate?: string;
  releaseQrToken?: string;
  registeredAt: string;
  assignedOfficer?: string;
  slaRemainingMin?: number;
  exemptionRef?: string;
}

export interface NupAssessment {
  id: string;
  nup: string;
  type: 'DAU_PRIMARY' | 'DAU_SUPPLEMENTARY' | 'BESC_LEVY' | 'DS_SIMPLE' | 'PCA_RECOVERY';
  refNumber: string;
  payerName: string;
  payerNiu: string;
  amountDueXaf: number;
  status: 'PENDING' | 'SETTLED' | 'EXPIRED';
  channel?: 'ECOBANK_RTGS' | 'BGFI_COUNTER' | 'GIMAC_MOBILE' | 'CREDIT_ENLEVEMENT';
  bankTxRef?: string;
  expiresAt: string;
  settledAt?: string;
  split: {
    dgddiXaf: number;
    cemacTciXaf: number;
    cccBarcXaf: number;
    dgidIsXaf?: number;
  };
}

export interface RiskRule {
  id: string;
  ruleCode: string;
  name: string;
  criteria: string;
  weight: number;
  forcedLane: SelectivityLane;
  isActive: boolean;
  hitCount30d: number;
}

export interface PcaCase {
  id: string;
  caseRef: string;
  importerName: string;
  importerNiu: string;
  dausAudited: number;
  findingSummary: string;
  assessedRecoveryXaf: number;
  status: 'OPEN' | 'RECOVERY_ISSUED' | 'CLOSED';
  recoveryNup?: string;
  openedAt: string;
}

export interface TradeEntity {
  id: string;
  niu: string;
  rccm: string;
  legalName: string;
  role: 'IMPORTER' | 'EXPORTER' | 'BROKER_CDA' | 'CARRIER' | 'MANDATAIRE_BESC' | 'DIPLOMATIC_UN';
  country: string;
  licenseNo?: string;
  licenseExpiry?: string;
  territory?: string;
  dgidStatus: 'ACTIVE' | 'SUSPENDED';
  riskScore: number;
  pkiThumbprint?: string;
}

export interface BrokerMandate {
  id: string;
  importerNiu: string;
  importerName: string;
  brokerName: string;
  brokerLicense: string;
  allowedRegimes: string[];
  validFrom: string;
  validTo: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface OverrideRequest {
  id: string;
  dauRef: string;
  type: 'LANE_DOWNGRADE' | 'VALUATION_ADJUST' | 'EXEMPTION_GRANT' | 'POST_REG_AMENDMENT';
  makerId: string;
  makerName: string;
  makerStation: string;
  makerIp: string;
  beforeVal: string;
  proposedVal: string;
  justification: string;
  evidenceDoc: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  checkerName?: string;
  createdAt: string;
}

export interface ExemptionQuota {
  id: string;
  instrumentRef: string;
  beneficiary: string;
  niu: string;
  category: 'UN / MINUSCA' | 'DIPLOMATIQUE' | 'ONG HUMANITAIRE' | 'CODE INVESTISSEMENT';
  maxCifXaf: number;
  remainingCifXaf: number;
  validUntil: string;
  status: 'ACTIVE' | 'EXHAUSTED';
}

export interface SecurityBond {
  id: string;
  bondRef: string;
  traderName: string;
  guarantorBank: string;
  principalXaf: number;
  encumberedXaf: number;
  activeT1Count: number;
  expiresAt: string;
  status: 'ACTIVE' | 'ALERT_OVERDUE';
}

export interface AuditLogEntry {
  auditId: number;
  timestamp: string;
  entityTable: string;
  recordRef: string;
  action: string;
  actor: string;
  checker?: string;
  ip: string;
  prevHash: string;
  currentHash: string;
}

export interface OfflineScanLog {
  id: string;
  tokenRef: string;
  tokenType: 'BAE' | 'BESC';
  gate: string;
  plate: string;
  outcome: 'VERIFIED_RELEASED' | 'REJECTED_FORGED' | 'REJECTED_DUPLICATE_LOCAL' | 'SPLIT_BRAIN_ALERT';
  verifyMs: number;
  scannedAt: string;
  synced: boolean;
}

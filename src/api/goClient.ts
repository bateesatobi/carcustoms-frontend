import {
  ApiPartnerCert,
  AsycudaInteropLog,
  AuditLogEntry,
  AuthSessionUser,
  BescRecord,
  BondedWarehouseLot,
  BrokerMandate,
  ConsignmentTrack,
  CustomsDocument,
  CustomsOffice,
  DauDeclaration,
  EdgeApplianceNode,
  ExemptionQuota,
  ManifestRecord,
  NupAssessment,
  OfflineScanLog,
  OverrideRequest,
  PcaCase,
  RBACRoleConfig,
  RiskRule,
  SecurityBond,
  SystemUserAccount,
  TariffLine,
  TradeEntity,
  TransitAcquittal,
  WorkspaceRole,
} from '../types';
import { JwksDocument } from '../utils/webCryptoVerify';

const API_BASE = 'https://carcustoms.onrender.com';
const TOKEN_STORAGE_KEY = 'sigd_rca_jwt_v2';

let memoryToken: string | null =
  typeof window !== 'undefined' ? window.sessionStorage.getItem(TOKEN_STORAGE_KEY) : null;

export function setAuthToken(tok: string | null) {
  memoryToken = tok;
  if (typeof window !== 'undefined') {
    if (tok) window.sessionStorage.setItem(TOKEN_STORAGE_KEY, tok);
    else window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export interface ApiResult<T> {
  ok: boolean;
  status: number;
  data?: T;
  error?: string;
}

export interface GoHealthResponse {
  status: string;
  service: string;
  database?: string;
  dbConnected?: boolean;
  version: string;
  wcoDataModel: string;
  activeHsmKid: string;
  auditValid: boolean;
  auditCount: number;
  merkleRoot: string;
  beacEurXaf: string;
}

export interface PublicSummaryResponse {
  offices: CustomsOffice[];
  tariffs: TariffLine[];
  edgeNodes: EdgeApplianceNode[];
  activeTracking: ConsignmentTrack[];
  declarationCount: number;
  bescCount: number;
  sampleVerifyItems: { type: string; ref: string; token: string }[];
}

export interface WorkspaceBootstrapResponse {
  offices: CustomsOffice[];
  tariffs: TariffLine[];
  bescs: BescRecord[];
  tracking: ConsignmentTrack[];
  manifests: ManifestRecord[];
  warehouseLots: BondedWarehouseLot[];
  declarations: DauDeclaration[];
  assessments: NupAssessment[];
  riskRules: RiskRule[];
  pcaCases: PcaCase[];
  entities: TradeEntity[];
  mandates: BrokerMandate[];
  overrides: OverrideRequest[];
  exemptions: ExemptionQuota[];
  bonds: SecurityBond[];
  auditLogs: AuditLogEntry[];
  offlineScans: OfflineScanLog[];
  edgeNodes: EdgeApplianceNode[];
  systemUsers: SystemUserAccount[];
  roles: RBACRoleConfig[];
  apiCerts: ApiPartnerCert[];
  documents: CustomsDocument[];
  transitAcquittals?: TransitAcquittal[];
  interopLogs?: AsycudaInteropLog[];
  activeHsmKid: string;
  merkleRoot: string;
}

export interface LoginStep1Response {
  // Real 2FA challenge response (F-03)
  mfaRequired?: boolean;
  mfaMethod?: string;
  mustChangePassword?: boolean;
  challengeToken?: string;
  challengeExpiresAt?: number;
  totpUri?: string;
  totpSecretMasked?: string;
  totpDemoCode?: string;
  // Backward compatibility if direct token returned
  token?: string;
  expiresAt?: number;
  user: AuthSessionUser;
  roleConfig?: RBACRoleConfig;
}

export interface MfaVerifyResponse {
  passwordChangeRequired?: boolean;
  passwordChangeToken?: string;
  token?: string;
  expiresAt: number;
  user: AuthSessionUser;
  roleConfig?: RBACRoleConfig;
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = 30000): Promise<ApiResult<T>> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-WCO-DM-Version': '4.1.0',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (memoryToken && !headers['Authorization']) {
      headers['Authorization'] = `Bearer ${memoryToken}`;
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const text = await res.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = undefined;
      }
    }

    if (!res.ok) {
      const errCode =
        (parsed && typeof parsed === 'object' && 'error' in parsed
          ? String((parsed as { error: unknown }).error)
          : `HTTP_${res.status}`);
      return { ok: false, status: res.status, error: errCode };
    }
    return { ok: true, status: res.status, data: parsed as T };
  } catch (e) {
    return { ok: false, status: 0, error: e instanceof Error ? e.message : 'NETWORK_ERROR' };
  }
}

export const goApi = {
  baseUrl: API_BASE,

  // Public
  health: () => request<GoHealthResponse>('/health', undefined, 20000),
  publicSummary: () => request<PublicSummaryResponse>('/api/v1/public/summary'),
  publicTrack: (q: string) => request<{ tracking: ConsignmentTrack[] }>(`/api/v1/public/track?q=${encodeURIComponent(q)}`),
  exportJwks: () => request<JwksDocument>('/api/v1/edge/jwks'),
  verifyQr: (token: string) =>
    request<{ valid: boolean; reason?: string; verifyUs: number; data?: Record<string, unknown> }>('/api/v1/qr/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  // Auth (F-03: 2FA TOTP + Forced First-Login Password Rotation)
  login: (username: string, password: string) =>
    request<LoginStep1Response>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  verifyMfa: (challengeToken: string, code: string) =>
    request<MfaVerifyResponse>('/api/v1/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ challengeToken, code }),
    }),
  changeFirstLoginPassword: (passwordChangeToken: string, newPassword: string) =>
    request<{ token: string; expiresAt: number; user: AuthSessionUser; roleConfig?: RBACRoleConfig }>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ passwordChangeToken, newPassword }),
    }),
  logout: () => request<{ status: string }>('/api/v1/auth/logout', { method: 'POST' }),

  // Bootstrap
  bootstrap: () => request<WorkspaceBootstrapResponse>('/api/v1/workspace/bootstrap'),

  // Declarations
  submitDeclaration: (payload: Record<string, unknown>) =>
    request<{ declaration: DauDeclaration; assessment?: NupAssessment }>('/api/v1/declarations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDeclaration: (id: string, payload: { goodsDesc?: string; truckPlate?: string; incoterm?: string; waybillBl?: string }) =>
    request<DauDeclaration>(`/api/v1/declarations/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  amendDeclaration: (id: string, newCifXaf: number, reason: string) =>
    request<{ declaration: DauDeclaration; assessment?: NupAssessment }>(`/api/v1/declarations/${encodeURIComponent(id)}/amend`, {
      method: 'PATCH',
      body: JSON.stringify({ newCifXaf, reason }),
    }),
  deleteDeclaration: (id: string) =>
    request<{ status: string }>(`/api/v1/declarations/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  approveLpco: (dauId: string, lpcoId: string, decision: 'APPROVED' | 'REJECTED') =>
    request<DauDeclaration>(`/api/v1/declarations/${encodeURIComponent(dauId)}/lpco/${encodeURIComponent(lpcoId)}`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),
  submitInspection: (dauId: string, payload: { outcome: 'CONFORM' | 'DISCREPANCY'; revisedCifXaf?: number; penaltyXaf?: number }) =>
    request<{ declaration: DauDeclaration; assessment?: NupAssessment }>(`/api/v1/declarations/${encodeURIComponent(dauId)}/inspect`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // BESC + OGEFREM Pre-Loading Document Validation Gate (F-11)
  createBesc: (payload: Record<string, unknown>) =>
    request<{ besc: BescRecord; tracking: ConsignmentTrack }>('/api/v1/besc', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  validateBescDocGate: (id: string, payload: { decision: 'APPROVE' | 'REJECT'; checkedDocs?: string[]; notes?: string }) =>
    request<BescRecord>(`/api/v1/besc/${encodeURIComponent(id)}/validate-docs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateBesc: (id: string, payload: { consignor?: string; corridor?: string; containerNo?: string; status?: string }) =>
    request<BescRecord>(`/api/v1/besc/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteBesc: (id: string) =>
    request<{ status: string }>(`/api/v1/besc/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // F-09 & F-10: Origin Authority Acquittals (CAMCIS/Congo) & ASYCUDAWorld Interop Bridge
  listAcquittals: () => request<{ acquittals: TransitAcquittal[] }>('/api/v1/interop/acquittals'),
  dispatchAcquittal: (payload: { trackingId?: string; bescNumber?: string; dauRef?: string; borderOffice?: string; verifiedToken?: string }) =>
    request<TransitAcquittal>('/api/v1/interop/acquittals', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  listInteropLogs: () => request<{ interopLogs: AsycudaInteropLog[] }>('/api/v1/interop/logs'),
  syncAsycuda: (declarationRef: string, direction: 'OUTBOUND' | 'INBOUND' = 'OUTBOUND') =>
    request<AsycudaInteropLog>('/api/v1/interop/asycuda/sync', {
      method: 'POST',
      body: JSON.stringify({ declarationRef, direction }),
    }),
  syncCamcis: (reference: string) =>
    request<AsycudaInteropLog>('/api/v1/interop/camcis/sync', {
      method: 'POST',
      body: JSON.stringify({ reference }),
    }),

  // Tracking
  logMilestone: (trackId: string, location: string, event: string, nextNode?: string) =>
    request<ConsignmentTrack>(`/api/v1/tracking/${encodeURIComponent(trackId)}/milestones`, {
      method: 'POST',
      body: JSON.stringify({ location, event, nextNode }),
    }),
  toggleTamper: (trackId: string) =>
    request<ConsignmentTrack>(`/api/v1/tracking/${encodeURIComponent(trackId)}/tamper`, { method: 'POST' }),
  acquitTransit: (trackId: string) =>
    request<ConsignmentTrack>(`/api/v1/tracking/${encodeURIComponent(trackId)}/acquit`, { method: 'POST' }),

  // Manifests & Warehouses
  splitWaybill: (manifestId: string, bolNumber: string, splitPackages: number) =>
    request<ManifestRecord>(`/api/v1/manifests/${encodeURIComponent(manifestId)}/split`, {
      method: 'POST',
      body: JSON.stringify({ bolNumber, splitPackages }),
    }),
  exWarehouse: (lotId: string, packagesToClear: number) =>
    request<BondedWarehouseLot>(`/api/v1/warehouses/${encodeURIComponent(lotId)}/ex-warehouse`, {
      method: 'POST',
      body: JSON.stringify({ packagesToClear }),
    }),

  // Payments & Treasury
  settlePayment: (payload: { nup: string; bankTxReference?: string; channel: string; amountXaf?: number }) =>
    request<{ status: string; assessment?: NupAssessment }>('/api/v1/payments/iso20022/notify', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  reconcileTreasury: (bankLabel: string) =>
    request<{ status: string }>('/api/v1/treasury/reconcile', {
      method: 'POST',
      body: JSON.stringify({ bankLabel }),
    }),
  importPaymentsCsv: (bankName: string, csvText: string) =>
    request<{
      bankName: string;
      totalRows: number;
      settledCount: number;
      duplicateCount: number;
      errorCount: number;
      results: { line: number; nup: string; status: string; detail?: string }[];
    }>('/api/v1/payments/import-csv', {
      method: 'POST',
      body: JSON.stringify({ bankName, csvText }),
    }),
  importManifestCsv: (payload: {
    carrierName: string;
    mode: 'ROAD' | 'AIR' | 'RIVER';
    conveyanceId: string;
    convoyRef?: string;
    officeCode: string;
    csvText: string;
  }) =>
    request<{ manifest: ManifestRecord; waybillsCount: number }>('/api/v1/manifests/import-csv', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Risk & PCA
  createRiskRule: (payload: Omit<RiskRule, 'id' | 'hitCount30d'>) =>
    request<RiskRule>('/api/v1/risk-rules', { method: 'POST', body: JSON.stringify(payload) }),
  toggleRiskRule: (id: string) =>
    request<RiskRule>(`/api/v1/risk-rules/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  deleteRiskRule: (id: string) =>
    request<{ status: string }>(`/api/v1/risk-rules/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  recoverPca: (id: string) =>
    request<{ pcaCase: PcaCase; assessment: NupAssessment }>(`/api/v1/pca-cases/${encodeURIComponent(id)}/recover`, { method: 'POST' }),

  // Overrides
  resolveOverride: (id: string, decision: 'APPROVED' | 'REJECTED', simulatedSameUser: boolean) =>
    request<OverrideRequest>(`/api/v1/overrides/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      body: JSON.stringify({ decision, simulatedSameUser }),
    }),

  // Entities & Mandates
  createEntity: (payload: Omit<TradeEntity, 'id' | 'riskScore'>) =>
    request<TradeEntity>('/api/v1/entities', { method: 'POST', body: JSON.stringify(payload) }),
  deleteEntity: (id: string) =>
    request<{ status: string }>(`/api/v1/entities/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  createMandate: (payload: Omit<BrokerMandate, 'id' | 'status'>) =>
    request<BrokerMandate>('/api/v1/mandates', { method: 'POST', body: JSON.stringify(payload) }),
  toggleMandate: (id: string) =>
    request<BrokerMandate>(`/api/v1/mandates/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  deleteMandate: (id: string) =>
    request<{ status: string }>(`/api/v1/mandates/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Tariffs & Audit
  scheduleTariff: (hsCode: string, newTecRate: number, newVatRate: number, validFrom: string) =>
    request<TariffLine>('/api/v1/tariffs', {
      method: 'POST',
      body: JSON.stringify({ hsCode, newTecRate, newVatRate, validFrom }),
    }),
  auditMerkle: () =>
    request<{ valid: boolean; count: number; merkleRoot: string; entries: AuditLogEntry[] }>('/api/v1/audit/merkle'),
  logScreenAccess: (screen: string) =>
    request<{ status: string }>('/api/v1/audit/access', {
      method: 'POST',
      body: JSON.stringify({ screen }),
    }),

  // Border Edge & DS
  recordScan: (payload: Omit<OfflineScanLog, 'id' | 'scannedAt'>) =>
    request<OfflineScanLog>('/api/v1/edge/scans', { method: 'POST', body: JSON.stringify(payload) }),
  syncScans: () => request<{ syncedCount: number }>('/api/v1/edge/scans/sync', { method: 'POST' }),
  createSimpleDs: (commodity: string, valueXaf: number, traderPhone: string) =>
    request<NupAssessment>('/api/v1/edge/ds', {
      method: 'POST',
      body: JSON.stringify({ commodity, valueXaf, traderPhone }),
    }),

  // System Admin
  rotateHsmKey: () => request<{ activeHsmKid: string }>('/api/v1/hsm/rotate', { method: 'POST' }),
  pushCrl: (nodeId?: string) =>
    request<{ crlVersion: string; edgeNodes: EdgeApplianceNode[] }>('/api/v1/admin/edge-nodes/crl', {
      method: 'POST',
      body: JSON.stringify({ nodeId: nodeId ?? '' }),
    }),
  // System Admin: Dynamic RBAC Roles & Users
  listRoles: () => request<{ roles: RBACRoleConfig[] }>('/api/v1/admin/roles'),
  createRole: (payload: Omit<RBACRoleConfig, 'isSystem' | 'updatedAt'>) =>
    request<RBACRoleConfig>('/api/v1/admin/roles', { method: 'POST', body: JSON.stringify(payload) }),
  updateRole: (roleCode: string, payload: Omit<RBACRoleConfig, 'roleCode' | 'isSystem' | 'updatedAt'>) =>
    request<RBACRoleConfig>(`/api/v1/admin/roles/${encodeURIComponent(roleCode)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteRole: (roleCode: string) =>
    request<{ status: string }>(`/api/v1/admin/roles/${encodeURIComponent(roleCode)}`, { method: 'DELETE' }),
  createUser: (payload: Omit<SystemUserAccount, 'id' | 'lastLogin'> & { password?: string }) =>
    request<SystemUserAccount>('/api/v1/admin/users', { method: 'POST', body: JSON.stringify(payload) }),
  updateUser: (id: string, payload: { fullName?: string; role?: string; organization?: string; authMethod?: string }) =>
    request<SystemUserAccount>(`/api/v1/admin/users/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleUser: (id: string) =>
    request<SystemUserAccount>(`/api/v1/admin/users/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  resetUserPassword: (id: string, newPassword: string) =>
    request<{ status: string; user: SystemUserAccount }>(`/api/v1/admin/users/${encodeURIComponent(id)}/password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    }),
  deleteUser: (id: string) =>
    request<{ status: string }>(`/api/v1/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Base64 Document Vault (Full CRUD)
  listDocuments: (entityType?: string, entityRef?: string) => {
    const qs = new URLSearchParams();
    if (entityType) qs.set('entityType', entityType);
    if (entityRef) qs.set('entityRef', entityRef);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<{ documents: CustomsDocument[] }>(`/api/v1/documents${suffix}`);
  },
  getDocument: (id: string) => request<CustomsDocument>(`/api/v1/documents/${encodeURIComponent(id)}`),
  uploadDocument: (payload: {
    entityType: CustomsDocument['entityType'];
    entityRef: string;
    docType: string;
    title: string;
    fileName: string;
    mimeType: string;
    contentBase64: string;
    notes?: string;
  }) =>
    request<CustomsDocument>('/api/v1/documents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateDocument: (
    id: string,
    payload: {
      entityType?: CustomsDocument['entityType'];
      entityRef?: string;
      docType?: string;
      title?: string;
      fileName?: string;
      mimeType?: string;
      contentBase64?: string;
      notes?: string;
    }
  ) =>
    request<CustomsDocument>(`/api/v1/documents/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteDocument: (id: string) =>
    request<{ status: string }>(`/api/v1/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  // Live External Integrations (BEAC/ECB FX, UN Security Council Sanctions, UN/LOCODE, Adapters)
  liveFx: () =>
    request<{
      baseCurrency: string;
      source: string;
      live: boolean;
      effectiveDate: string;
      syncedAt: string;
      eurXafParity: string;
      ratesToXaf: Record<string, string>;
      ratesFloat: Record<string, number>;
    }>('/api/v1/integrations/fx'),
  refreshFx: () => request<{ snapshot: Record<string, unknown> }>('/api/v1/integrations/fx/refresh', { method: 'POST' }),
  searchPorts: (q = '') =>
    request<{
      count: number;
      ports: { code: string; name: string; country: string; mode: string; corridor: string; isCar: boolean; isCemac: boolean }[];
    }>(`/api/v1/integrations/ports?q=${encodeURIComponent(q)}`),
  screenSanctions: (q: string) =>
    request<{
      query: string;
      matched: boolean;
      riskAction: string;
      matchCount: number;
      matches: { id: string; schema: string; name: string; aliases?: string; countries?: string; programIds?: string; sanctions?: string; dataset: string }[];
      totalLoaded: number;
      carProgramCount: number;
      source: string;
      live: boolean;
      syncedAt: string;
    }>(`/api/v1/integrations/sanctions/screen?q=${encodeURIComponent(q)}`),
  refreshSanctions: () =>
    request<{ loaded: number; totalLoaded: number; carProgramCount: number; live: boolean }>('/api/v1/integrations/sanctions/refresh', { method: 'POST' }),
  integrationsStatus: () =>
    request<{
      connectors: { id: string; name: string; category: string; mode: 'LIVE' | 'ADAPTER_READY' | 'SOVEREIGN_MOU_REQUIRED'; endpoint: string; envKey?: string; detail: string; lastSynced?: string }[];
      fx: { live: boolean; effectiveDate: string; source: string; ratesToXaf: Record<string, string> };
    }>('/api/v1/integrations/status'),
};

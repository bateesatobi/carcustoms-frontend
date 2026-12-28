import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { goApi, LoginStep1Response, setAuthToken } from '../api/goClient';
import {
  ApiPartnerCert,
  AsycudaInteropLog,
  AuditLogEntry,
  AuthSessionUser,
  AuthView,
  BescRecord,
  BondedWarehouseLot,
  BrokerMandate,
  ConsignmentTrack,
  CustomsDocument,
  CustomsOffice,
  DauDeclaration,
  DauGoodsItem,
  EdgeApplianceNode,
  ExemptionQuota,
  IncotermCode,
  Language,
  ManifestRecord,
  NupAssessment,
  OfflineScanLog,
  OverrideRequest,
  PcaCase,
  RBACRoleConfig,
  RiskRule,
  ScreenId,
  SecurityBond,
  SystemUserAccount,
  TariffLine,
  TradeEntity,
  TransitAcquittal,
  WorkspaceRole,
} from '../types';
import { ROLE_DEFINITIONS } from '../config/rbac';
import { JwksDocument, loadJwksOffline, saveJwksOffline } from '../utils/webCryptoVerify';

interface ToastMessage {
  id: string;
  tone: 'success' | 'warning' | 'error' | 'info';
  title: string;
  detail?: string;
}

interface AppState {
  lang: Language;
  setLang: (l: Language) => void;
  authView: AuthView;
  setAuthView: (v: AuthView) => void;
  currentUser: AuthSessionUser | null;
  loginWithCredentials: (username: string, password: string) => Promise<{ ok: boolean; error?: string; mfaChallenge?: LoginStep1Response }>;
  verifyMfaLogin: (challengeToken: string, code: string) => Promise<{ ok: boolean; error?: string; passwordChangeRequired?: boolean; passwordChangeToken?: string; user?: AuthSessionUser }>;
  completeFirstLoginPassword: (passwordChangeToken: string, newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  role: WorkspaceRole;
  roles: RBACRoleConfig[];
  activeRoleConfig: RBACRoleConfig | null;
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  edgeOfflineMode: boolean;
  setEdgeOfflineMode: (v: boolean) => void;
  commandOpen: boolean;
  setCommandOpen: (v: boolean) => void;
  isHydrating: boolean;
  refreshWorkspace: () => Promise<void>;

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
  apiCerts: ApiPartnerCert[];
  documents: CustomsDocument[];
  transitAcquittals: TransitAcquittal[];
  interopLogs: AsycudaInteropLog[];
  jwks: JwksDocument | null;
  activeHsmKid: string;
  goBackendOnline: boolean;
  goMerkleRoot: string;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (tone: ToastMessage['tone'], title: string, detail?: string) => void;

  // Live PostgreSQL-backed Domain Actions
  submitNewDau: (input: {
    officeCode: string;
    officeName: string;
    regime: DauDeclaration['regime'];
    bescNumber?: string;
    importerName: string;
    importerNiu: string;
    incoterm: IncotermCode;
    items: DauGoodsItem[];
    truckPlate: string;
    exemptionRef?: string;
    includePrecompteIs: boolean;
    includeCac: boolean;
    includeScannerFee: boolean;
  }) => Promise<DauDeclaration | null>;

  updateDeclaration: (dauId: string, patch: { goodsDesc?: string; truckPlate?: string; incoterm?: string; waybillBl?: string }) => Promise<boolean>;
  amendDeclaration: (dauId: string, newCifXaf: number, reason: string) => Promise<void>;
  deleteDeclaration: (dauId: string) => Promise<boolean>;

  createBesc: (input: {
    certType: BescRecord['certType'];
    consignor: string;
    importerName: string;
    importerNiu: string;
    mode: BescRecord['mode'];
    corridor: string;
    portOfLoading: string;
    entryOffice: string;
    waybillBl: string;
    containerNo?: string;
    primaryHs: string;
    totalPackages: number;
    grossWeightKg: number;
    originCifXaf: number;
  }) => Promise<BescRecord | null>;
  updateBesc: (id: string, patch: { consignor?: string; corridor?: string; containerNo?: string; status?: string }) => Promise<boolean>;
  validateBescDocGate: (id: string, decision: 'APPROVE' | 'REJECT', checkedDocs: string[], notes?: string) => Promise<boolean>;
  deleteBesc: (id: string) => Promise<boolean>;

  // F-09 & F-10: Origin Acquittals & ASYCUDAWorld / CAMCIS Interop
  dispatchOriginAcquittal: (payload: { trackingId?: string; bescNumber?: string; dauRef?: string; borderOffice?: string; verifiedToken?: string }) => Promise<TransitAcquittal | null>;
  syncDeclarationAsycuda: (declarationRef: string, direction?: 'OUTBOUND' | 'INBOUND') => Promise<AsycudaInteropLog | null>;
  syncCamcisTransit: (reference: string) => Promise<AsycudaInteropLog | null>;

  logConsignmentMilestone: (trackId: string, location: string, event: string, nextNode?: ConsignmentTrack['currentNodeId']) => Promise<void>;
  toggleESealTamper: (trackId: string) => Promise<void>;
  acquitTransitTrack: (trackId: string) => Promise<void>;

  splitManifestWaybill: (manifestId: string, bolNumber: string, splitPackages: number) => Promise<void>;
  exWarehouseLot: (lotId: string, packagesToClear: number) => Promise<void>;

  settleNup: (nup: string, channel: NonNullable<NupAssessment['channel']>) => Promise<void>;
  simulateDuplicateWebhook: (nup: string) => Promise<void>;

  approveLpco: (dauId: string, lpcoId: string, decision: 'APPROVED' | 'REJECTED') => Promise<void>;
  submitInspection: (dauId: string, outcome: 'CONFORM' | 'DISCREPANCY', revisedCifXaf?: number, penaltyXaf?: number) => Promise<void>;
  resolveOverride: (overrideId: string, decision: 'APPROVED' | 'REJECTED', simulatedSameUser: boolean) => Promise<boolean>;
  toggleRiskRule: (ruleId: string) => Promise<void>;
  addRiskRule: (rule: Omit<RiskRule, 'id' | 'hitCount30d'>) => Promise<void>;
  deleteRiskRule: (ruleId: string) => Promise<void>;
  issuePcaRecoveryNup: (caseId: string) => Promise<void>;

  registerEntity: (ent: Omit<TradeEntity, 'id' | 'riskScore'>) => Promise<void>;
  deleteEntity: (id: string) => Promise<void>;
  toggleMandateStatus: (mandateId: string) => Promise<void>;
  createMandate: (m: Omit<BrokerMandate, 'id' | 'status'>) => Promise<void>;
  deleteMandate: (id: string) => Promise<void>;

  scheduleTariffUpdate: (hsCode: string, newTecRate: number, newVatRate: number, validFrom: string) => Promise<void>;
  recordOfflineScan: (log: Omit<OfflineScanLog, 'id' | 'scannedAt'>) => Promise<void>;
  syncEdgeLogs: () => Promise<void>;
  createSimpleDs: (commodity: string, valueXaf: number, traderPhone: string) => Promise<void>;
  rotateHsmKey: () => Promise<void>;
  pushCrlToEdge: (nodeId?: string) => Promise<void>;
  toggleUserStatus: (userId: string) => Promise<void>;
  addSystemUser: (u: Omit<SystemUserAccount, 'id' | 'lastLogin'> & { password?: string }) => Promise<void>;
  updateSystemUser: (userId: string, patch: { fullName?: string; role?: string; organization?: string; authMethod?: string }) => Promise<boolean>;
  resetUserPassword: (userId: string, newPassword: string) => Promise<boolean>;
  deleteSystemUser: (userId: string) => Promise<void>;
  createRole: (role: Omit<RBACRoleConfig, 'isSystem' | 'updatedAt'>) => Promise<boolean>;
  updateRole: (roleCode: string, role: Omit<RBACRoleConfig, 'roleCode' | 'isSystem' | 'updatedAt'>) => Promise<boolean>;
  deleteRole: (roleCode: string) => Promise<boolean>;
  reconcileTreasuryBatch: (bankLabel: string) => Promise<void>;

  // Base64 Document Vault CRUD
  uploadDocument: (doc: {
    entityType: CustomsDocument['entityType'];
    entityRef: string;
    docType: string;
    title: string;
    fileName: string;
    mimeType: string;
    contentBase64: string;
    notes?: string;
  }) => Promise<CustomsDocument | null>;
  viewDocument: (id: string) => Promise<CustomsDocument | null>;
  updateDocument: (
    id: string,
    patch: {
      entityType?: CustomsDocument['entityType'];
      entityRef?: string;
      docType?: string;
      title?: string;
      fileName?: string;
      mimeType?: string;
      contentBase64?: string;
      notes?: string;
    }
  ) => Promise<CustomsDocument | null>;
  deleteDocument: (id: string) => Promise<boolean>;
}

const AppContext = createContext<AppState | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(() => {
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('edouanes_rca_lang');
      if (saved === 'fr' || saved === 'en' || saved === 'sg') return saved;
    }
    return 'fr';
  });
  const setLang = (l: Language) => {
    setLangState(l);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('edouanes_rca_lang', l);
      document.documentElement.lang = l;
    }
  };
  useEffect(() => {
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  }, [lang]);
  const [authView, setAuthView] = useState<AuthView>('landing');
  const [currentUser, setCurrentUser] = useState<AuthSessionUser | null>(null);
  const [role, setRoleState] = useState<WorkspaceRole>('BROKER_CDA');
  const [roles, setRoles] = useState<RBACRoleConfig[]>([]);
  const [screen, setScreenState] = useState<ScreenId>('dashboard');
  const lastLoggedScreenRef = React.useRef<string>('');

  const setScreen = useCallback(
    (s: ScreenId) => {
      setScreenState(s);
    },
    []
  );

  // Automatically record every module/screen visit by authenticated users in the audit trail
  useEffect(() => {
    if (authView !== 'app' || !currentUser) {
      lastLoggedScreenRef.current = '';
      return;
    }
    const key = `${currentUser.id}:${screen}`;
    if (lastLoggedScreenRef.current === key) return;
    lastLoggedScreenRef.current = key;
    void goApi.logScreenAccess(screen);
  }, [authView, currentUser, screen]);
  const [edgeOfflineMode, setEdgeOfflineMode] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [isHydrating, setIsHydrating] = useState(false);

  // ZERO MOCK DATA: All collections start empty and hydrate directly from Supabase PostgreSQL via Go API
  const [offices, setOffices] = useState<CustomsOffice[]>([]);
  const [tariffs, setTariffs] = useState<TariffLine[]>([]);
  const [bescs, setBescs] = useState<BescRecord[]>([]);
  const [tracking, setTracking] = useState<ConsignmentTrack[]>([]);
  const [manifests, setManifests] = useState<ManifestRecord[]>([]);
  const [warehouseLots, setWarehouseLots] = useState<BondedWarehouseLot[]>([]);
  const [declarations, setDeclarations] = useState<DauDeclaration[]>([]);
  const [assessments, setAssessments] = useState<NupAssessment[]>([]);
  const [riskRules, setRiskRules] = useState<RiskRule[]>([]);
  const [pcaCases, setPcaCases] = useState<PcaCase[]>([]);
  const [entities, setEntities] = useState<TradeEntity[]>([]);
  const [mandates, setMandates] = useState<BrokerMandate[]>([]);
  const [overrides, setOverrides] = useState<OverrideRequest[]>([]);
  const [exemptions, setExemptions] = useState<ExemptionQuota[]>([]);
  const [bonds, setBonds] = useState<SecurityBond[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [offlineScans, setOfflineScans] = useState<OfflineScanLog[]>([]);
  const [edgeNodes, setEdgeNodes] = useState<EdgeApplianceNode[]>([]);
  const [systemUsers, setSystemUsers] = useState<SystemUserAccount[]>([]);
  const [apiCerts, setApiCerts] = useState<ApiPartnerCert[]>([]);
  const [documents, setDocuments] = useState<CustomsDocument[]>([]);
  const [transitAcquittals, setTransitAcquittals] = useState<TransitAcquittal[]>([]);
  const [interopLogs, setInteropLogs] = useState<AsycudaInteropLog[]>([]);
  const [jwks, setJwks] = useState<JwksDocument | null>(() => loadJwksOffline());
  const [activeHsmKid, setActiveHsmKid] = useState<string>('dgddi-rca-hsm-2026-k1');
  const [goBackendOnline, setGoBackendOnline] = useState<boolean>(false);
  const [goMerkleRoot, setGoMerkleRoot] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((tone: ToastMessage['tone'], title: string, detail?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, tone, title, detail }, ...prev.slice(0, 3)]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5200);
  }, []);

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const hydratePublic = useCallback(async () => {
    const [pub, jwksRes] = await Promise.all([goApi.publicSummary(), goApi.exportJwks()]);
    if (pub.ok && pub.data) {
      setOffices(pub.data.offices);
      setTariffs(pub.data.tariffs);
      setEdgeNodes(pub.data.edgeNodes);
      setTracking(pub.data.activeTracking);
    }
    if (jwksRes.ok && jwksRes.data) {
      setJwks(jwksRes.data);
      saveJwksOffline(jwksRes.data);
    }
  }, []);

  const refreshWorkspace = useCallback(async () => {
    setIsHydrating(true);
    const res = await goApi.bootstrap();
    setIsHydrating(false);
    if (res.ok && res.data) {
      const d = res.data;
      setOffices(d.offices ?? []);
      setTariffs(d.tariffs ?? []);
      setBescs(d.bescs ?? []);
      setTracking(d.tracking ?? []);
      setManifests(d.manifests ?? []);
      setWarehouseLots(d.warehouseLots ?? []);
      setDeclarations(d.declarations ?? []);
      setAssessments(d.assessments ?? []);
      setRiskRules(d.riskRules ?? []);
      setPcaCases(d.pcaCases ?? []);
      setEntities(d.entities ?? []);
      setMandates(d.mandates ?? []);
      setOverrides(d.overrides ?? []);
      setExemptions(d.exemptions ?? []);
      setBonds(d.bonds ?? []);
      setAuditLogs(d.auditLogs ?? []);
      setOfflineScans(d.offlineScans ?? []);
      setEdgeNodes(d.edgeNodes ?? []);
      setSystemUsers(d.systemUsers ?? []);
      setRoles(d.roles ?? []);
      setApiCerts(d.apiCerts ?? []);
      setDocuments(d.documents ?? []);
      setTransitAcquittals(d.transitAcquittals ?? []);
      setInteropLogs(d.interopLogs ?? []);
      setActiveHsmKid(d.activeHsmKid ?? '');
      setGoMerkleRoot(d.merkleRoot ?? '');
    }
    const jwksRes = await goApi.exportJwks();
    if (jwksRes.ok && jwksRes.data) {
      setJwks(jwksRes.data);
      saveJwksOffline(jwksRes.data);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const probe = async () => {
      const h = await goApi.health();
      if (!active) return;
      if (h.ok && h.data && h.data.status === 'OPERATIONAL') {
        setGoBackendOnline(true);
        setActiveHsmKid(h.data.activeHsmKid);
        setGoMerkleRoot(h.data.merkleRoot);
      } else {
        setGoBackendOnline(false);
      }
    };
    void probe();
    void hydratePublic();
    const id = setInterval(probe, 12000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [hydratePublic]);

  const activeRoleConfig: RBACRoleConfig | null =
    roles.find((rc) => rc.roleCode === role) ??
    (ROLE_DEFINITIONS[role]
      ? {
          roleCode: role,
          labelFr: ROLE_DEFINITIONS[role].labelFr,
          labelEn: ROLE_DEFINITIONS[role].labelEn,
          labelSg: ROLE_DEFINITIONS[role].labelFr,
          description: ROLE_DEFINITIONS[role].summary,
          track: ROLE_DEFINITIONS[role].track,
          defaultScreen: ROLE_DEFINITIONS[role].defaultScreen,
          allowedScreens: ROLE_DEFINITIONS[role].allowedScreens,
          permissions: {},
          isSystem: true,
        }
      : null);

  const finalizeAuthenticatedSession = async (
    token: string,
    user: AuthSessionUser,
    roleConfig?: RBACRoleConfig
  ) => {
    setAuthToken(token);
    setCurrentUser(user);
    const r = user.role;
    setRoleState(r);
    const defScreen =
      roleConfig?.defaultScreen ??
      ROLE_DEFINITIONS[r]?.defaultScreen ??
      roleConfig?.allowedScreens?.[0] ??
      'dashboard';
    setScreen(defScreen);
    await refreshWorkspace();
    setAuthView('app');
    const roleTitle = roleConfig?.labelFr ?? ROLE_DEFINITIONS[r]?.labelFr ?? r;
    pushToast('success', `Bienvenue · ${user.fullName}`, `${roleTitle} · 2FA vérifié`);
  };

  const loginWithCredentials: AppState['loginWithCredentials'] = async (username, password) => {
    const res = await goApi.login(username.trim(), password);
    if (!res.ok || !res.data) {
      const errMsg =
        res.error === 'INVALID_CREDENTIALS'
          ? 'Identifiant ou mot de passe incorrect.'
          : res.error === 'ACCOUNT_SUSPENDED'
          ? 'Ce compte est suspendu. Contactez la DSI / Direction Générale.'
          : res.error === 'LOGIN_RATE_LIMITED'
          ? 'Trop de tentatives. Veuillez réessayer dans une minute.'
          : 'Impossible de joindre le service d’authentification.';
      pushToast('error', 'Échec d’authentification', errMsg);
      return { ok: false, error: errMsg };
    }
    if (res.data.mfaRequired && res.data.challengeToken) {
      pushToast('info', 'Vérification 2FA requise', 'Saisissez votre code TOTP à 6 chiffres pour poursuivre.');
      return { ok: true, mfaChallenge: res.data };
    }
    if (res.data.token) {
      await finalizeAuthenticatedSession(res.data.token, res.data.user, res.data.roleConfig);
      return { ok: true };
    }
    return { ok: false, error: 'Réponse d’authentification incomplète.' };
  };

  const verifyMfaLogin: AppState['verifyMfaLogin'] = async (challengeToken, code) => {
    const res = await goApi.verifyMfa(challengeToken, code.trim());
    if (!res.ok || !res.data) {
      const errMsg =
        res.error === 'INVALID_MFA_CODE'
          ? 'Code 2FA à 6 chiffres invalide ou expiré.'
          : res.error === 'INVALID_OR_EXPIRED_MFA_CHALLENGE'
          ? 'Session 2FA expirée. Veuillez recommencer la connexion.'
          : 'Échec de vérification du second facteur.';
      pushToast('error', 'Échec 2FA', errMsg);
      return { ok: false, error: errMsg };
    }
    if (res.data.passwordChangeRequired && res.data.passwordChangeToken) {
      pushToast('warning', 'Changement de mot de passe obligatoire', 'Première connexion détectée : définissez un mot de passe personnel fort.');
      return {
        ok: true,
        passwordChangeRequired: true,
        passwordChangeToken: res.data.passwordChangeToken,
        user: res.data.user,
      };
    }
    if (res.data.token) {
      await finalizeAuthenticatedSession(res.data.token, res.data.user, res.data.roleConfig);
      return { ok: true };
    }
    return { ok: false, error: 'Impossible de finaliser la session.' };
  };

  const completeFirstLoginPassword: AppState['completeFirstLoginPassword'] = async (passwordChangeToken, newPassword) => {
    const res = await goApi.changeFirstLoginPassword(passwordChangeToken, newPassword);
    if (!res.ok || !res.data?.token) {
      const errMsg =
        res.error === 'WEAK_OR_DEFAULT_PASSWORD'
          ? 'Le mot de passe doit comporter au moins 8 caractères et être différent du mot de passe initial.'
          : 'Impossible de mettre à jour le mot de passe.';
      pushToast('error', 'Mot de passe refusé', errMsg);
      return { ok: false, error: errMsg };
    }
    await finalizeAuthenticatedSession(res.data.token, res.data.user, res.data.roleConfig);
    return { ok: true };
  };

  const logout = () => {
    void goApi.logout();
    setAuthToken(null);
    setCurrentUser(null);
    setAuthView('landing');
    void hydratePublic();
    pushToast('info', 'Déconnexion effectuée', 'Votre session a été fermée en toute sécurité.');
  };

  const handleApiError = (action: string, error?: string, status?: number) => {
    if (error === 'MANDATE_REQUIRED') {
      pushToast(
        'error',
        `Mandat actif requis (${action})`,
        'Refusé côté serveur : aucun mandat actif pour cet importateur (NIU) et ce régime douanier.'
      );
    } else if (error === 'BESC_PRELOADING_DOCS_NOT_VALIDATED') {
      pushToast(
        'error',
        `Porte documentaire OGEFREM bloquée (${action})`,
        'Les documents pré-chargement de ce BESC doivent être validés avant tout chargement ou dépôt DAU.'
      );
    } else if (status === 403) {
      pushToast('error', `Accès refusé (${action})`, 'Votre profil actuel ne dispose pas des droits requis pour cette opération.');
    } else if (status === 401) {
      pushToast('error', 'Session expirée', 'Veuillez vous reconnecter pour continuer.');
      setAuthView('login');
    } else {
      pushToast('error', `Erreur (${action})`, error ?? 'Erreur de communication avec le serveur.');
    }
  };

  const submitNewDau: AppState['submitNewDau'] = async (input) => {
    const res = await goApi.submitDeclaration(input);
    if (!res.ok || !res.data) {
      handleApiError('Dépôt DAU', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    const d = res.data.declaration;
    pushToast(
      d.valuationDriftFlag ? 'warning' : 'success',
      `DAU ${d.dauRef} enregistrée`,
      d.valuationDriftFlag
        ? `Écart BESC (${d.valuationDriftPct}%) — Circuit Rouge requis après règlement.`
        : d.nup
        ? `NUP ${d.nup} émis — prêt pour règlement Bancaire / GIMAC.`
        : 'Bon à Enlever émis automatiquement.'
    );
    return d;
  };

  const updateDeclaration: AppState['updateDeclaration'] = async (dauId, patch) => {
    const res = await goApi.updateDeclaration(dauId, patch);
    if (!res.ok) {
      handleApiError('Mise à jour DAU', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('success', 'DAU mise à jour', 'Modifications enregistrées et journalisées dans l’audit.');
    return true;
  };

  const amendDeclaration: AppState['amendDeclaration'] = async (dauId, newCifXaf, reason) => {
    const res = await goApi.amendDeclaration(dauId, newCifXaf, reason);
    if (!res.ok) {
      handleApiError('Rectification DAU', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('info', 'Rectification post-enregistrement persistée', `Recalcul CEMAC appliqué · Motif : ${reason}`);
  };

  const deleteDeclaration: AppState['deleteDeclaration'] = async (dauId) => {
    const res = await goApi.deleteDeclaration(dauId);
    if (!res.ok) {
      handleApiError('Suppression DAU', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('warning', 'DAU supprimée / annulée', 'Enregistrement retiré et action scellée dans l’audit immuable.');
    return true;
  };

  const createBesc: AppState['createBesc'] = async (input) => {
    const res = await goApi.createBesc(input);
    if (!res.ok || !res.data) {
      handleApiError('Émission BESC', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    pushToast('success', `${res.data.besc.bescNumber} enregistré`, 'Certificat signé & suivi corridor activé.');
    return res.data.besc;
  };

  const updateBesc: AppState['updateBesc'] = async (id, patch) => {
    const res = await goApi.updateBesc(id, patch);
    if (!res.ok) {
      handleApiError('Modification BESC', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('success', 'BESC mis à jour', 'Modifications enregistrées avec succès.');
    return true;
  };

  const validateBescDocGate: AppState['validateBescDocGate'] = async (id, decision, checkedDocs, notes) => {
    const res = await goApi.validateBescDocGate(id, { decision, checkedDocs, notes });
    if (!res.ok) {
      handleApiError('Porte documentaire OGEFREM', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast(
      decision === 'APPROVE' ? 'success' : 'warning',
      decision === 'APPROVE' ? 'Chargement autorisé · BESC signé Ed25519' : 'Documents rejetés · Chargement bloqué',
      res.data?.bescNumber
    );
    return true;
  };

  const dispatchOriginAcquittal: AppState['dispatchOriginAcquittal'] = async (payload) => {
    const res = await goApi.dispatchAcquittal(payload);
    if (!res.ok || !res.data) {
      handleApiError('Notification Autorité d’Origine', res.error, res.status);
      return null;
    }
    if (currentUser) await refreshWorkspace();
    pushToast(
      'success',
      `Apurement transmis · ${res.data.messageRef}`,
      `Notifié à ${res.data.originAuthority} (signature Ed25519)`
    );
    return res.data;
  };

  const syncDeclarationAsycuda: AppState['syncDeclarationAsycuda'] = async (declarationRef, direction = 'OUTBOUND') => {
    const res = await goApi.syncAsycuda(declarationRef, direction);
    if (!res.ok || !res.data) {
      handleApiError('Pont ASYCUDAWorld', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    pushToast('success', `ASYCUDAWorld synchronisé · ${res.data.correlationId}`, res.data.summary);
    return res.data;
  };

  const syncCamcisTransit: AppState['syncCamcisTransit'] = async (reference) => {
    const res = await goApi.syncCamcis(reference);
    if (!res.ok || !res.data) {
      handleApiError('Pont CAMCIS Cameroun', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    pushToast('success', `Transit CAMCIS synchronisé · ${res.data.correlationId}`, res.data.summary);
    return res.data;
  };

  const deleteBesc: AppState['deleteBesc'] = async (id) => {
    const res = await goApi.deleteBesc(id);
    if (!res.ok) {
      handleApiError('Suppression BESC', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('warning', 'BESC révoqué & supprimé', 'Action enregistrée dans le grand-livre SHA-256.');
    return true;
  };

  const logConsignmentMilestone: AppState['logConsignmentMilestone'] = async (trackId, location, event, nextNode) => {
    const res = await goApi.logMilestone(trackId, location, event, nextNode);
    if (!res.ok) {
      handleApiError('Jalon corridor', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', 'Jalon corridor enregistré en base', `${location} — ${event}`);
  };

  const toggleESealTamper: AppState['toggleESealTamper'] = async (trackId) => {
    const res = await goApi.toggleTamper(trackId);
    if (!res.ok) {
      handleApiError('Statut E-Seal', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', 'Statut E-Seal mis à jour', 'Notification transmise à la Tour de Contrôle DGDDI.');
  };

  const acquitTransitTrack: AppState['acquitTransitTrack'] = async (trackId) => {
    const res = await goApi.acquitTransit(trackId);
    if (!res.ok) {
      handleApiError('Apurement Transit T1', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', 'Transit T1 apuré & caution recréditée', 'Opération validée et enregistrée.');
  };

  const splitManifestWaybill: AppState['splitManifestWaybill'] = async (manifestId, bolNumber, splitPackages) => {
    const res = await goApi.splitWaybill(manifestId, bolNumber, splitPackages);
    if (!res.ok) {
      handleApiError('Déconsolidation B/L', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Connaissement ${bolNumber} déconsolidé`, `Sous-connaissement créé pour ${splitPackages} colis.`);
  };

  const exWarehouseLot: AppState['exWarehouseLot'] = async (lotId, packagesToClear) => {
    const res = await goApi.exWarehouse(lotId, packagesToClear);
    if (!res.ok) {
      handleApiError('Sortie Entrepôt IM7', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', 'Sortie d’entrepôt IM7 enregistrée', `${packagesToClear} colis apurés avec succès.`);
  };

  const settleNup: AppState['settleNup'] = async (nup, channel) => {
    const res = await goApi.settlePayment({ nup, channel });
    if (!res.ok) {
      handleApiError('Règlement NUP', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Paiement confirmé (${nup})`, 'Quittance enregistrée et dossier orienté automatiquement.');
  };

  const simulateDuplicateWebhook: AppState['simulateDuplicateWebhook'] = async (nup) => {
    const res = await goApi.settlePayment({ nup, channel: 'ECOBANK_RTGS' });
    await refreshWorkspace();
    if (res.ok && res.data?.status === 'ALREADY_PROCESSED') {
      pushToast('info', `Paiement déjà traité (${nup})`, 'Protection anti-doublon active : aucun double débit effectué.');
    } else if (!res.ok) {
      handleApiError('Vérification Doublon', res.error, res.status);
    }
  };

  const approveLpco: AppState['approveLpco'] = async (dauId, lpcoId, decision) => {
    const res = await goApi.approveLpco(dauId, lpcoId, decision);
    if (!res.ok) {
      handleApiError('Décision GUCE / LPCO', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast(decision === 'APPROVED' ? 'success' : 'error', `Permis GUCE ${decision === 'APPROVED' ? 'approuvé' : 'rejeté'}`, 'Décision enregistrée avec succès.');
  };

  const submitInspection: AppState['submitInspection'] = async (dauId, outcome, revisedCifXaf, penaltyXaf = 0) => {
    const res = await goApi.submitInspection(dauId, { outcome, revisedCifXaf, penaltyXaf });
    if (!res.ok) {
      handleApiError('Rapport d’Inspection', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast(
      outcome === 'CONFORM' ? 'success' : 'warning',
      outcome === 'CONFORM' ? 'Visite conforme — Bon à Enlever émis' : 'Redressement Delta NUP émis',
      'Décision d’inspection enregistrée et scellée.'
    );
  };

  const resolveOverride: AppState['resolveOverride'] = async (overrideId, decision, simulatedSameUser) => {
    const res = await goApi.resolveOverride(overrideId, decision, simulatedSameUser);
    await refreshWorkspace();
    if (!res.ok) {
      if (res.error === 'FOUR_EYES_MAKER_CHECKER_VIOLATION') {
        pushToast('error', '⛔ Auto-validation bloquée (Règle 4-Yeux)', 'Un second responsable indépendant est requis pour approuver cette demande.');
        return false;
      }
      handleApiError('Dérogation 4-Yeux', res.error, res.status);
      return false;
    }
    pushToast(decision === 'APPROVED' ? 'success' : 'info', `Dérogation 4-Yeux ${decision === 'APPROVED' ? 'approuvée' : 'rejetée'}`, 'Double validation enregistrée dans le journal d’audit.');
    return true;
  };

  const toggleRiskRule: AppState['toggleRiskRule'] = async (ruleId) => {
    const res = await goApi.toggleRiskRule(ruleId);
    if (!res.ok) {
      handleApiError('Règle Risque', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('info', 'Règle de sélectivité mise à jour', 'Modification appliquée immédiatement.');
  };

  const addRiskRule: AppState['addRiskRule'] = async (rule) => {
    const res = await goApi.createRiskRule(rule);
    if (!res.ok) {
      handleApiError('Création Règle Risque', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Règle ${rule.ruleCode} publiée`, `Circuit forcé : ${rule.forcedLane}.`);
  };

  const deleteRiskRule: AppState['deleteRiskRule'] = async (ruleId) => {
    const res = await goApi.deleteRiskRule(ruleId);
    if (!res.ok) {
      handleApiError('Suppression Règle Risque', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', 'Règle de sélectivité supprimée', 'Journalisée dans l’audit SHA-256.');
  };

  const issuePcaRecoveryNup: AppState['issuePcaRecoveryNup'] = async (caseId) => {
    const res = await goApi.recoverPca(caseId);
    if (!res.ok || !res.data) {
      handleApiError('Recouvrement PCA', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', `NUP de recouvrement PCA émis (${res.data.assessment.nup})`, 'Avis de recouvrement ajouté au registre des paiements.');
  };

  const registerEntity: AppState['registerEntity'] = async (ent) => {
    const res = await goApi.createEntity(ent);
    if (!res.ok) {
      handleApiError('Immatriculation Acteur', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Acteur ${ent.legalName} enregistré`, `NIU ${ent.niu} validé et actif.`);
  };

  const deleteEntity: AppState['deleteEntity'] = async (id) => {
    const res = await goApi.deleteEntity(id);
    if (!res.ok) {
      handleApiError('Suppression Acteur', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', 'Acteur supprimé du registre');
  };

  const toggleMandateStatus: AppState['toggleMandateStatus'] = async (mandateId) => {
    const res = await goApi.toggleMandate(mandateId);
    if (!res.ok) {
      handleApiError('Statut Mandat', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('info', 'Statut du mandat CDA mis à jour');
  };

  const createMandate: AppState['createMandate'] = async (m) => {
    const res = await goApi.createMandate(m);
    if (!res.ok) {
      handleApiError('Création Mandat', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Mandat numérique accordé à ${m.brokerName}`);
  };

  const deleteMandate: AppState['deleteMandate'] = async (id) => {
    const res = await goApi.deleteMandate(id);
    if (!res.ok) {
      handleApiError('Suppression Mandat', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', 'Mandat CDA supprimé');
  };

  const scheduleTariffUpdate: AppState['scheduleTariffUpdate'] = async (hsCode, newTecRate, newVatRate, validFrom) => {
    const res = await goApi.scheduleTariff(hsCode, newTecRate, newVatRate, validFrom);
    if (!res.ok) {
      handleApiError('Loi de Finances Tarif', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Tarif ${hsCode} programmé au ${validFrom}`, 'Version tarifaire persistée sans redéploiement.');
  };

  const recordOfflineScan: AppState['recordOfflineScan'] = async (log) => {
    const res = await goApi.recordScan(log);
    if (!res.ok) {
      handleApiError('Scan Frontière Edge', res.error, res.status);
      return;
    }
    await refreshWorkspace();
  };

  const syncEdgeLogs: AppState['syncEdgeLogs'] = async () => {
    const res = await goApi.syncScans();
    if (!res.ok || !res.data) {
      handleApiError('Sync Edge', res.error, res.status);
      return;
    }
    setEdgeOfflineMode(false);
    await refreshWorkspace();
    pushToast('success', `Synchronisation Edge réussie (${res.data.syncedCount} événements)`);
  };

  const createSimpleDs: AppState['createSimpleDs'] = async (commodity, valueXaf, traderPhone) => {
    const res = await goApi.createSimpleDs(commodity, valueXaf, traderPhone);
    if (!res.ok || !res.data) {
      handleApiError('Déclaration Simplifiée DS', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Reçu DS émis (${res.data.refNumber})`, `${commodity} · ${res.data.amountDueXaf.toLocaleString('fr-FR')} XAF réglé Mobile Money.`);
  };

  const rotateHsmKey: AppState['rotateHsmKey'] = async () => {
    const res = await goApi.rotateHsmKey();
    if (!res.ok || !res.data) {
      handleApiError('Rotation HSM', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Rotation HSM réussie (${res.data.activeHsmKid})`, 'Nouvelle clé Ed25519 active et propagée aux nœuds Edge.');
  };

  const pushCrlToEdge: AppState['pushCrlToEdge'] = async (nodeId) => {
    const res = await goApi.pushCrl(nodeId);
    if (!res.ok || !res.data) {
      handleApiError('Déploiement CRL', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Liste de révocation ${res.data.crlVersion} déployée`, 'Postes frontières synchronisés avec succès.');
  };

  const toggleUserStatus: AppState['toggleUserStatus'] = async (userId) => {
    const res = await goApi.toggleUser(userId);
    if (!res.ok) {
      handleApiError('Statut Utilisateur', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('info', 'Statut du compte mis à jour');
  };

  const addSystemUser: AppState['addSystemUser'] = async (u) => {
    const res = await goApi.createUser(u);
    if (!res.ok) {
      handleApiError('Création Utilisateur', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Compte créé pour ${u.fullName}`, `Profil attribué : ${u.role}.`);
  };

  const updateSystemUser: AppState['updateSystemUser'] = async (userId, patch) => {
    const res = await goApi.updateUser(userId, patch);
    if (!res.ok) {
      handleApiError('Modification Utilisateur', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('success', 'Compte utilisateur mis à jour', 'Nouveau rôle et affectation appliqués.');
    return true;
  };

  const resetUserPassword: AppState['resetUserPassword'] = async (userId, newPassword) => {
    const res = await goApi.resetUserPassword(userId, newPassword);
    if (!res.ok) {
      handleApiError(
        'Changement de mot de passe',
        res.error === 'INVALID_INPUT' ? 'Le mot de passe doit contenir au moins 8 caractères.' : res.error,
        res.status
      );
      return false;
    }
    await refreshWorkspace();
    pushToast(
      'success',
      'Mot de passe mis à jour',
      res.data?.user ? `Le nouveau mot de passe de ${res.data.user.fullName} est actif immédiatement.` : 'Action journalisée dans l’audit.'
    );
    return true;
  };

  const deleteSystemUser: AppState['deleteSystemUser'] = async (userId) => {
    const res = await goApi.deleteUser(userId);
    if (!res.ok) {
      handleApiError('Suppression Utilisateur', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('warning', 'Compte utilisateur supprimé');
  };

  const createRole: AppState['createRole'] = async (newRole) => {
    const res = await goApi.createRole(newRole);
    if (!res.ok) {
      handleApiError('Création de rôle', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('success', `Rôle « ${newRole.labelFr} » créé`, `${newRole.allowedScreens.length} module(s) activés dans la barre de navigation.`);
    return true;
  };

  const updateRole: AppState['updateRole'] = async (roleCode, updated) => {
    const res = await goApi.updateRole(roleCode, updated);
    if (!res.ok) {
      handleApiError('Mise à jour des permissions', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('success', `Permissions du rôle mises à jour (${updated.labelFr})`, `${updated.allowedScreens.length} module(s) visibles sur la barre de navigation.`);
    return true;
  };

  const deleteRole: AppState['deleteRole'] = async (roleCode) => {
    const res = await goApi.deleteRole(roleCode);
    if (!res.ok) {
      handleApiError('Suppression du rôle', res.error === 'CONCURRENT_OR_STATE_CONFLICT' ? 'Impossible de supprimer un rôle système ou attribué à des utilisateurs actifs.' : res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('warning', `Rôle ${roleCode} supprimé`);
    return true;
  };

  const reconcileTreasuryBatch: AppState['reconcileTreasuryBatch'] = async (bankLabel) => {
    const res = await goApi.reconcileTreasury(bankLabel);
    if (!res.ok) {
      handleApiError('Rapprochement Trésor', res.error, res.status);
      return;
    }
    await refreshWorkspace();
    pushToast('success', `Rapprochement Trésor validé (${bankLabel})`, 'Écart 0 XAF scellé dans le journal d’audit.');
  };

  // --- BASE64 DOCUMENT VAULT ACTIONS ---

  const uploadDocument: AppState['uploadDocument'] = async (doc) => {
    const res = await goApi.uploadDocument(doc);
    if (!res.ok || !res.data) {
      handleApiError('Téléversement Document', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    pushToast('success', `Document "${res.data.title}" archivé`, `SHA-256 : ${res.data.sha256Hash.slice(0, 16)}… · ${(res.data.sizeBytes / 1024).toFixed(1)} Ko`);
    return res.data;
  };

  const viewDocument: AppState['viewDocument'] = async (id) => {
    const res = await goApi.getDocument(id);
    if (!res.ok || !res.data) {
      handleApiError('Lecture Document', res.error, res.status);
      return null;
    }
    return res.data;
  };

  const updateDocument: AppState['updateDocument'] = async (id, patch) => {
    const res = await goApi.updateDocument(id, patch);
    if (!res.ok || !res.data) {
      handleApiError('Modification Document', res.error, res.status);
      return null;
    }
    await refreshWorkspace();
    pushToast('success', `Document mis à jour (v${res.data.version})`, `Empreinte SHA-256 vérifiée : ${res.data.sha256Hash.slice(0, 16)}…`);
    return res.data;
  };

  const deleteDocument: AppState['deleteDocument'] = async (id) => {
    const res = await goApi.deleteDocument(id);
    if (!res.ok) {
      handleApiError('Suppression Document', res.error, res.status);
      return false;
    }
    await refreshWorkspace();
    pushToast('warning', 'Document supprimé', 'Action enregistrée dans le journal d’audit.');
    return true;
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        authView,
        setAuthView,
        currentUser,
        loginWithCredentials,
        verifyMfaLogin,
        completeFirstLoginPassword,
        logout,
        role,
        roles,
        activeRoleConfig,
        screen,
        setScreen,
        edgeOfflineMode,
        setEdgeOfflineMode,
        commandOpen,
        setCommandOpen,
        isHydrating,
        refreshWorkspace,
        offices,
        tariffs,
        bescs,
        tracking,
        manifests,
        warehouseLots,
        declarations,
        assessments,
        riskRules,
        pcaCases,
        entities,
        mandates,
        overrides,
        exemptions,
        bonds,
        auditLogs,
        offlineScans,
        edgeNodes,
        systemUsers,
        apiCerts,
        documents,
        transitAcquittals,
        interopLogs,
        jwks,
        activeHsmKid,
        goBackendOnline,
        goMerkleRoot,
        toasts,
        dismissToast,
        pushToast,
        submitNewDau,
        updateDeclaration,
        amendDeclaration,
        deleteDeclaration,
        createBesc,
        updateBesc,
        validateBescDocGate,
        deleteBesc,
        dispatchOriginAcquittal,
        syncDeclarationAsycuda,
        syncCamcisTransit,
        logConsignmentMilestone,
        toggleESealTamper,
        acquitTransitTrack,
        splitManifestWaybill,
        exWarehouseLot,
        settleNup,
        simulateDuplicateWebhook,
        approveLpco,
        submitInspection,
        resolveOverride,
        toggleRiskRule,
        addRiskRule,
        deleteRiskRule,
        issuePcaRecoveryNup,
        registerEntity,
        deleteEntity,
        toggleMandateStatus,
        createMandate,
        deleteMandate,
        scheduleTariffUpdate,
        recordOfflineScan,
        syncEdgeLogs,
        createSimpleDs,
        rotateHsmKey,
        pushCrlToEdge,
        toggleUserStatus,
        addSystemUser,
        updateSystemUser,
        resetUserPassword,
        deleteSystemUser,
        createRole,
        updateRole,
        deleteRole,
        reconcileTreasuryBatch,
        uploadDocument,
        viewDocument,
        updateDocument,
        deleteDocument,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

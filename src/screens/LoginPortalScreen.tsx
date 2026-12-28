import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { tr } from '../i18n';
import { Language } from '../types';
import { CarFlag } from '../components/CarFlag';
import { LoginStep1Response } from '../api/goClient';

/** Sovereign Central African Shield & Golden Star Emblem (Avocado Green & Gold) */
const SovereignCrest: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="w-14 h-14 mx-auto drop-shadow-sm"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <path
      d="M32 4L54 12.5V30.5C54 44.8 44.6 55.6 32 60C19.4 55.6 10 44.8 10 30.5V12.5L32 4Z"
      fill="#1B3B1E"
      stroke="#C89B3C"
      strokeWidth="2"
    />
    <path
      d="M32 9L49 15.6V30.2C49 41.8 41.6 50.6 32 54.4C22.4 50.6 15 41.8 15 30.2V15.6L32 9Z"
      fill="#122614"
      stroke="#C89B3C"
      strokeOpacity="0.45"
      strokeWidth="1"
    />
    <path
      d="M32 18L34.95 26.25L43.7 26.5L36.75 31.8L39.25 40.2L32 35.25L24.75 40.2L27.25 31.8L20.3 26.5L29.05 26.25L32 18Z"
      fill="#DFB654"
    />
    <rect x="22" y="44.5" width="20" height="2" rx="1" fill="#C89B3C" fillOpacity="0.7" />
  </svg>
);

export const LoginPortalScreen: React.FC = () => {
  const {
    lang,
    setLang,
    loginWithCredentials,
    verifyMfaLogin,
    completeFirstLoginPassword,
    setAuthView,
  } = useApp();

  const [stage, setStage] = useState<'CREDENTIALS' | 'MFA' | 'FORCE_PWD'>('CREDENTIALS');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Stage 2: Real 2FA TOTP (RFC 6238)
  const [mfaChallenge, setMfaChallenge] = useState<LoginStep1Response | null>(null);
  const [mfaCode, setMfaCode] = useState('');

  // Stage 3: Forced First-Login Password Rotation
  const [pwdChangeToken, setPwdChangeToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleStage1Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setErrorMsg(null);
    setLoading(true);
    const result = await loginWithCredentials(username.trim(), password);
    setLoading(false);
    if (!result.ok) {
      setErrorMsg(
        result.error ??
          tr(
            lang,
            'Identifiant ou mot de passe incorrect.',
            'Invalid username or password.',
            'Iri wala mot de passe ayeke nzönî pêpë.'
          )
      );
      return;
    }
    if (result.mfaChallenge) {
      setMfaChallenge(result.mfaChallenge);
      setMfaCode('');
      setStage('MFA');
    }
  };

  const handleStage2Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaChallenge?.challengeToken || mfaCode.trim().length !== 6) {
      setErrorMsg(
        tr(
          lang,
          'Veuillez saisir le code 2FA à 6 chiffres.',
          'Please enter the 6-digit 2FA code.',
          'Zîa nömörö omene tî 2FA.'
        )
      );
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    const res = await verifyMfaLogin(mfaChallenge.challengeToken, mfaCode.trim());
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(
        res.error ??
          tr(
            lang,
            'Code 2FA invalide ou expiré.',
            'Invalid or expired 2FA code.',
            'Code 2FA ayeke nzönî pêpë.'
          )
      );
      return;
    }
    if (res.passwordChangeRequired && res.passwordChangeToken) {
      setPwdChangeToken(res.passwordChangeToken);
      setNewPassword('');
      setConfirmPassword('');
      setStage('FORCE_PWD');
    }
  };

  const handleStage3Submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setErrorMsg(
        tr(
          lang,
          'Le nouveau mot de passe doit contenir au moins 8 caractères.',
          'The new password must be at least 8 characters long.',
          'Mot de passe tî fini adoit ti wara lembetï 8.'
        )
      );
      return;
    }
    if (newPassword === 'Dgddi@2026!') {
      setErrorMsg(
        tr(
          lang,
          'Vous devez choisir un mot de passe différent du mot de passe initial partagé.',
          'You must choose a personal password different from the default onboarding password.',
          'Gbiâ mot de passe tî kôzo so na mbeni tî mo mveni.'
        )
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg(
        tr(
          lang,
          'Les deux mots de passe ne correspondent pas.',
          'The passwords do not match.',
          'Mot de passe ôse ayeke lëngö ôko pêpë.'
        )
      );
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    const res = await completeFirstLoginPassword(pwdChangeToken, newPassword);
    setLoading(false);
    if (!res.ok) {
      setErrorMsg(res.error ?? 'Impossible de mettre à jour le mot de passe.');
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden bg-gradient-to-b from-[#0E1E10] via-[#1B3B1E] to-[#264E29] text-white">
      {/* Precision 3px CAR Sovereign Top Ribbon */}
      <div className="h-[3px] w-full car-ribbon shrink-0 relative z-20" />

      {/* Subtle Architectural Meridian Backdrop */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.07] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="sovereignLoginGrid" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M 64 0 L 0 0 0 64" fill="none" stroke="white" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sovereignLoginGrid)" />
        <circle cx="50%" cy="48%" r="360" fill="none" stroke="#C89B3C" strokeWidth="0.9" strokeDasharray="4 8" />
        <circle cx="50%" cy="48%" r="520" fill="none" stroke="#ffffff" strokeWidth="0.5" strokeDasharray="2 10" />
      </svg>

      {/* Soft Avocado & Gold Radial Light */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[520px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #C89B3C 0%, rgba(111,168,82,0.28) 45%, transparent 72%)' }}
      />

      {/* Minimal Top Navigation Bar */}
      <header className="relative z-20 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setAuthView('landing')}
            className="inline-flex items-center gap-2 text-xs font-medium text-emerald-100/80 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-gold-400" />
            <span>{tr(lang, 'Retour à l’accueil', 'Back to home', 'Kîri na kôzo ndo')}</span>
          </button>

          <div className="flex items-center gap-3">
            <CarFlag size="sm" />
            <div className="inline-flex rounded-full border border-white/15 bg-white/[0.08] p-0.5 text-[11px] font-medium backdrop-blur-sm">
              {(['fr', 'en', 'sg'] as Language[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`px-3 py-1 rounded-full transition-all ${
                    lang === code
                      ? 'bg-gold-500 text-sovereign-950 font-bold shadow-sm'
                      : 'text-emerald-100/85 hover:text-white'
                  }`}
                >
                  {code === 'sg' ? 'Sängö' : code.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      {/* Centered Sovereign Authentication Sanctuary */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6">
        <div className="w-full max-w-[450px] space-y-5">
          {/* Institutional Header Above Card */}
          <div className="text-center space-y-2.5">
            <SovereignCrest />
            <div className="space-y-1">
              <div className="inline-flex items-center justify-center gap-2 text-xs font-medium tracking-wide text-gold-300">
                <CarFlag size="sm" />
                <span>
                  {tr(lang, 'République Centrafricaine', 'Central African Republic', 'Ködörösêse tî Bêafrika')}
                </span>
              </div>
              <h1 className="font-condensed text-2xl sm:text-[26px] font-bold tracking-wide text-white">
                eDouanes <span className="text-gold-400">RCA</span>
              </h1>
              <p className="text-xs text-emerald-100/80">
                {tr(
                  lang,
                  'Direction Générale des Douanes et Droits Indirects',
                  'General Directorate of Customs & Indirect Taxes',
                  'Kötä Da tî Duâne tî Bêafrika'
                )}
              </p>
            </div>
          </div>

          {/* 3-Step Authentication Progress Indicator (F-03) */}
          <div className="grid grid-cols-3 gap-1.5 text-[10.5px] font-semibold">
            <div
              className={`rounded-lg px-2 py-1.5 text-center border ${
                stage === 'CREDENTIALS'
                  ? 'bg-gold-500 text-sovereign-950 border-gold-400'
                  : 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
              }`}
            >
              1. {tr(lang, 'Identifiants', 'Credentials', 'Iri')}
            </div>
            <div
              className={`rounded-lg px-2 py-1.5 text-center border ${
                stage === 'MFA'
                  ? 'bg-gold-500 text-sovereign-950 border-gold-400'
                  : stage === 'FORCE_PWD'
                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                  : 'bg-white/5 text-emerald-100/60 border-white/10'
              }`}
            >
              2. {tr(lang, 'Code 2FA', '2FA Code', 'Code 2FA')}
            </div>
            <div
              className={`rounded-lg px-2 py-1.5 text-center border ${
                stage === 'FORCE_PWD'
                  ? 'bg-gold-500 text-sovereign-950 border-gold-400'
                  : 'bg-white/5 text-emerald-100/60 border-white/10'
              }`}
            >
              3. {tr(lang, 'Sécurité', 'Security', 'Bâta')}
            </div>
          </div>

          {/* Crisp Sovereign Authentication Card */}
          <div className="bg-white text-[#142616] rounded-2xl shadow-2xl shadow-black/40 border border-white/20 overflow-hidden">
            <div className="h-[3px] w-full bg-gradient-to-r from-sovereign-900 via-gold-500 to-sovereign-900" />

            <div className="p-7 sm:p-8 space-y-5">
              {errorMsg && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* STAGE 1: USERNAME & PASSWORD */}
              {stage === 'CREDENTIALS' && (
                <>
                  <div className="text-center space-y-1">
                    <h2 className="text-lg font-bold text-sovereign-950 tracking-tight">
                      {tr(lang, 'Connexion officielle sécurisée', 'Secure Official Sign In', 'Lîngö na Sîstême')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr(
                        lang,
                        'Authentification à double facteur obligatoire (2FA TOTP)',
                        'Mandatory Two-Factor Authentication (2FA TOTP)',
                        'Lîngö na code 2FA ayeke kpengba'
                      )}
                    </p>
                  </div>

                  <form onSubmit={handleStage1Submit} className="space-y-4">
                    <div>
                      <label htmlFor="login-username" className="block text-xs font-semibold text-sovereign-900 mb-1.5">
                        {tr(lang, 'Identifiant', 'Username', 'Iri tî Zo')}
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          id="login-username"
                          type="text"
                          autoComplete="username"
                          autoFocus
                          required
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          placeholder={tr(lang, 'Matricule ou identifiant agréé', 'Officer ID or licensed username', 'Iri tî mo wala matricule')}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-sovereign-50/70 focus:bg-white border border-sovereign-200 rounded-lg text-sovereign-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sovereign-700/25 focus:border-sovereign-700 transition-all"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="login-password" className="block text-xs font-semibold text-sovereign-900 mb-1.5">
                        {tr(lang, 'Mot de passe', 'Password', 'Mot de passe')}
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••••••"
                          className="w-full pl-10 pr-10 py-2.5 text-sm bg-sovereign-50/70 focus:bg-white border border-sovereign-200 rounded-lg text-sovereign-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sovereign-700/25 focus:border-sovereign-700 transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-sovereign-900 p-0.5"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-lg bg-sovereign-900 hover:bg-sovereign-800 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-md shadow-sovereign-950/20 transition-all disabled:opacity-60 mt-1"
                    >
                      <Lock className="w-4 h-4 text-gold-400" />
                      {loading
                        ? tr(lang, 'Vérification…', 'Verifying…', 'Na bâa…')
                        : tr(lang, 'Continuer vers 2FA', 'Continue to 2FA', 'Gue na 2FA')}
                    </button>
                  </form>
                </>
              )}

              {/* STAGE 2: REAL 6-DIGIT 2FA TOTP VERIFICATION */}
              {stage === 'MFA' && mfaChallenge && (
                <>
                  <div className="text-center space-y-1">
                    <div className="w-11 h-11 rounded-full bg-sovereign-100 text-sovereign-800 mx-auto flex items-center justify-center">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <h2 className="text-lg font-bold text-sovereign-950 tracking-tight">
                      {tr(lang, 'Vérification Second Facteur (2FA)', 'Two-Factor Verification (2FA)', 'Bâa Code 2FA')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr(
                        lang,
                        `Compte : ${mfaChallenge.user.fullName} · Entrez votre code TOTP à 6 chiffres`,
                        `Account: ${mfaChallenge.user.fullName} · Enter your 6-digit TOTP code`,
                        `Compte : ${mfaChallenge.user.fullName} · Zîa code 2FA omene`
                      )}
                    </p>
                  </div>

                  {/* Active Authenticator Code Helper for Onboarding */}
                  {mfaChallenge.totpDemoCode && (
                    <div className="rounded-lg bg-gold-100/80 border border-gold-500/40 px-3.5 py-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-sovereign-900">
                          {tr(lang, 'Jeton TOTP actif (30s)', 'Active TOTP Token (30s)', 'Code TOTP tî fadesô')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setMfaCode(mfaChallenge.totpDemoCode ?? '')}
                          className="font-mono text-sm font-bold tracking-widest text-sovereign-900 bg-white px-2.5 py-0.5 rounded border border-gold-500/50 hover:bg-sovereign-50"
                        >
                          {mfaChallenge.totpDemoCode}
                        </button>
                      </div>
                      <div className="text-[10.5px] text-slate-600">
                        {tr(
                          lang,
                          `Clé d’enrôlement : ${mfaChallenge.totpSecretMasked ?? ''} · Cliquez le code pour le saisir ou utilisez votre application d’authentification.`,
                          `Enrollment key: ${mfaChallenge.totpSecretMasked ?? ''} · Click code to autofill or enter from your authenticator app.`,
                          `Clé : ${mfaChallenge.totpSecretMasked ?? ''}`
                        )}
                      </div>
                    </div>
                  )}

                  <form onSubmit={handleStage2Submit} className="space-y-4">
                    <div>
                      <label htmlFor="mfa-code" className="block text-xs font-semibold text-sovereign-900 mb-1.5">
                        {tr(lang, 'Code de sécurité à 6 chiffres', '6-Digit Security Code', 'Code 2FA (6)')}
                      </label>
                      <input
                        id="mfa-code"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoFocus
                        required
                        value={mfaCode}
                        onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="000000"
                        className="w-full py-3 px-4 text-center font-mono text-xl font-bold tracking-[0.45em] bg-sovereign-50/70 focus:bg-white border border-sovereign-200 rounded-lg text-sovereign-950 focus:outline-none focus:ring-2 focus:ring-sovereign-700/25 focus:border-sovereign-700"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStage('CREDENTIALS');
                          setErrorMsg(null);
                        }}
                        className="px-3.5 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        {tr(lang, 'Retour', 'Back', 'Kîri')}
                      </button>
                      <button
                        type="submit"
                        disabled={loading || mfaCode.length !== 6}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-sovereign-900 hover:bg-sovereign-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-4 h-4 text-gold-400" />
                        {loading
                          ? tr(lang, 'Validation 2FA…', 'Validating 2FA…', 'Na bâa 2FA…')
                          : tr(lang, 'Valider le code 2FA', 'Verify 2FA Code', 'Yê code 2FA')}
                      </button>
                    </div>
                  </form>
                </>
              )}

              {/* STAGE 3: FORCED FIRST-LOGIN PASSWORD CHANGE */}
              {stage === 'FORCE_PWD' && (
                <>
                  <div className="text-center space-y-1">
                    <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 mx-auto flex items-center justify-center">
                      <KeyRound className="w-6 h-6" />
                    </div>
                    <h2 className="text-lg font-bold text-sovereign-950 tracking-tight">
                      {tr(lang, 'Changement de mot de passe requis', 'Password Rotation Required', 'Gbiâ Mot de passe')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tr(
                        lang,
                        'Première connexion avec mot de passe initial : définissez un mot de passe personnel fort (min. 8 caractères).',
                        'First sign-in with default onboarding password: set your personal strong password (min. 8 characters).',
                        'Kôzo lîngö : zîa fini mot de passe tî mo mveni (min. 8).'
                      )}
                    </p>
                  </div>

                  <form onSubmit={handleStage3Submit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                        {tr(lang, 'Nouveau mot de passe personnel', 'New Personal Password', 'Fini mot de passe')}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min. 8 caractères"
                        className="w-full px-3.5 py-2.5 text-sm bg-sovereign-50/70 focus:bg-white border border-sovereign-200 rounded-lg text-sovereign-950"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-sovereign-900 mb-1">
                        {tr(lang, 'Confirmer le nouveau mot de passe', 'Confirm New Password', 'Yê fini mot de passe')}
                      </label>
                      <input
                        type="password"
                        required
                        minLength={8}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="w-full px-3.5 py-2.5 text-sm bg-sovereign-50/70 focus:bg-white border border-sovereign-200 rounded-lg text-sovereign-950"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3 px-4 rounded-lg bg-sovereign-900 hover:bg-sovereign-800 text-white text-sm font-semibold flex items-center justify-center gap-2 disabled:opacity-60"
                    >
                      <KeyRound className="w-4 h-4 text-gold-400" />
                      {loading
                        ? tr(lang, 'Mise à jour…', 'Updating…', 'Na gbiâ…')
                        : tr(lang, 'Enregistrer & Accéder au Portail', 'Save & Enter Workspace', 'Bâta & Lî')}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>

          <div className="text-center space-y-1 text-[11px] text-emerald-100/75">
            <div>
              {tr(
                lang,
                'Ministère des Finances et du Budget · Bangui, République Centrafricaine',
                'Ministry of Finance & Budget · Bangui, Central African Republic',
                'Ministère tî Nginza · Bangui, Ködörösêse tî Bêafrika'
              )}
            </div>
            <div className="text-[10px] text-emerald-200/60">
              {tr(
                lang,
                'Portail gouvernemental officiel · Double facteur 2FA & accès nominatif contrôlé',
                'Official Government Portal · Enforced 2FA & Authorized Personal Access',
                'Kötä Yângâ-Da tî Ködörö · 2FA & Lîngö tî Zo Ôko Ôko'
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

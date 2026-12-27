import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Lock,
  User,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { tr } from '../i18n';
import { Language } from '../types';

/** Official-inspired Central African Sovereign Star & Shield Emblem */
const SovereignCrest: React.FC = () => (
  <svg
    viewBox="0 0 64 64"
    className="w-14 h-14 mx-auto drop-shadow-sm"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Outer Sovereign Shield */}
    <path
      d="M32 4L54 12.5V30.5C54 44.8 44.6 55.6 32 60C19.4 55.6 10 44.8 10 30.5V12.5L32 4Z"
      fill="#0B2545"
      stroke="#C89B3C"
      strokeWidth="2"
    />
    {/* Inner Gold Hairline */}
    <path
      d="M32 9L49 15.6V30.2C49 41.8 41.6 50.6 32 54.4C22.4 50.6 15 41.8 15 30.2V15.6L32 9Z"
      fill="#081C36"
      stroke="#C89B3C"
      strokeOpacity="0.45"
      strokeWidth="1"
    />
    {/* Central African Republic Five-Pointed Golden Star */}
    <path
      d="M32 18L34.95 26.25L43.7 26.5L36.75 31.8L39.25 40.2L32 35.25L24.75 40.2L27.25 31.8L20.3 26.5L29.05 26.25L32 18Z"
      fill="#C89B3C"
    />
    {/* Subtle Sovereign Horizontal Ribbon Bars at Base */}
    <rect x="22" y="44.5" width="20" height="2" rx="1" fill="#C89B3C" fillOpacity="0.6" />
  </svg>
);

export const LoginPortalScreen: React.FC = () => {
  const { lang, setLang, loginWithCredentials, setAuthView } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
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
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col relative overflow-hidden bg-gradient-to-b from-[#041020] via-[#0B2545] to-[#0E2F5A] text-white">
      {/* Precision 3px CAR Sovereign Top Ribbon */}
      <div className="h-[3px] w-full car-ribbon shrink-0 relative z-20" />

      {/* Subtle Architectural Meridian & Sovereign Backdrop */}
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

      {/* Soft Sovereign Radial Light Behind Card */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[680px] h-[520px] rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'radial-gradient(circle, #C89B3C 0%, rgba(56,189,248,0.18) 45%, transparent 72%)' }}
      />

      {/* Minimal Top Navigation Bar */}
      <header className="relative z-20 w-full">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setAuthView('landing')}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-gold-500" />
            <span>{tr(lang, 'Retour à l’accueil', 'Back to home', 'Kîri na kôzo ndo')}</span>
          </button>

          <div className="inline-flex rounded-full border border-white/15 bg-white/[0.06] p-0.5 text-[11px] font-medium backdrop-blur-sm">
            {(['fr', 'en', 'sg'] as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLang(code)}
                className={`px-3 py-1 rounded-full transition-all ${
                  lang === code
                    ? 'bg-white text-sovereign-950 font-bold shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {code === 'sg' ? 'Sängö' : code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Monumental Centered Sovereign Sign-In Sanctuary */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-6">
        <div className="w-full max-w-[430px] space-y-6">
          {/* Institutional Header Above Card */}
          <div className="text-center space-y-2.5">
            <SovereignCrest />
            <div className="space-y-1">
              <div className="text-xs font-medium tracking-wide text-gold-400">
                {tr(
                  lang,
                  'République Centrafricaine',
                  'Central African Republic',
                  'Ködörösêse tî Bêafrika'
                )}
              </div>
              <h1 className="font-condensed text-2xl sm:text-[26px] font-bold tracking-wide text-white">
                eDouanes <span className="text-gold-500">RCA</span>
              </h1>
              <p className="text-xs text-slate-300">
                {tr(
                  lang,
                  'Direction Générale des Douanes et Droits Indirects',
                  'General Directorate of Customs & Indirect Taxes',
                  'Kötä Da tî Duâne tî Bêafrika'
                )}
              </p>
            </div>
          </div>

          {/* Crisp Sovereign Authentication Card */}
          <div className="bg-white text-[#102030] rounded-2xl shadow-2xl shadow-black/40 border border-white/20 overflow-hidden">
            {/* Subtle Gold Institutional Accent Bar */}
            <div className="h-[3px] w-full bg-gradient-to-r from-sovereign-900 via-gold-500 to-sovereign-900" />

            <div className="p-7 sm:p-8 space-y-5">
              <div className="text-center space-y-1">
                <h2 className="text-lg font-bold text-sovereign-950 tracking-tight">
                  {tr(lang, 'Connexion officielle', 'Official Sign In', 'Lîngö na Sîstême')}
                </h2>
                <p className="text-xs text-slate-500">
                  {tr(
                    lang,
                    'Accédez à votre espace professionnel sécurisé',
                    'Access your secure official workspace',
                    'Lî na ndo tî kua tî mo'
                  )}
                </p>
              </div>

              {errorMsg && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-semibold text-sovereign-900 mb-1.5"
                  >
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
                      placeholder={tr(
                        lang,
                        'Matricule ou identifiant agréé',
                        'Officer ID or licensed username',
                        'Iri tî mo wala matricule'
                      )}
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CFD9E3] rounded-lg text-sovereign-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sovereign-800/20 focus:border-sovereign-800 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-sovereign-900 mb-1.5"
                  >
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
                      className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F8FAFC] focus:bg-white border border-[#CFD9E3] rounded-lg text-sovereign-950 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sovereign-800/20 focus:border-sovereign-800 transition-all"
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
                    ? tr(lang, 'Connexion en cours…', 'Signing in…', 'Na lîngö…')
                    : tr(lang, 'Se connecter', 'Sign In', 'Lî na Sîstême')}
                </button>
              </form>
            </div>
          </div>

          {/* Quiet Sovereign Attribution Footer */}
          <div className="text-center space-y-1 text-[11px] text-slate-400">
            <div>
              {tr(
                lang,
                'Ministère des Finances et du Budget · Bangui, République Centrafricaine',
                'Ministry of Finance & Budget · Bangui, Central African Republic',
                'Ministère tî Nginza · Bangui, Ködörösêse tî Bêafrika'
              )}
            </div>
            <div className="text-[10px] text-slate-500">
              {tr(
                lang,
                'Portail gouvernemental officiel · Accès nominatif contrôlé',
                'Official Government Portal · Authorized Personal Access Only',
                'Kötä Yângâ-Da tî Ködörö · Lîngö tî Zo Ôko Ôko'
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

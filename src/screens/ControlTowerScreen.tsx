import React from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  Compass,
  Landmark,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatXaf } from '../utils/taxEngine';

export const ControlTowerScreen: React.FC = () => {
  const { assessments, declarations, exemptions, auditLogs } = useApp();

  const settledToday = assessments
    .filter((a) => a.status === 'SETTLED')
    .reduce((s, a) => s + a.amountDueXaf, 0);
  const dailyRevenueBase = 482500000 + settledToday;
  const totalExemptForegone = declarations.reduce((s, d) => s + d.exemptedXaf, 0) + 128400000;

  const corridorNodes = [
    { city: 'Port de Douala (CMDOU)', trucks: 142, dwell: '38h', status: 'Modéré', pct: 20 },
    { city: 'Garoua-Boulaï (Sortie CM)', trucks: 68, dwell: '14h', status: 'Formation Convoi', pct: 48 },
    { city: 'Beloko (Entrée CFBEL)', trucks: 34, dwell: '4,2h', status: 'Fluide (Edge OK)', pct: 72 },
    { city: 'Bouar / Corridor Sécurisé', trucks: 29, dwell: 'En route', status: 'Escorte Active', pct: 86 },
    { city: 'Bangui PK26 (Port Sec)', trucks: 51, dwell: '6,5h', status: 'Mainlevée Rapide', pct: 100 },
  ];

  const laneStats = [
    { label: 'Circuit Vert (Auto-Libéré)', pct: 62, color: 'bg-emerald-600' },
    { label: 'Circuit Jaune (Documentaire)', pct: 21, color: 'bg-amber-500' },
    { label: 'Circuit Rouge (Visite Physique)', pct: 14, color: 'bg-rose-600' },
    { label: 'Circuit Bleu (Audit PCA)', pct: 3, color: 'bg-blue-600' },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Tour de Contrôle Nationale &amp; Observatoire des Corridors (DGDDI · MFB)
          </h1>
          <p className="text-xs text-slate-500">
            Recettes Trésor en temps réel · Temps de passage Douala–Beloko–Bangui · Statistiques UN IMTS · Intégrité Merkle
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          <ShieldCheck className="w-4 h-4" /> Chaîne d’audit SHA-256 intègre ({auditLogs.length} événements)
        </span>
      </div>

      {/* Executive KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-sovereign-900 text-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between text-slate-300">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold">
              Recettes Douanières (Jour)
            </span>
            <Landmark className="w-4 h-4 text-gold-500" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold tabular-nums">{formatXaf(dailyRevenueBase)}</div>
          <div className="mt-1 text-[11px] text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +14,2% vs. objectif Loi de Finances
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Délai Moyen Passage Beloko
            </span>
            <Clock className="w-4 h-4 text-sovereign-800" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900">4,2 h</div>
          <div className="mt-1 text-[11px] text-emerald-700 font-medium">
            Contre 31h avant BESC + Edge QR (-86%)
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Taux de Détection Risque (Rouge)
            </span>
            <Activity className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sovereign-900">38,4 %</div>
          <div className="mt-1 text-[11px] text-slate-500">
            Visites aboutissant à un Redressement positif
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-native">
          <div className="flex items-center justify-between">
            <span className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Exonérations Accordées (Mois)
            </span>
            <BarChart3 className="w-4 h-4 text-sovereign-700" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-sovereign-900 tabular-nums">
            {formatXaf(totalExemptForegone)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {exemptions.length} décrets actifs · 100% tracés MFB
          </div>
        </div>
      </div>

      {/* Corridor Visual Telemetry + Selectivity Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Douala - Beloko - Bangui Corridor Pipeline */}
        <div className="lg:col-span-7 bg-white rounded-lg shadow-native p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-sovereign-800" />
              <h2 className="text-sm font-bold text-sovereign-900">
                Suivi Corridor Stratégique : Douala (CM) → Beloko → Bangui (1 450 km)
              </h2>
            </div>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-sovereign-50 text-sovereign-800 border border-sovereign-100">
              GPS · E-Seal / CAMCIS
            </span>
          </div>

          <div className="space-y-3">
            {corridorNodes.map((n, i) => (
              <div key={n.city} className="flex items-center gap-3.5 p-3 rounded-md border border-slate-200 bg-slate-50/50">
                <div className="w-7 h-7 rounded-full bg-sovereign-900 text-gold-500 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-sovereign-900">{n.city}</span>
                    <span className="font-mono text-[11px] font-semibold text-sovereign-800">
                      {n.trucks} camions · Délai: {n.dwell}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-sovereign-800 rounded-full" style={{ width: `${n.pct}%` }} />
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700 shrink-0">
                  {n.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Selectivity & Gateway Revenue */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-lg shadow-native p-5 space-y-3.5">
            <h2 className="text-sm font-bold text-sovereign-900">Répartition des Circuits de Sélectivité</h2>
            <div className="space-y-3 text-xs">
              {laneStats.map((ls) => (
                <div key={ls.label}>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-slate-700">{ls.label}</span>
                    <span className="font-mono font-bold text-sovereign-900">{ls.pct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${ls.color}`} style={{ width: `${ls.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-native p-5 space-y-3">
            <h2 className="text-sm font-bold text-sovereign-900">Recettes par Bureau de Douane (Mois)</h2>
            <div className="space-y-2 text-xs">
              {[
                { office: 'CFBEL · Beloko (Corridor Cameroun)', val: '6 840 000 000 XAF', share: '64%' },
                { office: 'CFPK26 · Bangui Port Sec', val: '1 920 000 000 XAF', share: '18%' },
                { office: 'CFBG · Aéroport Bangui M’Poko', val: '1 180 000 000 XAF', share: '11%' },
                { office: 'CFBGF · Port Fluvial & Gamboula', val: '745 000 000 XAF', share: '7%' },
              ].map((row) => (
                <div key={row.office} className="flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                  <span className="text-slate-700 font-medium">{row.office}</span>
                  <span className="font-mono font-bold text-sovereign-900">
                    {row.val} <span className="text-[10px] text-slate-400">({row.share})</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="pt-2 flex items-center gap-1.5 text-[11px] text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> Export UN IMTS &amp; BEAC Balance des Paiements prêt
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

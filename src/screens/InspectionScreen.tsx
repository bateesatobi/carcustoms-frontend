import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Lock,
  ShieldAlert,
  Shuffle,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { formatNumber, formatXaf } from '../utils/taxEngine';
import { DriftWarningPill, LaneBadge } from '../components/Badges';

export const InspectionScreen: React.FC = () => {
  const { declarations, submitInspection } = useApp();
  const queue = declarations.filter((d) => d.status === 'UNDER_INSPECTION');
  const assigned = queue[0];

  const [outcome, setOutcome] = useState<'CONFORM' | 'DISCREPANCY'>('DISCREPANCY');
  const [revisedCif, setRevisedCif] = useState<number>(assigned?.originBescCifXaf ?? 34500000);
  const [penaltyXaf, setPenaltyXaf] = useState<number>(650000);
  const [photosCaptured, setPhotosCaptured] = useState<number>(2);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Poste d’Inspection DGDDI · Affectation Aveugle Anti-Collusion
          </h1>
          <p className="text-xs text-slate-500">
            Aucun inspecteur ne peut choisir un dossier dans la file · Photos MDM signées GPS + SHA-256 obligatoires
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sovereign-900 text-white text-xs font-medium">
          <Shuffle className="w-3.5 h-3.5 text-gold-500" />
          File Publique Masquée · {queue.length} tâche(s) assignée(s)
        </span>
      </div>

      {!assigned ? (
        <div className="bg-white rounded-lg shadow-native p-10 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
          <div className="text-sm font-bold text-sovereign-900">Aucune visite physique en attente</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Toutes les déclarations Circuit Rouge / Jaune de votre vacation ont été traitées. Créez une DAU avec sous-évaluation BESC ou réglez un NUP à risque pour tester l’affectation aveugle.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-native overflow-hidden">
          {/* Blind Dispatch SLA Ribbon */}
          <div className="px-5 py-3 bg-[#FCE8E6] border-b border-[#F5B7B1] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-[#B31412]" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#7F1D1D]">{assigned.dauRef}</span>
                  <LaneBadge lane={assigned.lane} />
                  {assigned.valuationDriftFlag && assigned.valuationDriftPct !== undefined && (
                    <DriftWarningPill pct={assigned.valuationDriftPct} />
                  )}
                </div>
                <div className="text-[11px] text-[#7F1D1D]">
                  {assigned.assignedOfficer ?? 'Affectation aléatoire active'} · Exclusion conflits d’intérêts vérifiée
                </div>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded bg-white border border-rose-300 font-mono text-xs font-bold text-rose-800">
              <Clock className="w-3.5 h-3.5" />
              SLA Restant: {Math.floor((assigned.slaRemainingMin ?? 210) / 60)}h {(assigned.slaRemainingMin ?? 210) % 60}m
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left: Side-by-Side BESC Origin vs Declared DAU */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-condensed text-xs uppercase tracking-wider font-bold text-sovereign-900">
                Comparaison Automatique : BESC Origine vs. DAU Déclarée
              </h2>

              <div className="border border-[#D8E0E8] rounded-lg overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase text-slate-600">
                    <tr>
                      <th className="py-2 px-3">Champ Critique</th>
                      <th className="py-2 px-3">BESC Origine (Verrouillé)</th>
                      <th className="py-2 px-3">DAU Déclarée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    <tr className={assigned.valuationDriftFlag ? 'bg-rose-50/70' : ''}>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-700">Valeur CAF (XAF)</td>
                      <td className="py-2.5 px-3 font-bold text-sovereign-900">
                        {formatXaf(assigned.originBescCifXaf ?? assigned.cifXaf)}
                      </td>
                      <td className="py-2.5 px-3 font-bold text-rose-700">
                        {formatXaf(assigned.cifXaf)} {assigned.valuationDriftFlag && '⚠'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-700">Poids Brut</td>
                      <td className="py-2.5 px-3">{formatNumber(assigned.grossWeightKg)} kg</td>
                      <td className="py-2.5 px-3">{formatNumber(assigned.grossWeightKg)} kg</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-700">Colisage / SH</td>
                      <td className="py-2.5 px-3">{assigned.packages} col. · {assigned.hsCode}</td>
                      <td className="py-2.5 px-3">{assigned.packages} col. · {assigned.hsCode}</td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-700">Importateur / Plaque</td>
                      <td className="py-2.5 px-3 font-sans">{assigned.importerName}</td>
                      <td className="py-2.5 px-3">{assigned.truckPlate}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* MDM Signed Photo Evidence */}
              <div className="rounded-lg border border-[#CFD9E3] bg-slate-50 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-900 flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-sovereign-800" />
                    Preuves Photographiques MDM (Galerie Locale Désactivée)
                  </div>
                  <button
                    type="button"
                    onClick={() => setPhotosCaptured((c) => c + 1)}
                    className="px-2.5 py-1 rounded bg-sovereign-800 text-white text-[11px] font-medium hover:bg-sovereign-900"
                  >
                    + Capturer Scellé / Pesée
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: photosCaptured }).map((_, idx) => (
                    <div
                      key={idx}
                      className="rounded bg-white border border-slate-200 p-2 text-[10px] space-y-0.5"
                    >
                      <div className="font-semibold text-sovereign-900">
                        📷 Capture #{idx + 1} · {idx === 0 ? 'Scellé Camion' : idx === 1 ? 'Ticket Pont-Bascule' : 'Intérieur Cargaison'}
                      </div>
                      <div className="font-mono text-emerald-700">SHA-256: 9f4e...{idx + 8}1a · ✓ Signé</div>
                      <div className="font-mono text-slate-500">GPS: 5.9321° N, 14.6188° E (Beloko)</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Inspection Decision & Redressement Form */}
            <div className="lg:col-span-6 space-y-4">
              <h2 className="font-condensed text-xs uppercase tracking-wider font-bold text-sovereign-900">
                Rapport de Visite &amp; Décision (Signature FIDO2)
              </h2>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <button
                  type="button"
                  onClick={() => setOutcome('CONFORM')}
                  className={`p-3 rounded-md border text-left transition-all ${
                    outcome === 'CONFORM'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold ring-1 ring-emerald-500'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 mb-1 text-emerald-600" />
                  <div>Conforme — Mainlevée</div>
                  <div className="text-[10px] font-normal text-slate-500">Émet le Bon à Enlever QR</div>
                </button>

                <button
                  type="button"
                  onClick={() => setOutcome('DISCREPANCY')}
                  className={`p-3 rounded-md border text-left transition-all ${
                    outcome === 'DISCREPANCY'
                      ? 'border-orange-600 bg-orange-50 text-orange-950 font-semibold ring-1 ring-orange-500'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 mb-1 text-orange-600" />
                  <div>Écart — Redressement</div>
                  <div className="text-[10px] font-normal text-slate-500">Génère un Delta NUP obligatoire</div>
                </button>
              </div>

              {outcome === 'DISCREPANCY' && (
                <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                        Valeur CAF Retenue (XAF · OMC)
                      </label>
                      <input
                        type="number"
                        value={revisedCif}
                        onChange={(e) => setRevisedCif(Number(e.target.value))}
                        className="mt-1 w-full font-mono font-semibold border border-orange-300 rounded px-2.5 py-1.5 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">
                        Amende Contentieuse (XAF)
                      </label>
                      <input
                        type="number"
                        value={penaltyXaf}
                        onChange={(e) => setPenaltyXaf(Number(e.target.value))}
                        className="mt-1 w-full font-mono font-semibold border border-orange-300 rounded px-2.5 py-1.5 bg-white"
                      />
                    </div>
                  </div>
                  <div className="text-[11px] text-orange-900">
                    Le passage en état <span className="font-mono font-bold">SUPPLEMENTARY_ASSESSED</span> bloquera le Bon à Enlever jusqu’à l’encaissement du Delta NUP au Trésor.
                  </div>
                </div>
              )}

              <button
                onClick={() => submitInspection(assigned.id, outcome, revisedCif, penaltyXaf)}
                className={`w-full py-2.5 px-4 rounded-md text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-sm ${
                  outcome === 'CONFORM'
                    ? 'bg-emerald-700 hover:bg-emerald-800'
                    : 'bg-orange-700 hover:bg-orange-800'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                {outcome === 'CONFORM'
                  ? 'Signer FIDO2 & Libérer Bon à Enlever'
                  : 'Signer FIDO2 & Émettre Redressement (Delta NUP)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

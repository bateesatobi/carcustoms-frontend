import React, { useState } from 'react';
import { CheckCircle2, FileSearch, Globe2, Plus, Power, Receipt, RefreshCw, Search, ShieldAlert, Sliders } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { goApi } from '../api/goClient';
import { SelectivityLane } from '../types';
import { LaneBadge } from '../components/Badges';
import { formatXaf } from '../utils/taxEngine';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const RiskPcaScreen: React.FC = () => {
  const { riskRules, toggleRiskRule, addRiskRule, pcaCases, issuePcaRecoveryNup, pushToast } = useApp();
  const [driftTolerancePct, setDriftTolerancePct] = useState(2);
  const [newCode, setNewCode] = useState('RULE-CORRIDOR-05');
  const [newName, setNewName] = useState('Contrôle Importateurs Nouveaux (< 3 DAU)');
  const [newCriteria, setNewCriteria] = useState('trader_dau_count < 3 AND cif_xaf > 10M');
  const [newWeight, setNewWeight] = useState(65);
  const [newLane, setNewLane] = useState<SelectivityLane>('YELLOW');

  const rulesTable = useTableState(riskRules, {
    initialPageSize: 5,
    searchFn: (r, q) =>
      r.ruleCode.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q) ||
      r.criteria.toLowerCase().includes(q),
    filterFn: (r, f) => {
      if (f === 'ACTIVE') return r.isActive;
      if (f === 'INACTIVE') return !r.isActive;
      return r.forcedLane === f;
    },
  });

  const pcaTable = useTableState(pcaCases, {
    initialPageSize: 5,
    searchFn: (c, q) =>
      c.caseRef.toLowerCase().includes(q) ||
      c.importerName.toLowerCase().includes(q) ||
      c.importerNiu.toLowerCase().includes(q) ||
      c.findingSummary.toLowerCase().includes(q),
    filterFn: (c, f) => c.status === f,
  });

  // Live UN Security Council Sanctions Screener (OpenSanctions Live)
  const [sancQuery, setSancQuery] = useState('KOREA UNITED DEVELOPMENT BANK');
  const [sancLoading, setSancLoading] = useState(false);
  const [sancResult, setSancResult] = useState<{
    query: string;
    matched: boolean;
    riskAction: string;
    matchCount: number;
    matches: { id: string; schema: string; name: string; countries?: string; programIds?: string; sanctions?: string; dataset: string }[];
    totalLoaded: number;
    carProgramCount: number;
    source: string;
    live: boolean;
  } | null>(null);

  const handleScreenSanctions = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!sancQuery.trim()) return;
    setSancLoading(true);
    const res = await goApi.screenSanctions(sancQuery);
    setSancLoading(false);
    if (res.ok && res.data) {
      setSancResult(res.data);
      if (res.data.matched) {
        pushToast('error', `⛔ ALERTE SANCTIONS ONU (${res.data.matchCount} correspondance(s))`, 'Circuit ROUGE & gel douanier requis (UNSCR 2127 / CSNU).');
      } else {
        pushToast('success', 'Aucune correspondance Sanctions ONU', `Vérifié sur ${res.data.totalLoaded} entités CSNU.`);
      }
    }
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    addRiskRule({
      ruleCode: newCode,
      name: newName,
      criteria: newCriteria,
      weight: newWeight,
      forcedLane: newLane,
      isActive: true,
    });
    setNewCode(`RULE-CUSTOM-0${riskRules.length + 2}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-sovereign-900">
          Moteur de Risque &amp; Sélectivité Dynamique · Audit Post-Dédouanement (PCA)
        </h1>
        <p className="text-xs text-slate-500">
          Configuration des règles pondérées sans redéploiement · Seuil d’écart BESC · Recouvrement a posteriori (Circuit Bleu)
        </p>
      </div>

      {/* Live External API: UN Security Council Consolidated Sanctions Screening */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden border border-sovereign-100">
        <div className="px-5 py-3 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe2 className="w-4 h-4 text-gold-500" />
            <span className="text-xs font-bold">
              Filtrage Live Sanctions Conseil de Sécurité ONU (incl. Résolution 2127 RCA)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              API EXTERNE LIVE · OpenSanctions UN-SC
            </span>
            <button
              onClick={async () => {
                setSancLoading(true);
                const r = await goApi.refreshSanctions();
                setSancLoading(false);
                if (r.ok && r.data) {
                  pushToast('success', 'Liste Sanctions ONU synchronisée', `${r.data.totalLoaded} entités CSNU (${r.data.carProgramCount} RCA / UNSCR 2127).`);
                }
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] font-semibold"
            >
              <RefreshCw className="w-3 h-3" /> Sync ONU
            </button>
          </div>
        </div>
        <div className="p-4 space-y-3 text-xs">
          <form onSubmit={handleScreenSanctions} className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[160px] w-full sm:w-auto">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2" />
              <input
                value={sancQuery}
                onChange={(e) => setSancQuery(e.target.value)}
                placeholder="Nom importateur, expéditeur, bénéficiaire ou programme (ex: UN-SC2127, BOZIZE, Bangui Industrie)…"
                className="w-full pl-9 pr-3 py-1.5 border border-[#CFD9E3] rounded-md font-medium"
              />
            </div>
            <button
              type="submit"
              disabled={sancLoading}
              className="px-4 py-1.5 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold disabled:opacity-60"
            >
              {sancLoading ? 'Vérification…' : 'Filtrer Sanctions ONU'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSancQuery('UN-SC2127');
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50 font-mono text-[11px]"
            >
              Tester UN-SC2127 (RCA)
            </button>
          </form>

          {sancResult && (
            <div
              className={`rounded-md p-3 border ${
                sancResult.matched
                  ? 'bg-red-50 border-red-300 text-red-950'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  {sancResult.matched ? <ShieldAlert className="w-4 h-4 text-red-700" /> : <CheckCircle2 className="w-4 h-4 text-emerald-700" />}
                  {sancResult.matched
                    ? `ALERTE SANCTIONS : ${sancResult.matchCount} correspondance(s) — ${sancResult.riskAction}`
                    : `CONFORME (CLEAR) — Aucune correspondance trouvée pour « ${sancResult.query} »`}
                </span>
                <span className="font-mono text-[10px]">
                  Base : {sancResult.totalLoaded} entités CSNU ({sancResult.carProgramCount} liées RCA) · {sancResult.live ? 'LIVE' : 'OFFLINE CACHE'}
                </span>
              </div>
              {sancResult.matches.length > 0 && (
                <div className="mt-2 space-y-1.5 max-h-44 overflow-y-auto">
                  {sancResult.matches.slice(0, 6).map((m) => (
                    <div key={m.id} className="bg-white/80 rounded px-2.5 py-1.5 border border-red-200 flex flex-wrap justify-between gap-2 text-[11px]">
                      <div>
                        <span className="font-bold text-red-900">{m.name}</span>{' '}
                        <span className="font-mono text-[10px] text-slate-500">({m.schema} · {m.countries || 'INT'})</span>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-red-800">{m.programIds || m.sanctions}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Dynamic Risk Selectivity Rules Engine */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F6F8FA] border-b border-[#D8E0E8] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-sovereign-800" />
              <h2 className="text-sm font-bold text-sovereign-900">
                Règles de Sélectivité Actives (Zéro Redéploiement)
              </h2>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-600">Tolérance Poids BESC :</span>
              <span className="font-mono font-bold text-sovereign-900">±{driftTolerancePct}%</span>
              <input
                type="range"
                min={0}
                max={5}
                value={driftTolerancePct}
                onChange={(e) => setDriftTolerancePct(Number(e.target.value))}
                className="w-20 accent-sovereign-800"
              />
            </div>
          </div>

          <TableToolbar
            search={rulesTable.search}
            onSearchChange={rulesTable.setSearch}
            placeholder="Rechercher code règle, libellé, prédicat…"
            filter={rulesTable.filter}
            onFilterChange={rulesTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Toutes les règles' },
              { value: 'ACTIVE', label: 'Actives' },
              { value: 'INACTIVE', label: 'Désactivées' },
              { value: 'RED', label: 'Circuit Rouge' },
              { value: 'YELLOW', label: 'Circuit Jaune' },
              { value: 'BLUE', label: 'Circuit Bleu' },
            ]}
            totalCount={rulesTable.totalItems}
          />

          <div className="divide-y divide-slate-100 text-xs">
            {rulesTable.pageItems.length === 0 ? (
              <div className="py-8 text-center text-slate-400">Aucune règle trouvée.</div>
            ) : (
              rulesTable.pageItems.map((r) => (
                <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 hover:bg-sovereign-50/40">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold text-sovereign-900">{r.ruleCode}</span>
                      <LaneBadge lane={r.forcedLane} />
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        Poids {r.weight} · {r.hitCount30d} déclenchements / 30j
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          r.isActive ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {r.isActive ? 'Active' : 'Désactivée'}
                      </span>
                    </div>
                    <div className="font-semibold text-[#102030]">{r.name}</div>
                    <div className="font-mono text-[10px] text-slate-500 bg-slate-50 inline-block px-2 py-0.5 rounded border border-slate-200">
                      {r.criteria}
                    </div>
                  </div>
                  <RowActionsMenu
                    items={[
                      {
                        label: r.isActive ? 'Désactiver la règle' : 'Activer la règle',
                        icon: <Power className="w-3.5 h-3.5" />,
                        danger: r.isActive,
                        onClick: () => toggleRiskRule(r.id),
                      },
                    ]}
                  />
                </div>
              ))
            )}
          </div>

          <TablePagination
            page={rulesTable.page}
            totalPages={rulesTable.totalPages}
            pageSize={rulesTable.pageSize}
            totalItems={rulesTable.totalItems}
            onPageChange={rulesTable.setPage}
            onPageSizeChange={rulesTable.setPageSize}
          />
        </div>

        {/* Author New Rule Card */}
        <form onSubmit={handleAddRule} className="xl:col-span-4 bg-white rounded-lg shadow-native p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-bold text-sovereign-900 border-b border-slate-100 pb-2">
            <Plus className="w-4 h-4 text-sovereign-800" />
            Publier une Règle de Risque à Chaud
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-500">Code Règle</label>
            <input value={newCode} onChange={(e) => setNewCode(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-500">Libellé</label>
            <input value={newName} onChange={(e) => setNewName(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
          </div>
          <div>
            <label className="block font-condensed uppercase text-[10px] font-bold text-slate-500">Prédicat Logique</label>
            <input value={newCriteria} onChange={(e) => setNewCriteria(e.target.value)} className="mt-1 w-full font-mono text-[11px] border border-slate-300 rounded px-2.5 py-1.5" required />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-500">Poids (0-100)</label>
              <input type="number" value={newWeight} onChange={(e) => setNewWeight(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" />
            </div>
            <div>
              <label className="block font-condensed uppercase text-[10px] font-bold text-slate-500">Circuit Cible</label>
              <select value={newLane} onChange={(e) => setNewLane(e.target.value as SelectivityLane)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white">
                <option value="RED">Circuit Rouge</option>
                <option value="YELLOW">Circuit Jaune</option>
                <option value="BLUE">Circuit Bleu (PCA)</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full py-2 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold">
            Déployer la Règle Immédiatement
          </button>
        </form>
      </div>

      {/* Section 2: Post-Clearance Audit (PCA) Workbench */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <div className="px-5 py-3.5 bg-sovereign-50 border-b border-[#D8E0E8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-sovereign-800" />
            <h2 className="text-sm font-bold text-sovereign-900">
              Dossiers d’Audit Post-Dédouanement (PCA · Fenêtre 5 Ans · Recouvrement NUP)
            </h2>
          </div>
          <span className="font-mono text-[11px] text-sovereign-800 font-semibold">
            Détection anomalies prix/poids &amp; glissements SH
          </span>
        </div>

        <TableToolbar
          search={pcaTable.search}
          onSearchChange={pcaTable.setSearch}
          placeholder="Rechercher dossier PCA, importateur, NIU, constat d’audit…"
          filter={pcaTable.filter}
          onFilterChange={pcaTable.setFilter}
          filterOptions={[
            { value: 'ALL', label: 'Tous les dossiers' },
            { value: 'OPEN', label: 'Ouverts' },
            { value: 'NUP_ISSUED', label: 'NUP Émis' },
          ]}
          totalCount={pcaTable.totalItems}
        />

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 font-condensed text-[11px] uppercase tracking-wider text-slate-500">
                <th className="py-2.5 px-4">Réf. Dossier PCA</th>
                <th className="py-2.5 px-4">Importateur / NIU</th>
                <th className="py-2.5 px-4">Constat d’Audit</th>
                <th className="py-2.5 px-4 text-right">Redressement Estimé</th>
                <th className="py-2.5 px-4">Statut</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pcaTable.pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Aucun dossier PCA trouvé.
                  </td>
                </tr>
              ) : (
                pcaTable.pageItems.map((c) => (
                  <tr key={c.id} className="hover:bg-sovereign-50/40">
                    <td className="py-3 px-4">
                      <div className="font-mono font-bold text-sovereign-900">{c.caseRef}</div>
                      <div className="text-[10px] text-slate-500">{c.dausAudited} DAU auditées · {c.openedAt}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#102030]">{c.importerName}</div>
                      <div className="font-mono text-[10px] text-slate-500">{c.importerNiu}</div>
                    </td>
                    <td className="py-3 px-4 max-w-md text-slate-700">{c.findingSummary}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-rose-800">
                      {formatXaf(c.assessedRecoveryXaf)}
                    </td>
                    <td className="py-3 px-4">
                      {c.status === 'OPEN' ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-semibold text-[10px]">
                          Ouvert
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-sovereign-800">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> {c.recoveryNup}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {c.status === 'OPEN' ? (
                        <RowActionsMenu
                          items={[
                            {
                              label: 'Émettre NUP Recouvrement',
                              icon: <Receipt className="w-3.5 h-3.5" />,
                              onClick: () => issuePcaRecoveryNup(c.id),
                            },
                          ]}
                        />
                      ) : (
                        <span className="font-mono text-[10px] text-slate-400">NUP Émis</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={pcaTable.page}
          totalPages={pcaTable.totalPages}
          pageSize={pcaTable.pageSize}
          totalItems={pcaTable.totalItems}
          onPageChange={pcaTable.setPage}
          onPageSizeChange={pcaTable.setPageSize}
        />
      </div>
    </div>
  );
};

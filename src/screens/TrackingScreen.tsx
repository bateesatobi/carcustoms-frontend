import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Lock,
  MapPin,
  Navigation,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { ConsignmentTrack } from '../types';
import { formatXaf } from '../utils/taxEngine';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';

const MAP_NODES: Record<
  ConsignmentTrack['currentNodeId'],
  { x: number; y: number; label: string; sub: string }
> = {
  CMDOU: { x: 64, y: 158, label: 'Douala', sub: 'CMDOU' },
  CMGBL: { x: 245, y: 92, label: 'Garoua-Boulaï', sub: 'CMGBL' },
  CFBEL: { x: 335, y: 92, label: 'Beloko', sub: 'CFBEL' },
  CFBOU: { x: 452, y: 102, label: 'Bouar', sub: 'CFBOU' },
  CFPK26: { x: 608, y: 158, label: 'Bangui PK26', sub: 'CFPK26' },
  CFBG: { x: 650, y: 120, label: 'M’Poko Air', sub: 'CFBG' },
  CFGAM: { x: 335, y: 190, label: 'Gamboula', sub: 'CFGAM' },
  CGPNR: { x: 112, y: 248, label: 'Pointe-Noire', sub: 'CGPNR' },
  CFBGF: { x: 616, y: 214, label: 'Port Fluvial', sub: 'CFBGF' },
};

export const TrackingScreen: React.FC = () => {
  const { tracking, logConsignmentMilestone, toggleESealTamper, acquitTransitTrack } = useApp();
  const [selectedId, setSelectedId] = useState<string>(tracking[0]?.id ?? '');
  const [milestoneText, setMilestoneText] = useState('Passage Poste Contrôle & Scellé Intact');

  const trackTable = useTableState(tracking, {
    initialPageSize: 5,
    searchFn: (t, q) =>
      t.trackingCode.toLowerCase().includes(q) ||
      t.bescNumber.toLowerCase().includes(q) ||
      t.containerOrPlate.toLowerCase().includes(q) ||
      t.importerName.toLowerCase().includes(q) ||
      t.eSealId.toLowerCase().includes(q),
    filterFn: (t, f) => {
      if (f === 'ALERT') return t.eSealStatus === 'TAMPER_ALERT' || t.slaStatus === 'OVERDUE_ALERT';
      if (f === 'SEALED') return t.eSealStatus !== 'TAMPER_ALERT' && t.eSealStatus !== 'DISARMED_EXIT';
      if (f === 'CLOSED') return t.eSealStatus === 'DISARMED_EXIT';
      return t.regime === f;
    },
  });

  const active = tracking.find((t) => t.id === selectedId) ?? trackTable.pageItems[0] ?? tracking[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Suivi Temps Réel des Cargaisons, Convois &amp; Scellés Électroniques (ECTS / GPS)
          </h1>
          <p className="text-xs text-slate-500">
            Traçabilité bout-en-bout Douala–Beloko–Bangui · Oubangui (Pointe-Noire–Port Fluvial) · Export Gamboula · Géofencing &amp; Apurement Transit T1
          </p>
        </div>
      </div>

      {/* Live Interactive SVG Corridor Map of CAR & Transit Lifelines */}
      <div className="bg-sovereign-950 rounded-xl shadow-panel border border-sovereign-800 overflow-hidden">
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Radio className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>CARTOGRAPHIE CORRIDORS CEMAC → RÉPUBLIQUE CENTRAFRICAINE (GPS LIVE)</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Scellé Intact
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Alerte E-Seal / Hors-Délai
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-gold-500" /> Cargaison Sélectionnée
            </span>
          </div>
        </div>

        <div className="p-4 overflow-x-auto">
          <svg viewBox="0 0 720 278" className="w-full max-h-[380px] mx-auto h-auto select-none">
            {/* Subtle Coordinate Grid */}
            <defs>
              <pattern id="corridorGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="720" height="278" fill="url(#corridorGrid)" rx="8" />

            {/* Border Line Cameroon / CAR */}
            <line x1="292" y1="20" x2="292" y2="262" stroke="rgba(200,155,60,0.35)" strokeDasharray="5 5" strokeWidth="1.5" />
            <text x="150" y="34" fill="rgba(148,163,184,0.65)" fontSize="10" fontFamily="Roboto Condensed" fontWeight="700">
              TRANSIT CAMEROUN / CONGO (AMONT)
            </text>
            <text x="395" y="34" fill="rgba(200,155,60,0.85)" fontSize="10" fontFamily="Roboto Condensed" fontWeight="700">
              TERRITOIRE DOUANIER RÉPUBLIQUE CENTRAFRICAINE (RCA)
            </text>

            {/* Primary Lifeline: Douala -> Garoua-Boulai -> Beloko -> Bouar -> Bangui PK26 */}
            <polyline
              points="64,158 165,120 245,92 335,92 452,102 608,158"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.8"
            />

            {/* Western Timber Route: Gamboula -> Douala */}
            <polyline
              points="335,190 210,174 64,158"
              fill="none"
              stroke="#A3E635"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              opacity="0.7"
            />

            {/* River Route: Pointe-Noire -> Brazzaville -> Bangui Port Fluvial */}
            <polyline
              points="112,248 370,248 616,214"
              fill="none"
              stroke="#60A5FA"
              strokeWidth="2.5"
              strokeDasharray="4 4"
              opacity="0.7"
            />

            {/* Corridor Nodes */}
            {(Object.entries(MAP_NODES) as [ConsignmentTrack['currentNodeId'], (typeof MAP_NODES)[keyof typeof MAP_NODES]][]).map(
              ([id, n]) => (
                <g key={id}>
                  <circle cx={n.x} cy={n.y} r="7" fill="#0B2545" stroke="#94A3B8" strokeWidth="2" />
                  <text
                    x={n.x}
                    y={n.y - 12}
                    textAnchor="middle"
                    fill="#E2E8F0"
                    fontSize="10.5"
                    fontFamily="Roboto"
                    fontWeight="600"
                  >
                    {n.label}
                  </text>
                  <text
                    x={n.x}
                    y={n.y + 19}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="9"
                    fontFamily="Roboto Mono"
                  >
                    {n.sub}
                  </text>
                </g>
              )
            )}

            {/* Live Consignment Markers */}
            {tracking.map((t, idx) => {
              const pt = MAP_NODES[t.currentNodeId] ?? MAP_NODES.CFBEL;
              const isSelected = active?.id === t.id;
              const isAlert = t.eSealStatus === 'TAMPER_ALERT' || t.slaStatus === 'OVERDUE_ALERT';
              const offsetY = (idx % 2) * 3;
              return (
                <g
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={pt.x}
                      cy={pt.y + offsetY}
                      r="16"
                      fill="none"
                      stroke="#C89B3C"
                      strokeWidth="2.5"
                    />
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y + offsetY}
                    r="8.5"
                    fill={isAlert ? '#EF4444' : isSelected ? '#C89B3C' : '#10B981'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Split Workspace: Consignment Roster (Left) + Live Telemetry & Actions (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-5 bg-white rounded-lg shadow-native overflow-hidden">
          <div className="px-4 py-3 bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600">
            Cargaisons &amp; Convois Suivis ({trackTable.totalItems})
          </div>
          <TableToolbar
            search={trackTable.search}
            onSearchChange={trackTable.setSearch}
            placeholder="Conteneur ISO, BESC, Plaque, E-Seal…"
            filter={trackTable.filter}
            onFilterChange={trackTable.setFilter}
            filterOptions={[
              { value: 'ALL', label: 'Tous les convois' },
              { value: 'SEALED', label: 'Scellés intacts' },
              { value: 'ALERT', label: 'Alertes E-Seal' },
              { value: 'CLOSED', label: 'Clôturés' },
            ]}
            totalCount={trackTable.totalItems}
          />
          <div className="divide-y divide-slate-100">
            {trackTable.pageItems.map((t) => {
              const sel = active?.id === t.id;
              const alert = t.eSealStatus === 'TAMPER_ALERT' || t.slaStatus === 'OVERDUE_ALERT';
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-3.5 transition-colors ${
                    sel ? 'bg-sovereign-100/75' : 'hover:bg-sovereign-50/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-sovereign-900">{t.containerOrPlate}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                        alert
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : t.eSealStatus === 'DISARMED_EXIT'
                          ? 'bg-teal-50 text-teal-800 border border-teal-200'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      }`}
                    >
                      {t.eSealStatus === 'TAMPER_ALERT'
                        ? '⚠ ALERTE E-SEAL'
                        : t.eSealStatus === 'DISARMED_EXIT'
                        ? '✓ CLÔTURÉ'
                        : '● SCELLÉ'}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-[#102030] mt-0.5">{t.importerName}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                    <span className="font-mono">{t.bescNumber}</span>
                    <span className="font-mono font-semibold text-sovereign-800">{t.regime} · {t.progressPct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${alert ? 'bg-rose-600' : 'bg-sovereign-800'}`}
                      style={{ width: `${t.progressPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
          <TablePagination
            page={trackTable.page}
            totalPages={trackTable.totalPages}
            pageSize={trackTable.pageSize}
            totalItems={trackTable.totalItems}
            onPageChange={trackTable.setPage}
            onPageSizeChange={trackTable.setPageSize}
          />
        </div>

        {/* Selected Consignment Telemetry & Control Panel */}
        {active && (
          <div className="xl:col-span-7 bg-white rounded-lg shadow-native overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-gold-500" />
                  <span className="font-mono text-sm font-bold">{active.containerOrPlate}</span>
                  <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px]">{active.regime}</span>
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5">
                  {active.importerName} · BESC {active.bescNumber} {active.dauRef ? `· DAU ${active.dauRef}` : ''}
                </div>
              </div>
              <div className="font-mono text-[11px] text-right">
                <div className="text-gold-500 font-bold">{active.eSealId}</div>
                <div className="text-slate-300">{active.gpsCoords}</div>
              </div>
            </div>

            <div className="p-5 space-y-4 text-xs">
              {active.eSealStatus === 'TAMPER_ALERT' && (
                <div className="rounded-lg bg-[#FCE8E6] border border-[#F5B7B1] p-3.5 flex items-start gap-2.5 text-[#7F1D1D]">
                  <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">ALERTE RUPTURE SCELLÉ / ARRÊT HORS GÉOFENCE CORRIDOR</div>
                    <p className="mt-0.5">
                      Brigade Mobile DGDDI alertée sur {active.currentLocationName}. Caution transit engagée :{' '}
                      <strong className="font-mono">{formatXaf(active.bondEncumberedXaf ?? 0)}</strong> ({active.bondRef}).
                    </p>
                  </div>
                </div>
              )}

              {/* Live Telemetry Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-slate-50 rounded-md p-3 border border-slate-200">
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">Position Actuelle</div>
                  <div className="font-semibold text-sovereign-900 mt-0.5">{active.currentLocationName}</div>
                </div>
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">Convoi Escorté</div>
                  <div className="font-mono font-semibold text-sovereign-900 mt-0.5">{active.convoyRef ?? 'Individuel'}</div>
                </div>
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">ETA / Délai SLA</div>
                  <div className="font-semibold text-sovereign-800 mt-0.5">{active.etaText}</div>
                </div>
                <div>
                  <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">Caution T1</div>
                  <div className="font-mono font-semibold text-sovereign-900 mt-0.5">
                    {active.bondEncumberedXaf ? formatXaf(active.bondEncumberedXaf) : 'N/A (Direct)'}
                  </div>
                </div>
              </div>

              {/* Interactive Corridor Control Actions */}
              <div className="rounded-lg border border-[#CFD9E3] bg-sovereign-50/50 p-3.5 space-y-2.5">
                <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-sovereign-900">
                  Actions Opérationnelles Corridor &amp; Apurement
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    value={milestoneText}
                    onChange={(e) => setMilestoneText(e.target.value)}
                    className="flex-1 bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs"
                  />
                  <button
                    onClick={() =>
                      logConsignmentMilestone(
                        active.id,
                        active.currentNodeId === 'CMDOU'
                          ? 'Beloko (CFBEL)'
                          : active.currentNodeId === 'CFBEL'
                          ? 'Bouar (CFBOU)'
                          : 'Bangui PK26 (CFPK26)',
                        milestoneText,
                        active.currentNodeId === 'CMDOU'
                          ? 'CFBEL'
                          : active.currentNodeId === 'CFBEL'
                          ? 'CFBOU'
                          : 'CFPK26'
                      )
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold shrink-0"
                  >
                    <Navigation className="w-3.5 h-3.5" /> Pointer Jalon GPS
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => toggleESealTamper(active.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-rose-300 bg-white text-rose-800 hover:bg-rose-50 font-semibold"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {active.eSealStatus === 'TAMPER_ALERT' ? 'Réarmer Scellé (OK)' : 'Simuler Rupture E-Seal'}
                  </button>

                  {active.regime === 'T1' && active.eSealStatus !== 'DISARMED_EXIT' && (
                    <button
                      onClick={() => acquitTransitTrack(active.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Apurer Transit T1 &amp; Libérer Caution
                    </button>
                  )}
                </div>
              </div>

              {/* Chronological Corridor Event Log */}
              <div>
                <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600 mb-2">
                  Historique Télémétrie &amp; Jalons Signés
                </div>
                <div className="space-y-2 border-l-2 border-sovereign-200 pl-3.5 ml-1.5">
                  {active.milestones.map((m, i) => (
                    <div key={i} className="relative">
                      <span className="w-2.5 h-2.5 rounded-full bg-sovereign-800 absolute -left-[21px] top-1 ring-2 ring-white" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sovereign-900">{m.event}</span>
                        <span className="font-mono text-[10px] text-slate-500">{m.timestamp}</span>
                      </div>
                      <div className="text-[11px] text-slate-600 flex items-center gap-2 mt-0.5">
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="w-3 h-3 text-sovereign-700" /> {m.location}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">{m.gps} · {m.actor}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

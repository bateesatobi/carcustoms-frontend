import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  FilePlus2,
  FolderOpen,
  Printer,
  Receipt,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { DauDeclaration } from '../types';
import { formatNumber, formatXaf } from '../utils/taxEngine';
import { openOfficialDauBaePdf } from '../utils/officialDocuments';
import { CryptoSealBadge, DauStatusBadge, DriftWarningPill, LaneBadge } from '../components/Badges';
import { QrGraphic } from '../components/QrGraphic';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const DeclarationsScreen: React.FC = () => {
  const {
    declarations,
    documents,
    amendDeclaration,
    updateDeclaration,
    deleteDeclaration,
    syncDeclarationAsycuda,
    viewDocument,
    setScreen,
  } = useApp();
  const [selected, setSelected] = useState<DauDeclaration | null>(declarations[0] ?? null);
  const [amending, setAmending] = useState(false);
  const [editingMeta, setEditingMeta] = useState(false);
  const [editDesc, setEditDesc] = useState('');
  const [editPlate, setEditPlate] = useState('');
  const [editBl, setEditBl] = useState('');
  const [amendCif, setAmendCif] = useState(0);
  const [amendReason, setAmendReason] = useState(
    'Rectification valeur fret Douala-Beloko sur justificatif transporteur (Art. 48 Code CEMAC)'
  );

  const table = useTableState(declarations, {
    initialPageSize: 5,
    searchFn: (d, q) =>
      d.dauRef.toLowerCase().includes(q) ||
      d.importerName.toLowerCase().includes(q) ||
      d.importerNiu.toLowerCase().includes(q) ||
      d.hsCode.toLowerCase().includes(q) ||
      d.officeCode.toLowerCase().includes(q) ||
      d.goodsDesc.toLowerCase().includes(q),
    filterFn: (d, f) => {
      if (f === 'PENDING_PAY') return d.status === 'ASSESSED' || d.status === 'SUPPLEMENTARY_ASSESSED';
      if (f === 'INSPECTION') return d.status === 'UNDER_INSPECTION' || d.status === 'ROUTED';
      if (f === 'RELEASED') return d.status === 'RELEASED' || d.status === 'EXITED';
      return d.regime === f;
    },
  });

  const activeDau = selected
    ? declarations.find((d) => d.id === selected.id) ?? declarations[0] ?? null
    : declarations[0] ?? null;
  const linkedDocs = activeDau ? documents.filter((doc) => doc.entityRef === activeDau.dauRef) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">Registre National des Déclarations (DAU)</h1>
          <p className="text-xs text-slate-500">
            Suivi d’état · Liquidation fiscale CEMAC complète · Rectification post-enregistrement (tarif historique) · Bons à Enlever Ed25519
          </p>
        </div>
        <button
          onClick={() => setScreen('dau_wizard')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-medium"
        >
          <FilePlus2 className="w-3.5 h-3.5" /> Nouvelle DAU
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white rounded-lg shadow-native overflow-hidden">
          <TableToolbar
            search={table.search}
            onSearchChange={table.setSearch}
            placeholder="Rechercher DAU, importateur, NIU, code SH, bureau…"
            filter={table.filter}
            onFilterChange={table.setFilter}
            filterOptions={[
              { value: 'ALL', label: `Toutes (${declarations.length})` },
              { value: 'PENDING_PAY', label: 'À Payer (NUP)' },
              { value: 'INSPECTION', label: 'En Contrôle / PGA' },
              { value: 'RELEASED', label: 'Bon à Enlever / Sorties' },
              { value: 'IM4', label: 'Régime IM4' },
              { value: 'EX1', label: 'Régime EX1' },
              { value: 'EXO-UN', label: 'Régime EXO-UN' },
            ]}
            totalCount={table.totalItems}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-3.5">DAU / Bureau</th>
                  <th className="py-2.5 px-3.5">Importateur</th>
                  <th className="py-2.5 px-3.5 text-right">Taxes (XAF)</th>
                  <th className="py-2.5 px-3.5">Circuit &amp; Statut</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {table.paginated.map((d) => {
                  const isSel = activeDau?.id === d.id;
                  return (
                    <tr
                      key={d.id}
                      onClick={() => {
                        setSelected(d);
                        setAmending(false);
                        setEditingMeta(false);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isSel ? 'bg-sovereign-100/70' : 'hover:bg-sovereign-50/60'
                      }`}
                    >
                      <td className="py-3 px-3.5">
                        <div className="font-mono font-semibold text-sovereign-900">{d.dauRef}</div>
                        <div className="text-[10px] font-mono text-slate-500">
                          {d.officeCode} · {d.regime} · SH {d.hsCode}
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#102030]">{d.importerName}</div>
                        <div className="text-[10px] text-slate-500 truncate max-w-[180px]">{d.goodsDesc}</div>
                      </td>
                      <td className="py-3 px-3.5 text-right font-mono font-semibold tabular-nums text-sovereign-900">
                        {formatXaf(d.totalTaxXaf)}
                        {d.deltaTaxXaf && (
                          <div className="text-[10px] text-orange-700">+{formatXaf(d.deltaTaxXaf)} delta</div>
                        )}
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <DauStatusBadge status={d.status} />
                          <div className="flex items-center gap-1 flex-wrap">
                            <LaneBadge lane={d.lane} />
                            {d.valuationDriftFlag && d.valuationDriftPct !== undefined && (
                              <DriftWarningPill pct={d.valuationDriftPct} />
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <RowActionsMenu
                          items={[
                            {
                              label: 'Voir les détails',
                              icon: <Eye className="w-3.5 h-3.5" />,
                              onClick: () => {
                                setSelected(d);
                                setAmending(false);
                                setEditingMeta(false);
                              },
                            },
                            {
                              label: 'Modifier',
                              icon: <Edit3 className="w-3.5 h-3.5" />,
                              onClick: () => {
                                setSelected(d);
                                setEditDesc(d.goodsDesc);
                                setEditPlate(d.truckPlate ?? '');
                                setEditBl(d.waybillBl);
                                setEditingMeta(true);
                                setAmending(false);
                              },
                            },
                            {
                              label: 'Rectifier',
                              icon: <Edit3 className="w-3.5 h-3.5" />,
                              onClick: () => {
                                setSelected(d);
                                setAmendCif(d.cifXaf);
                                setAmending(true);
                                setEditingMeta(false);
                              },
                            },
                            {
                              label: 'PDF Officiel A4 + QR',
                              icon: <Printer className="w-3.5 h-3.5" />,
                              onClick: () => openOfficialDauBaePdf(d),
                            },
                            {
                              label: 'Synchroniser ASYCUDAWorld (XML)',
                              icon: <ShieldCheck className="w-3.5 h-3.5" />,
                              onClick: () => void syncDeclarationAsycuda(d.dauRef, 'OUTBOUND'),
                            },
                            {
                              label: 'Supprimer',
                              icon: <Trash2 className="w-3.5 h-3.5" />,
                              danger: true,
                              dividerBefore: true,
                              onClick: async () => {
                                if (!window.confirm(`Supprimer / annuler la DAU ${d.dauRef} ?`)) return;
                                const ok = await deleteDeclaration(d.id);
                                if (ok && activeDau?.id === d.id) setSelected(null);
                              },
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={table.page}
            totalPages={table.totalPages}
            totalItems={table.totalItems}
            pageSize={table.pageSize}
            onPageChange={table.setPage}
            onPageSizeChange={table.setPageSize}
          />
        </div>

        <div className="xl:col-span-5 bg-white rounded-lg shadow-native overflow-hidden">
          {!activeDau ? (
            <div className="p-8 text-center text-xs text-slate-500">Sélectionnez une DAU.</div>
          ) : (
            <div>
              <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-start justify-between gap-2">
                <div>
                  <div className="font-mono text-sm font-bold">{activeDau.dauRef}</div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {activeDau.officeName} · Enregistrée {activeDau.registeredAt}
                    {activeDau.amendmentCount ? ` · ${activeDau.amendmentCount} rectif.` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => {
                      setEditDesc(activeDau.goodsDesc);
                      setEditPlate(activeDau.truckPlate ?? '');
                      setEditBl(activeDau.waybillBl);
                      setEditingMeta(!editingMeta);
                      setAmending(false);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold"
                    title="Modifier les métadonnées DAU"
                  >
                    <Edit3 className="w-3 h-3" /> Modifier
                  </button>
                  <button
                    onClick={() => {
                      setAmendCif(activeDau.cifXaf);
                      setAmending(!amending);
                      setEditingMeta(false);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/25 hover:bg-amber-500/35 text-amber-100 text-[11px] font-semibold"
                  >
                    Rectifier
                  </button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Supprimer / annuler définitivement la DAU ${activeDau.dauRef} ?`)) return;
                      const ok = await deleteDeclaration(activeDau.id);
                      if (ok) setSelected(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-100 text-[11px] font-semibold"
                    title="Supprimer DAU"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4 text-xs">
                {editingMeta && (
                  <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/70 p-3.5 space-y-2.5">
                    <div className="font-bold text-sovereign-900">Modifier les Métadonnées de la DAU</div>
                    <div className="space-y-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Désignation Marchandises</label>
                        <input
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="mt-0.5 w-full bg-white border border-slate-300 rounded px-2 py-1"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">Immatriculation Camion</label>
                          <input
                            value={editPlate}
                            onChange={(e) => setEditPlate(e.target.value)}
                            className="mt-0.5 w-full font-mono bg-white border border-slate-300 rounded px-2 py-1"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-600">N° Connaissement / LTA</label>
                          <input
                            value={editBl}
                            onChange={(e) => setEditBl(e.target.value)}
                            className="mt-0.5 w-full font-mono bg-white border border-slate-300 rounded px-2 py-1"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingMeta(false)} className="px-2.5 py-1 rounded border border-slate-300 text-slate-700">
                        Annuler
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await updateDeclaration(activeDau.id, {
                            goodsDesc: editDesc,
                            truckPlate: editPlate,
                            waybillBl: editBl,
                          });
                          if (ok) setEditingMeta(false);
                        }}
                        className="px-3 py-1 rounded bg-sovereign-800 text-white font-semibold"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>
                )}
                {amending && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 space-y-2.5">
                    <div className="font-bold text-amber-950">
                      Saga de Rectification Post-Enregistrement (Tarif Date d’Enreg.)
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-amber-900">Nouvelle CAF (XAF)</label>
                        <input
                          type="number"
                          value={amendCif}
                          onChange={(e) => setAmendCif(Number(e.target.value))}
                          className="mt-0.5 w-full font-mono font-bold bg-white border border-amber-300 rounded px-2 py-1"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-amber-900">Motif Statutaire</label>
                        <input
                          value={amendReason}
                          onChange={(e) => setAmendReason(e.target.value)}
                          className="mt-0.5 w-full bg-white border border-amber-300 rounded px-2 py-1"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setAmending(false)} className="px-2.5 py-1 rounded border border-amber-400 text-amber-900">
                        Annuler
                      </button>
                      <button
                        onClick={() => {
                          amendDeclaration(activeDau.id, amendCif, amendReason);
                          setAmending(false);
                        }}
                        className="px-3 py-1 rounded bg-sovereign-800 text-white font-semibold"
                      >
                        Appliquer &amp; Recalculer (4-Yeux)
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <DauStatusBadge status={activeDau.status} />
                  <LaneBadge lane={activeDau.lane} />
                </div>

                <div className="grid grid-cols-2 gap-2.5 bg-slate-50 rounded-md p-3 border border-slate-200">
                  <div>
                    <div className="text-[10px] font-condensed uppercase text-slate-500 font-bold">Importateur</div>
                    <div className="font-semibold text-sovereign-900">{activeDau.importerName}</div>
                    <div className="font-mono text-[10px] text-slate-500">{activeDau.importerNiu}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-condensed uppercase text-slate-500 font-bold">BESC &amp; Transport</div>
                    <div className="font-mono font-semibold text-sovereign-900">{activeDau.bescNumber ?? 'Sans BESC'}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      Plaque {activeDau.truckPlate} · {activeDau.packages} col. / {formatNumber(activeDau.grossWeightKg)} kg
                    </div>
                  </div>
                </div>

                <div>
                  <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600 mb-1.5">
                    Liquidation Fiscale CEMAC (CAF : {formatXaf(activeDau.cifXaf)})
                  </div>
                  <div className="border border-[#D8E0E8] rounded-md overflow-hidden">
                    <table className="w-full text-[11px]">
                      <tbody className="divide-y divide-slate-100">
                        {activeDau.taxBreakdown.map((l) => (
                          <tr key={l.code}>
                            <td className="py-1.5 px-2.5 font-medium text-slate-700">
                              <span className="font-mono font-bold text-sovereign-900 mr-1.5">{l.code}</span>
                              {l.label}
                            </td>
                            <td className="py-1.5 px-2.5 text-right font-mono font-semibold tabular-nums text-sovereign-900">
                              {formatXaf(l.payableXaf)}
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-sovereign-50 font-bold">
                          <td className="py-2 px-2.5 text-sovereign-900">TOTAL LIQUIDÉ</td>
                          <td className="py-2 px-2.5 text-right font-mono text-sovereign-900">
                            {formatXaf(activeDau.totalTaxXaf)}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600 mb-1.5">
                    Clauses Guichet Unique (GUCE / PGA)
                  </div>
                  <div className="space-y-1.5">
                    {activeDau.pgaHolds.map((p) => (
                      <div key={p.id} className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-white">
                        <div>
                          <div className="font-medium text-sovereign-900">{p.agencyName}</div>
                          <div className="font-mono text-[10px] text-slate-500">{p.certRef}</div>
                        </div>
                        {p.status === 'APPROVED' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Approuvé
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                            <Clock className="w-3.5 h-3.5" /> En attente
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Linked Base64 Documents */}
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-condensed text-[11px] uppercase tracking-wider font-bold text-slate-600">
                      Pièces Justificatives ({linkedDocs.length})
                    </div>
                    <button
                      onClick={() => setScreen('documents')}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sovereign-800 hover:underline"
                    >
                      <FolderOpen className="w-3 h-3" /> Gérer / Ajouter →
                    </button>
                  </div>
                  {linkedDocs.length === 0 ? (
                    <div className="text-[11px] text-slate-400">Aucune pièce jointe liée à {activeDau.dauRef}.</div>
                  ) : (
                    <div className="space-y-1.5">
                      {linkedDocs.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50">
                          <div className="min-w-0">
                            <div className="font-semibold text-sovereign-900 truncate">{doc.title}</div>
                            <div className="font-mono text-[10px] text-slate-500">{doc.fileName} · {(doc.sizeBytes / 1024).toFixed(1)} Ko</div>
                          </div>
                          <button
                            onClick={async () => {
                              const full = await viewDocument(doc.id);
                              if (full?.contentBase64) {
                                const a = document.createElement('a');
                                a.href = `data:${full.mimeType};base64,${full.contentBase64}`;
                                a.download = full.fileName;
                                a.click();
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 text-[10px] font-semibold text-sovereign-900 shrink-0 ml-2"
                          >
                            <Eye className="w-3 h-3" /> Ouvrir
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {activeDau.releaseQrToken ? (
                  <div className="rounded-lg border border-emerald-300 bg-emerald-50/50 p-3.5 flex items-center gap-3.5">
                    <QrGraphic seed={activeDau.dauRef} size={92} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5 text-emerald-900 font-bold text-xs">
                        <ShieldCheck className="w-4 h-4 text-emerald-700" />
                        BON À ENLEVER ÉLECTRONIQUE
                      </div>
                      <CryptoSealBadge label="Ed25519 · Vérifiable Hors-Ligne" />
                      <button
                        onClick={() => openOfficialDauBaePdf(activeDau)}
                        className="mt-1 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-emerald-300 text-[11px] font-semibold text-emerald-900 hover:bg-emerald-50"
                      >
                        <Printer className="w-3 h-3" /> Certificat BAE Officiel A4 + QR
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-md bg-amber-50 border border-amber-200 p-3">
                    <div>
                      <div className="font-semibold text-amber-900">
                        {activeDau.deltaNup ? `Delta NUP : ${activeDau.deltaNup}` : `NUP : ${activeDau.nup}`}
                      </div>
                      <div className="text-[11px] text-amber-800">Réglez au Trésor / GIMAC pour déclencher la mainlevée</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openOfficialDauBaePdf(activeDau)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white border border-amber-300 text-amber-900 font-semibold hover:bg-amber-100"
                      >
                        <Printer className="w-3.5 h-3.5" /> Bulletin PDF A4
                      </button>
                      <button
                        onClick={() => setScreen('payments')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-sovereign-800 text-white font-semibold hover:bg-sovereign-900"
                      >
                        <Receipt className="w-3.5 h-3.5" /> Payer
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

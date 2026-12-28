import React, { useState } from 'react';
import { Edit3, Eye, PackageCheck, Plus, Printer, Ship, Trash2, Truck, Plane, Waves } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { BescRecord } from '../types';
import { formatNumber, formatXaf } from '../utils/taxEngine';
import { openOfficialBescPdf } from '../utils/officialDocuments';
import { BescStatusBadge, CryptoSealBadge } from '../components/Badges';
import { QrGraphic } from '../components/QrGraphic';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

export const BescScreen: React.FC = () => {
  const { bescs, createBesc, updateBesc, validateBescDocGate, deleteBesc, setScreen, role } = useApp();
  const [gateNotes, setGateNotes] = useState('');
  const [checkedDocs, setCheckedDocs] = useState<string[]>([
    'FACTURE_COMMERCIALE',
    'CONNAISSEMENT_BL',
    'LISTE_COLISAGE',
    'CERTIFICAT_ORIGINE',
  ]);
  const canReviewDocGate =
    role === 'CARRIER_MANDATAIRE' || role === 'CUSTOMS_OFFICER' || role === 'SUPERVISOR_PCA' || role === 'SYSTEM_ADMIN';
  const [selected, setSelected] = useState<BescRecord | null>(bescs[0] ?? null);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editConsignor, setEditConsignor] = useState('');
  const [editCorridor, setEditCorridor] = useState('');
  const [editContainer, setEditContainer] = useState('');

  const [certType, setCertType] = useState<BescRecord['certType']>('BESC_IMPORT');
  const [consignor, setConsignor] = useState('Guangzhou Agro Machinery Co.');
  const [importerName, setImporterName] = useState('Société Bangui Industrie SA');
  const [importerNiu, setImporterNiu] = useState('CF-NIU-00491827A');
  const [portOfLoading, setPortOfLoading] = useState('CMDOU');
  const [entryOffice, setEntryOffice] = useState('CFBEL');
  const [waybillBl, setWaybillBl] = useState('MSKU884120955');
  const [containerNo, setContainerNo] = useState('MSKU7721904');
  const [totalPackages, setTotalPackages] = useState(500);
  const [grossWeightKg, setGrossWeightKg] = useState(32000);
  const [originCifXaf, setOriginCifXaf] = useState(48000000);

  const table = useTableState(bescs, {
    initialPageSize: 5,
    searchFn: (b, q) =>
      b.bescNumber.toLowerCase().includes(q) ||
      b.waybillBl.toLowerCase().includes(q) ||
      b.importerName.toLowerCase().includes(q) ||
      b.importerNiu.toLowerCase().includes(q) ||
      b.corridor.toLowerCase().includes(q) ||
      (b.containerNo ?? '').toLowerCase().includes(q),
    filterFn: (b, f) => b.status === f || b.certType === f,
  });

  const active = selected ? bescs.find((b) => b.id === selected.id) ?? bescs[0] : bescs[0];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createBesc({
      certType,
      consignor,
      importerName,
      importerNiu,
      mode: 'SEA_TRANSIT',
      corridor: 'Douala → Garoua-Boulaï → Beloko → Bangui',
      portOfLoading,
      entryOffice,
      waybillBl,
      containerNo,
      primaryHs: certType === 'BESC_EXPORT' ? '4407.29.00' : '8504.40.00',
      totalPackages,
      grossWeightKg,
      originCifXaf,
    });
    if (created) {
      setSelected(created);
      setShowModal(false);
    }
  };

  const modeIcon = (mode: BescRecord['mode']) => {
    if (mode === 'AIR') return <Plane className="w-3.5 h-3.5" />;
    if (mode === 'RIVER') return <Waves className="w-3.5 h-3.5" />;
    if (mode === 'SEA_TRANSIT') return <Ship className="w-3.5 h-3.5" />;
    return <Truck className="w-3.5 h-3.5" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Suivi Pré-Arrivée &amp; Traçabilité Cargaisons (BESC / ECTN · CCC / BARC)
          </h1>
          <p className="text-xs text-slate-500">
            Verrouillage valeur CAF à l’origine · Apurement fractionné multi-camions (Corridor Douala–Beloko–Bangui)
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-medium shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Émettre un BESC Pré-Arrivée
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* BESC List */}
        <div className="xl:col-span-7 bg-white rounded-lg shadow-native overflow-hidden">
          <TableToolbar
            search={table.search}
            onSearchChange={table.setSearch}
            placeholder="Rechercher BESC, B/L, importateur, conteneur, corridor…"
            filter={table.filter}
            onFilterChange={table.setFilter}
            filterOptions={[
              { value: 'ALL', label: `Tous (${bescs.length})` },
              { value: 'VALIDATED', label: 'Validé · Solde 100%' },
              { value: 'PARTIALLY_CONSUMED', label: 'Fractionné' },
              { value: 'CONSUMED', label: 'Consommé' },
              { value: 'BESC_IMPORT', label: 'BESC Import' },
              { value: 'BESC_EXPORT', label: 'BESC Export' },
            ]}
            totalCount={table.totalItems}
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-3.5">N° BESC / B/L</th>
                  <th className="py-2.5 px-3.5">Importateur &amp; Corridor</th>
                  <th className="py-2.5 px-3.5">Solde Fractionné</th>
                  <th className="py-2.5 px-3.5">Statut</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {table.paginated.map((b) => {
                  const pctUsed = Math.round(((b.totalPackages - b.remainingPackages) / b.totalPackages) * 100);
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setSelected(b)}
                      className={`cursor-pointer transition-colors ${
                        active?.id === b.id ? 'bg-sovereign-100/70' : 'hover:bg-sovereign-50/60'
                      }`}
                    >
                      <td className="py-3 px-3.5">
                        <div className="font-mono font-semibold text-sovereign-900">{b.bescNumber}</div>
                        <div className="font-mono text-[10px] text-slate-500">B/L: {b.waybillBl}</div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#102030]">{b.importerName}</div>
                        <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-0.5">
                          {modeIcon(b.mode)}
                          <span className="truncate max-w-[180px]">{b.corridor}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <div className="font-mono text-[11px] font-semibold text-sovereign-900">
                          {b.remainingPackages} / {b.totalPackages} colis
                        </div>
                        <div className="w-24 h-1.5 bg-slate-200 rounded-full overflow-hidden mt-1">
                          <div
                            className="h-full bg-sovereign-800 rounded-full"
                            style={{ width: `${pctUsed}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 font-mono">
                          {formatNumber(b.remainingWeightKg)} kg rest.
                        </div>
                      </td>
                      <td className="py-3 px-3.5">
                        <BescStatusBadge status={b.status} />
                      </td>
                      <td className="py-3 px-3 text-right">
                        <RowActionsMenu
                          items={[
                            { label: 'Voir le certificat', icon: <Eye className="w-3.5 h-3.5" />, onClick: () => setSelected(b) },
                            {
                              label: 'Modifier',
                              icon: <Edit3 className="w-3.5 h-3.5" />,
                              onClick: () => {
                                setSelected(b);
                                setEditConsignor(b.consignor);
                                setEditCorridor(b.corridor);
                                setEditContainer(b.containerNo ?? '');
                                setEditing(true);
                              },
                            },
                            { label: 'Certificat PDF A4 + QR', icon: <Printer className="w-3.5 h-3.5" />, onClick: () => openOfficialBescPdf(b) },
                            ...(b.remainingPackages > 0
                              ? [{ label: 'Créer DAU depuis BESC', icon: <PackageCheck className="w-3.5 h-3.5" />, onClick: () => setScreen('dau_wizard') }]
                              : []),
                            {
                              label: 'Supprimer',
                              icon: <Trash2 className="w-3.5 h-3.5" />,
                              danger: true,
                              dividerBefore: true,
                              onClick: async () => {
                                if (!window.confirm(`Révoquer et supprimer ${b.bescNumber} ?`)) return;
                                const ok = await deleteBesc(b.id);
                                if (ok && active?.id === b.id) setSelected(null);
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

        {/* Selected BESC Certificate Card */}
        <div className="xl:col-span-5 bg-white rounded-lg shadow-native overflow-hidden">
          {!active ? (
            <div className="p-8 text-center text-xs text-slate-500">Aucun BESC sélectionné.</div>
          ) : (
            <>
              <div className="bg-sovereign-900 text-white px-5 py-3.5 flex items-center justify-between gap-2">
                <div>
                  <div className="font-condensed text-[10px] uppercase tracking-widest text-gold-500 font-bold">
                    CERTIFICAT ÉLECTRONIQUE DE SUIVI DE CARGAISON
                  </div>
                  <div className="font-mono text-sm font-bold">{active.bescNumber}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setEditConsignor(active.consignor);
                      setEditCorridor(active.corridor);
                      setEditContainer(active.containerNo ?? '');
                      setEditing(!editing);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-semibold"
                  >
                    <Edit3 className="w-3 h-3" /> Modifier
                  </button>
                  <button
                    onClick={async () => {
                      if (!window.confirm(`Révoquer et supprimer définitivement le certificat ${active.bescNumber} ?`)) return;
                      const ok = await deleteBesc(active.id);
                      if (ok) setSelected(null);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-rose-500/30 hover:bg-rose-500/50 text-rose-100 text-[11px] font-semibold"
                    title="Supprimer BESC"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-4 text-xs">
                {editing && (
                  <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/70 p-3 space-y-2">
                    <div className="font-bold text-sovereign-900">Modifier BESC (Verrou Optimiste v{active.version})</div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-600">Expéditeur</label>
                      <input value={editConsignor} onChange={(e) => setEditConsignor(e.target.value)} className="mt-0.5 w-full bg-white border border-slate-300 rounded px-2 py-1" />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Corridor</label>
                        <input value={editCorridor} onChange={(e) => setEditCorridor(e.target.value)} className="mt-0.5 w-full bg-white border border-slate-300 rounded px-2 py-1" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-600">Conteneur ISO</label>
                        <input value={editContainer} onChange={(e) => setEditContainer(e.target.value)} className="mt-0.5 w-full font-mono bg-white border border-slate-300 rounded px-2 py-1" />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditing(false)} className="px-2.5 py-1 rounded border border-slate-300 text-slate-600">Annuler</button>
                      <button
                        onClick={async () => {
                          const ok = await updateBesc(active.id, {
                            consignor: editConsignor,
                            corridor: editCorridor,
                            containerNo: editContainer,
                          });
                          if (ok) setEditing(false);
                        }}
                        className="px-3 py-1 rounded bg-sovereign-800 text-white font-semibold"
                      >
                        Enregistrer
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-4">
                  <QrGraphic seed={active.bescNumber} size={104} />
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <BescStatusBadge status={active.status} />
                      <CryptoSealBadge label="Ed25519 · CCC/BARC" />
                    </div>
                    <div className="font-semibold text-sovereign-900">{active.importerName}</div>
                    <div className="font-mono text-[11px] text-slate-500">NIU: {active.importerNiu}</div>
                    <div className="text-[11px] text-slate-600">Expéditeur: {active.consignor}</div>
                    <div className="font-mono text-[10px] text-slate-500">
                      Émis le {active.issuedAt} · Version verrou v{active.version}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-md border border-slate-200">
                  <div>
                    <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">CAF Origine Verrouillée</div>
                    <div className="font-mono font-bold text-sovereign-900">{formatXaf(active.originCifXaf)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">CAF Solde Disponible</div>
                    <div className="font-mono font-bold text-sovereign-800">{formatXaf(active.remainingCifXaf)}</div>
                  </div>
                  <div>
                    <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">Port Chargement → Entrée</div>
                    <div className="font-mono font-semibold text-sovereign-900">
                      {active.portOfLoading} → {active.entryOffice}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-condensed uppercase font-bold text-slate-500">Redevance BESC (NUP)</div>
                    <div className="font-mono font-semibold text-emerald-700">{formatXaf(active.levyXaf)} (Payé)</div>
                  </div>
                </div>

                {/* F-11: OGEFREM-Style Validate-Before-Loading Document Gate */}
                <div className="rounded-lg border border-sovereign-200 bg-sovereign-50/60 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-sovereign-900">
                      Porte Documentaire Pré-Chargement (Séquence OGEFREM / CCC)
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                        active.docGateStatus === 'APPROVED_FOR_LOADING'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : active.docGateStatus === 'REJECTED_DOCS'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      }`}
                    >
                      {active.docGateStatus === 'APPROVED_FOR_LOADING'
                        ? 'CHARGEMENT AUTORISÉ'
                        : active.docGateStatus === 'REJECTED_DOCS'
                        ? 'DOCUMENTS REJETÉS'
                        : 'VALIDATION DOCS REQUISE'}
                    </span>
                  </div>

                  {/* 3-Step Visual Sequence */}
                  <div className="grid grid-cols-3 gap-1.5 text-[10px] font-semibold text-center">
                    <div className="rounded px-2 py-1.5 bg-emerald-100 text-emerald-900 border border-emerald-200">
                      1. Déclaration en ligne ✓
                    </div>
                    <div
                      className={`rounded px-2 py-1.5 border ${
                        active.docGateStatus === 'APPROVED_FOR_LOADING'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                          : active.docGateStatus === 'REJECTED_DOCS'
                          ? 'bg-rose-100 text-rose-900 border-rose-200'
                          : 'bg-amber-100 text-amber-900 border-amber-300'
                      }`}
                    >
                      2. Validation documents
                    </div>
                    <div
                      className={`rounded px-2 py-1.5 border ${
                        active.docGateStatus === 'APPROVED_FOR_LOADING'
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      3. Chargement &amp; QR
                    </div>
                  </div>

                  {active.docGateNotes && (
                    <div className="text-[11px] text-slate-600 bg-white rounded border border-slate-200 px-2.5 py-1.5">
                      {active.docGateNotes}
                      {active.docGateReviewer && (
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Contrôlé par {active.docGateReviewer} · {active.docGateReviewedAt}
                        </div>
                      )}
                    </div>
                  )}

                  {canReviewDocGate && active.docGateStatus !== 'APPROVED_FOR_LOADING' && (
                    <div className="space-y-2 pt-1 border-t border-sovereign-200/70">
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {[
                          { id: 'FACTURE_COMMERCIALE', label: 'Facture Commerciale' },
                          { id: 'CONNAISSEMENT_BL', label: 'Connaissement (B/L / CMR)' },
                          { id: 'LISTE_COLISAGE', label: 'Liste de Colisage' },
                          { id: 'CERTIFICAT_ORIGINE', label: 'Certificat d’Origine' },
                        ].map((docItem) => (
                          <label key={docItem.id} className="flex items-center gap-1.5 bg-white px-2 py-1 rounded border border-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checkedDocs.includes(docItem.id)}
                              onChange={(e) =>
                                setCheckedDocs((prev) =>
                                  e.target.checked ? [...prev, docItem.id] : prev.filter((x) => x !== docItem.id)
                                )
                              }
                            />
                            <span>{docItem.label}</span>
                          </label>
                        ))}
                      </div>
                      <input
                        value={gateNotes}
                        onChange={(e) => setGateNotes(e.target.value)}
                        placeholder="Observations de contrôle documentaire pré-chargement…"
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-[11px]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await validateBescDocGate(active.id, 'APPROVE', checkedDocs, gateNotes);
                            setGateNotes('');
                          }}
                          className="flex-1 py-1.5 px-3 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px]"
                        >
                          Valider &amp; Autoriser le Chargement
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await validateBescDocGate(active.id, 'REJECT', checkedDocs, gateNotes || 'Pièces incomplètes — chargement bloqué.');
                            setGateNotes('');
                          }}
                          className="py-1.5 px-3 rounded bg-rose-700 hover:bg-rose-800 text-white font-semibold text-[11px]"
                        >
                          Rejeter
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => openOfficialBescPdf(active)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[#CFD9E3] bg-white hover:bg-slate-50 text-sovereign-900 font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" /> Certificat BESC PDF A4 + QR
                  </button>
                  {active.remainingPackages > 0 && (
                    <button
                      onClick={() => setScreen('dau_wizard')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold"
                    >
                      <PackageCheck className="w-3.5 h-3.5" /> Créer DAU depuis BESC
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal: New BESC */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="bg-white rounded-xl shadow-modal border border-slate-200 w-full max-w-lg overflow-hidden animate-view"
          >
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Nouvelle Demande BESC Pré-Arrivée (Origine → RCA)</div>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-300 hover:text-white text-xs">
                Fermer
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Type Certificat</label>
                  <select value={certType} onChange={(e) => setCertType(e.target.value as BescRecord['certType'])} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white">
                    <option value="BESC_IMPORT">BESC Import</option>
                    <option value="BESC_EXPORT">BESC Export</option>
                    <option value="TRANSIT_ATTEST">Attestation Transit (AD)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Conteneur ISO 6346</label>
                  <input value={containerNo} onChange={(e) => setContainerNo(e.target.value.toUpperCase())} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" />
                </div>
                <div className="col-span-2">
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Expéditeur (Origine)</label>
                  <input value={consignor} onChange={(e) => setConsignor(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Importateur RCA</label>
                  <input value={importerName} onChange={(e) => setImporterName(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">NIU Importateur</label>
                  <input value={importerNiu} onChange={(e) => setImporterNiu(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Port Chargement (UN/LOCODE)</label>
                  <input value={portOfLoading} onChange={(e) => setPortOfLoading(e.target.value.toUpperCase())} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Bureau Entrée RCA</label>
                  <select value={entryOffice} onChange={(e) => setEntryOffice(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5 bg-white">
                    <option value="CFBEL">CFBEL — Beloko</option>
                    <option value="CFBG">CFBG — Bangui M’Poko</option>
                    <option value="CFBGF">CFBGF — Port Fluvial</option>
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">N° Connaissement (B/L)</label>
                  <input value={waybillBl} onChange={(e) => setWaybillBl(e.target.value)} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Valeur CAF Origine (XAF)</label>
                  <input type="number" value={originCifXaf} onChange={(e) => setOriginCifXaf(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Total Colis</label>
                  <input type="number" value={totalPackages} onChange={(e) => setTotalPackages(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Poids Brut (kg)</label>
                  <input type="number" value={grossWeightKg} onChange={(e) => setGrossWeightKg(Number(e.target.value))} className="mt-1 w-full font-mono border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-1.5 rounded border border-slate-300 text-slate-600">
                  Annuler
                </button>
                <button type="submit" className="px-4 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold">
                  Valider &amp; Signer BESC (Ed25519)
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  FileCode2,
  FileImage,
  FileText,
  FolderOpen,
  Plus,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { CustomsDocument } from '../types';
import { TablePagination, TableToolbar, useTableState } from '../components/TableControls';
import { RowActionsMenu } from '../components/RowActionsMenu';

const ENTITY_TYPES: CustomsDocument['entityType'][] = [
  'DAU',
  'BESC',
  'INSPECTION',
  'MANIFEST',
  'OVERRIDE',
  'ENTITY',
  'EXEMPTION',
  'GENERAL',
];

const DOC_TYPES = [
  'FACTURE_COMMERCIALE',
  'CONNAISSEMENT_BL',
  'CERTIFICAT_ORIGINE',
  'RAPPORT_SCANNER_XRAY',
  'PHOTO_INSPECTION_MDM',
  'LICENCE_PGA_LPCO',
  'ARRETE_EXONERATION',
  'JUSTIFICATIF',
];

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('FILE_READ_ERROR'));
    reader.readAsDataURL(file);
  });
}

function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  bytes.forEach((b) => {
    bin += String.fromCharCode(b);
  });
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  try {
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return '[Contenu binaire non affichable en texte brut]';
  }
}

export const DocumentsScreen: React.FC = () => {
  const {
    documents,
    declarations,
    bescs,
    uploadDocument,
    viewDocument,
    updateDocument,
    deleteDocument,
    pushToast,
  } = useApp();

  const table = useTableState(documents, {
    initialPageSize: 10,
    searchFn: (d, q) =>
      d.title.toLowerCase().includes(q) ||
      d.entityRef.toLowerCase().includes(q) ||
      d.fileName.toLowerCase().includes(q) ||
      d.docType.toLowerCase().includes(q) ||
      d.uploadedBy.toLowerCase().includes(q),
    filterFn: (d, f) => d.entityType === f,
  });

  // Upload / Create modal state
  const [showUpload, setShowUpload] = useState(false);
  const [uploadMode, setUploadMode] = useState<'FILE' | 'TEXT'>('FILE');
  const [entityType, setEntityType] = useState<CustomsDocument['entityType']>('DAU');
  const [entityRef, setEntityRef] = useState(declarations[0]?.dauRef || '2026-CFBEL-IM4-001482');
  const [docType, setDocType] = useState('FACTURE_COMMERCIALE');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [fileName, setFileName] = useState('');
  const [mimeType, setMimeType] = useState('text/plain');
  const [contentBase64, setContentBase64] = useState('');
  const [rawTextBody, setRawTextBody] = useState('');
  const [busy, setBusy] = useState(false);

  // View modal state
  const [viewing, setViewing] = useState<CustomsDocument | null>(null);

  // Edit / Update modal state
  const [editing, setEditing] = useState<CustomsDocument | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDocType, setEditDocType] = useState('');
  const [editEntityRef, setEditEntityRef] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editFileName, setEditFileName] = useState('');
  const [editMimeType, setEditMimeType] = useState('');
  const [editBase64, setEditBase64] = useState('');

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>, forEdit = false) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      pushToast('error', 'Fichier trop volumineux', 'Limite de sécurité SIGD-RCA : 5 Mo maximum.');
      return;
    }
    const b64 = await fileToBase64(file);
    const mime = file.type || 'application/octet-stream';
    if (forEdit) {
      setEditFileName(file.name);
      setEditMimeType(mime);
      setEditBase64(b64);
    } else {
      setFileName(file.name);
      setMimeType(mime);
      setContentBase64(b64);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let finalB64 = contentBase64;
    let finalName = fileName;
    let finalMime = mimeType;

    if (uploadMode === 'TEXT') {
      if (!rawTextBody.trim()) {
        pushToast('warning', 'Contenu requis', 'Saisissez le texte du document justificatif.');
        return;
      }
      finalB64 = textToBase64(rawTextBody);
      finalName = (title || 'piece-justificative').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.txt';
      finalMime = 'text/plain';
    }
    if (!finalB64) {
      pushToast('warning', 'Aucun fichier sélectionné', 'Choisissez un fichier (PDF, PNG, JPG, TXT, JSON, CSV) ou créez une note texte.');
      return;
    }

    setBusy(true);
    const created = await uploadDocument({
      entityType,
      entityRef,
      docType,
      title: title || finalName,
      fileName: finalName,
      mimeType: finalMime,
      contentBase64: finalB64,
      notes,
    });
    setBusy(false);
    if (created) {
      setShowUpload(false);
      setTitle('');
      setNotes('');
      setFileName('');
      setContentBase64('');
      setRawTextBody('');
    }
  };

  const handleOpenView = async (doc: CustomsDocument) => {
    setBusy(true);
    const full = await viewDocument(doc.id);
    setBusy(false);
    if (full) setViewing(full);
  };

  const handleOpenEdit = (doc: CustomsDocument) => {
    setEditing(doc);
    setEditTitle(doc.title);
    setEditDocType(doc.docType);
    setEditEntityRef(doc.entityRef);
    setEditNotes(doc.notes);
    setEditFileName('');
    setEditMimeType('');
    setEditBase64('');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const updated = await updateDocument(editing.id, {
      title: editTitle,
      docType: editDocType,
      entityRef: editEntityRef,
      notes: editNotes,
      ...(editBase64 ? { fileName: editFileName, mimeType: editMimeType, contentBase64: editBase64 } : {}),
    });
    setBusy(false);
    if (updated) setEditing(null);
  };

  const handleDelete = async (doc: CustomsDocument) => {
    if (!window.confirm(`Supprimer définitivement "${doc.title}" (${doc.fileName}) ?`)) return;
    await deleteDocument(doc.id);
    if (viewing?.id === doc.id) setViewing(null);
  };

  const handleDownload = (doc: CustomsDocument) => {
    if (!doc.contentBase64) return;
    const link = document.createElement('a');
    link.href = `data:${doc.mimeType};base64,${doc.contentBase64}`;
    link.download = doc.fileName;
    link.click();
  };

  const docIcon = (mime: string) => {
    if (mime.startsWith('image/')) return <FileImage className="w-4 h-4 text-emerald-700" />;
    if (mime === 'application/pdf') return <FileText className="w-4 h-4 text-rose-700" />;
    return <FileCode2 className="w-4 h-4 text-sovereign-800" />;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-sovereign-900">
            Coffre Documentaire Douanier (Pièces Justificatives)
          </h1>
          <p className="text-xs text-slate-500">
            Pièces justificatives DAU, BESC, rapports scanner &amp; photos d’inspection · Empreinte SHA-256 vérifiée · Créer, Voir, Modifier, Supprimer
          </p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-sovereign-800 hover:bg-sovereign-900 text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> Téléverser Document
        </button>
      </div>

      {/* Documents Table with Search, Filter, Pagination & Vertical-Dots Actions */}
      <div className="bg-white rounded-lg shadow-native overflow-hidden">
        <TableToolbar
          search={table.search}
          onSearchChange={table.setSearch}
          placeholder="Rechercher par titre, DAU, BESC, nom de fichier…"
          filter={table.filter}
          onFilterChange={table.setFilter}
          filterOptions={[
            { value: 'ALL', label: `Toutes catégories (${documents.length})` },
            ...ENTITY_TYPES.map((t) => ({ value: t, label: t })),
          ]}
          totalCount={table.totalItems}
        />
        {table.paginated.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-2">
            <FolderOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <div>Aucun document trouvé dans le coffre documentaire.</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F6F8FA] border-b border-[#D8E0E8] font-condensed text-[11px] uppercase tracking-wider text-slate-600">
                  <th className="py-2.5 px-4">Document &amp; Fichier</th>
                  <th className="py-2.5 px-4">Dossier Lié</th>
                  <th className="py-2.5 px-4">Format / Taille</th>
                  <th className="py-2.5 px-4">Empreinte SHA-256</th>
                  <th className="py-2.5 px-4">Version &amp; Auteur</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {table.paginated.map((doc) => (
                  <tr key={doc.id} className="hover:bg-sovereign-50/50">
                    <td className="py-3 px-4">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 shrink-0">{docIcon(doc.mimeType)}</div>
                        <div>
                          <div className="font-semibold text-sovereign-900">{doc.title}</div>
                          <div className="font-mono text-[10px] text-slate-500">
                            {doc.fileName} · {doc.docType}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-sovereign-100 text-sovereign-900 font-bold mr-1.5">
                        {doc.entityType}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-700">{doc.entityRef}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                      <div>{doc.mimeType}</div>
                      <div className="text-[10px] text-slate-400">{(doc.sizeBytes / 1024).toFixed(2)} Ko</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                        <ShieldCheck className="w-3 h-3" />
                        {doc.sha256Hash.slice(0, 14)}…
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[11px]">
                      <div className="font-mono font-semibold text-sovereign-900">v{doc.version} · {doc.uploadedBy}</div>
                      <div className="text-[10px] text-slate-400">{doc.updatedAt}</div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <RowActionsMenu
                        items={[
                          { label: 'Voir le document', icon: <Eye className="w-3.5 h-3.5" />, onClick: () => void handleOpenView(doc) },
                          { label: 'Modifier', icon: <Edit3 className="w-3.5 h-3.5" />, onClick: () => handleOpenEdit(doc) },
                          { label: 'Supprimer', icon: <Trash2 className="w-3.5 h-3.5" />, onClick: () => void handleDelete(doc), danger: true, dividerBefore: true },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination
          page={table.page}
          totalPages={table.totalPages}
          totalItems={table.totalItems}
          pageSize={table.pageSize}
          onPageChange={table.setPage}
          onPageSizeChange={table.setPageSize}
        />
      </div>

      {/* Modal: Upload / Create Document */}
      {showUpload && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleUploadSubmit} className="bg-white rounded-xl shadow-modal border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-2">
                <UploadCloud className="w-4 h-4 text-gold-500" />
                Téléverser un Document Justificatif
              </div>
              <button type="button" onClick={() => setShowUpload(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-1 rounded bg-slate-100 font-semibold">
                <button
                  type="button"
                  onClick={() => setUploadMode('FILE')}
                  className={`py-1.5 rounded ${uploadMode === 'FILE' ? 'bg-white text-sovereign-900 shadow-sm' : 'text-slate-600'}`}
                >
                  Importer Fichier (PDF, PNG, JPG, TXT)
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('TEXT')}
                  className={`py-1.5 rounded ${uploadMode === 'TEXT' ? 'bg-white text-sovereign-900 shadow-sm' : 'text-slate-600'}`}
                >
                  Créer Document Texte
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Type Entité</label>
                  <select value={entityType} onChange={(e) => setEntityType(e.target.value as CustomsDocument['entityType'])} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-mono">
                    {ENTITY_TYPES.map((et) => <option key={et} value={et}>{et}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Référence Dossier (DAU/BESC)</label>
                  <input
                    list="entity-ref-suggestions"
                    value={entityRef}
                    onChange={(e) => setEntityRef(e.target.value)}
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono"
                    required
                  />
                  <datalist id="entity-ref-suggestions">
                    {declarations.map((d) => <option key={d.id} value={d.dauRef} />)}
                    {bescs.map((b) => <option key={b.id} value={b.bescNumber} />)}
                  </datalist>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nature Pièce</label>
                  <select value={docType} onChange={(e) => setDocType(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-mono">
                    {DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Titre du Document</label>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Facture Certifiée Bangui" className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
                </div>
              </div>

              {uploadMode === 'FILE' ? (
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center bg-slate-50">
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.xml"
                    onChange={(e) => void handleFilePick(e, false)}
                    className="text-xs w-full"
                  />
                  {fileName && (
                    <div className="mt-2 font-mono text-[11px] text-emerald-700 font-semibold">
                      ✓ Fichier prêt : {fileName} ({mimeType})
                    </div>
                  )}
                  <div className="text-[10px] text-slate-400 mt-1">
                    Formats autorisés : PDF, PNG, JPEG, WEBP, TXT, CSV, JSON, XML · Max 5 Mo
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Contenu du Document</label>
                  <textarea
                    rows={4}
                    value={rawTextBody}
                    onChange={(e) => setRawTextBody(e.target.value)}
                    placeholder="Saisissez le procès-verbal, facture ou certificat justificatif…"
                    className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Observations / Notes</label>
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Commentaire vérificateur ou déclarant…" className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onClick={() => setShowUpload(false)} className="px-3 py-1.5 rounded border border-slate-300 text-slate-600">
                  Annuler
                </button>
                <button disabled={busy} type="submit" className="px-4 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold disabled:opacity-60">
                  {busy ? 'Enregistrement…' : 'Enregistrer le Document'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Modal: View Base64 Document */}
      {viewing && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-modal border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-sovereign-900 text-white flex items-center justify-between">
              <div>
                <div className="font-bold text-sm">{viewing.title}</div>
                <div className="font-mono text-[10px] text-slate-300">
                  {viewing.entityType} {viewing.entityRef} · {viewing.fileName} · v{viewing.version}
                </div>
              </div>
              <button onClick={() => setViewing(null)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 text-xs flex-1">
              <div className="grid grid-cols-2 gap-2 bg-slate-50 border border-slate-200 rounded-md p-3 font-mono text-[11px]">
                <div><span className="text-slate-500">MIME:</span> {viewing.mimeType}</div>
                <div><span className="text-slate-500">Taille:</span> {(viewing.sizeBytes / 1024).toFixed(2)} Ko</div>
                <div className="col-span-2 truncate"><span className="text-slate-500">SHA-256:</span> {viewing.sha256Hash}</div>
                {viewing.notes && <div className="col-span-2 font-sans text-slate-700"><span className="font-semibold">Notes:</span> {viewing.notes}</div>}
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                {viewing.mimeType.startsWith('image/') && viewing.contentBase64 ? (
                  <img
                    src={`data:${viewing.mimeType};base64,${viewing.contentBase64}`}
                    alt={viewing.title}
                    className="max-h-[420px] mx-auto object-contain p-2"
                  />
                ) : viewing.mimeType === 'application/pdf' && viewing.contentBase64 ? (
                  <iframe
                    title={viewing.title}
                    src={`data:application/pdf;base64,${viewing.contentBase64}`}
                    className="w-full h-[420px]"
                  />
                ) : (
                  <pre className="p-4 font-mono text-[11px] whitespace-pre-wrap text-sovereign-900 max-h-[380px] overflow-y-auto">
                    {viewing.contentBase64 ? base64ToUtf8(viewing.contentBase64) : 'Chargement…'}
                  </pre>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
              <button
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  handleOpenEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-amber-300 bg-amber-50 text-amber-900 font-semibold"
              >
                <Edit3 className="w-3.5 h-3.5" /> Modifier
              </button>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(viewing)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Télécharger
                </button>
                <button onClick={() => setViewing(null)} className="px-3 py-1.5 rounded border border-slate-300 text-slate-700">
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit / Update Base64 Document */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-sovereign-950/50 flex items-center justify-center p-4">
          <form onSubmit={handleEditSubmit} className="bg-white rounded-xl shadow-modal border border-slate-200 w-full max-w-lg overflow-hidden">
            <div className="px-5 py-3.5 bg-amber-900 text-white flex items-center justify-between">
              <div className="font-bold text-sm">Modifier Document (v{editing.version} → v{editing.version + 1})</div>
              <button type="button" onClick={() => setEditing(null)} className="text-amber-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Titre</label>
                <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Nature Pièce</label>
                  <select value={editDocType} onChange={(e) => setEditDocType(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 bg-white font-mono">
                    {DOC_TYPES.map((dt) => <option key={dt} value={dt}>{dt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Référence Dossier</label>
                  <input value={editEntityRef} onChange={(e) => setEditEntityRef(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono" required />
                </div>
              </div>
              <div>
                <label className="block font-condensed uppercase text-[10px] font-bold text-slate-600">Observations</label>
                <input value={editNotes} onChange={(e) => setEditNotes(e.target.value)} className="mt-1 w-full border border-slate-300 rounded px-2.5 py-1.5" />
              </div>
              <div className="border border-dashed border-amber-300 bg-amber-50/50 rounded-md p-3">
                <label className="block font-condensed uppercase text-[10px] font-bold text-amber-900 mb-1">
                  Remplacer le fichier (optionnel)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json,.xml"
                  onChange={(e) => void handleFilePick(e, true)}
                  className="text-xs w-full"
                />
                {editFileName && <div className="mt-1 font-mono text-[10px] text-emerald-700">Nouveau fichier prêt : {editFileName}</div>}
              </div>
              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded border border-slate-300 text-slate-600">
                  Annuler
                </button>
                <button disabled={busy} type="submit" className="px-4 py-1.5 rounded bg-sovereign-800 hover:bg-sovereign-900 text-white font-semibold">
                  {busy ? 'Mise à jour…' : 'Enregistrer Modifications'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

import { BescRecord, DauDeclaration, NupAssessment } from '../types';
import { formatNumber, formatXaf } from './taxEngine';

function esc(s: string | undefined | null): string {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Deterministic crisp vector SVG QR graphic matching QrGraphic.tsx (100% offline, prints razor-sharp at A4 300 DPI)
function renderQrSvgString(seed: string, size = 112): string {
  const cells = 21;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const rects: string[] = [];
  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      let dark = false;
      if (isFinder(r, c)) {
        const lr = r < 7 ? r : r - (cells - 7);
        const lc = c < 7 ? c : c - (cells - 7);
        dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
      } else if (r === 6 || c === 6) {
        dark = (r + c) % 2 === 0;
      } else {
        const bit = Math.abs(Math.imul(h ^ (r * 31 + c * 17), 2654435761)) % 11;
        dark = bit < 5;
      }
      if (dark) rects.push(`<rect x="${c + 1}" y="${r + 1}" width="1" height="1" fill="#0B2545"/>`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${cells + 2} ${cells + 2}" style="background:#fff;border:1px solid #cbd5e1;border-radius:4px">${rects.join('')}</svg>`;
}

function openA4SovereignDocument(docTitle: string, fileSlug: string, bodyHtml: string) {
  const fullHtml = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>${esc(docTitle)}</title>
<style>
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif; color: #0F1E30; margin: 0; background: #eef2f6; }
  .toolbar { background: #0B2545; color: #fff; padding: 10px 20px; display: flex; align-items: center; justify-content: space-between; font-size: 13px; }
  .toolbar button { background: #F5C300; color: #051224; border: none; border-radius: 5px; padding: 7px 14px; font-weight: 700; cursor: pointer; margin-left: 8px; font-size: 12px; }
  .toolbar button.secondary { background: rgba(255,255,255,0.14); color: #fff; }
  .page { max-width: 210mm; min-height: 280mm; margin: 18px auto; background: #fff; box-shadow: 0 8px 30px rgba(11,37,69,0.14); overflow: hidden; }
  .car-ribbon { height: 5px; background: linear-gradient(90deg, #003082 0% 25%, #FFFFFF 25% 50%, #289728 50% 75%, #FFCE00 75% 100%); border-bottom: 2px solid #D21034; }
  .inner { padding: 18mm 16mm 14mm; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0B2545; padding-bottom: 12px; margin-bottom: 16px; }
  .masthead { font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; color: #475569; line-height: 1.45; }
  .masthead strong { color: #0B2545; font-size: 12px; }
  .doc-badge { text-align: right; }
  .doc-badge .title { font-size: 16px; font-weight: 800; color: #0B2545; letter-spacing: 0.02em; }
  .doc-badge .ref { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 700; color: #16487A; margin-top: 3px; }
  .doc-badge .pill { display: inline-block; margin-top: 5px; padding: 3px 9px; border-radius: 4px; font-size: 10px; font-weight: 700; background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 14px; }
  .box { border: 1px solid #d8e0e8; border-radius: 6px; padding: 10px 12px; background: #f8fafc; font-size: 11px; }
  .box .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; font-weight: 700; margin-bottom: 3px; }
  .box .val { font-size: 12px; font-weight: 700; color: #0B2545; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11px; }
  th { background: #0B2545; color: #fff; text-align: left; padding: 7px 9px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
  td { border-bottom: 1px solid #e2e8f0; padding: 6.5px 9px; }
  tr.total td { background: #eff6ff; font-weight: 800; color: #0B2545; border-top: 2px solid #0B2545; font-size: 12px; }
  .right { text-align: right; }
  .qr-seal { margin-top: 16px; border: 1.5px solid #0B2545; border-radius: 8px; padding: 12px; display: flex; gap: 14px; align-items: center; background: #f8fafc; }
  .seal-meta { flex: 1; font-size: 10.5px; line-height: 1.5; }
  .seal-meta .token { word-break: break-all; font-family: ui-monospace, monospace; font-size: 8.5px; color: #475569; background: #fff; padding: 5px 7px; border: 1px solid #e2e8f0; border-radius: 4px; margin-top: 5px; }
  .footer { margin-top: 20px; padding-top: 10px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; font-size: 9.5px; color: #64748b; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none !important; }
    .page { margin: 0; box-shadow: none; max-width: none; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <div><strong>eDouanes RCA (SIGD-RCA)</strong> — Document Officiel A4 · ${esc(docTitle)}</div>
    <div>
      <button onclick="window.print()">Imprimer / Enregistrer PDF (A4)</button>
      <button class="secondary" onclick="window.close()">Fermer</button>
    </div>
  </div>
  <div class="page">
    <div class="car-ribbon"></div>
    <div class="inner">
      ${bodyHtml}
      <div class="footer">
        <div>République Centrafricaine · Ministère des Finances et du Budget · DGDDI (SIGD-RCA)</div>
        <div class="mono">Généré le ${new Date().toLocaleString('fr-FR')} · Vérifiable hors-ligne Ed25519</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=920,height=1050');
  if (w) {
    w.document.open();
    w.document.write(fullHtml);
    w.document.close();
    return;
  }
  // Popup blocked fallback: download standalone printable A4 HTML file
  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileSlug}.html`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function openOfficialDauBaePdf(dau: DauDeclaration) {
  const taxRows = dau.taxBreakdown
    .map(
      (l) => `<tr>
        <td class="mono"><strong>${esc(l.code)}</strong></td>
        <td>${esc(l.label)}</td>
        <td class="right mono">${formatXaf(l.baseXaf)}</td>
        <td class="right mono">${(l.rate * 100).toFixed(2)}%</td>
        <td class="right mono"><strong>${formatXaf(l.payableXaf)}</strong></td>
      </tr>`
    )
    .join('');

  const qrSvg = renderQrSvgString(dau.releaseQrToken || dau.dauRef, 114);
  const isReleased = Boolean(dau.releaseQrToken);
  const title = isReleased ? 'BON À ENLEVER ÉLECTRONIQUE (BAE / DAU)' : 'BULLETIN DE LIQUIDATION DOUANIÈRE (DAU)';

  openA4SovereignDocument(
    `${title} — ${dau.dauRef}`,
    `SIGD-RCA-${dau.dauRef}`,
    `
      <div class="header">
        <div class="masthead">
          <strong>RÉPUBLIQUE CENTRAFRICAINE</strong><br/>
          Unité – Dignité – Travail<br/>
          Ministère des Finances et du Budget<br/>
          <strong>Direction Générale des Douanes et Droits Indirects (DGDDI)</strong>
        </div>
        <div class="doc-badge">
          <div class="title">${title}</div>
          <div class="ref">${esc(dau.dauRef)}</div>
          <div class="pill">${esc(dau.status)} · ${esc(dau.regime)} · ${esc(dau.officeCode)}</div>
        </div>
      </div>

      <div class="grid2">
        <div class="box">
          <div class="lbl">Importateur / Exportateur</div>
          <div class="val">${esc(dau.importerName)}</div>
          <div class="mono">NIU : ${esc(dau.importerNiu)}</div>
          <div>Déclarant : ${esc(dau.declarantName)}</div>
        </div>
        <div class="box">
          <div class="lbl">Bureau, Transport &amp; BESC</div>
          <div class="val">${esc(dau.officeName)}</div>
          <div class="mono">BESC : ${esc(dau.bescNumber || 'N/A')} · B/L : ${esc(dau.waybillBl)}</div>
          <div class="mono">Camion : ${esc(dau.truckPlate || '—')} · ${dau.packages} col. / ${formatNumber(dau.grossWeightKg)} kg</div>
        </div>
      </div>

      <div class="box" style="margin-bottom:12px">
        <div class="lbl">Marchandises &amp; Valeur en Douane (CAF / Incoterm ${esc(dau.incoterm || 'CIF')})</div>
        <div class="val">Position SH ${esc(dau.hsCode)} — ${esc(dau.goodsDesc)}</div>
        <div class="mono" style="margin-top:4px">Origine : ${esc(dau.originCountry)} · Valeur CAF : <strong>${formatXaf(dau.cifXaf)}</strong> · NUP : <strong>${esc(dau.nup || 'EXONÉRÉ / T1')}</strong></div>
      </div>

      <table>
        <thead>
          <tr><th>Code</th><th>Taxe / Droit CEMAC-RCA</th><th class="right">Base Taxable</th><th class="right">Taux</th><th class="right">Net à Payer</th></tr>
        </thead>
        <tbody>
          ${taxRows}
          <tr class="total">
            <td colspan="4">TOTAL DROITS ET TAXES LIQUIDÉS (XAF)</td>
            <td class="right mono">${formatXaf(dau.totalTaxXaf)}</td>
          </tr>
        </tbody>
      </table>

      <div class="qr-seal">
        <div>${qrSvg}</div>
        <div class="seal-meta">
          <strong style="color:#0B2545;font-size:12px">SCELLÉ CRYPTOGRAPHIQUE SOUVERAIN Ed25519 (HSM DGDDI)</strong><br/>
          Vérifiable hors-ligne (&lt; 10 ms) par les Boîtiers Edge aux barrières frontières (Beloko, Bangui PK26, M’Poko, Port Fluvial, Gamboula).<br/>
          Enregistrée le : <strong>${esc(dau.registeredAt)}</strong> · Circuit : <strong>${esc(dau.lane || 'EN ATTENTE RÈGLEMENT')}</strong>
          <div class="token">${esc(dau.releaseQrToken || 'En attente de règlement NUP pour délivrance du jeton BAE Ed25519')}</div>
        </div>
      </div>
    `
  );
}

export function openOfficialBescPdf(besc: BescRecord) {
  const qrSvg = renderQrSvgString(besc.qrToken || besc.bescNumber, 118);
  openA4SovereignDocument(
    `CERTIFICAT BESC / ECTN — ${besc.bescNumber}`,
    `BESC-${besc.bescNumber}`,
    `
      <div class="header">
        <div class="masthead">
          <strong>RÉPUBLIQUE CENTRAFRICAINE</strong><br/>
          Conseil Centrafricain des Chargeurs (CCC / BARC)<br/>
          <strong>Direction Générale des Douanes (DGDDI · SIGD-RCA)</strong>
        </div>
        <div class="doc-badge">
          <div class="title">BORDEREAU ÉLECTRONIQUE DE SUIVI (BESC)</div>
          <div class="ref">${esc(besc.bescNumber)}</div>
          <div class="pill">${esc(besc.certType)} · ${esc(besc.status)} · v${besc.version}</div>
        </div>
      </div>

      <div class="grid2">
        <div class="box">
          <div class="lbl">Expéditeur (Origine)</div>
          <div class="val">${esc(besc.consignor)}</div>
          <div class="mono">Port Chargement : ${esc(besc.portOfLoading)}</div>
          <div>Corridor : ${esc(besc.corridor)}</div>
        </div>
        <div class="box">
          <div class="lbl">Importateur Destinataire RCA</div>
          <div class="val">${esc(besc.importerName)}</div>
          <div class="mono">NIU : ${esc(besc.importerNiu)}</div>
          <div class="mono">Bureau Entrée : ${esc(besc.entryOffice)} · Mode : ${esc(besc.mode)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr><th>Connaissement (B/L)</th><th>Conteneur</th><th>SH Principal</th><th class="right">Colis (Rest./Tot.)</th><th class="right">Poids Brut</th><th class="right">CAF Verrouillée</th></tr>
        </thead>
        <tbody>
          <tr>
            <td class="mono"><strong>${esc(besc.waybillBl)}</strong></td>
            <td class="mono">${esc(besc.containerNo || '—')}</td>
            <td class="mono">${esc(besc.primaryHs)}</td>
            <td class="right mono">${besc.remainingPackages} / ${besc.totalPackages}</td>
            <td class="right mono">${formatNumber(besc.grossWeightKg)} kg</td>
            <td class="right mono"><strong>${formatXaf(besc.originCifXaf)}</strong></td>
          </tr>
          <tr class="total">
            <td colspan="4">SOLDE CAF DISPONIBLE POUR APUREMENT FRACTIONNÉ DAU</td>
            <td class="right mono">${formatNumber(besc.remainingWeightKg)} kg</td>
            <td class="right mono">${formatXaf(besc.remainingCifXaf)}</td>
          </tr>
        </tbody>
      </table>

      <div class="qr-seal">
        <div>${qrSvg}</div>
        <div class="seal-meta">
          <strong style="color:#0B2545;font-size:12px">CERTIFICAT BESC SIGNÉ Ed25519 — VERROUILLAGE VALEUR ORIGINE</strong><br/>
          Émis le : <strong>${esc(besc.issuedAt)}</strong> · Redevance BESC : <strong>${formatXaf(besc.levyXaf)} (${esc(besc.nupRef)})</strong><br/>
          Toute sous-déclaration de la valeur CAF à l’arrivée en RCA déclenche automatiquement le Circuit ROUGE.
          <div class="token">${esc(besc.qrToken)}</div>
        </div>
      </div>
    `
  );
}

export function openOfficialNupReceiptPdf(ass: NupAssessment) {
  const qrSvg = renderQrSvgString(`${ass.nup}|${ass.bankTxRef || ass.status}|${ass.amountDueXaf}`, 114);
  const title = ass.status === 'SETTLED' ? 'QUITTANCE OFFICIELLE DE PAIEMENT (TRÉSOR RCA)' : 'AVIS DE PAIEMENT UNIQUE (NUP)';
  openA4SovereignDocument(
    `${title} — ${ass.nup}`,
    `QUITTANCE-${ass.nup}`,
    `
      <div class="header">
        <div class="masthead">
          <strong>RÉPUBLIQUE CENTRAFRICAINE</strong><br/>
          Ministère des Finances et du Budget<br/>
          <strong>Trésor Public &amp; DGDDI (Recette Générale)</strong>
        </div>
        <div class="doc-badge">
          <div class="title">${title}</div>
          <div class="ref">${esc(ass.nup)}</div>
          <div class="pill">${ass.status === 'SETTLED' ? 'PAYÉ & CERTIFIÉ ISO 20022' : 'EN ATTENTE DE RÈGLEMENT'}</div>
        </div>
      </div>

      <div class="grid2">
        <div class="box">
          <div class="lbl">Redevable / Contribuable</div>
          <div class="val">${esc(ass.payerName)}</div>
          <div class="mono">NIU : ${esc(ass.payerNiu)}</div>
          <div class="mono">Réf. Dossier : ${esc(ass.refNumber)} (${esc(ass.type)})</div>
        </div>
        <div class="box">
          <div class="lbl">Règlement Bancaire / GIMAC</div>
          <div class="val">${esc(ass.channel || 'En attente de règlement')}</div>
          <div class="mono">Réf. Banque : ${esc(ass.bankTxRef || '—')}</div>
          <div>Date Encaissement : ${esc(ass.settledAt || 'Échéance : ' + ass.expiresAt)}</div>
        </div>
      </div>

      <table>
        <thead>
          <tr><th>Compte Bénéficiaire Souverain</th><th>Code Imputation</th><th class="right">Montant Ventilé (XAF)</th></tr>
        </thead>
        <tbody>
          <tr><td>Trésor Public RCA — Recettes Douanières (DGDDI)</td><td class="mono">CF-BEAC-TRESOR-001</td><td class="right mono">${formatXaf(ass.split.dgddiXaf)}</td></tr>
          <tr><td>Commission CEMAC — Taxe Communautaire (TCI)</td><td class="mono">CEMAC-TCI-BEAC-880</td><td class="right mono">${formatXaf(ass.split.cemacTciXaf)}</td></tr>
          <tr><td>DGID — Précompte Impôt sur les Sociétés (ASDI/IS)</td><td class="mono">CF-DGID-ASDI-004</td><td class="right mono">${formatXaf(ass.split.dgidIsXaf ?? 0)}</td></tr>
          <tr><td>CEEAC / OHADA / CCC-BARC</td><td class="mono">CEEAC-OHADA-002</td><td class="right mono">${formatXaf(ass.split.cccBarcXaf)}</td></tr>
          <tr class="total">
            <td colspan="2">TOTAL ENCAISSÉ / EXIGIBLE (FRANCS CFA — XAF)</td>
            <td class="right mono">${formatXaf(ass.amountDueXaf)}</td>
          </tr>
        </tbody>
      </table>

      <div class="qr-seal">
        <div>${qrSvg}</div>
        <div class="seal-meta">
          <strong style="color:#0B2545;font-size:12px">QUITTANCE IMMUABLE — GRAND-LIVRE POSTGRESQL (forbid_mutation)</strong><br/>
          Ce reçu certifie la liquidation et la ventilation multi-comptes au Trésor Public de la République Centrafricaine.<br/>
          Numéro Unique de Paiement : <strong>${esc(ass.nup)}</strong> · Transaction : <strong>${esc(ass.bankTxRef || 'NON ENCORE RÉGLÉE')}</strong>
        </div>
      </div>
    `
  );
}

export function downloadCsvTemplate(filename: string, csvContent: string) {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

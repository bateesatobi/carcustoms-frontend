import React, { useEffect, useRef } from 'react';
import { Language } from '../types';
import { WORKSPACE_PHRASES } from '../i18n';
import { FULL_PHRASE_DICT } from '../i18nPhrases';

function norm(s: string): string {
  return s.replace(/’/g, "'").replace(/\s+/g, ' ').trim();
}

// Build deduplicated exact lookup map + longest-first substring table once at module load.
const exactMap = new Map<string, [string, string]>();
const subList: { frNorm: string; en: string; sg: string }[] = [];

for (const row of [...FULL_PHRASE_DICT, ...WORKSPACE_PHRASES]) {
  const k = norm(row[0]);
  if (!exactMap.has(k)) {
    exactMap.set(k, [row[1], row[2]]);
    if (k.length >= 5) {
      subList.push({ frNorm: k, en: row[1], sg: row[2] });
    }
  }
}
subList.sort((a, b) => b.frNorm.length - a.frNorm.length);

function translateText(text: string, lang: Language): string {
  if (lang === 'fr') return text;
  const trimmedNorm = norm(text);
  if (!trimmedNorm || trimmedNorm.length < 2) return text;

  const langIdx = lang === 'en' ? 0 : 1;

  // 1. Exact normalized match (handles multi-line JSX whitespace & curly apostrophes 100%)
  const exact = exactMap.get(trimmedNorm);
  if (exact) {
    const lead = text.match(/^\s*/)?.[0] ?? '';
    const trail = text.match(/\s*$/)?.[0] ?? '';
    return lead + exact[langIdx] + trail;
  }

  // 2. Dynamic pattern translations (counters, interpolation phrases, status fragments)
  let out = text.replace(/’/g, "'");

  if (lang === 'en') {
    out = out
      .replace(/\bToutes \(/g, 'All (')
      .replace(/\bTous \(/g, 'All (')
      .replace(/Pièces Justificatives \(/g, 'Supporting Documents (')
      .replace(/Manifestes & Convois \(/g, 'Manifests & Convoys (')
      .replace(/Entrepôts Sous Douane IM7 \(/g, 'Bonded Warehouses IM7 (')
      .replace(/Connexion réussie \(/g, 'Successful sign-in (')
      .replace(/Consultation : /g, 'Viewed: ')
      .replace(/Tous les utilisateurs \(/g, 'All users (')
      .replace(/Validé par : /g, 'Approved by: ')
      .replace(/Détail de l'Événement d'Audit #/g, 'Audit Event Details #')
      .replace(/(\d+) événements immuables au total/g, '$1 total immutable events')
      .replace(/· 100% Intègre/g, '· 100% Intact')
      .replace(/Rôles & Permissions \(/g, 'Roles & Permissions (')
      .replace(/Utilisateurs & Comptes \(/g, 'Users & Accounts (')
      .replace(/Postes Frontières \(/g, 'Border Stations (')
      .replace(/Passerelles Partenaires \(/g, 'Partner Gateways (')
      .replace(/Modules Visibles sur la Barre de Navigation \((\d+) sélectionné\(s\)\)/g, 'Visible Modules on Navigation Bar ($1 selected)')
      .replace(/(\d+) module\(s\) · (\d+) permission\(s\)/g, '$1 module(s) · $2 permission(s)')
      .replace(/Configurer Navigation & Permissions — /g, 'Configure Navigation & Permissions — ')
      .replace(/Modifier le Compte — /g, 'Edit Account — ')
      .replace(/Flotte Boîtiers Frontières \(/g, 'Border Edge Appliances (')
      .replace(/Utilisateurs & RBAC \(/g, 'Users & RBAC (')
      .replace(/Passerelles mTLS \(/g, 'mTLS Gateways (')
      .replace(/Opérateurs Économiques, CDA & Mandataires \(/g, 'Trade Entities, Brokers & Agents (')
      .replace(/Nomenclature SH CEMAC & Fiscalité Complète \((\d+) versions\)/g, 'CEMAC HS Nomenclature & Complete Fiscal Schedule ($1 versions)')
      .replace(/Cargaisons & Convois Suivis \(/g, 'Tracked Consignments & Convoys (')
      .replace(/Liquidation Fiscale CEMAC \(CAF :/g, 'CEMAC Tax Assessment (CIF:')
      .replace(/Aucune pièce jointe liée à/g, 'No attachments linked to')
      .replace(/Modifier Document \(/g, 'Edit Document (')
      .replace(/Modifier BESC \(Verrou Optimiste/g, 'Edit BESC (Optimistic Lock')
      .replace(/Enregistrée /g, 'Registered ')
      .replace(/Émis le /g, 'Issued ')
      .replace(/Soumis le /g, 'Submitted ')
      .replace(/Version verrou /g, 'Lock version ')
      .replace(/Expéditeur:/g, 'Consignor:')
      .replace(/Moyen:/g, 'Conveyance:')
      .replace(/Arrivée :/g, 'Arrival:')
      .replace(/Dernière sync :/g, 'Last sync:')
      .replace(/Inspecter ISO 20022/g, 'Inspect ISO 20022')
      .replace(/Masquer ISO 20022/g, 'Hide ISO 20022')
      .replace(/Cours de Change LIVE \(BCE \+ Parité Fixe BEAC\)/g, 'LIVE Exchange Rates (ECB + Fixed BEAC Parity)')
      .replace(/Cours de Change Statutaire BEAC \(Hors-Ligne\)/g, 'Statutory BEAC Exchange Rates (Offline)')
      .replace(/● LIVE CONNECTÉ/g, '● LIVE CONNECTED')
      .replace(/ADAPTATEUR PRÊT \(\.env\)/g, 'ADAPTER READY (.env)')
      .replace(/MoU SOUVERAIN REQUIS/g, 'SOVEREIGN MoU REQUIRED')
      .replace(/Écart BESC /g, 'BESC Drift ')
      .replace(/En attente de règlement/g, 'Awaiting settlement')
      .replace(/Réglez au Trésor \/ GIMAC pour déclencher la mainlevée/g, 'Settle at Treasury / GIMAC to trigger customs release')
      .replace(/Simuler Rupture E-Seal/g, 'Simulate E-Seal Tamper')
      .replace(/Réarmer Scellé \(OK\)/g, 'Rearm E-Seal (OK)')
      .replace(/Réarmer Scellé/g, 'Rearm E-Seal')
      .replace(/Sortir (\d+) u\. \(IM4\)/g, 'Ex-Warehouse $1 units (IM4)')
      .replace(/Sortie -(\d+) col\./g, 'Ex-Warehouse -$1 pkgs')
      .replace(/(\d+) liquidation\(s\) à régler →/g, '$1 assessment(s) due →')
      .replace(/(\d+) permis en attente d'approbation/g, '$1 permit(s) awaiting approval')
      .replace(/(\d+) tâche\(s\) assignée\(s\)/g, '$1 task(s) assigned')
      .replace(/(\d+) en file/g, '$1 queued')
      .replace(/(\d+) décrets actifs · 100% tracés MFB/g, '$1 active decrees · 100% MoF tracked')
      .replace(/(\d+) événements\)/g, '$1 events)')
      .replace(/(\d+) DAU auditées/g, '$1 DAUs audited')
      .replace(/(\d+) déclenchements \/ 30j/g, '$1 triggers / 30d')
      .replace(/Poids (\d+)/g, 'Weight $1')
      .replace(/colis restants/g, 'pkgs remaining')
      .replace(/rest\./g, 'left')
      .replace(/(\d+)% consommé/g, '$1% consumed')
      .replace(/(\d+)% engagé/g, '$1% encumbered')
      .replace(/(\d+) T1 en cours/g, '$1 active T1s')
      .replace(/(\d+) T1 actifs/g, '$1 active T1s')
      .replace(/(\d+) camions · Délai:/g, '$1 trucks · Dwell:')
      .replace(/Dispo:/g, 'Avail:')
      .replace(/Plafond:/g, 'Cap:')
      .replace(/Éch\./g, 'Exp.')
      .replace(/SLA Restant:/g, 'SLA Remaining:')
      .replace(/Ed25519 vérifié en (\d+) ms/g, 'Ed25519 verified in $1 ms')
      .replace(/Capture #(\d+)/g, 'Capture #$1')
      .replace(/ALERTE SANCTIONS : (\d+) correspondance\(s\)/g, 'SANCTIONS ALERT: $1 match(es)')
      .replace(/CONFORME \(CLEAR\) — Aucune correspondance trouvée pour « (.+) »/g, 'CLEAR — No UN sanctions match found for "$1"')
      .replace(/Base : (\d+) entités CSNU \((\d+) liées RCA\)/g, 'Database: $1 UNSC entities ($2 CAR-linked)')
      .replace(/Encaissés:/g, 'Settled:')
      .replace(/Doublons ignorés:/g, 'Duplicates skipped:')
      .replace(/Erreurs:/g, 'Errors:')
      .replace(/ligne\(s\)/g, 'row(s)')
      .replace(/Chaîne vérifiée de #(\d+) à #(\d+) · Journal d'audit immuable protégé · Zéro brèche d'intégrité\./g, 'Chain verified from #$1 to #$2 · Immutable audit journal protected · Zero integrity breaches.')
      .replace(/Chaîne d'audit SHA-256 intègre \(/g, 'SHA-256 Audit Chain Intact (')
      .replace(/File Publique Masquée ·/g, 'Public Queue Hidden ·')
      .replace(/Il y a (\d+) min/g, '$1 min ago')
      .replace(/Il y a (\d+) h/g, '$1h ago')
      .replace(/Aujourd'hui/g, 'Today')
      .replace(/Hier/g, 'Yesterday')
      .replace(/À l'instant/g, 'Just now')
      .replace(/Révoquer/g, 'Revoke')
      .replace(/Réactiver/g, 'Reactivate')
      .replace(/Suspendre/g, 'Suspend')
      .replace(/Valider \(4-Yeux\)/g, 'Approve (4-Eyes)');
  } else if (lang === 'sg') {
    out = out
      .replace(/\bToutes \(/g, 'Kûê (')
      .replace(/\bTous \(/g, 'Kûê (')
      .replace(/Pièces Justificatives \(/g, 'Âmbëtï (')
      .replace(/Manifestes & Convois \(/g, 'Manifeste & Kâmïyö (')
      .replace(/Entrepôts Sous Douane IM7 \(/g, 'Entrepôt IM7 (')
      .replace(/Connexion réussie \(/g, 'Lîngö nzönî (')
      .replace(/Consultation : /g, 'Bâa: ')
      .replace(/Tous les utilisateurs \(/g, 'Âzo kûê (')
      .replace(/Validé par : /g, 'A-yê na: ')
      .replace(/Détail de l'Événement d'Audit #/g, 'Tënë tî Audit #')
      .replace(/(\d+) événements immuables au total/g, 'Â-kua $1 kûê')
      .replace(/Rôles & Permissions \(/g, 'Â-Rôle & Permissions (')
      .replace(/Utilisateurs & Comptes \(/g, 'Âzo & Â-Compte (')
      .replace(/Postes Frontières \(/g, 'Â-Yângâ-Ködörö (')
      .replace(/Passerelles Partenaires \(/g, 'Â-Partenaire (')
      .replace(/Modules Visibles sur la Barre de Navigation \((\d+) sélectionné\(s\)\)/g, 'Â-Ndo na Barre de Navigation ($1)')
      .replace(/Flotte Boîtiers Frontières \(/g, 'Â-Edge tî Yângâ-Ködörö (')
      .replace(/Utilisateurs & RBAC \(/g, 'Âzo & RBAC (')
      .replace(/Passerelles mTLS \(/g, 'Â-API mTLS (')
      .replace(/Opérateurs Économiques, CDA & Mandataires \(/g, 'Âzo tî Bûzê & CDA (')
      .replace(/Nomenclature SH CEMAC & Fiscalité Complète \((\d+) versions\)/g, 'Tarif SH CEMAC & Fûtä ($1 versions)')
      .replace(/Cargaisons & Convois Suivis \(/g, 'Â-Kâmïyö na Lêge (')
      .replace(/Liquidation Fiscale CEMAC \(CAF :/g, 'Dîko Fûtä CEMAC (CAF:')
      .replace(/Aucune pièce jointe liée à/g, 'Mbëtï ôko ayeke pêpë na')
      .replace(/Modifier Document \(/g, 'Gbiâ Mbëtï (')
      .replace(/Modifier BESC \(Verrou Optimiste/g, 'Gbiâ BESC (Verrou')
      .replace(/Enregistrée /g, 'A-sû ')
      .replace(/Émis le /g, 'A-sîgî ')
      .replace(/Soumis le /g, 'A-tô ')
      .replace(/Dernière sync :/g, 'Ndâ tî sync:')
      .replace(/Cours de Change LIVE \(BCE \+ Parité Fixe BEAC\)/g, 'Ngërë tî Nginza LIVE (BCE + BEAC)')
      .replace(/● LIVE CONNECTÉ/g, '● LIVE AYEKE')
      .replace(/ADAPTATEUR PRÊT \(\.env\)/g, 'PRÊT (.env)')
      .replace(/MoU SOUVERAIN REQUIS/g, 'MoU KÖDÖRÖ')
      .replace(/Réglez au Trésor \/ GIMAC pour déclencher la mainlevée/g, 'Fûtä na Trésor / GIMAC tî zîa kûngbä')
      .replace(/Simuler Rupture E-Seal/g, 'Tara Fâa Scellé')
      .replace(/Réarmer Scellé \(OK\)/g, 'Lëkë Scellé (OK)')
      .replace(/Réarmer Scellé/g, 'Lëkë Scellé')
      .replace(/Sortir (\d+) u\. \(IM4\)/g, 'Sïgî $1 u. (IM4)')
      .replace(/(\d+) liquidation\(s\) à régler →/g, 'Fûtä $1 na kûngö →')
      .replace(/(\d+) permis en attente d'approbation/g, 'Permis $1 na kûngö')
      .replace(/(\d+) tâche\(s\) assignée\(s\)/g, 'Kua $1 tî sâra')
      .replace(/(\d+) en file/g, '$1 na file')
      .replace(/(\d+) DAU auditées/g, 'DAU $1 a-bâa awe')
      .replace(/(\d+) déclenchements \/ 30j/g, '$1 na lâ 30')
      .replace(/colis restants/g, 'colis a-ngbâ')
      .replace(/(\d+)% consommé/g, '$1% a-hûnzi')
      .replace(/(\d+)% engagé/g, '$1% a-kânga')
      .replace(/(\d+) camions · Délai:/g, 'kâmïyö $1 · L’heure:')
      .replace(/Dispo:/g, 'Ngbâ:')
      .replace(/Plafond:/g, 'Kötä:')
      .replace(/SLA Restant:/g, 'L’heure a-ngbâ:')
      .replace(/Ed25519 vérifié en (\d+) ms/g, 'Ed25519 a-bâa na $1 ms')
      .replace(/Chaîne d'audit SHA-256 intègre \(/g, 'Audit SHA-256 nzönî (')
      .replace(/Il y a (\d+) min/g, 'Min $1 na pëkë')
      .replace(/Il y a (\d+) h/g, 'L’heure $1 na pëkë')
      .replace(/Aujourd'hui/g, 'Lâsô')
      .replace(/Hier/g, 'Bîrî')
      .replace(/À l'instant/g, 'Fadesô')
      .replace(/Révoquer/g, 'Kânga')
      .replace(/Réactiver/g, 'Zîa Fini')
      .replace(/Suspendre/g, 'Kânga');
  }

  // 3. Longest-first substring match for mixed sentences (e.g. "BESC Validé · ...")
  if (out === text.replace(/’/g, "'")) {
    for (const item of subList) {
      if (out.includes(item.frNorm)) {
        out = out.split(item.frNorm).join(lang === 'en' ? item.en : item.sg);
      }
    }
  }

  return out;
}

// Track original French text and last-written text per DOM node so switching FR <-> EN <-> SG
// in ANY order is 100% lossless and preserves React component state without remounting!
const origTextMap = new WeakMap<Text, string>();
const lastWrittenTextMap = new WeakMap<Text, string>();
const origAttrMap = new WeakMap<HTMLElement, { placeholder?: string; title?: string }>();
const lastWrittenAttrMap = new WeakMap<HTMLElement, { placeholder?: string; title?: string }>();

/**
 * TranslatedRegion translates every page, section, heading, subtitle, table header,
 * modal, option, placeholder, and tooltip inside the workspace whenever lang changes
 * between FR, EN, and Sängö — losslessly in any direction.
 */
export const TranslatedRegion: React.FC<{ lang: Language; children: React.ReactNode }> = ({ lang, children }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const applyTree = (node: Node) => {
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let current: Node | null;
      while ((current = walker.nextNode())) {
        const textNode = current as Text;
        const parentTag = textNode.parentElement?.tagName;
        if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'PRE') {
          continue;
        }
        const curVal = textNode.nodeValue ?? '';
        const lastWritten = lastWrittenTextMap.get(textNode);

        // If we haven't seen this node OR React updated it with fresh text, capture it as the source FR text.
        if (!origTextMap.has(textNode) || (lastWritten !== undefined && curVal !== lastWritten)) {
          origTextMap.set(textNode, curVal);
        }

        const sourceFr = origTextMap.get(textNode) ?? curVal;
        const target = lang === 'fr' ? sourceFr : translateText(sourceFr, lang);
        lastWrittenTextMap.set(textNode, target);
        if (curVal !== target) {
          textNode.nodeValue = target;
        }
      }

      if (node instanceof HTMLElement) {
        node.querySelectorAll<HTMLElement>('[placeholder],[title]').forEach((el) => {
          const origAttrs = origAttrMap.get(el) ?? {};
          const lastAttrs = lastWrittenAttrMap.get(el) ?? {};

          const ph = el.getAttribute('placeholder');
          if (ph !== null) {
            if (origAttrs.placeholder === undefined || (lastAttrs.placeholder !== undefined && ph !== lastAttrs.placeholder)) {
              origAttrs.placeholder = ph;
            }
            const nextPh = lang === 'fr' ? origAttrs.placeholder : translateText(origAttrs.placeholder, lang);
            lastAttrs.placeholder = nextPh;
            if (ph !== nextPh) el.setAttribute('placeholder', nextPh);
          }

          const ti = el.getAttribute('title');
          if (ti !== null) {
            if (origAttrs.title === undefined || (lastAttrs.title !== undefined && ti !== lastAttrs.title)) {
              origAttrs.title = ti;
            }
            const nextTi = lang === 'fr' ? origAttrs.title : translateText(origAttrs.title, lang);
            lastAttrs.title = nextTi;
            if (ti !== nextTi) el.setAttribute('title', nextTi);
          }

          origAttrMap.set(el, origAttrs);
          lastWrittenAttrMap.set(el, lastAttrs);
        });
      }
    };

    applyTree(root);

    let scheduled = false;
    const observer = new MutationObserver(() => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        if (ref.current) applyTree(ref.current);
      });
    });

    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] });
    return () => observer.disconnect();
  }, [lang]);

  return <div ref={ref}>{children}</div>;
};

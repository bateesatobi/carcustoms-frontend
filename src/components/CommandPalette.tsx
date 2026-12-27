import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, FileText, MapPin, Package, Receipt, Search, ShieldCheck, X } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { I18N, tr } from '../i18n';
import { formatXaf } from '../utils/taxEngine';

export const CommandPalette: React.FC = () => {
  const { lang, commandOpen, setCommandOpen, declarations, bescs, tracking, assessments, tariffs, setScreen } = useApp();
  const i18n = I18N[lang];
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === 'Escape' && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandOpen, setCommandOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items: { id: string; group: string; title: string; subtitle: string; icon: React.ReactNode; go: () => void }[] = [];

    declarations
      .filter(
        (d) =>
          !q ||
          d.dauRef.toLowerCase().includes(q) ||
          d.importerName.toLowerCase().includes(q) ||
          d.importerNiu.toLowerCase().includes(q) ||
          d.hsCode.includes(q)
      )
      .slice(0, 4)
      .forEach((d) =>
        items.push({
          id: d.id,
          group: i18n.navDeclarations,
          title: d.dauRef,
          subtitle: `${d.importerName} · ${formatXaf(d.totalTaxXaf)}`,
          icon: <FileText className="w-4 h-4 text-sovereign-800" />,
          go: () => setScreen('declarations'),
        })
      );

    bescs
      .filter(
        (b) =>
          !q ||
          b.bescNumber.toLowerCase().includes(q) ||
          b.waybillBl.toLowerCase().includes(q) ||
          b.importerName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((b) =>
        items.push({
          id: b.id,
          group: i18n.navBesc,
          title: b.bescNumber,
          subtitle: `${b.waybillBl} · Solde ${b.remainingPackages}/${b.totalPackages} colis`,
          icon: <Package className="w-4 h-4 text-emerald-700" />,
          go: () => setScreen('besc'),
        })
      );

    assessments
      .filter((a) => !q || a.nup.toLowerCase().includes(q) || a.refNumber.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((a) =>
        items.push({
          id: a.id,
          group: i18n.navPayments,
          title: a.nup,
          subtitle: `${a.payerName} · ${formatXaf(a.amountDueXaf)} (${a.status})`,
          icon: <Receipt className="w-4 h-4 text-amber-700" />,
          go: () => setScreen('payments'),
        })
      );

    tracking
      .filter(
        (tr) =>
          !q ||
          tr.containerOrPlate.toLowerCase().includes(q) ||
          tr.bescNumber.toLowerCase().includes(q) ||
          tr.eSealId.toLowerCase().includes(q) ||
          tr.currentLocationName.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((tr) =>
        items.push({
          id: tr.id,
          group: i18n.navTracking,
          title: tr.containerOrPlate,
          subtitle: `${tr.currentLocationName} · ${tr.eSealId}`,
          icon: <MapPin className="w-4 h-4 text-rose-600" />,
          go: () => setScreen('tracking'),
        })
      );

    tariffs
      .filter(
        (t) =>
          !q ||
          t.hsCode.includes(q) ||
          t.descriptionFr.toLowerCase().includes(q) ||
          t.descriptionEn.toLowerCase().includes(q)
      )
      .slice(0, 3)
      .forEach((t) =>
        items.push({
          id: `${t.hsCode}-${t.validFrom}`,
          group: i18n.navTariffAudit,
          title: `SH ${t.hsCode}`,
          subtitle: `${lang === 'en' && t.descriptionEn ? t.descriptionEn : t.descriptionFr} · TEC ${(t.tecRate * 100).toFixed(0)}%`,
          icon: <ShieldCheck className="w-4 h-4 text-sovereign-700" />,
          go: () => setScreen('tariff_audit'),
        })
      );

    return items;
  }, [query, declarations, bescs, tracking, assessments, tariffs, setScreen, lang, i18n]);

  if (!commandOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-sovereign-950/45 backdrop-blur-[2px] flex items-start justify-center pt-20 px-4"
      onClick={() => setCommandOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-xl shadow-modal border border-slate-200 overflow-hidden animate-view"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 bg-slate-50/60">
          <Search className="w-4 h-4 text-sovereign-800 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={i18n.searchPlaceholder}
            className="w-full bg-transparent text-sm text-[#102030] placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={() => setCommandOpen(false)}
            className="p-1 rounded hover:bg-slate-200/70 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              {tr(lang, 'Aucun résultat dans SIGD-RCA.', 'No results in SIGD-RCA.', 'Yê ôko ayeke pêpë na SIGD-RCA.')}
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                onClick={() => {
                  r.go();
                  setCommandOpen(false);
                }}
                className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-sovereign-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-md bg-slate-100 flex items-center justify-center shrink-0">
                    {r.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-sovereign-900">{r.title}</span>
                      <span className="text-[10px] font-condensed uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {r.group}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 truncate">{r.subtitle}</div>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
          <span>{tr(lang, 'Navigation instantanée SIGD-RCA · Index unifié DAU / BESC / NUP / SH', 'Instant SIGD-RCA Navigation · Unified DAU / BESC / NUP / HS Index', 'Gïngö hïo SIGD-RCA · DAU / BESC / NUP / SH')}</span>
          <span className="font-mono">{tr(lang, 'ESC pour fermer', 'ESC to close', 'ESC tî kânga')}</span>
        </div>
      </div>
    </div>
  );
};

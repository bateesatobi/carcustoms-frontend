import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { BescStatus, DauStatus, SelectivityLane } from '../types';
import { useApp } from '../store/AppContext';
import { BESC_STATUS_LABELS, DAU_STATUS_LABELS, LANE_LABELS, tr } from '../i18n';

export const LaneBadge: React.FC<{ lane?: SelectivityLane }> = ({ lane }) => {
  const { lang } = useApp();
  const labels = LANE_LABELS[lang];
  if (!lane) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
        <Clock className="w-3 h-3" /> {labels.PENDING}
      </span>
    );
  }
  const map: Record<SelectivityLane, { cls: string; icon: React.ReactNode }> = {
    GREEN: { cls: 'bg-[#E6F4EA] text-[#137333] border-[#B7E1C4]', icon: <CheckCircle2 className="w-3 h-3" /> },
    YELLOW: { cls: 'bg-[#FEF7E0] text-[#9A5B00] border-[#F6D77E]', icon: <FileSearch className="w-3 h-3" /> },
    RED: { cls: 'bg-[#FCE8E6] text-[#B31412] border-[#F5B7B1]', icon: <AlertTriangle className="w-3 h-3" /> },
    BLUE: { cls: 'bg-[#E8F0FE] text-[#174EA6] border-[#B8D1FB]', icon: <ShieldCheck className="w-3 h-3" /> },
  };
  const cfg = map[lane];
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${cfg.cls}`}>
      {cfg.icon}
      {labels[lane]}
    </span>
  );
};

export const DauStatusBadge: React.FC<{ status: DauStatus }> = ({ status }) => {
  const { lang } = useApp();
  const clsMap: Record<DauStatus, string> = {
    DRAFT: 'bg-slate-100 text-slate-700 border-slate-200',
    REGISTERED: 'bg-sky-50 text-sky-800 border-sky-200',
    ASSESSED: 'bg-amber-50 text-amber-800 border-amber-200',
    PAID: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    ROUTED: 'bg-blue-50 text-blue-800 border-blue-200',
    UNDER_INSPECTION: 'bg-rose-50 text-rose-800 border-rose-200',
    SUPPLEMENTARY_ASSESSED: 'bg-orange-100 text-orange-900 border-orange-300',
    RELEASED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    EXITED: 'bg-teal-100 text-teal-900 border-teal-300',
    CANCELLED: 'bg-slate-200 text-slate-600 border-slate-300',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${clsMap[status]}`}>
      {DAU_STATUS_LABELS[lang][status]}
    </span>
  );
};

export const BescStatusBadge: React.FC<{ status: BescStatus }> = ({ status }) => {
  const { lang } = useApp();
  const clsMap: Record<BescStatus, string> = {
    DRAFT: 'bg-slate-100 text-slate-600 border-slate-200',
    INVOICED: 'bg-amber-50 text-amber-800 border-amber-200',
    PAID: 'bg-sky-50 text-sky-800 border-sky-200',
    VALIDATED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    PARTIALLY_CONSUMED: 'bg-blue-50 text-blue-800 border-blue-200',
    CONSUMED: 'bg-slate-100 text-slate-700 border-slate-300',
    REVOKED: 'bg-red-100 text-red-800 border-red-300',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${clsMap[status]}`}>
      {BESC_STATUS_LABELS[lang][status]}
    </span>
  );
};

export const CryptoSealBadge: React.FC<{ label?: string }> = ({ label }) => {
  const { lang } = useApp();
  const text = label ?? tr(lang, 'Signé Ed25519 · HSM', 'Signed Ed25519 · HSM', 'Sîgî Ed25519 · HSM');
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-sovereign-900 text-white font-mono text-[10px] tracking-tight">
      <Lock className="w-2.5 h-2.5 text-gold-500" />
      {text}
    </span>
  );
};

export const DriftWarningPill: React.FC<{ pct: number }> = ({ pct }) => {
  const { lang } = useApp();
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FCE8E6] text-[#B31412] border border-[#F5B7B1] text-[11px] font-semibold">
      <ShieldAlert className="w-3 h-3" /> {tr(lang, 'Écart BESC', 'BESC Drift', 'Mbâgê BESC')} {pct}%
    </span>
  );
};

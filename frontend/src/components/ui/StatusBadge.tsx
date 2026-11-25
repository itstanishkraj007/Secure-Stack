export type StatusType =
  | 'PASS'
  | 'FAIL'
  | 'INCONCLUSIVE'
  | 'UNKNOWN'
  | 'NOT_CHECKED'
  | 'NOT_APPLICABLE'
  | 'ERROR'
  | 'HEURISTIC'
  | 'CLEARED'
  | 'PENDING'
  | 'ON_HOLD'
  | 'NOT_STARTED'
  | 'REJECTED'
  | 'ACTIVE'
  | 'EXPIRING_SOON'
  | 'UNDER_SCRUTINY'
  | 'MATURED'
  | 'RELEASED'
  | 'DRAFT'
  | 'SUBMITTED'
  | 'BLOCKED'
  | 'MOCK'
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'RESOLVED'
  | 'MAJOR'
  | 'MEDIUM'
  | 'LOW'
  | 'CRITICAL'
  | 'INFO'
  | 'CANDIDATE';

interface StatusBadgeProps {
  status: StatusType | string;
  size?: 'sm' | 'md';
}

const config: Record<string, { label: string; className: string; dot: string }> = {
  PASS: {
    label: 'PASS',
    className: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    dot: 'bg-emerald-700',
  },
  CLEARED: {
    label: 'CLEARED',
    className: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    dot: 'bg-emerald-700',
  },
  ACTIVE: {
    label: 'ACTIVE',
    className: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    dot: 'bg-emerald-700',
  },
  RESOLVED: {
    label: 'RESOLVED',
    className: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    dot: 'bg-emerald-700',
  },
  INFO: {
    label: 'INFO',
    className: 'bg-emerald-50 text-emerald-900 border border-emerald-300',
    dot: 'bg-emerald-700',
  },

  PENDING: {
    label: 'PENDING',
    className: 'bg-amber-50 text-amber-900 border border-amber-300',
    dot: 'bg-amber-700',
  },
  EXPIRING_SOON: {
    label: 'EXPIRING SOON',
    className: 'bg-amber-50 text-amber-900 border border-amber-300',
    dot: 'bg-amber-700',
  },
  MEDIUM: {
    label: 'MEDIUM',
    className: 'bg-amber-50 text-amber-900 border border-amber-300',
    dot: 'bg-amber-700',
  },
  HEURISTIC: {
    label: 'HEURISTIC',
    className: 'bg-amber-50 text-amber-900 border border-amber-300',
    dot: 'bg-amber-700',
  },
  CANDIDATE: {
    label: 'CANDIDATE',
    className: 'bg-amber-50 text-amber-900 border border-amber-300',
    dot: 'bg-amber-700',
  },
  MATURED: {
    label: 'MATURED',
    className: 'bg-amber-50 text-amber-950 border border-amber-400',
    dot: 'bg-amber-800',
  },

  FAIL: { label: 'FAIL', className: 'bg-rose-50 text-rose-900 border border-rose-300', dot: 'bg-rose-700' },
  ON_HOLD: {
    label: 'ON HOLD',
    className: 'bg-rose-50 text-rose-900 border border-rose-300',
    dot: 'bg-rose-700',
  },
  REJECTED: {
    label: 'REJECTED',
    className: 'bg-rose-50 text-rose-900 border border-rose-300',
    dot: 'bg-rose-700',
  },
  BLOCKED: {
    label: 'BLOCKED',
    className: 'bg-rose-50 text-rose-900 border border-rose-300',
    dot: 'bg-rose-700',
  },
  ERROR: { label: 'ERROR', className: 'bg-rose-50 text-rose-950 border border-rose-400', dot: 'bg-rose-800' },
  CRITICAL: {
    label: 'CRITICAL',
    className: 'bg-rose-50 text-rose-950 border border-rose-400',
    dot: 'bg-rose-800',
  },
  MAJOR: { label: 'MAJOR', className: 'bg-rose-50 text-rose-900 border border-rose-300', dot: 'bg-rose-700' },

  UNDER_SCRUTINY: {
    label: 'UNDER SCRUTINY',
    className: 'bg-teal-50 text-teal-900 border border-teal-300',
    dot: 'bg-teal-700',
  },
  OPEN: { label: 'OPEN', className: 'bg-teal-50 text-teal-900 border border-teal-300', dot: 'bg-teal-700' },
  IN_PROGRESS: {
    label: 'IN PROGRESS',
    className: 'bg-indigo-50 text-indigo-900 border border-indigo-300',
    dot: 'bg-indigo-700',
  },
  INCONCLUSIVE: {
    label: 'INCONCLUSIVE',
    className: 'bg-indigo-50 text-indigo-900 border border-indigo-300',
    dot: 'bg-indigo-700',
  },
  SUBMITTED: {
    label: 'SUBMITTED',
    className: 'bg-sky-50 text-sky-900 border border-sky-300',
    dot: 'bg-sky-700',
  },
  MOCK: { label: 'SIMULATED', className: 'bg-sky-50 text-sky-900 border border-sky-300', dot: 'bg-sky-700' },
  LOW: {
    label: 'LOW',
    className: 'bg-slate-100 text-slate-800 border border-slate-300',
    dot: 'bg-slate-600',
  },
  UNKNOWN: {
    label: 'UNKNOWN',
    className: 'bg-slate-100 text-slate-800 border border-slate-300',
    dot: 'bg-slate-600',
  },
  NOT_CHECKED: {
    label: 'NOT CHECKED',
    className: 'bg-slate-100 text-slate-700 border border-slate-300',
    dot: 'bg-slate-500',
  },
  NOT_APPLICABLE: {
    label: 'N/A',
    className: 'bg-slate-100 text-slate-700 border border-slate-300',
    dot: 'bg-slate-500',
  },
  NOT_STARTED: {
    label: 'NOT STARTED',
    className: 'bg-slate-100 text-slate-700 border border-slate-300',
    dot: 'bg-slate-500',
  },
  RELEASED: {
    label: 'RELEASED',
    className: 'bg-slate-100 text-slate-800 border border-slate-300',
    dot: 'bg-slate-600',
  },
  DRAFT: {
    label: 'DRAFT',
    className: 'bg-slate-100 text-slate-800 border border-slate-300',
    dot: 'bg-slate-600',
  },
};

export default function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const c = config[status] || {
    label: status,
    className: 'bg-slate-100 text-slate-800 border border-slate-300',
    dot: 'bg-slate-600',
  };

  const pad = size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${pad} ${c.className}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${c.dot}`} aria-hidden="true" />
      {c.label}
    </span>
  );
}

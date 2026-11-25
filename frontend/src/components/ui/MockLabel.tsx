import { Info } from 'lucide-react';
import { usePortalData } from '../../context/PortalDataContext';

interface MockLabelProps {
  text?: string;
  className?: string;
}

export default function MockLabel({
  text = 'Deterministic verification active. Core banking and ReBIT AA telemetry use SANDBOX_MOCK adapters unless connected to bank gateways.',
  className = '',
}: MockLabelProps) {
  const { backendStatus } = usePortalData();

  return (
    <div
      className={`flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-slate-800 ${className}`}
    >
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-900">
        <Info size={14} aria-hidden="true" />
      </div>
      <span className="leading-snug flex-1 min-w-[220px]">{text}</span>
      <span
        className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
          backendStatus.connected
            ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
            : 'border-amber-300 bg-amber-50 text-amber-900'
        }`}
      >
        {backendStatus.connected
          ? `LIVE AWS API • ${backendStatus.databaseBackend.toUpperCase()}`
          : 'SANDBOX OFFLINE FIXTURES'}
      </span>
    </div>
  );
}

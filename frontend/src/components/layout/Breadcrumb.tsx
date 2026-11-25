import { ChevronRight, Home } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { usePortalData } from '../../context/PortalDataContext';

const routeLabels: Record<string, string> = {
  institution: 'Institution Portal',
  dashboard: 'Portfolio Overview',
  submit: 'Submit FDR Instrument',
  scrutiny: 'Scrutiny Cell',
  queue: 'Exception Queue',
  cases: 'Case Review',
  lifecycle: 'Lifecycle Watchdog',
  clearance: 'Clearance & Settlement Hub',
  executive: 'Executive Command Center',
  audit: 'Tamper-Evident Audit Ledger',
  accessibility: 'Accessibility Statement',
};

export default function Breadcrumb() {
  const location = useLocation();
  const { backendStatus } = usePortalData();
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <div className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 py-2.5 text-xs text-slate-700">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 overflow-hidden">
        <Link to="/" className="flex items-center gap-1 font-medium text-slate-700 hover:text-emerald-900">
          <Home size={14} aria-hidden="true" />
          <span className="hidden sm:inline">Home</span>
        </Link>

        {pathnames.map((segment, index) => {
          const to = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          const label = routeLabels[segment] || segment;

          return (
            <div key={to} className="flex items-center gap-1.5 truncate">
              <ChevronRight size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
              {isLast ? (
                <span className="truncate font-bold text-slate-900">{label}</span>
              ) : (
                <Link to={to} className="truncate font-medium text-slate-700 hover:text-emerald-900">
                  {label}
                </Link>
              )}
            </div>
          );
        })}
      </nav>

      <div className="hidden items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3 py-0.5 font-mono text-xs text-slate-800 md:flex">
        <span>BACKEND:</span>
        <strong className="text-emerald-900">
          {backendStatus.connected
            ? `${backendStatus.envMode} (${backendStatus.databaseBackend})`
            : 'OFFLINE_FIXTURES'}
        </strong>
      </div>
    </div>
  );
}

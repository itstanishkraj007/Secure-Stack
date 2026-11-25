import {
  AlertTriangle,
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  History,
  Layers,
  ShieldAlert,
  Upload,
  UserCheck,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { usePortalData } from '../../context/PortalDataContext';
import type { UserPersona, UserRole } from '../../types';

interface SidebarProps {
  user: UserPersona;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onNavigate?: () => void;
}

export default function Sidebar({ user, activeRole, onRoleChange, onNavigate }: SidebarProps) {
  const { instruments, scrutinyCases, releaseRequests, auditEvents } = usePortalData();

  const openScrutinyCount = scrutinyCases.filter((c) => c.status !== 'RESOLVED').length;
  const expiringCount = instruments.filter((i) => i.lifecycleStatus === 'EXPIRING_SOON').length;

  const roleNavItems: Record<
    UserRole,
    { label: string; to: string; icon: typeof FileText; count?: number }[]
  > = {
    INSTITUTION: [
      { label: 'My FDR Portfolio', to: '/institution/dashboard', icon: FileText, count: instruments.length },
      { label: 'Submit FDR & Slab Calc', to: '/institution/submit', icon: Upload },
      { label: 'Maturity Watchdog', to: '/lifecycle', icon: Clock, count: expiringCount },
    ],
    SCRUTINY: [
      { label: 'Exception Queue', to: '/scrutiny/queue', icon: AlertTriangle, count: openScrutinyCount },
      { label: 'Flagship Case (SCR-089)', to: '/scrutiny/cases/SCR-2024-089', icon: CheckCircle2 },
      { label: 'Deposit Lifecycle Watch', to: '/lifecycle', icon: Clock },
      { label: 'Institutional Registry', to: '/institution/dashboard', icon: FileText },
    ],
    CLEARANCE: [
      { label: '5-Cell Clearance Hub', to: '/clearance', icon: ShieldAlert, count: releaseRequests.length },
      { label: 'Deposit Lifecycle Watch', to: '/lifecycle', icon: Clock },
      { label: 'Audit Hash Ledger', to: '/audit', icon: History },
    ],
    EXECUTIVE: [
      { label: 'Executive Command Center', to: '/executive', icon: BarChart3 },
      {
        label: 'Sanction & Release Desks',
        to: '/clearance',
        icon: ShieldAlert,
        count: releaseRequests.length,
      },
      { label: 'Maturity Surveillance', to: '/lifecycle', icon: Clock },
      { label: 'Audit Trail Ledger', to: '/audit', icon: History, count: auditEvents.length },
    ],
    AUDIT_ADMIN: [
      { label: 'Tamper-Evident Ledger', to: '/audit', icon: History, count: auditEvents.length },
      {
        label: 'Regional Scrutiny Overview',
        to: '/scrutiny/queue',
        icon: AlertTriangle,
        count: openScrutinyCount,
      },
      { label: 'National Portfolio Command', to: '/executive', icon: BarChart3 },
    ],
  };

  const navs = roleNavItems[activeRole] || [];

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-800">
      <div className="border-b border-slate-200 bg-[#F8FAF9] p-4">
        <label
          htmlFor="sidebar-role-select"
          className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-800"
        >
          <UserCheck size={14} className="text-emerald-800" aria-hidden="true" />
          <span>Active Role Desk</span>
        </label>
        <select
          id="sidebar-role-select"
          value={activeRole}
          onChange={(e) => {
            onRoleChange(e.target.value as UserRole);
            onNavigate?.();
          }}
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 cursor-pointer"
        >
          <option value="INSTITUTION">1. Institution Nodal Desk</option>
          <option value="SCRUTINY">2. Regional Scrutiny Officer</option>
          <option value="CLEARANCE">3. Clearance Cell Officer</option>
          <option value="EXECUTIVE">4. Regulation Bureau Head</option>
          <option value="AUDIT_ADMIN">5. System Auditor &amp; Admin</option>
        </select>
        <p className="mt-1.5 text-xs leading-snug text-slate-600">
          Switching roles updates authorized desk routes and Casbin API policies.
        </p>
      </div>

      <nav aria-label="Workspace Desk Navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        <div className="px-2 py-1 text-xs font-bold text-slate-700">Role Modules</div>

        {navs.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center justify-between rounded-lg px-3 py-2.5 text-xs font-medium transition-colors ${
                  isActive
                    ? 'border border-emerald-300 bg-emerald-50 font-bold text-emerald-950'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon
                      size={16}
                      className={isActive ? 'text-emerald-800' : 'text-slate-500'}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-800 border border-slate-200">
                      {item.count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        <div className="px-2 pt-4 pb-1 text-xs font-bold text-slate-700">All Portal Desks</div>

        <NavLink
          to="/institution/dashboard"
          onClick={() => {
            onRoleChange('INSTITUTION');
            onNavigate?.();
          }}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <FileText size={15} className="text-slate-500" aria-hidden="true" />
          <span>Institutions View</span>
        </NavLink>
        <NavLink
          to="/scrutiny/queue"
          onClick={() => {
            onRoleChange('SCRUTINY');
            onNavigate?.();
          }}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <AlertTriangle size={15} className="text-slate-500" aria-hidden="true" />
          <span>Scrutiny Queue</span>
        </NavLink>
        <NavLink
          to="/clearance"
          onClick={() => {
            onRoleChange('CLEARANCE');
            onNavigate?.();
          }}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <ShieldAlert size={15} className="text-slate-500" aria-hidden="true" />
          <span>Clearance Bureau</span>
        </NavLink>
        <NavLink
          to="/executive"
          onClick={() => {
            onRoleChange('EXECUTIVE');
            onNavigate?.();
          }}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <BarChart3 size={15} className="text-slate-500" aria-hidden="true" />
          <span>Executive Command</span>
        </NavLink>
        <NavLink
          to="/audit"
          onClick={() => {
            onRoleChange('AUDIT_ADMIN');
            onNavigate?.();
          }}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <History size={15} className="text-slate-500" aria-hidden="true" />
          <span>Audit Ledger</span>
        </NavLink>

        <div className="px-2 pt-3 pb-1 text-xs font-bold text-slate-700">Public Pages</div>
        <NavLink
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <Building2 size={15} className="text-slate-500" aria-hidden="true" />
          <span>Official Public Home</span>
        </NavLink>
        <NavLink
          to="/features"
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900"
        >
          <Layers size={15} className="text-slate-500" aria-hidden="true" />
          <span>Architecture &amp; Stack</span>
        </NavLink>
      </nav>

      <div className="border-t border-slate-200 bg-[#F8FAF9] p-3 text-xs">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="font-medium text-slate-700">Officer ID</span>
          <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900">
            {user.employeeId}
          </span>
        </div>
        <div className="truncate font-bold text-slate-900">{user.name}</div>
        <div className="mt-0.5 truncate text-xs text-slate-600">{user.designation}</div>
      </div>
    </aside>
  );
}

import {
  BarChart3,
  Bell,
  Building2,
  ClipboardCheck,
  Globe2,
  Lock,
  LogOut,
  Menu,
  RotateCcw,
  Search,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAccessibility } from '../../context/AccessibilityContext';
import { ROLE_METADATA, useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import type { UserPersona, UserRole } from '../../types';
import { AicteEmblem } from '../common/AicteLogo';
import ModalDialog from '../ui/ModalDialog';

interface GovHeaderProps {
  user: UserPersona;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  onToggleMobileNav?: () => void;
}

const ROLE_ICON: Record<UserRole, typeof Building2> = {
  INSTITUTION: Building2,
  SCRUTINY: Search,
  CLEARANCE: ClipboardCheck,
  EXECUTIVE: BarChart3,
  AUDIT_ADMIN: Lock,
};

export default function GovHeader({ user, activeRole, onRoleChange, onToggleMobileNav }: GovHeaderProps) {
  const { logout } = useAuth();
  const { resetAllData, auditEvents, scrutinyCases, releaseRequests, backendStatus } = usePortalData();
  const { fontScale, setFontScale, language, toggleLanguage, t } = useAccessibility();
  const navigate = useNavigate();
  const [timeStr, setTimeStr] = useState<string>('');
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        `${now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} • ${now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} IST`,
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 15_000);
    return () => clearInterval(interval);
  }, []);

  const currentMeta = ROLE_METADATA[activeRole] || ROLE_METADATA.INSTITUTION;
  const ActiveRoleIcon = ROLE_ICON[activeRole] || Building2;

  const rolesList: { role: UserRole; label: string; short: string }[] = [
    { role: 'INSTITUTION', label: 'Institution Nodal Desk', short: 'Institution' },
    { role: 'SCRUTINY', label: 'Scrutiny Officer', short: 'Scrutiny' },
    { role: 'CLEARANCE', label: 'Clearance Bureau', short: 'Clearance' },
    { role: 'EXECUTIVE', label: 'Executive Command', short: 'Executive' },
    { role: 'AUDIT_ADMIN', label: 'Audit Admin', short: 'Audit' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="z-30 shrink-0 border-b border-slate-200 bg-white">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#047857] px-4 py-2 text-xs font-bold text-white shadow-lg"
      >
        {t('Skip to Main Content', 'मुख्य सामग्री पर जाएँ')}
      </a>

      {/* Indian Tricolor Authority Band */}
      <div className="flex h-[3px] w-full" aria-hidden="true">
        <div className="flex-1 bg-[#FF9933]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#138808]" />
      </div>

      {/* Top Authority + GIGW Utility Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-[#F8FAF9] px-4 py-1.5 text-xs text-slate-700 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-slate-900">भारत सरकार / Govt. of India</span>
          <span className="hidden text-slate-400 md:inline" aria-hidden="true">
            |
          </span>
          <span className="hidden text-slate-700 md:inline">Ministry of Education • AICTE</span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
              backendStatus.connected
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            {backendStatus.connected ? 'AWS API LIVE' : 'SANDBOX MODE'}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-700">
          <fieldset className="hidden items-center gap-1 border-0 p-0 sm:flex">
            <legend className="visually-hidden">Text size controls</legend>
            {(['small', 'normal', 'large'] as const).map((s, idx) => (
              <button
                key={s}
                type="button"
                aria-pressed={fontScale === s}
                onClick={() => setFontScale(s)}
                className={`min-h-[24px] min-w-[26px] rounded border px-1.5 font-mono text-xs font-semibold ${
                  fontScale === s
                    ? 'border-[#065F46] bg-[#047857] text-white'
                    : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                }`}
              >
                {idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+'}
              </button>
            ))}
          </fieldset>

          <button
            type="button"
            onClick={toggleLanguage}
            className="hidden items-center gap-1 font-semibold text-slate-800 hover:text-emerald-900 sm:inline-flex"
          >
            <Globe2 size={13} aria-hidden="true" />
            <span>{language === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>

          <Link to="/" className="font-semibold text-slate-700 hover:text-emerald-900">
            Public Portal
          </Link>
          <span className="font-mono text-slate-700 hidden sm:inline">
            ID: <strong className="text-slate-900">{user.employeeId}</strong>
          </span>
          <span className="hidden font-mono text-slate-600 lg:inline">{timeStr}</span>
        </div>
      </div>

      {/* Main Navigation & Role Toolbar */}
      <div className="flex items-center justify-between gap-3 bg-white px-4 py-2.5 sm:px-5">
        <div className="flex items-center gap-3">
          {onToggleMobileNav && (
            <button
              type="button"
              onClick={onToggleMobileNav}
              aria-label="Open workspace sidebar menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 lg:hidden"
            >
              <Menu size={18} />
            </button>
          )}

          <Link to="/" className="flex items-center gap-3 hover:opacity-95">
            <AicteEmblem className="h-9 w-auto shrink-0" />
            <div className="border-l border-slate-200 pl-3">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-extrabold tracking-tight text-slate-900">
                  SECURE<span className="text-emerald-800">STACK</span>
                </span>
                <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                  AICTE SDMS
                </span>
              </div>
              <div className="hidden text-xs font-medium text-slate-600 sm:block">
                All India Council for Technical Education • Security Deposit Governance
              </div>
            </div>
          </Link>
        </div>

        {/* Desktop Role Switcher */}
        <div className="flex items-center gap-2.5">
          <fieldset className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 xl:flex">
            <legend className="visually-hidden">Switch active role</legend>
            {rolesList.map((r) => {
              const Icon = ROLE_ICON[r.role];
              const isSelected = activeRole === r.role;
              return (
                <button
                  key={r.role}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onRoleChange(r.role)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    isSelected
                      ? 'bg-[#065F46] text-white shadow-2xs'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                  title={`Switch to ${r.label}`}
                >
                  <Icon size={14} aria-hidden="true" />
                  <span>{r.short}</span>
                </button>
              );
            })}
          </fieldset>

          <button
            type="button"
            onClick={() => setShowResetConfirm(true)}
            className="btn-secondary min-h-[34px] px-3 py-1 text-xs"
            title="Reset client demo state and refresh from server"
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span className="hidden lg:inline">Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/lifecycle')}
            aria-label="Inspect maturity alerts and notifications"
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
          >
            <Bell size={16} aria-hidden="true" />
            <span
              className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#047857]"
              aria-hidden="true"
            />
          </button>

          <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 sm:flex">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#047857] text-xs font-bold text-white">
              {user.name.charAt(0)}
            </div>
            <div className="text-left leading-tight">
              <div className="text-xs font-bold text-slate-900">{user.name}</div>
              <div className="text-xs font-medium text-emerald-900">{user.designation}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="btn-secondary min-h-[34px] px-3 py-1 text-xs hover:border-rose-300 hover:text-rose-900"
          >
            <LogOut size={14} aria-hidden="true" />
            <span className="hidden md:inline">Sign Out</span>
          </button>
        </div>
      </div>

      {/* Active Workspace Context Strip */}
      <div className="flex flex-col justify-between gap-2 border-t border-slate-200 bg-[#F8FAF9] px-4 py-2 text-xs text-slate-700 sm:flex-row sm:items-center sm:px-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <ActiveRoleIcon size={16} className="text-emerald-800" aria-hidden="true" />
          <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
            ACTIVE DESK
          </span>
          <span className="font-bold text-slate-900">{currentMeta.title}</span>
          <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="hidden text-slate-700 md:inline">{currentMeta.subtitle}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {activeRole === 'INSTITUTION' && (
            <span className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-slate-800">
              AISHE Code: <strong className="font-mono text-slate-900">1-348910283 (PIT Pune)</strong>
            </span>
          )}
          {activeRole === 'SCRUTINY' && (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-amber-950">
              Open Exceptions:{' '}
              <strong className="font-mono">
                {scrutinyCases.filter((c) => c.status !== 'RESOLVED').length} Cases
              </strong>
            </span>
          )}
          {activeRole === 'CLEARANCE' && (
            <span className="rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-sky-950">
              Release Pipeline:{' '}
              <strong className="font-mono">{releaseRequests.length} Active Requests</strong>
            </span>
          )}
          {activeRole === 'EXECUTIVE' && (
            <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-950">
              Monitored Pool: <strong className="font-mono">₹3,247.2 Cr</strong>
            </span>
          )}
          {activeRole === 'AUDIT_ADMIN' && (
            <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-950">
              Audit Chain: <strong className="font-mono">{auditEvents.length} SHA-256 Blocks</strong>
            </span>
          )}
        </div>
      </div>

      <ModalDialog
        open={showResetConfirm}
        onOpenChange={setShowResetConfirm}
        title="Refresh Workspace Data?"
        description="Synchronizes live AWS database state and clears local filter caches."
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
            Re-fetches authoritative Fixed Deposit records, scrutiny exceptions, multi-cell gates, and SHA-256
            blocks.
          </p>
          <div className="flex justify-end gap-2.5">
            <button type="button" onClick={() => setShowResetConfirm(false)} className="btn-secondary">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                resetAllData();
                setShowResetConfirm(false);
              }}
              className="btn-primary"
            >
              Confirm Refresh
            </button>
          </div>
        </div>
      </ModalDialog>
    </header>
  );
}

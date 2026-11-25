import {
  ArrowRight,
  BarChart3,
  Building2,
  ClipboardCheck,
  KeyRound,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PublicFooter from '../../components/public/PublicFooter';
import PublicHeader from '../../components/public/PublicHeader';
import { useAuth } from '../../context/AuthContext';
import type { UserRole } from '../../types';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loginAs } = useAuth();

  const initialRoleParam = searchParams.get('role') as UserRole;
  const [activeTab, setActiveTab] = useState<UserRole>(
    ['INSTITUTION', 'SCRUTINY', 'EXECUTIVE', 'CLEARANCE', 'AUDIT_ADMIN'].includes(initialRoleParam)
      ? initialRoleParam
      : 'INSTITUTION',
  );

  const [username, setUsername] = useState(
    activeTab === 'INSTITUTION'
      ? '1-348910283'
      : activeTab === 'SCRUTINY'
        ? 'ravi.prasad@aicte.gov.in'
        : 'dr.iyer@aicte.gov.in',
  );
  const [password, setPassword] = useState('aicte-demo-passkey');

  const roles: { id: UserRole; label: string; email: string; icon: typeof Building2 }[] = [
    { id: 'INSTITUTION', label: '1. Institution Desk', email: '1-348910283', icon: Building2 },
    { id: 'SCRUTINY', label: '2. Scrutiny Officer', email: 'ravi.prasad@aicte.gov.in', icon: Search },
    {
      id: 'CLEARANCE',
      label: '3. Clearance Cell',
      email: 'meena.agarwal@aicte.gov.in',
      icon: ClipboardCheck,
    },
    { id: 'EXECUTIVE', label: '4. Executive Bureau', email: 'dr.iyer@aicte.gov.in', icon: BarChart3 },
    { id: 'AUDIT_ADMIN', label: '5. Audit Admin', email: 'k.narayanan@aicte.gov.in', icon: Lock },
  ];

  const handleTabChange = (role: UserRole, presetUser: string) => {
    setActiveTab(role);
    setUsername(presetUser);
  };

  const loginAndRedirect = (roleToLogin: UserRole) => {
    loginAs(roleToLogin);
    const routes: Record<UserRole, string> = {
      INSTITUTION: '/institution/dashboard',
      SCRUTINY: '/scrutiny/queue',
      CLEARANCE: '/clearance',
      EXECUTIVE: '/executive',
      AUDIT_ADMIN: '/audit',
    };
    navigate(routes[roleToLogin]);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF9]">
      <PublicHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 space-y-6 px-5 py-8 sm:px-8"
      >
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-700">
          <Link to="/" className="font-medium hover:text-emerald-900">
            Home
          </Link>
          <span className="text-slate-400" aria-hidden="true">
            /
          </span>
          <span className="font-bold text-slate-900">Official Portal Sign In</span>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-xs text-emerald-950">
          <div className="flex items-center gap-3">
            <ShieldCheck size={20} className="shrink-0 text-emerald-800" aria-hidden="true" />
            <p className="m-0 max-w-[68ch] text-xs leading-relaxed">
              <strong>Government of India Secure Access Portal:</strong> Role-scoped Single Sign-On enforced
              via Apache Casbin policies across backend routes.
            </p>
          </div>
          <span className="rounded-full border border-emerald-300 bg-white px-3 py-1 font-mono text-xs font-bold text-emerald-900">
            TLS 1.3 • CASBIN RBAC
          </span>
        </div>

        <div className="card grid grid-cols-1 overflow-hidden border-slate-300 lg:grid-cols-12">
          <div className="space-y-6 bg-white p-6 sm:p-8 lg:col-span-7">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900">Sign In to AICTE SDMS Portal</h1>
              <p className="mt-1 text-sm text-slate-700">
                Choose a persona role below to enter its live workspace.
              </p>
            </div>

            <div
              className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-slate-100 p-1.5"
              role="tablist"
              aria-label="Portal roles"
            >
              {roles.map((r) => {
                const Icon = r.icon;
                const selected = activeTab === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleTabChange(r.id, r.email)}
                    className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-[#047857] text-white'
                        : 'text-slate-700 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <Icon size={14} aria-hidden="true" />
                    <span>{r.label}</span>
                  </button>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loginAndRedirect(activeTab);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="sso-username" className="field-label">
                  AISHE Institution Code / Official Email
                </label>
                <input
                  id="sso-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="sso-password" className="field-label">
                  Sandbox Passphrase
                </label>
                <input
                  id="sso-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
              </div>

              <button type="submit" className="btn-primary w-full py-2.5 text-sm">
                <KeyRound size={16} aria-hidden="true" />
                <span>Enter {roles.find((r) => r.id === activeTab)?.label} Workspace</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="space-y-4 border-t border-slate-200 bg-[#F8FAF9] p-6 sm:p-8 lg:col-span-5 lg:border-l lg:border-t-0">
            <h2 className="text-base font-bold text-slate-900">Quick Evaluation Role Launchers</h2>
            <p className="text-xs leading-relaxed text-slate-700">
              For hackathon evaluators: switch directly into any statutory desk without re-entering
              credentials.
            </p>
            <div className="space-y-2.5">
              {roles.map((r) => {
                const Icon = r.icon;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => loginAndRedirect(r.id)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-300 bg-white px-4 py-3 text-left text-xs font-semibold text-slate-900 hover:border-emerald-700 hover:bg-emerald-50/40"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={15} className="text-emerald-800" aria-hidden="true" />
                      <span>{r.label}</span>
                    </span>
                    <ArrowRight size={14} className="text-slate-600" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

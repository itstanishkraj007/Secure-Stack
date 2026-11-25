import { type ReactNode, useState } from 'react';
import type { UserPersona, UserRole } from '../../types';
import Breadcrumb from './Breadcrumb';
import GovHeader from './GovHeader';
import Sidebar from './Sidebar';

interface AppLayoutProps {
  children: ReactNode;
  user: UserPersona;
  activeRole: UserRole;
  onRoleChange: (role: UserRole) => void;
}

export default function AppLayout({ children, user, activeRole, onRoleChange }: AppLayoutProps) {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8FAF9] text-slate-900 lg:h-screen lg:overflow-hidden">
      <GovHeader
        user={user}
        activeRole={activeRole}
        onRoleChange={onRoleChange}
        onToggleMobileNav={() => setMobileDrawerOpen((v) => !v)}
      />

      <div className="relative flex flex-1 min-h-0">
        {/* Desktop Persistent Sidebar */}
        <div className="hidden h-full lg:block">
          <Sidebar user={user} activeRole={activeRole} onRoleChange={onRoleChange} />
        </div>

        {/* Mobile Drawer Overlay */}
        {mobileDrawerOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/50"
              onClick={() => setMobileDrawerOpen(false)}
              aria-hidden="true"
            />
            <div className="relative z-50 h-full bg-white">
              <Sidebar
                user={user}
                activeRole={activeRole}
                onRoleChange={onRoleChange}
                onNavigate={() => setMobileDrawerOpen(false)}
              />
            </div>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col bg-[#F8FAF9] lg:overflow-hidden"
        >
          <Breadcrumb />
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}

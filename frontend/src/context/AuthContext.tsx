import type React from 'react';
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react';
import { userPersonas } from '../data/fixtures/institutions';
import { setApiPortalRole } from '../lib/apiConfig';
import type { UserPersona, UserRole } from '../types';

export const ROLE_HOME_ROUTES: Record<UserRole, string> = {
  INSTITUTION: '/institution/dashboard',
  SCRUTINY: '/scrutiny/queue',
  CLEARANCE: '/clearance',
  EXECUTIVE: '/executive',
  AUDIT_ADMIN: '/audit',
};

export const ROLE_METADATA: Record<UserRole, { title: string; subtitle: string; badgeColor: string }> = {
  INSTITUTION: {
    title: 'Institution Nodal Desk',
    subtitle: 'Deposit Submissions, Portfolio Surveillance & Renewal Desk',
    badgeColor: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  SCRUTINY: {
    title: 'Regional Scrutiny Desk',
    subtitle: 'Automated Discrepancy Scrutiny & Statutory Deficit Memos',
    badgeColor: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  CLEARANCE: {
    title: 'Multi-Cell Clearance Bureau',
    subtitle: 'Sequential 5-Gate Settlement, Rule 04 Penalty Assessment & NOC Desk',
    badgeColor: 'bg-indigo-50 text-indigo-900 border-indigo-200',
  },
  EXECUTIVE: {
    title: 'Executive Command Center',
    subtitle: 'Pan-India ₹3,200+ Cr Surveillance, Regional Exposure & Interventions',
    badgeColor: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
  AUDIT_ADMIN: {
    title: 'Tamper-Evident Audit Desk',
    subtitle: 'SHA-256 Hash Chain Verification & Digital Audit Trail Certification',
    badgeColor: 'bg-rose-50 text-rose-900 border-rose-200',
  },
};

interface AuthContextType {
  user: UserPersona;
  role: UserRole;
  isAuthenticated: boolean;
  loginAs: (role: UserRole) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [role, setRole] = useState<UserRole>(() => {
    try {
      const saved = localStorage.getItem('secure_stack_active_role') as UserRole;
      return saved && userPersonas[saved] ? saved : 'INSTITUTION';
    } catch {
      return 'INSTITUTION';
    }
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);

  useEffect(() => {
    setApiPortalRole(role);
  }, [role]);

  const loginAs = (selectedRole: UserRole) => {
    setRole(selectedRole);
    setApiPortalRole(selectedRole);
    setIsAuthenticated(true);
    try {
      localStorage.setItem('secure_stack_active_role', selectedRole);
    } catch {
      // ignore storage errors
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const user = userPersonas[role] || userPersonas.INSTITUTION;

  return (
    <AuthContext.Provider value={{ user, role, isAuthenticated, loginAs, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

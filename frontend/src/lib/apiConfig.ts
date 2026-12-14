import { client } from '../client/client.gen';
import type { UserRole } from '../types';

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || 'http://127.0.0.1:8000';

let activeRoleHeader: UserRole = 'AUDIT_ADMIN';

client.setConfig({
  baseUrl: API_BASE_URL,
});

client.interceptors.request.use((request) => {
  if (!request.headers.has('X-Portal-Role')) {
    request.headers.set('X-Portal-Role', activeRoleHeader);
  }
  return request;
});

export function setApiPortalRole(role: UserRole) {
  activeRoleHeader = role;
}

export function getApiHeaders(role?: UserRole): HeadersInit {
  return {
    'X-Portal-Role': role ?? activeRoleHeader,
  };
}

export async function downloadPdfEndpoint(path: string, filename: string, role?: UserRole): Promise<void> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'GET',
    headers: getApiHeaders(role),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`PDF export failed (${res.status}): ${errText}`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export { client };

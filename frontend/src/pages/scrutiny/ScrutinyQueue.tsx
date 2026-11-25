import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import type { ScrutinyCase } from '../../types';

export default function ScrutinyQueue() {
  const { user } = useAuth();
  const { scrutinyCases, assignScrutinyCase } = usePortalData();

  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [assignedFilter, setAssignedFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const openCasesCount = scrutinyCases.filter(
    (c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS',
  ).length;
  const unassignedCount = scrutinyCases.filter((c) => !c.assignedTo && c.status !== 'RESOLVED').length;
  const overdueCount = scrutinyCases.filter((c) => c.slaOverdue && c.status !== 'RESOLVED').length;
  const majorCount = scrutinyCases.filter(
    (c) => (c.severity === 'MAJOR' || c.severity === 'CRITICAL') && c.status !== 'RESOLVED',
  ).length;

  const filteredCases = useMemo(
    () =>
      scrutinyCases.filter((c) => {
        if (severityFilter !== 'ALL' && c.severity !== severityFilter) return false;
        if (assignedFilter === 'UNASSIGNED' && c.assignedTo !== null && c.assignedTo !== undefined)
          return false;
        if (assignedFilter === 'ME' && c.assignedTo !== user.email) return false;
        if (statusFilter === 'ACTIVE' && c.status === 'RESOLVED') return false;
        if (statusFilter !== 'ALL' && statusFilter !== 'ACTIVE' && c.status !== statusFilter) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          return (
            c.id.toLowerCase().includes(q) ||
            c.institution.toLowerCase().includes(q) ||
            c.fdrNumber.toLowerCase().includes(q) ||
            c.issue.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [scrutinyCases, severityFilter, assignedFilter, statusFilter, searchTerm, user.email],
  );

  const handleClaimCase = async (caseId: string) => {
    setActionError(null);
    setClaimingId(caseId);
    try {
      await assignScrutinyCase(caseId, user.email, user.name);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to assign scrutiny case.');
    } finally {
      setClaimingId(null);
    }
  };

  const columns: ColumnDef<ScrutinyCase>[] = [
    {
      accessorKey: 'id',
      header: 'Case ID',
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-xs font-bold text-emerald-900">{row.original.id}</div>
          <div className="mt-0.5 text-xs text-slate-600">{row.original.createdAt}</div>
        </div>
      ),
    },
    {
      accessorKey: 'institution',
      header: 'Institution & FDR No.',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-slate-900">{row.original.institution}</div>
          <div className="mt-0.5 font-mono text-xs text-slate-600">
            {row.original.fdrNumber} • {row.original.bank}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'issue',
      header: 'Primary Discrepancy / Trigger',
      cell: ({ row }) => {
        const isResolved = row.original.status === 'RESOLVED';
        const isMajor = row.original.severity === 'MAJOR' || row.original.severity === 'CRITICAL';
        return (
          <div className="flex items-start gap-2 font-medium text-slate-800">
            {isResolved ? (
              <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
            ) : isMajor ? (
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-rose-700" aria-hidden="true" />
            ) : (
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
            )}
            <span>{row.original.issue}</span>
          </div>
        );
      },
    },
    {
      accessorKey: 'severity',
      header: 'Severity',
      cell: ({ row }) => <StatusBadge status={row.original.severity} />,
    },
    {
      accessorKey: 'assignedToName',
      header: 'Assigned Officer',
      cell: ({ row }) =>
        row.original.assignedToName ? (
          <div className="text-xs font-semibold text-slate-900">{row.original.assignedToName}</div>
        ) : (
          <button
            type="button"
            disabled={claimingId === row.original.id}
            onClick={() => void handleClaimCase(row.original.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-60"
          >
            <UserPlus size={13} aria-hidden="true" />
            <span>{claimingId === row.original.id ? 'Assigning...' : 'Claim Case'}</span>
          </button>
        ),
    },
    {
      accessorKey: 'slaHours',
      header: 'SLA Countdown',
      cell: ({ row }) =>
        row.original.slaOverdue ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-900">
            <Clock size={12} aria-hidden="true" />
            <span>Overdue ({Math.abs(row.original.slaHours)}h)</span>
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-800">
            {row.original.slaHours}h Remaining
          </span>
        ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Review',
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to={`/scrutiny/cases/${row.original.id}`}
          className="btn-primary min-h-[34px] px-3 py-1.5 text-xs"
        >
          <span>Inspect Case</span>
          <ArrowRight size={13} aria-hidden="true" />
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-900">
            <ShieldAlert size={13} aria-hidden="true" />
            <span>Regional Scrutiny Desk</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Exception &amp; Discrepancy Scrutiny Queue
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-slate-700">
            Dual-source validation flagged instruments assigned to {user.designation} and National SLA
            Exception Desks.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-300 bg-emerald-50 px-3.5 py-1.5 font-mono text-xs font-semibold text-emerald-900">
          <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>2h Fast-Track Scrutiny SLA Active</span>
        </div>
      </div>

      <MockLabel text="Discrepancy rules run deterministically (principal deficit, APH slab check, PAdES seal). CBS ledger values use SANDBOX_MOCK adapters unless connected to bank gateways." />

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
        >
          {actionError}
        </div>
      )}

      {/* KPI Filter Triggers */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => {
            setSeverityFilter('ALL');
            setAssignedFilter('ALL');
            setStatusFilter('ALL');
          }}
          className="text-left focus-visible:outline-2"
        >
          <StatCard
            label="Active Scrutiny Queue"
            value={openCasesCount}
            sublabel={`Of ${scrutinyCases.length} total exception cases (Click to reset)`}
            trendColor="blue"
            icon={<ShieldAlert size={16} />}
          />
        </button>

        <button
          type="button"
          onClick={() => setAssignedFilter(assignedFilter === 'UNASSIGNED' ? 'ALL' : 'UNASSIGNED')}
          className="text-left focus-visible:outline-2"
        >
          <StatCard
            label="Unassigned Queue"
            value={unassignedCount}
            sublabel={
              assignedFilter === 'UNASSIGNED'
                ? 'Filter active (click to reset)'
                : 'Click to view claimable cases'
            }
            trend={unassignedCount > 0 ? 'Claim Now' : 'All Claimed'}
            trendColor="amber"
            icon={<UserPlus size={16} />}
          />
        </button>

        <button
          type="button"
          onClick={() => setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE')}
          className="text-left focus-visible:outline-2"
        >
          <StatCard
            label="SLA Breached (>2h)"
            value={overdueCount}
            sublabel="Immediate officer attention required"
            trend={overdueCount > 0 ? 'Escalate' : 'Within SLA'}
            trendColor="red"
            icon={<Clock size={16} />}
          />
        </button>

        <button
          type="button"
          onClick={() => setSeverityFilter(severityFilter === 'MAJOR' ? 'ALL' : 'MAJOR')}
          className="text-left focus-visible:outline-2"
        >
          <StatCard
            label="Major Discrepancies"
            value={majorCount}
            sublabel="Value variance or encumbrance alerts"
            trendColor="amber"
            icon={<AlertTriangle size={16} />}
          />
        </button>
      </div>

      {/* Filter Bar */}
      <div className="card flex flex-wrap items-end justify-between gap-4 border-slate-200 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[220px]">
            <label
              htmlFor="scrutiny-search"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <Search size={13} aria-hidden="true" />
              <span>Search Case / FDR / College</span>
            </label>
            <input
              id="scrutiny-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. SCR-2024-089 or MIT Pune"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-600"
            />
          </div>

          <div>
            <label
              htmlFor="scrutiny-severity"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <Filter size={13} aria-hidden="true" />
              <span>Severity</span>
            </label>
            <select
              id="scrutiny-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="ALL">All Severities ({scrutinyCases.length})</option>
              <option value="MAJOR">MAJOR Only</option>
              <option value="MEDIUM">MEDIUM Only</option>
              <option value="LOW">LOW Only</option>
            </select>
          </div>

          <div>
            <label htmlFor="scrutiny-assignment" className="mb-1 block text-xs font-bold text-slate-700">
              Officer Assignment
            </label>
            <select
              id="scrutiny-assignment"
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="ALL">All Officers</option>
              <option value="ME">Assigned to Me ({user.name.split(' ')[0]})</option>
              <option value="UNASSIGNED">Unassigned Only</option>
            </select>
          </div>

          <div>
            <label htmlFor="scrutiny-status" className="mb-1 block text-xs font-bold text-slate-700">
              Case Status
            </label>
            <select
              id="scrutiny-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">OPEN</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="HOLD">HOLD</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>

        <div className="text-xs font-mono font-semibold text-slate-700">
          Showing {filteredCases.length} of {scrutinyCases.length} cases
        </div>
      </div>

      <DataTable
        data={filteredCases}
        columns={columns}
        caption="AICTE Regional Exception and Discrepancy Scrutiny Queue"
        emptyMessage="No scrutiny cases match the active filters."
      />
    </div>
  );
}

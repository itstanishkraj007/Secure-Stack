import { useQuery } from '@tanstack/react-query';
import type { ColumnDef } from '@tanstack/react-table';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Clock,
  FileText,
  IndianRupee,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getExecutiveOverviewApiV1ExecutiveOverviewGet } from '../../client';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import ModalDialog from '../../components/ui/ModalDialog';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import {
  interventionCases as fallbackInterventions,
  kpis as fallbackKpis,
  monthlyData as fallbackMonthly,
  processingStats as fallbackProcessing,
  regionStats as fallbackRegions,
} from '../../data/fixtures/executive';

interface RegionStatRow {
  state: string;
  institutions: number;
  activeFDRs: number;
  totalValueCr: number;
  expiring30d: number;
  openIssues: number;
}

interface InterventionRow {
  id: string;
  institution: string;
  amount: number;
  reason: string;
  urgency: string;
}

export default function ExecutiveDashboard() {
  const { role } = useAuth();
  const { backendStatus } = usePortalData();
  const [showDossier, setShowDossier] = useState(false);

  const overviewQuery = useQuery({
    queryKey: ['executive-overview'],
    queryFn: async () => {
      const res = await getExecutiveOverviewApiV1ExecutiveOverviewGet({
        headers: {
          'X-Portal-Role': role === 'EXECUTIVE' || role === 'AUDIT_ADMIN' ? role : 'EXECUTIVE',
        },
        throwOnError: true,
      });
      return res.data;
    },
    enabled: backendStatus.connected,
  });

  const kpis = (overviewQuery.data?.kpis as typeof fallbackKpis | undefined) ?? fallbackKpis;
  const regionStats =
    (overviewQuery.data?.regionStats as unknown as RegionStatRow[] | undefined) ?? fallbackRegions;
  const monthlyData =
    (overviewQuery.data?.monthlyData as unknown as typeof fallbackMonthly | undefined) ?? fallbackMonthly;
  const interventionCases =
    (overviewQuery.data?.interventionCases as unknown as InterventionRow[] | undefined) ??
    fallbackInterventions;
  const processingStats =
    (overviewQuery.data?.processingStats as unknown as typeof fallbackProcessing | undefined) ??
    fallbackProcessing;
  const liveDbCounts = overviewQuery.data?.liveDbCounts;

  const regionColumns: ColumnDef<RegionStatRow>[] = [
    {
      accessorKey: 'state',
      header: 'State / Jurisdiction',
      cell: ({ row }) => <span className="font-bold text-slate-900">{row.original.state}</span>,
    },
    {
      accessorKey: 'institutions',
      header: 'Institutions',
      cell: ({ row }) => (
        <span className="font-mono text-slate-800 tabular-nums">{row.original.institutions}</span>
      ),
    },
    {
      accessorKey: 'activeFDRs',
      header: 'Active FDRs',
      cell: ({ row }) => (
        <span className="font-mono text-slate-800 tabular-nums">{row.original.activeFDRs}</span>
      ),
    },
    {
      accessorKey: 'totalValueCr',
      header: 'Escrow Value (Cr)',
      cell: ({ row }) => (
        <span className="font-mono font-bold text-slate-900 tabular-nums">
          ₹{row.original.totalValueCr} Cr
        </span>
      ),
    },
    {
      accessorKey: 'expiring30d',
      header: 'Expiring <=30d',
      cell: ({ row }) => (
        <span className="font-mono font-bold text-rose-800 tabular-nums">{row.original.expiring30d}</span>
      ),
    },
    {
      accessorKey: 'openIssues',
      header: 'Vigilance Holds',
      cell: ({ row }) => <StatusBadge status={row.original.openIssues > 0 ? 'MAJOR' : 'PASS'} />,
    },
  ];

  const interventionColumns: ColumnDef<InterventionRow>[] = [
    {
      accessorKey: 'id',
      header: 'Case / Request ID',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-bold text-emerald-900">{row.original.id}</span>
      ),
    },
    {
      accessorKey: 'institution',
      header: 'Institution',
      cell: ({ row }) => <span className="font-semibold text-slate-900">{row.original.institution}</span>,
    },
    {
      accessorKey: 'amount',
      header: 'Principal (INR)',
      cell: ({ row }) => (
        <span className="font-mono font-bold text-slate-900 tabular-nums">
          ₹{row.original.amount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      accessorKey: 'reason',
      header: 'Executive Directive Needed',
      cell: ({ row }) => <span className="text-xs text-slate-700">{row.original.reason}</span>,
    },
    {
      accessorKey: 'urgency',
      header: 'Priority',
      cell: ({ row }) => (
        <StatusBadge
          status={
            row.original.urgency === 'HIGH' ? 'MAJOR' : row.original.urgency === 'MEDIUM' ? 'MEDIUM' : 'LOW'
          }
        />
      ),
    },
    {
      id: 'action',
      header: 'Open',
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to={row.original.id.startsWith('SCR') ? `/scrutiny/cases/${row.original.id}` : '/clearance'}
          className="btn-secondary min-h-[32px] px-3 py-1 text-xs"
        >
          Inspect
        </Link>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-900">
            <BarChart3 size={13} aria-hidden="true" />
            <span>Regulation Bureau Command</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            National Deposit Surveillance &amp; Regional Risk Command
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-slate-700">
            Pan-India statutory deposit exposure, forensics pass rates, and Bureau intervention cases.
          </p>
        </div>

        <button type="button" onClick={() => setShowDossier(true)} className="btn-primary text-xs">
          <FileText size={15} aria-hidden="true" />
          <span>Generate National Bureau Dossier</span>
        </button>
      </div>

      <MockLabel text="Pan-India regional totals combine seeded institutional sample datasets with live PostgreSQL / SQLite counters reported in real time." />

      {liveDbCounts && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 font-mono text-xs font-semibold text-emerald-950">
          <span>LIVE DB COUNTERS:</span>
          <span>Instruments: {liveDbCounts.instruments}</span>
          <span>• Open Scrutiny: {liveDbCounts.openScrutinyCases}</span>
          <span>• Blocked Releases: {liveDbCounts.blockedClearances}</span>
          <span>• Ledger Blocks: {liveDbCounts.auditBlocks}</span>
        </div>
      )}

      {/* Executive KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total National Escrow"
          value={`₹${kpis.totalValueCr} Cr`}
          sublabel={`${kpis.active} Active Encumbered FDRs`}
          trend="Audited"
          trendColor="green"
          icon={<IndianRupee size={16} />}
        />
        <StatCard
          label="Under Scrutiny Hold"
          value={kpis.underScrutiny}
          sublabel={`${kpis.blocked} blocked clearances awaiting cure`}
          trend="Exception Watch"
          trendColor="amber"
          icon={<AlertTriangle size={16} />}
        />
        <StatCard
          label="Expiring Within 30d"
          value={kpis.expiringSoon}
          sublabel="Renewal continuity alerts dispatched"
          trend="T-30 Active"
          trendColor="red"
          icon={<Clock size={16} />}
        />
        <StatCard
          label="Released This FY"
          value={`₹${kpis.releasedThisYear} Cr`}
          sublabel={`Avg sanction cycle: ${kpis.avgProcessingDays} days`}
          trend="5-Gate Cleared"
          trendColor="blue"
          icon={<ShieldCheck size={16} />}
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section aria-labelledby="chart-monthly-heading" className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="chart-monthly-heading" className="text-base font-bold text-slate-900">
              12-Month Deposit Submission vs Encumbrance Release
            </h2>
            <Activity size={16} className="text-emerald-800" aria-hidden="true" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fill: '#334155', fontSize: 12 }} />
                <YAxis tick={{ fill: '#334155', fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="submitted"
                  name="Submitted"
                  stroke="#047857"
                  fill="#D1FAE5"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="released"
                  name="Released"
                  stroke="#0F172A"
                  fill="#E2E8F0"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section aria-labelledby="chart-region-heading" className="card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="chart-region-heading" className="text-base font-bold text-slate-900">
              State-Wise Principal Deposit Corpus (INR Crore)
            </h2>
            <BarChart3 size={16} className="text-emerald-800" aria-hidden="true" />
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={regionStats} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="state" tick={{ fill: '#334155', fontSize: 11 }} />
                <YAxis tick={{ fill: '#334155', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="totalValueCr" name="Corpus (₹ Cr)" fill="#047857" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Forensics Pipeline Benchmark Summary */}
      <section aria-labelledby="pipeline-bench-heading" className="card p-5 space-y-3">
        <h2 id="pipeline-bench-heading" className="text-base font-bold text-slate-900">
          Verification Subsystem Yield &amp; Latency Telemetry
        </h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          {processingStats.map((ps) => (
            <div
              key={String(ps.checkType)}
              className="rounded-xl border border-slate-200 bg-[#F8FAF9] p-3.5 text-xs space-y-1.5"
            >
              <div className="font-bold text-slate-900">{String(ps.checkType)}</div>
              <div className="font-mono text-emerald-900 font-bold">Pass Rate: {String(ps.passRate)}%</div>
              <div className="font-mono text-slate-600">
                Fail: {String(ps.failRate)}% • Unknown: {String(ps.unknownRate)}%
              </div>
              <div className="font-mono text-slate-700">Avg Latency: {String(ps.avgMs)} ms</div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="interventions-heading" className="space-y-3">
        <h2 id="interventions-heading" className="text-base font-bold text-slate-900">
          Priority Bureau Interventions &amp; Sanctions Pending
        </h2>
        <DataTable
          data={interventionCases}
          columns={interventionColumns}
          caption="Priority Bureau Interventions"
        />
      </section>

      <section aria-labelledby="state-matrix-heading" className="space-y-3">
        <h2 id="state-matrix-heading" className="text-base font-bold text-slate-900">
          State-Wise Exposure &amp; Vigilance Matrix
        </h2>
        <DataTable
          data={regionStats}
          columns={regionColumns}
          caption="State-Wise Statutory Exposure Matrix"
        />
      </section>

      {/* Executive Dossier Modal */}
      <ModalDialog
        open={showDossier}
        onOpenChange={setShowDossier}
        title="National Bureau Surveillance Dossier (FY 2024–25)"
        description="Compiled for Member Secretary, AICTE & Ministry of Education"
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-4 text-center">
            <div>
              <div className="text-slate-600">Active Escrow</div>
              <div className="font-mono text-sm font-bold text-slate-900">₹{kpis.totalValueCr} Cr</div>
            </div>
            <div>
              <div className="text-slate-600">Released FY</div>
              <div className="font-mono text-sm font-bold text-emerald-900">₹{kpis.releasedThisYear} Cr</div>
            </div>
            <div>
              <div className="text-slate-600">Expiring 30d</div>
              <div className="font-mono text-sm font-bold text-rose-800">{kpis.expiringSoon}</div>
            </div>
            <div>
              <div className="text-slate-600">Scrutiny Queue</div>
              <div className="font-mono text-sm font-bold text-amber-900">{kpis.underScrutiny}</div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
              <Printer size={14} aria-hidden="true" />
              <span>Print Dossier</span>
            </button>
            <button type="button" onClick={() => setShowDossier(false)} className="btn-primary text-xs">
              Close
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  GitBranch,
  ShieldAlert,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { usePortalData } from '../../context/PortalDataContext';
import { renewalLineage } from '../../data/fixtures/instruments';
import type { Instrument } from '../../types';

type BandFilter = 'ALL' | 'URGENT' | 'WARNING' | 'ATTENTION' | 'SCHEDULED';

export default function LifecycleDashboard() {
  const { instruments, scrutinyCases } = usePortalData();
  const [selectedBand, setSelectedBand] = useState<BandFilter>('ALL');

  const urgent = useMemo(
    () => instruments.filter((i) => i.daysToMaturity >= 0 && i.daysToMaturity <= 15),
    [instruments],
  );
  const warning = useMemo(
    () => instruments.filter((i) => i.daysToMaturity > 15 && i.daysToMaturity <= 30),
    [instruments],
  );
  const attention = useMemo(
    () => instruments.filter((i) => i.daysToMaturity > 30 && i.daysToMaturity <= 90),
    [instruments],
  );
  const scheduled = useMemo(() => instruments.filter((i) => i.daysToMaturity > 90), [instruments]);

  const displayedInstruments = useMemo(() => {
    if (selectedBand === 'URGENT') return urgent;
    if (selectedBand === 'WARNING') return warning;
    if (selectedBand === 'ATTENTION') return attention;
    if (selectedBand === 'SCHEDULED') return scheduled;
    return instruments;
  }, [selectedBand, instruments, urgent, warning, attention, scheduled]);

  const lookupCaseId = (inst: Instrument): string => {
    const found = scrutinyCases.find((c) => c.instrumentId === inst.id || c.fdrNumber === inst.fdrNumber);
    return found ? found.id : 'SCR-2024-089';
  };

  const columns: ColumnDef<Instrument>[] = [
    {
      accessorKey: 'institution',
      header: 'Institution Name',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-slate-900">{row.original.institution}</div>
          <div className="text-xs text-slate-600">
            {row.original.region} • {row.original.state}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'fdrNumber',
      header: 'FDR Number',
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-xs font-bold text-slate-900">{row.original.fdrNumber}</div>
          <div className="text-xs text-slate-600">{row.original.bankName}</div>
        </div>
      ),
    },
    {
      accessorKey: 'principalAmount',
      header: 'Principal (INR)',
      cell: ({ row }) => (
        <span className="font-mono font-bold text-slate-900 tabular-nums">
          ₹{row.original.principalAmount.toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      accessorKey: 'maturityDate',
      header: 'Maturity & Days Remaining',
      cell: ({ row }) => {
        const d = row.original.daysToMaturity;
        const isUrgent = d >= 0 && d <= 15;
        const isOverdue = d < 0;
        return (
          <div className="space-y-1">
            <div className="font-mono text-xs font-semibold text-slate-900">{row.original.maturityDate}</div>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold ${
                isOverdue
                  ? 'border-slate-300 bg-slate-100 text-slate-800'
                  : isUrgent
                    ? 'border-rose-300 bg-rose-50 text-rose-900'
                    : d <= 30
                      ? 'border-amber-300 bg-amber-50 text-amber-900'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-900'
              }`}
            >
              {isOverdue ? `Matured (${Math.abs(d)}d ago)` : `${d} Days Left`}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: 'lifecycleStatus',
      header: 'Escalation State',
      cell: ({ row }) => <StatusBadge status={row.original.lifecycleStatus} />,
    },
    {
      id: 'inspect',
      header: 'Inspection',
      enableSorting: false,
      cell: ({ row }) => (
        <Link
          to={`/scrutiny/cases/${lookupCaseId(row.original)}`}
          className="btn-secondary min-h-[32px] px-3 py-1 text-xs"
        >
          <Eye size={13} className="text-emerald-800" aria-hidden="true" />
          <span>Inspect</span>
        </Link>
      ),
    },
  ];

  const bandCards: {
    key: BandFilter;
    label: string;
    count: number;
    desc: string;
    trendColor: 'red' | 'amber' | 'blue' | 'green';
    icon: typeof ShieldAlert;
  }[] = [
    {
      key: 'URGENT',
      label: 'Urgent Tier (<= 15 Days)',
      count: urgent.length,
      desc: 'Renewal deficit or EoA hold trigger window',
      trendColor: 'red',
      icon: ShieldAlert,
    },
    {
      key: 'WARNING',
      label: 'Warning Tier (16–30 Days)',
      count: warning.length,
      desc: 'T-30 formal warning dispatched',
      trendColor: 'amber',
      icon: AlertTriangle,
    },
    {
      key: 'ATTENTION',
      label: 'Attention Tier (31–90 Days)',
      count: attention.length,
      desc: 'Pre-alert scheduled for T-60',
      trendColor: 'blue',
      icon: Clock,
    },
    {
      key: 'SCHEDULED',
      label: 'Scheduled Tier (> 90 Days)',
      count: scheduled.length,
      desc: 'Normal active watchdog surveillance',
      trendColor: 'green',
      icon: CalendarClock,
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-900">
            <CalendarClock size={13} aria-hidden="true" />
            <span>Autonomous Maturity Watchdog</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Lifecycle Surveillance &amp; Renewal Continuity
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-slate-700">
            Automated T-90 / T-60 / T-30 / T-15 expiry watch, renewal lineage checks, and APH deposit
            continuity monitoring.
          </p>
        </div>

        <button type="button" onClick={() => setSelectedBand('ALL')} className="btn-secondary text-xs">
          View All Monitored ({instruments.length})
        </button>
      </div>

      <MockLabel text="Background APScheduler maturity watchdog checks expiry dates against AICTE statutory tenors daily in SANDBOX_MOCK mode." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {bandCards.map((b) => {
          const Icon = b.icon;
          const isActive = selectedBand === b.key;
          return (
            <button
              key={b.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedBand(isActive ? 'ALL' : b.key)}
              className={`text-left rounded-2xl transition-all ${isActive ? 'ring-2 ring-[#047857]' : ''}`}
            >
              <StatCard
                label={b.label}
                value={b.count}
                sublabel={isActive ? 'Filter active (click to reset)' : b.desc}
                trend={isActive ? 'Active Filter' : `${b.count} FDRs`}
                trendColor={b.trendColor}
                icon={<Icon size={16} />}
              />
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Renewal Lineage */}
        <section aria-labelledby="lineage-heading" className="card space-y-4 p-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
            <GitBranch size={18} className="text-emerald-800" aria-hidden="true" />
            <div>
              <h2 id="lineage-heading" className="text-base font-bold text-slate-900">
                Instrument Renewal &amp; Parent-Child Lineage
              </h2>
              <p className="text-xs text-slate-600">
                Continuous institutional deposit coverage tracking without gap
              </p>
            </div>
          </div>

          <ol className="space-y-3">
            {renewalLineage.map((item, idx) => {
              const isCurrent = item.status === 'ACTIVE';
              return (
                <li key={item.fdrNumber} className="flex items-start gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      isCurrent
                        ? 'bg-[#047857] text-white'
                        : 'border border-slate-300 bg-slate-100 text-slate-800'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-slate-900">{item.fdrNumber}</span>
                      <StatusBadge status={item.status} />
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                      <span>
                        Principal:{' '}
                        <strong className="font-mono text-slate-900">
                          ₹{item.amount.toLocaleString('en-IN')}
                        </strong>
                      </span>
                      <span className="font-mono text-slate-600">
                        {item.issueDate} — {item.maturityDate}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-950">
            <CheckCircle2 size={17} className="shrink-0 text-emerald-800" aria-hidden="true" />
            <span>Lineage Gap Analysis: 0 Days Gap Detected across historical replacement cycle.</span>
          </div>
        </section>

        {/* Notification Cadence */}
        <section aria-labelledby="cadence-heading" className="card space-y-4 p-5">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3">
            <Bell size={18} className="text-emerald-800" aria-hidden="true" />
            <div>
              <h2 id="cadence-heading" className="text-base font-bold text-slate-900">
                Automated Notification Cadence (T-Countdown)
              </h2>
              <p className="text-xs text-slate-600">
                Notice schedule for urgent instrument FDR/HDFC/2023/003421
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {[
              {
                stage: 'T-90 Alert',
                date: '04 Aug 2024',
                status: 'DISPATCHED',
                desc: 'Email notice to institution registrar & nodal officer',
              },
              {
                stage: 'T-60 Alert',
                date: '03 Sep 2024',
                status: 'DISPATCHED',
                desc: 'SMS + Portal reminder for bank renewal paperwork',
              },
              {
                stage: 'T-30 Notice',
                date: '03 Oct 2024',
                status: 'DISPATCHED',
                desc: 'Formal statutory warning: Non-renewal penalty advisory',
              },
              {
                stage: 'T-15 Urgent Notice',
                date: '18 Oct 2024',
                status: 'DISPATCHED',
                desc: 'Regional officer escalation & provisional freeze advisory',
              },
              {
                stage: 'T-0 Maturity Day',
                date: '02 Nov 2024',
                status: 'SCHEDULED',
                desc: 'Automated encumbrance lock & grievance cell trigger',
              },
            ].map((alert) => (
              <li
                key={alert.stage}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {alert.stage} <span className="font-mono font-normal text-slate-600">({alert.date})</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-700">{alert.desc}</div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    alert.status === 'DISPATCHED'
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : 'border-slate-300 bg-white text-slate-800'
                  }`}
                >
                  {alert.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="monitored-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="monitored-heading" className="text-base font-bold text-slate-900">
            Institutional Deposit Instruments Under Surveillance
          </h2>
          <div className="flex items-center gap-3 text-xs font-semibold text-slate-700">
            {selectedBand !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedBand('ALL')}
                className="text-emerald-800 underline hover:text-emerald-950"
              >
                Reset Band Filter ({selectedBand})
              </button>
            )}
            <span className="font-mono">
              Showing {displayedInstruments.length} of {instruments.length}
            </span>
          </div>
        </div>

        <DataTable
          data={displayedInstruments}
          columns={columns}
          caption="Monitored Institutional Deposit Instruments"
        />
      </section>
    </div>
  );
}

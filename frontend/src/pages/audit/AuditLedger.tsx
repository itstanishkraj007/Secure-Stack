import type { ColumnDef } from '@tanstack/react-table';
import {
  Award,
  CheckCircle2,
  Download,
  Eye,
  History,
  Lock,
  Printer,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import ModalDialog from '../../components/ui/ModalDialog';
import StatCard from '../../components/ui/StatCard';
import { usePortalData } from '../../context/PortalDataContext';
import type { AuditEvent } from '../../types';

export default function AuditLedger() {
  const { auditEvents, verifyAuditIntegrity } = usePortalData();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [verifying, setVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<string | null>(null);
  const [verifyValid, setVerifyValid] = useState<boolean>(true);
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  const [showCertModal, setShowCertModal] = useState(false);

  const filteredEvents = useMemo(
    () =>
      auditEvents.filter((ev) => {
        if (roleFilter !== 'ALL' && ev.actorRole !== roleFilter) return false;
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          return (
            ev.action.toLowerCase().includes(q) ||
            ev.actorEmail.toLowerCase().includes(q) ||
            ev.targetId.toLowerCase().includes(q) ||
            ev.eventHash.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [auditEvents, roleFilter, searchTerm],
  );

  const rootHash = auditEvents[0]?.eventHash || '0'.repeat(64);
  const uniqueRoles = useMemo(() => Array.from(new Set(auditEvents.map((e) => e.actorRole))), [auditEvents]);

  const handleVerifyChain = async () => {
    setVerifying(true);
    try {
      const res = await verifyAuditIntegrity();
      setVerifyValid(res.valid);
      setVerifyMessage(res.message || (res.valid ? 'Chain intact.' : 'Hash divergence detected.'));
    } catch (err) {
      setVerifyValid(false);
      setVerifyMessage(err instanceof Error ? err.message : 'Unable to verify cryptographic ledger.');
    } finally {
      setVerifying(false);
    }
  };

  const handleExportCsv = () => {
    const header =
      'sequence,timestamp_ist,actor_email,actor_role,action,target_type,target_id,event_hash,prev_hash\n';
    const rows = filteredEvents
      .map(
        (e) =>
          `${e.sequenceNumber},"${e.timestampIst}","${e.actorEmail}","${e.actorRole}","${e.action}","${e.targetType}","${e.targetId}","${e.eventHash}","${e.prevHash}"`,
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aicte-sdms-sha256-audit-ledger.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const columns: ColumnDef<AuditEvent>[] = [
    {
      accessorKey: 'sequenceNumber',
      header: 'Block #',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-bold text-emerald-900">#{row.original.sequenceNumber}</span>
      ),
    },
    {
      accessorKey: 'timestampIst',
      header: 'Timestamp (IST)',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-slate-700">{row.original.timestampIst}</span>
      ),
    },
    {
      accessorKey: 'action',
      header: 'Statutory Event',
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-xs font-bold text-slate-900">{row.original.action}</div>
          <div className="text-xs text-slate-600">
            {row.original.targetType}: <span className="font-mono">{row.original.targetId}</span>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'actorEmail',
      header: 'Actor & Role',
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-xs font-semibold text-slate-900">{row.original.actorEmail}</div>
          <span className="inline-block rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
            {row.original.actorRole}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'eventHash',
      header: 'SHA-256 Block Digest',
      cell: ({ row }) => (
        <span className="font-mono text-xs text-slate-700">
          {row.original.eventHash.slice(0, 16)}…{row.original.eventHash.slice(-8)}
        </span>
      ),
    },
    {
      id: 'inspect',
      header: 'Proof',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setSelectedEvent(row.original)}
          className="btn-secondary min-h-[32px] px-3 py-1 text-xs"
        >
          <Eye size={13} aria-hidden="true" />
          <span>Inspect Hash</span>
        </button>
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-900">
            <Lock size={13} aria-hidden="true" />
            <span>CERT-In Compliant Hash Chain</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Tamper-Evident Cryptographic Audit Ledger
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-slate-700">
            Append-only SHA-256 event log linking institutional submissions, officer rulings, and sanction
            orders.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCsv} className="btn-secondary text-xs">
            <Download size={14} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleVerifyChain()}
            disabled={verifying}
            className="btn-primary text-xs"
          >
            <ShieldCheck size={15} aria-hidden="true" />
            <span>{verifying ? 'Verifying Hashes...' : 'Verify Entire Chain'}</span>
          </button>
          <button type="button" onClick={() => setShowCertModal(true)} className="btn-secondary text-xs">
            <Award size={14} aria-hidden="true" />
            <span>Immutability Certificate</span>
          </button>
        </div>
      </div>

      <MockLabel text="Every ledger block stores SHA-256(prev_hash || canonical_payload). Connecting to the live AWS API recomputes every row cleanly from sequence #1." />

      {verifyMessage && (
        <div
          role="status"
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            verifyValid
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-rose-300 bg-rose-50 text-rose-950'
          }`}
        >
          <CheckCircle2
            size={17}
            className={verifyValid ? 'text-emerald-800' : 'text-rose-800'}
            aria-hidden="true"
          />
          <span>{verifyMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Recorded Ledger Blocks"
          value={auditEvents.length}
          sublabel="Append-only sequential events"
          trend="Chain Active"
          trendColor="green"
          icon={<History size={16} />}
        />
        <StatCard
          label="Latest Head Block"
          value={`#${auditEvents[0]?.sequenceNumber || 891}`}
          sublabel="Most recent state transition"
          trend="Linked"
          trendColor="blue"
          icon={<Lock size={16} />}
        />
        <StatCard
          label="Verification State"
          value={verifyValid ? '100% Intact' : 'Alert'}
          sublabel={`Head digest: ${rootHash.slice(0, 14)}…`}
          trend="SHA-256"
          trendColor={verifyValid ? 'green' : 'red'}
          icon={<ShieldCheck size={16} />}
        />
      </div>

      {/* Filter Bar */}
      <div className="card flex flex-wrap items-end justify-between gap-4 border-slate-200 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[240px]">
            <label
              htmlFor="audit-search"
              className="mb-1 flex items-center gap-1.5 text-xs font-bold text-slate-700"
            >
              <Search size={13} aria-hidden="true" />
              <span>Search Action / Actor / Target / Hash</span>
            </label>
            <input
              id="audit-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="e.g. SCR-2024-089 or GATE_CLEARED"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-600"
            />
          </div>

          <div>
            <label htmlFor="audit-role-filter" className="mb-1 block text-xs font-bold text-slate-700">
              Actor Role
            </label>
            <select
              id="audit-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
            >
              <option value="ALL">All Roles ({auditEvents.length})</option>
              {uniqueRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </div>

        <span className="font-mono text-xs font-semibold text-slate-700">
          Showing {filteredEvents.length} of {auditEvents.length} blocks
        </span>
      </div>

      <DataTable
        data={filteredEvents}
        columns={columns}
        caption="AICTE Tamper-Evident SHA-256 Cryptographic Audit Ledger"
      />

      {/* Block Proof Detail Modal */}
      <ModalDialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
        title={`Cryptographic Block #${selectedEvent?.sequenceNumber ?? ''}`}
        description={selectedEvent ? `${selectedEvent.action} • ${selectedEvent.timestampIst}` : undefined}
        maxWidthClass="max-w-xl"
      >
        {selectedEvent && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 font-mono">
              <div>
                <div className="font-sans font-bold text-slate-700">Current Block Hash (SHA-256)</div>
                <div className="break-all text-emerald-950 font-bold">{selectedEvent.eventHash}</div>
              </div>
              <div className="border-t border-slate-200 pt-2">
                <div className="font-sans font-bold text-slate-700">Previous Block Link (prev_hash)</div>
                <div className="break-all text-slate-800">{selectedEvent.prevHash}</div>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-slate-800">
                <span>Actor: {selectedEvent.actorEmail}</span>
                <span>Correlation: {selectedEvent.correlationId}</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => setSelectedEvent(null)} className="btn-primary text-xs">
                Close
              </button>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Immutability Certificate Modal */}
      <ModalDialog
        open={showCertModal}
        onOpenChange={setShowCertModal}
        title="Certificate of Tamper-Evident Ledger Immutability"
        description="Issued under Section 14 of the AICTE Act 1987 & CERT-In Security Standards"
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-3">
            <p className="leading-relaxed text-slate-800">
              All {auditEvents.length} sequential event blocks recorded in the Secure Stack Security Deposit
              Ledger chain cryptographically to Head Anchor Hash:
            </p>
            <div className="break-all rounded-lg border border-emerald-300 bg-emerald-50 p-3 font-mono font-bold text-emerald-950">
              {rootHash}
            </div>
          </div>

          <div className="flex justify-between pt-2">
            <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
              <Printer size={14} aria-hidden="true" />
              <span>Print Certificate</span>
            </button>
            <button type="button" onClick={() => setShowCertModal(false)} className="btn-primary text-xs">
              Done
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

import type { ColumnDef } from '@tanstack/react-table';
import {
  CheckCircle,
  Clock,
  Eye,
  FileCheck2,
  PlusCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { type AaConsentOut, simulateAaConsentApiV1InstrumentsInstrumentIdAaConsentPost } from '../../client';
import { AicteEmblem } from '../../components/common/AicteLogo';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import ModalDialog from '../../components/ui/ModalDialog';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import type { Instrument } from '../../types';

export default function InstitutionDashboard() {
  const { role } = useAuth();
  const { instruments, selectedInstitution, setSelectedInstitution, backendStatus, refreshFromServer } =
    usePortalData();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedInstrument, setSelectedInstrument] = useState<Instrument | null>(null);
  const [aaLoadingId, setAaLoadingId] = useState<string | null>(null);
  const [aaResult, setAaResult] = useState<AaConsentOut | null>(null);

  const institutionFiltered = useMemo(
    () =>
      instruments.filter((inst) =>
        selectedInstitution === 'ALL' ? true : inst.institutionCode === selectedInstitution,
      ),
    [instruments, selectedInstitution],
  );

  const filteredInstruments = useMemo(
    () =>
      institutionFiltered.filter((inst) => {
        if (statusFilter !== 'ALL' && inst.lifecycleStatus !== statusFilter) return false;
        if (searchTerm) {
          const term = searchTerm.toLowerCase();
          return (
            inst.fdrNumber.toLowerCase().includes(term) ||
            inst.bankName.toLowerCase().includes(term) ||
            inst.institution.toLowerCase().includes(term) ||
            inst.branch.toLowerCase().includes(term) ||
            inst.ifsc.toLowerCase().includes(term)
          );
        }
        return true;
      }),
    [institutionFiltered, statusFilter, searchTerm],
  );

  const totalPrincipal = institutionFiltered.reduce((sum, i) => sum + i.principalAmount, 0);
  const activeCount = institutionFiltered.filter((i) => i.lifecycleStatus === 'ACTIVE').length;
  const expiringCount = institutionFiltered.filter((i) => i.lifecycleStatus === 'EXPIRING_SOON').length;
  const scrutinyCount = institutionFiltered.filter((i) => i.lifecycleStatus === 'UNDER_SCRUTINY').length;

  const primaryInstrument =
    institutionFiltered.find((i) => i.lifecycleStatus === 'ACTIVE') ||
    institutionFiltered[0] ||
    instruments[0];

  const handleSyncAaConsent = async (inst: Instrument) => {
    setAaLoadingId(inst.id);
    try {
      if (backendStatus.connected) {
        const res = await simulateAaConsentApiV1InstrumentsInstrumentIdAaConsentPost({
          path: { instrument_id: inst.id },
          headers: { 'X-Portal-Role': 'INSTITUTION' },
          body: { nodalPan: 'AAATP1234F', nodalMobile: '9822012345' },
          throwOnError: true,
        });
        setAaResult(res.data);
        await refreshFromServer();
      } else {
        setAaResult({
          instrumentId: inst.id,
          consentHandle: `AA-SANDBOX-${inst.id.toUpperCase()}`,
          consentStatus: 'ACTIVE',
          liveCurrentValueInr: inst.id === 'ins-002' ? inst.principalAmount - 125000 : inst.principalAmount,
          drawingPowerInr: inst.lienStatus === 'ACTIVE' ? 0 : 250000,
          neslChargeFlag: inst.lienStatus === 'NOT_PLACED',
          surveillanceVerdict: inst.id === 'ins-002' ? 'BREACH_DETECTED' : 'COMPLIANT',
          ruleFindings:
            inst.id === 'ins-002'
              ? ['PRINCIPAL_DEFICIT: live balance is ₹1,25,000 below pledged principal']
              : [],
          isMock: true,
        });
      }
    } finally {
      setAaLoadingId(null);
    }
  };

  const columns: ColumnDef<Instrument>[] = [
    {
      accessorKey: 'fdrNumber',
      header: 'FDR Certificate Ref',
      cell: ({ row }) => (
        <div>
          <div className="font-mono font-bold text-slate-900">{row.original.fdrNumber}</div>
          <div className="text-xs text-slate-600">{row.original.institution}</div>
        </div>
      ),
    },
    {
      accessorKey: 'bankName',
      header: 'Bank & IFSC',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-slate-900">{row.original.bankName}</div>
          <div className="font-mono text-xs text-slate-600">{row.original.ifsc}</div>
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
      header: 'Maturity & Tier',
      cell: ({ row }) => (
        <div>
          <div className="font-mono text-slate-900">{row.original.maturityDate}</div>
          <div className="text-xs text-slate-600">
            {row.original.daysToMaturity >= 0
              ? `${row.original.daysToMaturity}d remaining`
              : `${Math.abs(row.original.daysToMaturity)}d overdue`}
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'lifecycleStatus',
      header: 'Lifecycle State',
      cell: ({ row }) => <StatusBadge status={row.original.lifecycleStatus} />,
    },
    {
      accessorKey: 'aaConsentStatus',
      header: 'AA Surveillance',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => void handleSyncAaConsent(row.original)}
          disabled={aaLoadingId === row.original.id}
          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
        >
          <RefreshCw
            size={12}
            className={aaLoadingId === row.original.id ? 'animate-spin' : ''}
            aria-hidden="true"
          />
          <span>{row.original.aaConsentStatus === 'ACTIVE' ? 'Sync ReBIT AA' : 'Link AA Consent'}</span>
        </button>
      ),
    },
    {
      id: 'actions',
      header: 'Dossier',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setSelectedInstrument(row.original)}
          className="btn-secondary min-h-[32px] px-3 py-1 text-xs"
        >
          <Eye size={13} aria-hidden="true" />
          <span>Inspect</span>
        </button>
      ),
    },
  ];

  return (
    <div className="page-content space-y-5">
      {role !== 'INSTITUTION' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs text-emerald-950">
          <div>
            <strong>Administrative Oversight Mode:</strong> Inspecting Institutional Register as{' '}
            <strong>{role}</strong>.
          </div>
          <span className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-900">
            READ-ONLY INSPECTION
          </span>
        </div>
      )}

      {/* Institution Header */}
      <div className="card flex flex-col justify-between gap-4 border-slate-300 p-5 lg:flex-row lg:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-900">
              INSTITUTION PORTAL
            </span>
            <span className="font-mono text-slate-700">
              AISHE:{' '}
              <strong className="text-slate-900">
                {selectedInstitution === 'PIT-MH-001'
                  ? '1-348910283'
                  : selectedInstitution === 'MITCOE-MH-014'
                    ? '1-748190241'
                    : selectedInstitution === 'COEP-MH-002'
                      ? '1-102948122'
                      : 'PAN-INDIA REGISTRY'}
              </strong>
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            {selectedInstitution === 'PIT-MH-001'
              ? 'Pune Institute of Technology, Maharashtra'
              : selectedInstitution === 'MITCOE-MH-014'
                ? 'MIT College of Engineering, Pune'
                : selectedInstitution === 'COEP-MH-002'
                  ? 'COEP Technological University, Pune'
                  : 'Registered Technical Institutions Security Deposit Register'}
          </h1>
          <p className="max-w-[68ch] text-xs text-slate-700">
            Statutory Fixed Deposit Receipt portfolio, APH Table 1.4 compliance tracking, and ReBIT Account
            Aggregator periodic consent checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1">
            <label htmlFor="inst-select" className="text-xs font-bold text-slate-700">
              Scope:
            </label>
            <select
              id="inst-select"
              value={selectedInstitution}
              onChange={(e) => setSelectedInstitution(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-900 cursor-pointer"
            >
              <option value="ALL">All Registered Institutions</option>
              <option value="PIT-MH-001">Pune Institute of Technology</option>
              <option value="MITCOE-MH-014">MIT College of Engineering</option>
              <option value="COEP-MH-002">COEP Technological University</option>
            </select>
          </div>

          <Link to="/institution/submit" className="btn-primary">
            <PlusCircle size={15} aria-hidden="true" />
            <span>Submit New FDR</span>
          </Link>
          <Link to="/lifecycle" className="btn-secondary">
            <Clock size={15} aria-hidden="true" />
            <span>Maturity Alerts</span>
          </Link>
        </div>
      </div>

      <MockLabel text="Portfolio queries synchronize with FastAPI + PostgreSQL when connected; ReBIT AA periodic balance telemetry uses SANDBOX_MOCK bank feeds." />

      {/* Top Grid: Joint Lien Vault Summary Card + 4 KPIs */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <div className="flex h-full min-h-[210px] flex-col justify-between rounded-2xl border border-emerald-900 bg-[#064E3B] p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-emerald-200">AICTE STATUTORY LIEN</div>
                <div className="font-mono text-xs text-slate-200">PRIMARY DEPOSIT VAULT</div>
              </div>
              <Wifi size={16} className="rotate-90 text-emerald-300" aria-hidden="true" />
            </div>

            <div className="my-4 space-y-1">
              <div className="font-mono text-xs font-semibold tracking-wider text-emerald-200">
                {primaryInstrument ? primaryInstrument.fdrNumber : 'FDR/SBI/2024/001847'}
              </div>
              <div className="font-display text-3xl font-extrabold text-white tabular-nums">
                ₹{primaryInstrument ? primaryInstrument.principalAmount.toLocaleString('en-IN') : '25,00,000'}
              </div>
            </div>

            <div className="flex items-end justify-between border-t border-emerald-800 pt-3 text-xs">
              <div>
                <div className="text-emerald-200">Issuing Bank</div>
                <div className="font-semibold text-white">
                  {primaryInstrument ? primaryInstrument.bankName : 'State Bank of India'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-emerald-200">Maturity</div>
                <div className="font-mono font-bold text-white">
                  {primaryInstrument ? primaryInstrument.maturityDate : '15 Jan 2026'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-8">
          <StatCard
            label="Total Pledged Value"
            value={`₹${totalPrincipal.toLocaleString('en-IN')}`}
            sublabel={`${activeCount} Active Verified Instruments`}
            icon={<ShieldCheck size={18} />}
            trend="Verified Lien"
            trendColor="green"
          />
          <StatCard
            label="Expiring (≤ 30 Days)"
            value={`${expiringCount} FDR`}
            sublabel="Renewal / Extension required"
            icon={<Clock size={18} />}
            trend="T-15 Notice"
            trendColor="red"
          />
          <StatCard
            label="Under Regional Scrutiny"
            value={`${scrutinyCount} Cases`}
            sublabel="Discrepancy verification active"
            icon={<FileCheck2 size={18} />}
            trend="In Queue"
            trendColor="amber"
          />
          <StatCard
            label="Total Registered Instruments"
            value={institutionFiltered.length}
            sublabel="PostgreSQL Statutory Ledger"
            icon={<CheckCircle size={18} />}
            trend={backendStatus.connected ? 'Synced' : 'Sandbox'}
            trendColor="blue"
          />
        </div>
      </div>

      {expiringCount > 0 && (
        <div className="alert-box-red flex flex-col justify-between gap-3 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <Clock size={18} className="mt-0.5 shrink-0 text-rose-900" aria-hidden="true" />
            <p className="m-0 text-xs leading-relaxed">
              <strong>T-15 Maturity Escalation:</strong> Instrument <strong>FDR/HDFC/2023/003421</strong>{' '}
              (₹25,00,000) matures within the critical renewal window. Submit renewal proof to prevent Clause
              2.22(h) holds.
            </p>
          </div>
          <Link to="/institution/submit" className="btn-danger shrink-0">
            Initiate Renewal Form
          </Link>
        </div>
      )}

      {/* ReBIT AA Live Surveillance Response Banner */}
      {aaResult && (
        <div
          className={`card p-4 text-xs ${
            aaResult.surveillanceVerdict === 'COMPLIANT'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-rose-300 bg-rose-50 text-rose-950'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
            <span>
              ReBIT AA Periodic Surveillance Result — Consent Handle:{' '}
              <span className="font-mono">{aaResult.consentHandle}</span>
            </span>
            <StatusBadge status={aaResult.surveillanceVerdict === 'COMPLIANT' ? 'PASS' : 'FAIL'} />
          </div>
          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono">
            <div>Live Current Value: ₹{aaResult.liveCurrentValueInr.toLocaleString('en-IN')}</div>
            <div>Drawing Power / OD: ₹{aaResult.drawingPowerInr.toLocaleString('en-IN')}</div>
            <div>NeSL Secondary Charge: {aaResult.neslChargeFlag ? 'FLAGGED' : 'NONE'}</div>
          </div>
          {aaResult.ruleFindings.length > 0 && (
            <ul className="mt-2 list-disc pl-5 font-medium">
              {aaResult.ruleFindings.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Instruments Table via TanStack Table */}
      <section aria-label="Security Deposit Instruments Register" className="space-y-4">
        <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
          <div>
            <h2 className="text-base font-bold text-slate-900">Security Deposit Instruments Register</h2>
            <p className="text-xs text-slate-600">
              Click any column heading to sort tabular values deterministically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px]">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-600" aria-hidden="true" />
              <label htmlFor="fdr-search" className="visually-hidden">
                Search FDR number, bank, branch, or IFSC
              </label>
              <input
                id="fdr-search"
                type="search"
                placeholder="Search FDR, bank, IFSC..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-600"
              />
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'ACTIVE', label: 'Active' },
                { id: 'EXPIRING_SOON', label: 'Expiring' },
                { id: 'UNDER_SCRUTINY', label: 'Scrutiny' },
                { id: 'MATURED', label: 'Matured' },
                { id: 'RELEASED', label: 'Released' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                    statusFilter === f.id
                      ? 'bg-[#065F46] text-white'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <DataTable
          data={filteredInstruments}
          columns={columns}
          caption="AICTE Security Deposit Instruments Portfolio"
          emptyMessage="No FDR instruments match the active filter criteria."
        />
      </section>

      {/* Instrument Dossier Modal (Radix UI Dialog) */}
      <ModalDialog
        open={Boolean(selectedInstrument)}
        onOpenChange={(open) => {
          if (!open) setSelectedInstrument(null);
        }}
        title={selectedInstrument ? `Instrument Dossier: ${selectedInstrument.fdrNumber}` : ''}
        description={
          selectedInstrument
            ? `${selectedInstrument.institution} (${selectedInstrument.institutionCode})`
            : ''
        }
      >
        {selectedInstrument && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAF9] p-3.5">
              <AicteEmblem className="h-10 w-auto shrink-0" />
              <div className="flex-1 text-xs">
                <div className="font-bold text-slate-900">Statutory Joint-Lien Certificate Record</div>
                <div className="font-mono text-slate-600">
                  {selectedInstrument.bankName} • {selectedInstrument.branch} • {selectedInstrument.ifsc}
                </div>
              </div>
              <StatusBadge status={selectedInstrument.lifecycleStatus} />
            </div>

            <dl className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200 p-3">
                <dt className="text-slate-600">Pledged Principal</dt>
                <dd className="mt-0.5 font-mono text-base font-bold text-slate-900">
                  ₹{selectedInstrument.principalAmount.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <dt className="text-slate-600">Joint Holder Name</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{selectedInstrument.holderName}</dd>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <dt className="text-slate-600">Issue &amp; Maturity Dates</dt>
                <dd className="mt-0.5 font-mono text-slate-900">
                  {selectedInstrument.issueDate} → {selectedInstrument.maturityDate}
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <dt className="text-slate-600">Lien Encumbrance Status</dt>
                <dd className="mt-0.5 font-mono font-bold text-emerald-900">
                  {selectedInstrument.lienStatus}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

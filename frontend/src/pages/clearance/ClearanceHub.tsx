import {
  AlertTriangle,
  Award,
  Calculator,
  CheckCircle2,
  Download,
  Lock,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  type PenaltySimulationOut,
  simulateStatutoryPenaltyApiV1ClearancesRequestsRequestIdSimulatePenaltyPost,
} from '../../client';
import { AicteEmblem } from '../../components/common/AicteLogo';
import MockLabel from '../../components/ui/MockLabel';
import ModalDialog from '../../components/ui/ModalDialog';
import StatCard from '../../components/ui/StatCard';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import { downloadPdfEndpoint } from '../../lib/apiConfig';
import type { ClearanceGate } from '../../types';

export default function ClearanceHub() {
  const { user, role } = useAuth();
  const { releaseRequests, updateClearanceGate, issueSanctionOrder, backendStatus } = usePortalData();

  const [selectedRequestId, setSelectedRequestId] = useState<string>(releaseRequests[0]?.id || '');
  const activeRequestRaw = releaseRequests.find((r) => r.id === selectedRequestId) || releaseRequests[0];
  const activeRequest = activeRequestRaw as
    | (typeof activeRequestRaw & {
        penaltyPercent?: number;
        penaltyAmount?: number;
        netReleaseAmount?: number;
        sanctionOrderNo?: string | null;
      })
    | undefined;

  const [missingEoaYears, setMissingEoaYears] = useState<number>(1);
  const [unapprovedClosure, setUnapprovedClosure] = useState<boolean>(false);
  const [grievanceRecoveryInr, setGrievanceRecoveryInr] = useState<number>(0);
  const [simResult, setSimResult] = useState<PenaltySimulationOut | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const [holdModalGate, setHoldModalGate] = useState<ClearanceGate | null>(null);
  const [holdReasonInput, setHoldReasonInput] = useState<string>('');
  const [gateBusy, setGateBusy] = useState<number | null>(null);
  const [gateError, setGateError] = useState<string | null>(null);

  const [sanctionBusy, setSanctionBusy] = useState(false);
  const [showNocModal, setShowNocModal] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfNote, setPdfNote] = useState<string | null>(null);

  useEffect(() => {
    if (!activeRequest && releaseRequests[0]) {
      setSelectedRequestId(releaseRequests[0].id);
    }
  }, [activeRequest, releaseRequests]);

  if (!activeRequest) {
    return (
      <div className="p-8 text-center text-sm font-semibold text-slate-700">
        No multi-cell release requests available.
      </div>
    );
  }

  const gatesClearedCount = activeRequest.gates.filter((g) => g.status === 'CLEARED').length;
  const allGatesCleared = gatesClearedCount === activeRequest.gates.length;
  const isApproved = activeRequest.overallStatus === 'APPROVED';

  const handleClearGate = async (gate: ClearanceGate) => {
    setGateError(null);
    setGateBusy(gate.number);
    try {
      await updateClearanceGate(activeRequest.id, gate.number, 'CLEARED', user.name);
    } catch (err) {
      setGateError(
        err instanceof Error
          ? err.message
          : `Sequential clearance lock prevented clearing Gate ${gate.number}.`,
      );
    } finally {
      setGateBusy(null);
    }
  };

  const handleConfirmHoldGate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!holdModalGate || !holdReasonInput.trim()) return;
    setGateError(null);
    setGateBusy(holdModalGate.number);
    try {
      await updateClearanceGate(
        activeRequest.id,
        holdModalGate.number,
        'ON_HOLD',
        user.name,
        holdReasonInput.trim(),
      );
      setHoldModalGate(null);
      setHoldReasonInput('');
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Unable to place hold on gate.');
    } finally {
      setGateBusy(null);
    }
  };

  const handleSimulatePenalty = async () => {
    setGateError(null);
    setSimLoading(true);
    try {
      if (backendStatus.connected) {
        const res = await simulateStatutoryPenaltyApiV1ClearancesRequestsRequestIdSimulatePenaltyPost({
          path: { request_id: activeRequest.id },
          headers: {
            'X-Portal-Role':
              role === 'CLEARANCE' || role === 'EXECUTIVE' || role === 'AUDIT_ADMIN' ? role : 'CLEARANCE',
          },
          body: {
            missingEoaYears,
            unapprovedClosureOrDefault: unapprovedClosure,
            studentGrievanceRecoveryInr: grievanceRecoveryInr,
          },
          throwOnError: true,
        });
        setSimResult(res.data);
        return;
      }

      const penaltyPercent = unapprovedClosure ? 50 : missingEoaYears > 0 ? 10 : 0;
      const statutoryPenaltyInr = Math.round((activeRequest.amount * penaltyPercent) / 100);
      const boundedGrievance = Math.min(
        Math.max(0, grievanceRecoveryInr),
        Math.max(0, activeRequest.amount - statutoryPenaltyInr),
      );
      setSimResult({
        releaseRequestId: activeRequest.id,
        principalAmountInr: activeRequest.amount,
        penaltyPercent,
        statutoryPenaltyInr,
        grievanceRecoveryInr: boundedGrievance,
        netReleaseAmountInr: Math.max(0, activeRequest.amount - statutoryPenaltyInr - boundedGrievance),
        clauseApplied:
          penaltyPercent === 50
            ? 'APH 2024–27 Clause 2.22(i) — 50% Encumbrance Forfeiture'
            : penaltyPercent === 10
              ? 'APH 2024–27 Clause 2.22(h) — 10% Administrative Penalty'
              : 'APH 2024–27 Clause 2.22 — Clean Closure (0% Penalty)',
        rationale: `${missingEoaYears} missing EoA cycle(s); grievance recovery ₹${boundedGrievance.toLocaleString('en-IN')}.`,
      });
    } catch (err) {
      setGateError(err instanceof Error ? err.message : 'Penalty simulation failed.');
    } finally {
      setSimLoading(false);
    }
  };

  const handleIssueSanction = async () => {
    setGateError(null);
    setSanctionBusy(true);
    try {
      await issueSanctionOrder(activeRequest.id, user.name);
      setShowNocModal(true);
    } catch (err) {
      setGateError(
        err instanceof Error ? err.message : 'Sanction order rejected by sequential clearance policy.',
      );
    } finally {
      setSanctionBusy(false);
    }
  };

  const handleDownloadNocPdf = async () => {
    setPdfNote(null);
    setPdfBusy(true);
    try {
      if (!backendStatus.connected) {
        setPdfNote(
          'Offline sandbox mode active — connect AWS API to download signed Format-2 Bank NOC PDF rendered via WeasyPrint.',
        );
        return;
      }
      await downloadPdfEndpoint(
        `/api/v1/clearances/requests/${activeRequest.id}/noc.pdf`,
        `AICTE-NOC-${activeRequest.id}.pdf`,
        role === 'CLEARANCE' || role === 'EXECUTIVE' || role === 'AUDIT_ADMIN' ? role : 'CLEARANCE',
      );
      setPdfNote('Downloaded Format-2 Bank NOC & PFMS Sanction PDF rendered via WeasyPrint.');
    } catch (err) {
      setPdfNote(err instanceof Error ? err.message : 'Unable to stream NOC PDF.');
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-900">
            <ShieldCheck size={13} aria-hidden="true" />
            <span>Multi-Cell Encumbrance Bureau</span>
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold text-slate-900">
            Sequential 5-Gate Release Clearance &amp; Penalty Hub
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm text-slate-700">
            Enforces strict Cell 1 to Cell 5 sign-off ordering, APH Clause 2.22(h)/(i) forfeiture deductions,
            and Format-2 Bank NOC issuance.
          </p>
        </div>

        <div className="min-w-[260px]">
          <label htmlFor="clearance-request-select" className="mb-1 block text-xs font-bold text-slate-800">
            Active Release Dossier
          </label>
          <select
            id="clearance-request-select"
            value={activeRequest.id}
            onChange={(e) => {
              setSelectedRequestId(e.target.value);
              setSimResult(null);
              setGateError(null);
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900"
          >
            {releaseRequests.map((req) => (
              <option key={req.id} value={req.id}>
                {req.id} — {req.institution} (₹{req.amount.toLocaleString('en-IN')})
              </option>
            ))}
          </select>
        </div>
      </div>

      <MockLabel text="Sequential 5-gate locks and APH Clause 2.22(h)/(i) 0%/10%/50% forfeiture math run deterministically. PFMS bank settlement messages use SANDBOX_MOCK adapters." />

      {gateError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-900"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-rose-800" aria-hidden="true" />
          <span>{gateError}</span>
        </div>
      )}

      {pdfNote && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-950">
          {pdfNote}
        </div>
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Gross Principal Claim"
          value={`₹${activeRequest.amount.toLocaleString('en-IN')}`}
          sublabel={activeRequest.fdrNumber}
          trendColor="blue"
          icon={<Lock size={16} />}
        />
        <StatCard
          label="Clearance Gates Cleared"
          value={`${gatesClearedCount} / ${activeRequest.gates.length}`}
          sublabel="Sequential Cell 1 → Cell 5 policy"
          trend={allGatesCleared ? 'Ready for DDO' : 'Gated'}
          trendColor={allGatesCleared ? 'green' : 'amber'}
          icon={<ShieldCheck size={16} />}
        />
        <StatCard
          label="Simulated / Applied Penalty"
          value={`${simResult ? simResult.penaltyPercent : (activeRequest.penaltyPercent ?? 0)}%`}
          sublabel="APH Clause 2.22(h)/(i) slab"
          trendColor={(simResult?.penaltyPercent || activeRequest.penaltyPercent || 0) > 0 ? 'red' : 'green'}
          icon={<Calculator size={16} />}
        />
        <StatCard
          label="Net Sanction Release"
          value={`₹${(simResult ? simResult.netReleaseAmountInr : (activeRequest.netReleaseAmount ?? activeRequest.amount)).toLocaleString('en-IN')}`}
          sublabel={`Overall State: ${activeRequest.overallStatus}`}
          trend={isApproved ? 'NOC Issued' : 'In Review'}
          trendColor={isApproved ? 'green' : 'amber'}
          icon={<Award size={16} />}
        />
      </div>

      {/* Main Split: 5-Gate Matrix & Penalty / Sanction Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section aria-labelledby="gates-heading" className="card space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <h2 id="gates-heading" className="text-base font-bold text-slate-900">
                Sequential 5-Cell Encumbrance Pipeline
              </h2>
              <p className="text-xs text-slate-600">
                A downstream gate cannot be cleared until all preceding bureau cells reach CLEARED status.
              </p>
            </div>
            <StatusBadge status={activeRequest.overallStatus} size="md" />
          </div>

          <ol className="space-y-3">
            {activeRequest.gates.map((gate) => {
              const priorUncleared = activeRequest.gates.some(
                (g) => g.number < gate.number && g.status !== 'CLEARED',
              );
              const isCleared = gate.status === 'CLEARED';
              const isBlocked = gate.isSequentiallyBlocked || priorUncleared;

              return (
                <li
                  key={gate.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    isCleared
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : gate.status === 'ON_HOLD'
                        ? 'border-rose-300 bg-rose-50/40'
                        : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#047857] font-mono text-xs font-bold text-white">
                          {gate.number}
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{gate.gateName}</h3>
                        <StatusBadge status={gate.status} />
                        {isBlocked && !isCleared && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                            <Lock size={11} aria-hidden="true" />
                            <span>Sequential Dependency Lock</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700">
                        Bureau Cell: <strong>{gate.responsibleCell}</strong>
                        {gate.officerName ? ` • Signed by ${gate.officerName}` : ''}
                        {gate.updatedAt ? ` (${gate.updatedAt})` : ''}
                      </p>
                      {gate.holdReason && (
                        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-900">
                          Hold Directive: {gate.holdReason}
                        </p>
                      )}
                    </div>

                    {!isApproved && (
                      <div className="flex flex-wrap items-center gap-2">
                        {!isCleared && (
                          <button
                            type="button"
                            disabled={gateBusy === gate.number}
                            onClick={() => void handleClearGate(gate)}
                            className="btn-primary min-h-[34px] px-3 py-1.5 text-xs"
                          >
                            <CheckCircle2 size={14} aria-hidden="true" />
                            <span>{gateBusy === gate.number ? 'Clearing...' : 'Clear Gate'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={gateBusy === gate.number}
                          onClick={() => {
                            setHoldModalGate(gate);
                            setHoldReasonInput(gate.holdReason || '');
                          }}
                          className="btn-secondary min-h-[34px] px-3 py-1.5 text-xs"
                        >
                          <ShieldAlert size={14} aria-hidden="true" />
                          <span>Place Hold</span>
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Right Column: Rule 04 Penalty Calculator & DDO Final Sanction */}
        <aside className="space-y-5">
          <section aria-labelledby="penalty-heading" className="card space-y-4 p-5">
            <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
              <Calculator size={18} className="text-emerald-800" aria-hidden="true" />
              <div>
                <h2 id="penalty-heading" className="text-sm font-bold text-slate-900">
                  APH Clause 2.22(h)/(i) Penalty Simulator
                </h2>
                <p className="text-xs text-slate-600">Deterministic 0% / 10% / 50% forfeiture assessment</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label htmlFor="penalty-eoa-years" className="mb-1 block font-bold text-slate-800">
                  Missing Extension of Approval (EoA) Cycles
                </label>
                <input
                  id="penalty-eoa-years"
                  type="number"
                  min={0}
                  max={10}
                  value={missingEoaYears}
                  onChange={(e) => setMissingEoaYears(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>

              <div>
                <label htmlFor="penalty-grievance-inr" className="mb-1 block font-bold text-slate-800">
                  Verified Student Fee Refund / Grievance Claim (INR)
                </label>
                <input
                  id="penalty-grievance-inr"
                  type="number"
                  min={0}
                  step={5000}
                  value={grievanceRecoveryInr}
                  onChange={(e) => setGrievanceRecoveryInr(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <input
                  type="checkbox"
                  checked={unapprovedClosure}
                  onChange={(e) => setUnapprovedClosure(e.target.checked)}
                  className="mt-0.5"
                />
                <span className="text-xs font-semibold text-slate-800">
                  Unapproved Institutional Closure / Default (Clause 2.22(i) — 50% Forfeiture)
                </span>
              </label>

              <button
                type="button"
                disabled={simLoading}
                onClick={() => void handleSimulatePenalty()}
                className="btn-secondary w-full justify-center text-xs"
              >
                <Calculator size={14} aria-hidden="true" />
                <span>
                  {simLoading ? 'Calculating Statutory Deduction...' : 'Compute Clause 2.22 Deduction'}
                </span>
              </button>

              {simResult && (
                <div className="space-y-1.5 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 font-mono text-xs">
                  <div className="font-sans font-bold text-emerald-950">{simResult.clauseApplied}</div>
                  <div className="flex justify-between text-slate-800">
                    <span>Principal Deposit:</span>
                    <strong>₹{simResult.principalAmountInr.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between text-rose-900">
                    <span>Statutory Forfeiture ({simResult.penaltyPercent}%):</span>
                    <strong>- ₹{simResult.statutoryPenaltyInr.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between text-amber-900">
                    <span>Grievance Recovery:</span>
                    <strong>- ₹{simResult.grievanceRecoveryInr.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="flex justify-between border-t border-emerald-300 pt-1.5 text-sm font-extrabold text-emerald-950">
                    <span>Net Sanctioned Release:</span>
                    <span>₹{simResult.netReleaseAmountInr.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="sanction-heading" className="card space-y-4 p-5">
            <h2 id="sanction-heading" className="text-sm font-bold text-slate-900">
              Final DDO Sanction &amp; Bank NOC
            </h2>
            <p className="text-xs leading-relaxed text-slate-700">
              Issuing final sanction order unlocks Bank Format-2 No Objection Certificate for principal
              release.
            </p>

            {isApproved ? (
              <div className="space-y-3">
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-950">
                  Sanctioned ({activeRequest.sanctionOrderNo || `AICTE/SANCTION/${activeRequest.id}`})
                </div>
                <button
                  type="button"
                  onClick={() => setShowNocModal(true)}
                  className="btn-primary w-full justify-center text-xs"
                >
                  <Award size={15} aria-hidden="true" />
                  <span>Preview &amp; Download Format-2 NOC</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={!allGatesCleared || sanctionBusy}
                onClick={() => void handleIssueSanction()}
                className="btn-primary w-full justify-center text-xs disabled:opacity-50"
              >
                <Unlock size={15} aria-hidden="true" />
                <span>
                  {sanctionBusy
                    ? 'Issuing Sanction Order...'
                    : allGatesCleared
                      ? 'Issue Final DDO Sanction Order'
                      : `Clear All 5 Gates First (${gatesClearedCount}/5)`}
                </span>
              </button>
            )}
          </section>
        </aside>
      </div>

      {/* Hold Gate Reason Modal */}
      <ModalDialog
        open={Boolean(holdModalGate)}
        onOpenChange={(open) => {
          if (!open) setHoldModalGate(null);
        }}
        title={`Place Statutory Hold — Gate #${holdModalGate?.number ?? ''}`}
        description={holdModalGate?.gateName}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleConfirmHoldGate} className="space-y-4 text-xs">
          <div>
            <label htmlFor="hold-reason-input" className="block font-bold text-slate-800">
              Statutory Hold Directive / Reason
            </label>
            <textarea
              id="hold-reason-input"
              required
              rows={3}
              value={holdReasonInput}
              onChange={(e) => setHoldReasonInput(e.target.value)}
              placeholder="Specify missing statutory document, EoA lapse, or vigilance query..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs text-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setHoldModalGate(null)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn-danger text-xs">
              Confirm Gate Hold
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Format-2 Bank NOC & PFMS Modal */}
      <ModalDialog
        open={showNocModal}
        onOpenChange={setShowNocModal}
        title="Format-2 Bank NOC &amp; PFMS Encumbrance Release Order"
        description={`Sanction Reference: ${activeRequest.sanctionOrderNo || `AICTE/SANCTION/${activeRequest.id}`}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <AicteEmblem className="h-10 w-auto shrink-0" />
            <div>
              <div className="font-bold uppercase tracking-wide text-emerald-950">
                All India Council for Technical Education — New Delhi
              </div>
              <div className="text-slate-700">Official Joint-Lien Encumbrance Release Authorization</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-2.5">
            <div className="flex justify-between">
              <span className="text-slate-600">Beneficiary Institution:</span>
              <strong className="text-slate-900">{activeRequest.institution}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Deposit Certificate No:</span>
              <strong className="font-mono text-slate-900">{activeRequest.fdrNumber}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Principal Amount:</span>
              <strong className="font-mono text-slate-900">
                ₹{activeRequest.amount.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Sanctioned Net Release:</span>
              <strong className="font-mono text-sm font-extrabold text-emerald-900">
                ₹{(activeRequest.netReleaseAmount ?? activeRequest.amount).toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="text-slate-600">Clearance Protocol:</span>
              <strong className="text-emerald-900">5 / 5 Sequential Gates Certified</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer size={14} aria-hidden="true" />
                <span>Print Order</span>
              </button>
              <button
                type="button"
                disabled={pdfBusy}
                onClick={() => void handleDownloadNocPdf()}
                className="btn-primary text-xs"
              >
                <Download size={14} aria-hidden="true" />
                <span>{pdfBusy ? 'Streaming PDF...' : 'Download Format-2 NOC PDF'}</span>
              </button>
            </div>
            <button type="button" onClick={() => setShowNocModal(false)} className="btn-secondary text-xs">
              Done
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

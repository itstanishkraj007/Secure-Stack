import * as Tabs from '@radix-ui/react-tabs';
import type { ColumnDef } from '@tanstack/react-table';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  type AdvisoryDraftOut,
  draftNonBindingScrutinyNoteApiV1AdvisoryScrutinyNotePost,
} from '../../client';
import { AicteEmblem } from '../../components/common/AicteLogo';
import DataTable from '../../components/ui/DataTable';
import MockLabel from '../../components/ui/MockLabel';
import ModalDialog from '../../components/ui/ModalDialog';
import StatusBadge from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { usePortalData } from '../../context/PortalDataContext';
import { caseHistory } from '../../data/fixtures/scrutiny';
import { downloadPdfEndpoint } from '../../lib/apiConfig';
import type { ScrutinyStatus, TripleSourceField } from '../../types';

export default function CaseDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { scrutinyCases, recordScrutinyDecision, backendStatus } = usePortalData();

  const caseItemRaw = scrutinyCases.find((c) => c.id === id) || scrutinyCases[0];
  const caseItem = caseItemRaw as typeof caseItemRaw & { decisionNote?: string | null };

  const [decision, setDecision] = useState<ScrutinyStatus>(
    caseItem.status === 'RESOLVED' ? 'RESOLVED' : caseItem.status === 'ESCALATED' ? 'ESCALATED' : 'HOLD',
  );
  const [decisionNote, setDecisionNote] = useState<string>(
    caseItem.decisionNote ||
      'Principal amount confirmed by core banking system (₹23,75,000) differs from submitted FDR claim (₹25,00,000) by ₹1,25,000. Statutory deficit notice (Form DEF-1) prepared under Section 10(k) APH 2024–27.',
  );
  const [savingDecision, setSavingDecision] = useState(false);
  const [isDecisionSaved, setIsDecisionSaved] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);

  const [showDeficitNotice, setShowDeficitNotice] = useState(false);
  const [memoDispatched, setMemoDispatched] = useState(false);
  const [pdfDownloading, setPdfDownloading] = useState(false);
  const [pdfFeedback, setPdfFeedback] = useState<string | null>(null);

  const [advisoryLoading, setAdvisoryLoading] = useState(false);
  const [advisoryResult, setAdvisoryResult] = useState<AdvisoryDraftOut | null>(null);
  const [advisoryError, setAdvisoryError] = useState<string | null>(null);

  useEffect(() => {
    if (caseItem?.decisionNote) {
      setDecisionNote(caseItem.decisionNote);
    }
  }, [caseItem?.decisionNote]);

  if (!caseItem) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm font-semibold text-slate-700">Scrutiny case not found.</p>
        <Link to="/scrutiny/queue" className="btn-primary mt-4 inline-flex text-xs">
          Back to Scrutiny Queue
        </Link>
      </div>
    );
  }

  const mismatchFields = caseItem.tripleSourceData.filter((f) => f.match === 'MISMATCH').length;
  const principalField = caseItem.tripleSourceData.find((f) => f.fieldName === 'principalAmount');

  const handleSaveDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    setDecisionError(null);
    setSavingDecision(true);
    try {
      await recordScrutinyDecision(caseItem.id, decision, decisionNote, user.email);
      setIsDecisionSaved(true);
    } catch (err) {
      setDecisionError(err instanceof Error ? err.message : 'Unable to commit ruling to ledger.');
    } finally {
      setSavingDecision(false);
    }
  };

  const handleDispatchMemo = async () => {
    setMemoDispatched(true);
    try {
      await recordScrutinyDecision(
        caseItem.id,
        'HOLD',
        `Form DEF-1 dispatched to institution: ${decisionNote}`,
        user.email,
      );
    } catch {
      // Keep local dispatched confirmation if already in offline mode
    }
  };

  const handleDownloadDeficitPdf = async () => {
    setPdfFeedback(null);
    setPdfDownloading(true);
    try {
      if (!backendStatus.connected) {
        setPdfFeedback(
          'Offline sandbox mode active — use Print Memo button or connect AWS API for WeasyPrint PDF streaming.',
        );
        return;
      }
      await downloadPdfEndpoint(
        `/api/v1/scrutiny/cases/${caseItem.id}/deficit-memo.pdf`,
        `Form-DEF-1-${caseItem.id}.pdf`,
        role === 'SCRUTINY' || role === 'AUDIT_ADMIN' || role === 'EXECUTIVE' ? role : 'SCRUTINY',
      );
      setPdfFeedback('Downloaded official Form DEF-1 PDF rendered via WeasyPrint.');
    } catch (err) {
      setPdfFeedback(err instanceof Error ? err.message : 'Unable to generate PDF.');
    } finally {
      setPdfDownloading(false);
    }
  };

  const handleDraftAdvisoryMemo = async () => {
    setAdvisoryError(null);
    setAdvisoryLoading(true);
    try {
      if (!backendStatus.connected) {
        setAdvisoryResult({
          caseId: caseItem.id,
          modelId: 'offline-template-fallback',
          awsRegion: 'ap-southeast-2',
          status: 'UNAVAILABLE_FALLBACK',
          nonBindingNotice:
            'NON-BINDING ADVISORY DRAFT — Generated offline fallback. All statutory rulings remain 100% deterministic officer responsibility.',
          draftSummary: `Draft Summary for ${caseItem.id} (${caseItem.institution}): Cross-verification identified ${mismatchFields} discrepancy field(s), primarily ${caseItem.issue}. Recommend issuing Form DEF-1 notice requiring curing FDR deposit before Extension of Approval (EoA).`,
        });
        return;
      }
      const res = await draftNonBindingScrutinyNoteApiV1AdvisoryScrutinyNotePost({
        headers: {
          'X-Portal-Role': role === 'SCRUTINY' || role === 'AUDIT_ADMIN' ? role : 'SCRUTINY',
        },
        body: {
          caseId: caseItem.id,
          includeDiscrepancies: true,
        },
        throwOnError: true,
      });
      setAdvisoryResult(res.data);
    } catch (err) {
      setAdvisoryError(err instanceof Error ? err.message : 'Unable to draft AWS Bedrock advisory note.');
    } finally {
      setAdvisoryLoading(false);
    }
  };

  const comparatorColumns: ColumnDef<TripleSourceField>[] = [
    {
      accessorKey: 'displayName',
      header: 'Statutory Attribute',
      cell: ({ row }) => (
        <div>
          <div className="font-bold text-slate-900">{row.original.displayName}</div>
          <div className="font-mono text-xs text-slate-600">{row.original.fieldName}</div>
        </div>
      ),
    },
    {
      accessorKey: 'submittedValue',
      header: '1. Submitted Portal Claim',
      cell: ({ row }) => (
        <span className="font-mono text-xs font-semibold text-slate-900">{row.original.submittedValue}</span>
      ),
    },
    {
      accessorKey: 'ocrValue',
      header: '2. PDF / Tesseract Extract',
      cell: ({ row }) => (
        <div>
          <span className="font-mono text-xs font-medium text-slate-800">{row.original.ocrValue || '—'}</span>
          {typeof row.original.ocrConfidence === 'number' && (
            <div className="font-mono text-xs text-slate-600">
              Conf: {(row.original.ocrConfidence * 100).toFixed(0)}%
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'bankValue',
      header: '3. Core Bank CBS / AA Record [MOCK]',
      cell: ({ row }) => (
        <span
          className={`font-mono text-xs font-bold ${
            row.original.match === 'MISMATCH' ? 'text-rose-800' : 'text-emerald-900'
          }`}
        >
          {row.original.bankValue || '—'}
        </span>
      ),
    },
    {
      accessorKey: 'match',
      header: 'Comparison Verdict',
      cell: ({ row }) => (
        <StatusBadge
          status={
            row.original.match === 'FULL_MATCH'
              ? 'PASS'
              : row.original.match === 'MISMATCH'
                ? 'FAIL'
                : 'PENDING'
          }
        />
      ),
    },
  ];

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => navigate('/scrutiny/queue')}
            aria-label="Back to Scrutiny Queue"
            className="btn-secondary px-3 py-2 text-xs"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Queue</span>
          </button>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-lg font-extrabold text-emerald-900">{caseItem.id}</span>
              <StatusBadge status={caseItem.severity} size="md" />
              <StatusBadge status={caseItem.status} size="md" />
              {caseItem.slaOverdue && (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 font-mono text-xs font-bold text-rose-900">
                  <Clock size={12} aria-hidden="true" />
                  <span>SLA Overdue ({Math.abs(caseItem.slaHours)}h)</span>
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-xl font-extrabold text-slate-900">
              {caseItem.institution} — {caseItem.fdrNumber}
            </h1>
            <p className="text-xs text-slate-600">
              Bank: {caseItem.bank} • Trigger: {caseItem.issue} • Logged: {caseItem.createdAt}
            </p>
          </div>
        </div>

        <button type="button" onClick={() => setShowDeficitNotice(true)} className="btn-primary text-xs">
          <FileText size={15} aria-hidden="true" />
          <span>Form DEF-1 Deficit Memo</span>
        </button>
      </div>

      {/* Material Discrepancy Highlight Banner */}
      {mismatchFields > 0 && (
        <div
          role="alert"
          className="card flex flex-wrap items-start justify-between gap-4 border-rose-300 bg-rose-50/70 p-4"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-rose-800" aria-hidden="true" />
            <div className="space-y-1 text-xs">
              <h2 className="font-bold text-rose-950">
                Material Dual-Source Variance Certified ({mismatchFields} Discrepancy Field
                {mismatchFields > 1 ? 's' : ''})
              </h2>
              <p className="text-rose-900">
                {caseItem.discrepancies[0]?.fieldName}: Institution submitted{' '}
                <strong className="font-mono">{caseItem.discrepancies[0]?.submittedValue}</strong> vs Core
                Banking Record{' '}
                <strong className="font-mono">{caseItem.discrepancies[0]?.observedValue}</strong> (
                {caseItem.issue}).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleDownloadDeficitPdf()}
            disabled={pdfDownloading}
            className="btn-danger shrink-0 text-xs"
          >
            <Download size={14} aria-hidden="true" />
            <span>{pdfDownloading ? 'Rendering PDF...' : 'Download Form DEF-1 PDF'}</span>
          </button>
        </div>
      )}

      {pdfFeedback && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-950">
          {pdfFeedback}
        </div>
      )}

      <MockLabel text="Bank CBS ledger values come from deterministic SANDBOX_MOCK adapters unless connected to ReBIT AA gateways. PAdES cryptographic signature parsing uses pyHanko; ELA remains strictly heuristic." />

      {/* Accessible Radix Tabs (Flat Hierarchy, zero nested cards) */}
      <Tabs.Root defaultValue="DATA_DIFF" className="space-y-4">
        <Tabs.List
          aria-label="Scrutiny Inspection Sections"
          className="flex flex-wrap gap-1 border-b border-slate-200 pb-2"
        >
          {[
            { id: 'DATA_DIFF', label: 'Dual-Source Data Comparator' },
            { id: 'VERIFICATION_EVIDENCE', label: 'Forensics & PAdES Evidence' },
            { id: 'DECISION', label: 'Regional Officer Ruling & Note' },
            { id: 'HISTORY', label: 'Case Event Trail' },
          ].map((tab) => (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              className="rounded-lg border border-transparent px-4 py-2 text-xs font-bold text-slate-700 data-[state=active]:border-[#065F46] data-[state=active]:bg-[#065F46] data-[state=active]:text-white"
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="DATA_DIFF" className="space-y-4 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Triple-Source Verification Matrix</h2>
              <p className="text-xs text-slate-600">
                Comparing institutional portal submission against Tesseract/PyMuPDF certificate extraction and
                Core Bank CBS ledger.
              </p>
            </div>
          </div>

          <DataTable
            data={caseItem.tripleSourceData}
            columns={comparatorColumns}
            caption={`Triple-Source Comparison for ${caseItem.id}`}
          />
        </Tabs.Content>

        <Tabs.Content value="VERIFICATION_EVIDENCE" className="space-y-4 p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Cryptographic &amp; Visual Forensics Breakdown
            </h2>
            <p className="text-xs text-slate-600">
              Cryptographic PAdES signatures and QR payloads establish authenticity; pixel ELA variance is
              strictly heuristic.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {caseItem.verificationChecks.map((chk) => (
              <div
                key={chk.checkType}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{chk.displayName}</div>
                    <div className="font-mono text-xs text-slate-600">{chk.source}</div>
                  </div>
                  <StatusBadge status={chk.status} />
                </div>
                <p className="text-xs leading-relaxed text-slate-800">{chk.details}</p>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2 font-mono text-xs text-slate-600">
                  <span>{chk.timestamp}</span>
                  <span>{chk.isMock ? 'MOCK ADAPTER' : 'LIVE CHECK'}</span>
                </div>
              </div>
            ))}
          </div>
        </Tabs.Content>

        <Tabs.Content value="DECISION" className="space-y-6 p-5">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <form onSubmit={handleSaveDecision} className="space-y-5 lg:col-span-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Official Regional Scrutiny Ruling</h2>
                <p className="text-xs text-slate-600">
                  Record deterministic administrative determination under Section 10(k) of the AICTE Act 1987:
                </p>
              </div>

              <fieldset className="space-y-2">
                <legend className="text-xs font-bold text-slate-800">Scrutiny Determination</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    {
                      value: 'HOLD' as ScrutinyStatus,
                      title: 'Place on Hold (DEF-1)',
                      desc: 'Require institutional cure within 15 days',
                      border: 'border-amber-500 bg-amber-50/70',
                    },
                    {
                      value: 'RESOLVED' as ScrutinyStatus,
                      title: 'Approve & Certify',
                      desc: 'Discrepancies resolved & verified',
                      border: 'border-[#047857] bg-emerald-50/70',
                    },
                    {
                      value: 'ESCALATED' as ScrutinyStatus,
                      title: 'Escalate Violation',
                      desc: 'Escalate non-compliance to Bureau',
                      border: 'border-rose-500 bg-rose-50/70',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-2xl border p-4 transition-all ${
                        decision === opt.value
                          ? `${opt.border} ring-2 ring-slate-900/10`
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="decision"
                        value={opt.value}
                        checked={decision === opt.value}
                        onChange={() => setDecision(opt.value)}
                        className="mt-1"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{opt.title}</div>
                        <div className="text-xs text-slate-600">{opt.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label htmlFor="scrutiny-note-textarea" className="block text-xs font-bold text-slate-800">
                  Official Scrutiny Note &amp; Statutory Directives
                </label>
                <textarea
                  id="scrutiny-note-textarea"
                  rows={5}
                  value={decisionNote}
                  onChange={(e) => setDecisionNote(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-xs leading-relaxed text-slate-900"
                />
              </div>

              {decisionError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-900"
                >
                  {decisionError}
                </div>
              )}

              {isDecisionSaved && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3.5 text-xs font-semibold text-emerald-950">
                  <CheckCircle2 size={16} className="shrink-0 text-emerald-800" aria-hidden="true" />
                  <span>Scrutiny ruling persisted and SHA-256 audit block appended to immutable ledger.</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
                <div className="text-xs text-slate-600">
                  Officer: <strong className="text-slate-900">{user.name}</strong> ({user.designation})
                </div>
                <button type="submit" disabled={savingDecision} className="btn-primary text-xs">
                  <ShieldCheck size={15} aria-hidden="true" />
                  <span>{savingDecision ? 'Committing Ruling...' : 'Commit Scrutiny Ruling to Ledger'}</span>
                </button>
              </div>
            </form>

            {/* Isolated AWS Bedrock Non-Binding Memo Assistant */}
            <aside className="rounded-2xl border border-slate-200 bg-[#F8FAF9] p-4 space-y-3 h-fit">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Sparkles size={15} className="text-emerald-800" aria-hidden="true" />
                <span>Advisory Note Assistant (AWS Bedrock)</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-700">
                Generate a non-binding Regional Officer memo summary from verified APH variance facts using
                Amazon Nova in ap-southeast-2.
              </p>

              <div className="rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-xs font-semibold text-amber-950">
                Policy Guardrail: Generative drafts NEVER approve, reject, or alter statutory case state.
              </div>

              <button
                type="button"
                disabled={advisoryLoading}
                onClick={() => void handleDraftAdvisoryMemo()}
                className="btn-secondary w-full justify-center text-xs"
              >
                <Sparkles size={14} aria-hidden="true" />
                <span>
                  {advisoryLoading ? 'Drafting via AWS Bedrock...' : 'Draft Non-Binding Advisory Note'}
                </span>
              </button>

              {advisoryError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-300 bg-rose-50 p-2.5 text-xs text-rose-900"
                >
                  {advisoryError}
                </div>
              )}

              {advisoryResult && (
                <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3 text-xs">
                  <div className="font-mono text-xs font-bold text-emerald-900">
                    {advisoryResult.modelId || 'amazon.nova'} ({advisoryResult.status})
                  </div>
                  <p className="font-semibold text-amber-900">{advisoryResult.nonBindingNotice}</p>
                  <p className="leading-relaxed text-slate-800">{advisoryResult.draftSummary}</p>
                  <button
                    type="button"
                    onClick={() => setDecisionNote(advisoryResult.draftSummary)}
                    className="btn-secondary w-full justify-center py-1.5 text-xs"
                  >
                    Copy Draft Into Officer Note
                  </button>
                </div>
              )}
            </aside>
          </div>
        </Tabs.Content>

        <Tabs.Content value="HISTORY" className="space-y-4 p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Case Operational Event Log</h2>
            <p className="text-xs text-slate-600">
              Chronological scrutiny sequence tracking every verification touchpoint.
            </p>
          </div>

          <ol className="space-y-3 max-w-3xl">
            {caseHistory.map((item) => (
              <li key={`${item.timestamp}-${item.action}`} className="flex items-start gap-3 text-xs">
                <div className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#047857]" aria-hidden="true" />
                <div className="flex-1 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{item.action}</span>
                    <span className="font-mono text-xs text-slate-600">{item.timestamp}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-700">
                    Actor: <span className="font-mono font-semibold text-slate-900">{item.actor}</span> •
                    Type: {item.type}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Tabs.Content>
      </Tabs.Root>

      {/* Form DEF-1 Accessible Radix Modal */}
      <ModalDialog
        open={showDeficitNotice}
        onOpenChange={setShowDeficitNotice}
        title="Form DEF-1: Statutory Deficit & Variance Scrutiny Memo"
        description={`Official AICTE Regional Scrutiny Dispatch Reference: AICTE/WRO/SCR/2024/${caseItem.id}`}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
            <AicteEmblem className="h-10 w-auto shrink-0" />
            <div className="text-xs">
              <div className="font-bold uppercase tracking-wide text-emerald-950">
                All India Council for Technical Education
              </div>
              <div className="text-slate-700">
                Statutory Security Deposit Compliance Bureau • Section 10(k)
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-300 bg-slate-50 p-4 space-y-3 text-xs">
            <div className="flex flex-wrap justify-between gap-2 border-b border-slate-200 pb-3 text-slate-800">
              <div>
                <strong>TO:</strong> Principal / Director, {caseItem.institution}
              </div>
              <div className="font-mono">
                <strong>CASE ID:</strong> {caseItem.id}
              </div>
            </div>

            <div className="font-bold text-slate-900">
              SUBJECT: Variance in Fixed Deposit Receipt ({caseItem.fdrNumber}) under APH 2024–27
            </div>

            <p className="leading-relaxed text-slate-800">
              Dual-source reconciliation detected variance against Core Banking record for{' '}
              <strong>{caseItem.fdrNumber}</strong> ({caseItem.bank}): {caseItem.issue}.
            </p>

            {principalField && (
              <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-3.5 font-mono text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span>1. Submitted Deposit Claim:</span>
                  <strong>{principalField.submittedValue}</strong>
                </div>
                <div className="flex justify-between text-rose-900">
                  <span>2. Bank CBS Confirmed Balance:</span>
                  <strong>{principalField.bankValue || 'N/A'}</strong>
                </div>
                <div className="flex justify-between border-t border-rose-200 pt-1.5 font-bold text-rose-950">
                  <span>DIAGNOSED VARIANCE:</span>
                  <span>{caseItem.issue}</span>
                </div>
              </div>
            )}

            <p className="leading-relaxed text-slate-800">{decisionNote}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer size={14} aria-hidden="true" />
                <span>Print Memo</span>
              </button>
              <button
                type="button"
                disabled={pdfDownloading}
                onClick={() => void handleDownloadDeficitPdf()}
                className="btn-secondary text-xs"
              >
                <Download size={14} aria-hidden="true" />
                <span>{pdfDownloading ? 'Generating...' : 'Download Form DEF-1 PDF'}</span>
              </button>
            </div>

            <button
              type="button"
              disabled={memoDispatched}
              onClick={() => void handleDispatchMemo()}
              className="btn-danger text-xs"
            >
              <Send size={14} aria-hidden="true" />
              <span>{memoDispatched ? 'Dispatched to Portal' : 'Dispatch Statutory Notice'}</span>
            </button>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

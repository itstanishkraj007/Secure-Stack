import {
  ArrowRight,
  Building2,
  ChevronRight,
  Clock,
  FileCheck2,
  Layers,
  Lock,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicFooter from '../../components/public/PublicFooter';
import PublicHeader from '../../components/public/PublicHeader';
import { useAccessibility } from '../../context/AccessibilityContext';

export default function HomePage() {
  const [selectedFaq, setSelectedFaq] = useState<number | null>(0);
  const { t } = useAccessibility();

  const faqs = [
    {
      q: 'What is the statutory requirement for Fixed Deposit Receipts (FDRs) under AICTE?',
      a: 'Per Chapter 1 of the AICTE Approval Process Handbook (APH), all approved technical institutions must create and pledge a Fixed Deposit Receipt in joint lien with the Regional Officer (AICTE) as permanent security deposit guaranteeing operational compliance and student welfare.',
    },
    {
      q: 'How does the Secure Stack reconciliation engine prevent deposit discrepancies?',
      a: 'The portal executes deterministic triple-source reconciliation: comparing institution-submitted values against PDF/OCR extracted fields (PyMuPDF + Tesseract) and core banking / Account Aggregator schemas. Principal, lien status, or maturity mismatches automatically route to Regional Scrutiny.',
    },
    {
      q: 'What happens when an instrument approaches its maturity date?',
      a: 'The Automated Lifecycle Watchdog triggers deterministic notices at T-90, T-60, T-30, T-15, and T-0. Any continuity gap across parent-child FDR renewals triggers an automatic hold prior to settlement authorization.',
    },
    {
      q: 'Can an individual officer authorize the release of an FDR deposit alone?',
      a: 'No. Release authorization enforces a strict sequential 5-cell clearance workflow requiring independent certifications from Scrutiny, PGRC, Vigilance, Finance/Grants, and Legal NOC cells enforced by Apache Casbin RBAC before generating a Bank NOC PDF.',
    },
    {
      q: 'How does the portal detect insider alteration of historical records?',
      a: 'Every submission, verification outcome, and gate clearance appends to a SHA-256 hash chain linking previous_hash and canonical event fields. System auditors verify every sequential block from genesis upward.',
    },
  ];

  const rules = [
    {
      code: 'RULE-02 • Table 1.4 APH',
      tag: 'STATUTORY SLAB',
      title: 'Security Deposit Amount Determination',
      body: 'Mandates deposits from ₹15 Lakhs to ₹75 Lakhs by program category (Engineering, Management, Pharmacy, Polytechnic) and 1.25x–1.5x leased-land multipliers under Clause 1.9.',
      tone: 'border-emerald-300 bg-white',
      badge: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    },
    {
      code: 'RULE-03 • Clause 2.22',
      tag: 'JOINT LIEN',
      title: '8 to 10 Year Lock-In & Joint RO Lien Mandate',
      body: 'FDRs must stand in joint names of the institution society and the AICTE Regional Officer, with an irrevocable non-encumbrance clause preventing liquidation without Council NOC.',
      tone: 'border-emerald-300 bg-white',
      badge: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    },
    {
      code: 'RULE-04 • Clause 2.22(h)/(i)',
      tag: 'STATUTORY PENALTY',
      title: 'Missing EoA & Unapproved Closure Deductions',
      body: 'Missing Extension of Approval (EoA) triggers deterministic 10% principal deduction under Clause 2.22(h), while unapproved closure applies 50% forfeiture under Clause 2.22(i).',
      tone: 'border-amber-300 bg-amber-50/40',
      badge: 'border-amber-400 bg-amber-100 text-amber-950',
    },
    {
      code: 'RULE-07 • Multi-Cell Clearance',
      tag: 'RELEASE GATE',
      title: 'Mandatory PGRC & Vigilance Certification',
      body: 'FDR closure requires verified electronic certification across all five sequential bureaus confirming zero unresolved student fee disputes or vigilance inquiries.',
      tone: 'border-slate-300 bg-white',
      badge: 'border-sky-300 bg-sky-50 text-sky-900',
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF9]">
      <PublicHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Statutory Notification Strip */}
        <div className="border-b border-amber-300 bg-amber-50 px-5 py-2.5 text-xs text-amber-950 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
            <span className="rounded border border-amber-400 bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-950">
              AICTE STATUTORY NOTICE
            </span>
            <p className="m-0 max-w-[58ch] text-pretty text-xs font-medium text-amber-950">
              Annual verification of joint FDR liens under Clause 1.4 APH 2024–27 is open. Institutions must
              review pending regional scrutiny notices prior to settlement requests.
            </p>
          </div>
        </div>

        {/* Clean Institutional White Hero */}
        <section className="border-b border-slate-200 bg-white px-5 py-12 sm:px-8 sm:py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                {t(
                  'AICTE Security Deposit & FDR Governance Portal',
                  'एआईसीटीई सुरक्षा जमा और एफडीआर प्रबंधन पोर्टल',
                )}
              </h1>

              <p className="max-w-[54ch] text-pretty text-base leading-relaxed text-slate-700">
                {t(
                  'Deterministic statutory platform managing Fixed Deposit Receipt intake, pyHanko PAdES verification, triple-source core banking reconciliation, maturity watchdogs, and multi-cell clearance gating.',
                  'तकनीकी संस्थानों के लिए एफडीआर पंजीकरण, डिजिटल हस्ताक्षर जांच, बैंक मिलान, और 5-स्तरीय निकासी अनुमोदन प्रणाली।',
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to="/login" className="btn-primary px-5 py-2.5 text-sm">
                  <span>{t('Access SDMS Portal', 'एसडीएमएस पोर्टल खोलें')}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/features" className="btn-secondary px-5 py-2.5 text-sm">
                  <Layers size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>{t('System Architecture & Rules', 'प्रणाली वास्तुकला')}</span>
                </Link>
              </div>

              <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-3 text-xs font-semibold text-slate-700">
                <li className="flex items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>pyHanko PAdES-LTV Verification</span>
                </li>
                <li className="flex items-center gap-2">
                  <FileCheck2 size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>WeasyPrint Statutory NOC PDF/A</span>
                </li>
                <li className="flex items-center gap-2">
                  <Lock size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>SHA-256 Hash-Chained Audit Ledger</span>
                </li>
              </ul>
            </div>

            {/* Role Gateway Panel (Clean Institutional Surface) */}
            <div className="card border-slate-300 bg-[#F8FAF9] p-6 lg:col-span-5">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <UserCheck size={18} className="text-emerald-800" aria-hidden="true" />
                  <span>Official Role Sign-In</span>
                </h2>
                <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-bold text-emerald-900">
                  CASBIN RBAC
                </span>
              </div>

              <p className="mt-3 text-sm text-slate-700 max-w-[46ch]">
                Select your designated statutory desk to inspect live AWS-backed cases:
              </p>

              <div className="mt-4 space-y-2.5">
                <Link
                  to="/login?role=INSTITUTION"
                  className="flex items-center justify-between rounded-xl border border-slate-300 bg-white p-3.5 text-sm hover:border-emerald-700 hover:bg-emerald-50/40"
                >
                  <div className="flex items-center gap-3">
                    <Building2 size={18} className="text-emerald-800 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-slate-900">1. Technical Institution Desk</div>
                      <div className="text-xs text-slate-600">APH Slab Calc, PDF Upload &amp; Portfolio</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-500" aria-hidden="true" />
                </Link>

                <Link
                  to="/login?role=SCRUTINY"
                  className="flex items-center justify-between rounded-xl border border-slate-300 bg-white p-3.5 text-sm hover:border-emerald-700 hover:bg-emerald-50/40"
                >
                  <div className="flex items-center gap-3">
                    <UserCheck size={18} className="text-emerald-800 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-slate-900">2. Regional Scrutiny Officer</div>
                      <div className="text-xs text-slate-600">Triple-Source Diff &amp; Form DEF-1 Memos</div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-500" aria-hidden="true" />
                </Link>

                <Link
                  to="/login?role=EXECUTIVE"
                  className="flex items-center justify-between rounded-xl border border-slate-300 bg-white p-3.5 text-sm hover:border-emerald-700 hover:bg-emerald-50/40"
                >
                  <div className="flex items-center gap-3">
                    <Scale size={18} className="text-emerald-800 shrink-0" aria-hidden="true" />
                    <div>
                      <div className="font-bold text-slate-900">3. Bureau &amp; Clearance Authority</div>
                      <div className="text-xs text-slate-600">
                        5-Gate Clearances, Penalties &amp; Bank NOCs
                      </div>
                    </div>
                  </div>
                  <ChevronRight size={16} className="text-slate-500" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-4 border-t border-slate-200 pt-3 text-center">
                <Link to="/login" className="text-xs font-bold text-emerald-900 hover:underline">
                  View All 5 Role Desks &amp; Audit Console →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* National Baseline Metrics Strip */}
        <section
          aria-label="Portal Coverage Figures"
          className="border-b border-slate-200 bg-white px-5 py-7 sm:px-8"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 md:grid-cols-4">
            <div className="border-r border-slate-200 pr-4">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums sm:text-3xl">
                ₹3,247.2 Cr
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">
                National Deposits Under Joint Lien
              </div>
            </div>
            <div className="border-r border-slate-200 pr-4">
              <div className="font-display text-2xl font-extrabold text-slate-900 tabular-nums sm:text-3xl">
                1,847
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">Approved Technical Institutions</div>
            </div>
            <div className="border-r border-slate-200 pr-4">
              <div className="font-display text-2xl font-extrabold text-emerald-900 tabular-nums sm:text-3xl">
                100%
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">
                Deterministic Rule &amp; PKI Verification
              </div>
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-emerald-900 tabular-nums sm:text-3xl">
                5-Gate
              </div>
              <div className="mt-1 text-xs font-semibold text-slate-600">
                Mandatory Multi-Cell Release Control
              </div>
            </div>
          </div>
        </section>

        {/* Core Statutory Capabilities (Non-slop editorial grid with inline icons, no icon-tile-stack) */}
        <section className="mx-auto w-full max-w-7xl space-y-8 px-5 py-12 sm:px-8">
          <div className="max-w-[68ch] space-y-2">
            <h2 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              End-to-End Governance Across Every Deposit Stage
            </h2>
            <p className="max-w-[56ch] text-pretty text-sm leading-relaxed text-slate-700">
              Engineered in strict adherence to the AICTE Approval Process Handbook, ReBIT Account Aggregator
              schemas, and India&apos;s DPDP Act 2023.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <article className="card p-6 space-y-2.5 border-slate-200">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <FileCheck2 size={18} className="shrink-0 text-emerald-800" aria-hidden="true" />
                <span>1. PDF Forensics &amp; OCR Pre-Flight</span>
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-700 max-w-[50ch]">
                Uploads stream directly to encrypted S3 storage while pyHanko validates PAdES signatures,
                PyMuPDF checks revisions, and Tesseract extracts 9 receipt fields.
              </p>
            </article>

            <article className="card p-6 space-y-2.5 border-slate-200">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <ShieldCheck size={18} className="shrink-0 text-emerald-800" aria-hidden="true" />
                <span>2. Dual-Source Reconciliation Matrix</span>
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-700 max-w-[50ch]">
                Compares submitted principal, holder, IFSC, and lien fields against extracted document values
                and CBS/AA telemetry—auto-routing any variance to scrutiny.
              </p>
            </article>

            <article className="card p-6 space-y-2.5 border-slate-200">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <Clock size={18} className="shrink-0 text-emerald-800" aria-hidden="true" />
                <span>3. T-Countdown Maturity Watchdog</span>
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-700 max-w-[50ch]">
                Tracks T-90, T-60, T-30, T-15, and T-0 escalations plus multi-year renewal lineage with
                zero-gap continuity checks across institutional tenures.
              </p>
            </article>

            <article className="card p-6 space-y-2.5 border-slate-200">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <Scale size={18} className="shrink-0 text-emerald-800" aria-hidden="true" />
                <span>4. 5-Cell Clearance &amp; Penalty Desk</span>
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-700 max-w-[50ch]">
                Locks release behind sequential Scrutiny, PGRC, Vigilance, Finance, and Legal NOC gates,
                applying Clause 2.22(h)/(i) 0%/10%/50% deductions deterministically.
              </p>
            </article>

            <article className="card p-6 space-y-2.5 border-slate-200">
              <h3 className="flex items-center gap-2.5 text-base font-bold text-slate-900">
                <Lock size={18} className="shrink-0 text-emerald-800" aria-hidden="true" />
                <span>5. SHA-256 Hash-Chained Ledger</span>
              </h3>
              <p className="text-pretty text-sm leading-relaxed text-slate-700 max-w-[50ch]">
                Commits every administrative action to a sequential cryptographic block chain so system
                auditors detect any unauthorized historical record edits immediately.
              </p>
            </article>

            <article className="card flex flex-col justify-between border-emerald-300 bg-[#ECFDF5] p-6 space-y-4">
              <div className="space-y-2">
                <h3 className="text-base font-bold text-slate-900">Interactive Live Environment</h3>
                <p className="text-sm leading-relaxed text-slate-800 max-w-[50ch]">
                  Test APH slab rules, upload an FDR PDF for pyHanko/QR checks, resolve SCR-2024-089, and
                  download a generated WeasyPrint Bank NOC PDF.
                </p>
              </div>
              <Link to="/login" className="btn-primary w-full">
                <span>Launch Authenticated Desks</span>
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </article>
          </div>
        </section>

        {/* Statutory Rules Register */}
        <section id="regulations" className="border-y border-slate-200 bg-white px-5 py-12 sm:px-8">
          <div className="mx-auto max-w-7xl space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div className="max-w-[68ch] space-y-1.5">
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  AICTE Regulatory Rules Register &amp; Deposit Norms
                </h2>
                <p className="text-sm text-slate-700">
                  Deterministic compliance clauses encoded in the verification engine under APH 2024–27.
                </p>
              </div>
              <span className="w-fit rounded-full border border-slate-300 bg-slate-50 px-3 py-1 font-mono text-xs font-bold text-slate-800">
                APH 2024–27 REGISTER
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {rules.map((r) => (
                <div key={r.code} className={`rounded-xl border p-5 space-y-2 ${r.tone}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-slate-900">{r.code}</span>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${r.badge}`}>
                      {r.tag}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{r.title}</h3>
                  <p className="max-w-[56ch] text-pretty text-sm leading-relaxed text-slate-700">{r.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Accessible FAQ Accordion */}
        <section id="faq" className="mx-auto w-full max-w-4xl space-y-6 px-5 py-12 sm:px-8">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-bold text-slate-900">Frequently Asked Questions</h2>
            <p className="text-sm text-slate-700">
              Statutory rules, discrepancy handling, and audit verification workflow details.
            </p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = selectedFaq === idx;
              const panelId = `faq-panel-${idx}`;
              return (
                <div key={faq.q} className="card overflow-hidden border-slate-300">
                  <h3 className="m-0">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setSelectedFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 bg-white px-5 py-4 text-left text-sm font-bold text-slate-900 hover:bg-slate-50"
                    >
                      <span>{faq.q}</span>
                      <span
                        className="shrink-0 font-mono text-base font-bold text-emerald-900"
                        aria-hidden="true"
                      >
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                  </h3>
                  {isOpen && (
                    <div
                      id={panelId}
                      className="border-t border-slate-200 bg-[#F8FAF9] px-5 py-4 text-sm leading-relaxed text-slate-700"
                    >
                      <p className="m-0 max-w-[56ch] text-pretty">{faq.a}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

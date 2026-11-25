import { ArrowRight, Database, FileCheck2, Layers, Server } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicFooter from '../../components/public/PublicFooter';
import PublicHeader from '../../components/public/PublicHeader';

export default function FeaturesPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF9]">
      <PublicHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section className="border-b border-slate-200 bg-white px-5 py-12 sm:px-8">
          <div className="mx-auto max-w-7xl space-y-3">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              System Architecture &amp; Deterministic Capabilities
            </h1>
            <p className="max-w-[68ch] text-base leading-relaxed text-slate-700">
              Built for statutory financial audits under AICTE APH 2024–27: combining React + TypeScript + Hey
              API typed contracts, FastAPI + SQLAlchemy 2 + PostgreSQL, pyHanko AdES verification, WeasyPrint
              PDF/A generation, and Amazon S3 encrypted storage.
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl space-y-8 px-5 py-10 sm:px-8">
          <div className="card space-y-5 border-slate-300 p-6">
            <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Logical System Topology</h2>
                <p className="text-sm text-slate-700">
                  Separated presentation, deterministic API core, PDF forensics, and immutable persistence
                  layers.
                </p>
              </div>
              <span className="w-fit rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 font-mono text-xs font-bold text-emerald-900">
                REACT • FASTAPI • PYHANKO • POSTGRESQL • AWS S3
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-300 bg-[#F8FAF9] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Layers size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>1. Vercel Frontend</span>
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">
                  UX4G-themed React + TypeScript SPA with TanStack Table/Query, Radix UI primitives, React
                  Hook Form, Zod, and Hey API generated clients.
                </p>
              </div>

              <div className="rounded-xl border border-slate-300 bg-[#F8FAF9] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Server size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>2. FastAPI + Casbin Core</span>
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">
                  AWS ECS Fargate API enforcing Apache Casbin RBAC, SlowAPI rate limits, APH slab/penalty
                  math, sequential 5-gate locks, and APScheduler watchdogs.
                </p>
              </div>

              <div className="rounded-xl border border-slate-300 bg-[#F8FAF9] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <FileCheck2 size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>3. Forensics &amp; PDF/A Engine</span>
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">
                  pyHanko AdES signature verification, PyMuPDF/pypdf metadata checks, OpenCV QR decoding,
                  Tesseract OCR, and WeasyPrint Format-2 NOC generation.
                </p>
              </div>

              <div className="rounded-xl border border-slate-300 bg-[#F8FAF9] p-4 space-y-2">
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Database size={16} className="text-emerald-800" aria-hidden="true" />
                  <span>4. AWS RDS &amp; Private S3 Vault</span>
                </h3>
                <p className="text-xs leading-relaxed text-slate-700">
                  Amazon RDS PostgreSQL storing structured statutory cases + SHA-256 hash chain; private S3
                  vault issuing 300s presigned PDF download links.
                </p>
              </div>
            </div>
          </div>

          {/* Comparison Table */}
          <div className="card overflow-hidden border-slate-300">
            <div className="border-b border-slate-200 bg-[#F8FAF9] p-5">
              <h2 className="text-base font-bold text-slate-900">
                Manual FDR Process vs. Secure Stack Automation
              </h2>
              <p className="text-sm text-slate-700">
                Concrete operational improvements addressing Smart India Hackathon Problem 26265.
              </p>
            </div>
            <section className="overflow-x-auto" aria-label="Comparison Table">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Governance Area</th>
                    <th scope="col">Legacy Manual Process</th>
                    <th scope="col">Secure Stack Implementation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row" className="font-bold text-slate-900">
                      Slab &amp; Leased-Land Verification
                    </th>
                    <td>Manual spreadsheet checks across campus approvals</td>
                    <td className="font-semibold text-emerald-900">
                      Deterministic APH Table 1.4 + Clause 1.9 + RBI IFSC normalizer
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="font-bold text-slate-900">
                      Receipt Tampering &amp; Mismatches
                    </th>
                    <td>Visual PDF inspection; self-reported figures trusted blindly</td>
                    <td className="font-semibold text-emerald-900">
                      pyHanko ByteRange + Triple-Source Matrix auto-routing to Scrutiny
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="font-bold text-slate-900">
                      Release Settlement Authorization
                    </th>
                    <td>Ad-hoc email/paper sign-offs risking single-officer bypass</td>
                    <td className="font-semibold text-emerald-900">
                      Sequential 5-Cell Gate State Machine + WeasyPrint Format-2 NOC PDF
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="font-bold text-slate-900">
                      Audit Trail Integrity
                    </th>
                    <td>Mutable logs without mathematical proof of sequence</td>
                    <td className="font-semibold text-emerald-900">
                      SHA-256 linked hash blocks verifiable from sequence #1
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </div>

          <div className="flex justify-end">
            <Link to="/login" className="btn-primary">
              <span>Explore Live Portal Desks</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

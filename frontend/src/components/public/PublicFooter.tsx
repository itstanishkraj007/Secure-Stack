import { Link } from 'react-router-dom';
import { AicteEmblem } from '../common/AicteLogo';

export default function PublicFooter() {
  return (
    <footer className="w-full shrink-0 border-t-4 border-[#047857] bg-[#0F172A] text-sm text-slate-200">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-5 py-10 sm:px-8 md:grid-cols-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <AicteEmblem className="h-10 w-auto" />
            <div>
              <div className="font-display text-sm font-bold uppercase text-white">
                Secure <span className="text-emerald-300">Stack</span>
              </div>
              <div className="text-xs font-medium text-emerald-200">AICTE Security Deposit Portal</div>
            </div>
          </div>
          <p className="max-w-[32ch] text-pretty text-xs leading-relaxed text-slate-300">
            Statutory security deposit and Fixed Deposit Receipt governance portal under the AICTE Act 1987,
            Ministry of Education, Government of India.
          </p>
          <div className="font-mono text-xs text-slate-300">
            Smart India Hackathon 2026 | Problem ID 26265
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-emerald-200">
            APH Regulatory Mandates
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <a href="/#regulations" className="hover:text-white hover:underline">
                Approval Process Handbook (APH 2024-27)
              </a>
            </li>
            <li>
              <a href="/#regulations" className="hover:text-white hover:underline">
                Chapter 1 Table 1.4 Deposit Slabs
              </a>
            </li>
            <li>
              <a href="/#regulations" className="hover:text-white hover:underline">
                Clause 2.22 Joint RO Lien Mandate
              </a>
            </li>
            <li>
              <a href="/#regulations" className="hover:text-white hover:underline">
                Clause 2.22(h) 10% Missing EoA Penalty
              </a>
            </li>
            <li>
              <Link to="/accessibility" className="hover:text-white hover:underline">
                GIGW 3.0 &amp; Screen Reader Statement
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-emerald-200">
            Authorized Portal Desks
          </h2>
          <ul className="space-y-2 text-xs text-slate-300">
            <li>
              <Link to="/login?role=INSTITUTION" className="hover:text-white hover:underline">
                Institutional FDR Ingress Desk
              </Link>
            </li>
            <li>
              <Link to="/login?role=SCRUTINY" className="hover:text-white hover:underline">
                Regional Scrutiny Cell (WRO / SRO)
              </Link>
            </li>
            <li>
              <Link to="/login?role=CLEARANCE" className="hover:text-white hover:underline">
                Multi-Cell Clearance Bureau
              </Link>
            </li>
            <li>
              <Link to="/login?role=EXECUTIVE" className="hover:text-white hover:underline">
                Regulation Bureau Command Desk
              </Link>
            </li>
            <li>
              <Link to="/login?role=AUDIT_ADMIN" className="hover:text-white hover:underline">
                SHA-256 Cryptographic Audit Desk
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-bold uppercase tracking-wide text-emerald-200">
            AICTE Headquarters
          </h2>
          <div className="space-y-2.5 text-xs text-slate-300">
            <div>
              <strong className="text-white">Head Office:</strong>
              <br />
              All India Council for Technical Education
              <br />
              Nelson Mandela Marg, Vasant Kunj, New Delhi - 110070
            </div>
            <div>
              <strong className="text-white">Support:</strong> 011-29581000
              <br />
              <strong className="text-white">Email:</strong> fdr-support@aicte-india.org
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800 bg-slate-950 px-5 py-3.5 text-xs text-slate-300 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>Secure Stack AICTE SDMS Portal • Deterministic Verification &amp; Audit Architecture</span>
          <span>WCAG 2.1 Level AA Target • DPDP Act 2023 Compliant Data Handling</span>
        </div>
      </div>
    </footer>
  );
}

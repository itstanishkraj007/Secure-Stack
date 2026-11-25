import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicFooter from '../../components/public/PublicFooter';
import PublicHeader from '../../components/public/PublicHeader';

export default function AccessibilityPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF9]">
      <PublicHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-5 py-10 sm:px-8"
      >
        <div className="flex items-center justify-between gap-4">
          <h1 className="font-display text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Screen Reader &amp; GIGW 3.0 Accessibility Statement
          </h1>
          <Link to="/" className="btn-secondary text-xs">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Portal Home</span>
          </Link>
        </div>

        <div className="card space-y-4 border-slate-300 p-6">
          <p className="max-w-[68ch] text-sm leading-relaxed text-slate-700">
            Secure Stack AICTE SDMS is built to comply with Guidelines for Indian Government Websites (GIGW
            3.0) and Web Content Accessibility Guidelines (WCAG) 2.1 Level AA.
          </p>

          <h2 className="text-lg font-bold text-slate-900">Built-In Assistive Features</h2>
          <ul className="space-y-2.5 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span>
                Keyboard skip-navigation links bypassing repeated headers directly to main landmark content.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span>
                Root text scaling controls (A- / A / A+) supporting 14px, 16px, and 18px base typography.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span>
                Minimum 4.5:1 foreground-background contrast across all primary buttons, badges, and tables.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-800" aria-hidden="true" />
              <span>
                Accessible Radix UI modal dialogs with Escape key dismissal and focus restoration, tested
                against @axe-core/playwright.
              </span>
            </li>
          </ul>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

import { Globe2, LogIn, Menu, PhoneCall, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAccessibility } from '../../context/AccessibilityContext';
import { AicteEmblem, DigitalIndiaBadge, NationalEmblem } from '../common/AicteLogo';

export default function PublicHeader() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { fontScale, setFontScale, language, toggleLanguage, t } = useAccessibility();

  return (
    <header className="z-40 w-full shrink-0 border-b border-slate-200 bg-white">
      <a
        href="#main-content"
        className="visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#047857] px-4 py-2 text-xs font-bold text-white shadow-lg"
      >
        {t('Skip to Main Content', 'मुख्य सामग्री पर जाएँ')}
      </a>

      {/* Indian Tricolor Authority Band */}
      <div className="flex h-[3px] w-full" aria-hidden="true">
        <div className="flex-1 bg-[#FF9933]" />
        <div className="flex-1 bg-white" />
        <div className="flex-1 bg-[#138808]" />
      </div>

      {/* GIGW 3.0 Official Utility & Accessibility Strip */}
      <div className="border-b border-slate-200 bg-[#F8FAF9] px-4 py-1.5 text-xs text-slate-700 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-bold text-slate-900">भारत सरकार</span>
            <span className="text-slate-400" aria-hidden="true">
              |
            </span>
            <span className="text-slate-800">{t('Government of India', 'भारत सरकार')}</span>
            <span className="hidden text-slate-400 md:inline" aria-hidden="true">
              |
            </span>
            <span className="hidden text-slate-700 md:inline">शिक्षा मंत्रालय / Ministry of Education</span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-700">
            <Link
              to="/accessibility"
              className="hidden font-medium text-slate-700 hover:text-emerald-800 sm:inline"
            >
              {t('Screen Reader Access', 'स्क्रीन रीडर एक्सेस')}
            </Link>
            <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
              |
            </span>

            <fieldset className="hidden items-center gap-1 border-0 border-r border-slate-300 p-0 pr-3 sm:flex">
              <legend className="visually-hidden">Text size controls</legend>
              <span className="text-xs font-medium text-slate-700 mr-1">{t('Text:', 'फ़ॉन्ट:')}</span>
              {(['small', 'normal', 'large'] as const).map((scale, idx) => {
                const label = idx === 0 ? 'A-' : idx === 1 ? 'A' : 'A+';
                const active = fontScale === scale;
                return (
                  <button
                    key={scale}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFontScale(scale)}
                    className={`min-h-[26px] min-w-[28px] rounded border px-1.5 font-mono text-xs font-semibold ${
                      active
                        ? 'border-[#065F46] bg-[#047857] text-white'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </fieldset>

            <button
              type="button"
              onClick={toggleLanguage}
              className="inline-flex min-h-[28px] items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800 hover:border-emerald-700 hover:text-emerald-900"
            >
              <Globe2 size={14} className="text-emerald-800" aria-hidden="true" />
              <span>{language === 'en' ? 'English / हिन्दी' : 'हिन्दी / English'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Official AICTE Branding Masthead */}
      <div className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 md:flex-row">
          <Link to="/" className="flex items-center gap-4 hover:opacity-95">
            <NationalEmblem className="h-12 w-auto shrink-0 sm:h-14" />
            <div className="hidden h-10 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <AicteEmblem className="h-12 w-auto shrink-0 sm:h-14" />

            <div className="text-left">
              <div className="text-xs font-semibold text-slate-700 sm:text-sm">
                अखिल भारतीय तकनीकी शिक्षा परिषद • Secure Stack
              </div>
              <div className="font-display text-base font-extrabold uppercase tracking-tight text-slate-900 sm:text-lg">
                {t('All India Council for Technical Education', 'अखिल भारतीय तकनीकी शिक्षा परिषद (AICTE)')}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-600">
                {t(
                  'Statutory Body, Govt. of India • Ministry of Education • APH 2024–27',
                  'भारत सरकार का वैधानिक निकाय • शिक्षा मंत्रालय • APH 2024–27',
                )}
              </div>
            </div>
          </Link>

          <div className="hidden items-center gap-4 lg:flex">
            <DigitalIndiaBadge />
            <div className="h-8 w-px bg-slate-200" aria-hidden="true" />
            <div className="flex flex-col text-right text-xs">
              <span className="flex items-center justify-end gap-1.5 font-bold text-slate-900">
                <PhoneCall size={13} className="text-emerald-800" aria-hidden="true" />
                SDMS Helpline: 011-29581000
              </span>
              <span className="font-mono text-xs text-slate-700">fdr-support@aicte-india.org</span>
              <span className="text-xs text-slate-600">Nelson Mandela Marg, New Delhi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Primary Public Navigation */}
      <div className="bg-white px-4 sm:px-8">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4">
          <nav aria-label="Primary" className="hidden items-center gap-2 text-xs font-semibold md:flex">
            <Link
              to="/"
              className={`rounded-lg px-3.5 py-2 ${
                location.pathname === '/'
                  ? 'border border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t('Portal Home', 'मुख्य पृष्ठ')}
            </Link>
            <Link
              to="/features"
              className={`rounded-lg px-3.5 py-2 ${
                location.pathname === '/features'
                  ? 'border border-emerald-300 bg-emerald-50 font-bold text-emerald-900'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {t('Architecture & Verification', 'प्रणाली वास्तुकला')}
            </Link>
            <a
              href="/#regulations"
              className="rounded-lg px-3.5 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              {t('APH Deposit Norms', 'जमा नियम (APH)')}
            </a>
            <a
              href="/#faq"
              className="rounded-lg px-3.5 py-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
            >
              {t('FAQs', 'सामान्य प्रश्न')}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Link to="/login" className="btn-primary">
              <LogIn size={15} aria-hidden="true" />
              <span>{t('Official SDMS Sign In', 'पोर्टल लॉगिन')}</span>
            </Link>

            <button
              type="button"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-800 md:hidden"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav aria-label="Mobile Navigation" className="border-t border-slate-200 py-3 md:hidden">
            <div className="flex flex-col gap-1.5 text-sm font-semibold">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-slate-800 hover:bg-slate-100"
              >
                {t('Portal Home', 'मुख्य पृष्ठ')}
              </Link>
              <Link
                to="/features"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-slate-800 hover:bg-slate-100"
              >
                {t('Architecture & Verification', 'प्रणाली वास्तुकला')}
              </Link>
              <Link
                to="/accessibility"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-slate-800 hover:bg-slate-100"
              >
                {t('Screen Reader Access', 'स्क्रीन रीडर एक्सेस')}
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-emerald-900 bg-emerald-50"
              >
                {t('Official SDMS Sign In', 'पोर्टल लॉगिन')}
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}

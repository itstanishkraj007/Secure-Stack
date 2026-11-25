import { ArrowLeft, SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import PublicFooter from '../../components/public/PublicFooter';
import PublicHeader from '../../components/public/PublicHeader';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAF9]">
      <PublicHeader />

      <main id="main-content" tabIndex={-1} className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="card max-w-lg w-full space-y-5 border-slate-300 p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-amber-300 bg-amber-50 text-amber-900">
            <SearchX size={24} aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900">
            404 — Requested Portal Route Not Found
          </h1>
          <p className="mx-auto max-w-[48ch] text-sm leading-relaxed text-slate-700">
            The AICTE Security Deposit workspace path you requested does not exist or has moved. Choose one of
            the verified destinations below.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <Link to="/" className="btn-secondary">
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Portal Home</span>
            </Link>
            <Link to="/login" className="btn-primary">
              <span>Sign In to Desks</span>
            </Link>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

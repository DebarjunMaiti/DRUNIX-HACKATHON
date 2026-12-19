import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { label: 'About', hash: 'about' },
  { label: 'Themes', hash: 'themes' },
  { label: 'Schedule', hash: 'schedule' },
  { label: 'Prizes', hash: 'prizes' },
  { label: 'FAQ', hash: 'faq' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionClick = (hash: string) => {
    setMenuOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#05070D]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Clean single-line wordmark */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6] rounded"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M4 5.5L12 2L20 5.5V14.5L12 22L4 14.5V5.5Z"
              stroke="url(#drunix_mark_grad)"
              strokeWidth="1.75"
              fill="rgba(37,99,235,0.14)"
            />
            <path
              d="M9 9.5L12 8L15 9.5V13L12 16L9 13V9.5Z"
              fill="url(#drunix_mark_grad)"
            />
            <defs>
              <linearGradient id="drunix_mark_grad" x1="4" y1="2" x2="20" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#60A5FA" />
                <stop offset="1" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <span>DRUNIX</span>
        </Link>

        {/* Zone 2: 5 concise single-line text links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
          {NAV_LINKS.map((link) => (
            <button
              key={link.hash}
              type="button"
              onClick={() => handleSectionClick(link.hash)}
              className="relative py-1 text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 after:absolute after:bottom-0 after:left-0 after:h-[1px] after:w-0 after:bg-[#3B82F6] after:transition-all hover:after:w-full"
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/register"
            onClick={() => setMenuOpen(false)}
            className="hidden sm:inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold text-white cta-glow whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#60A5FA]"
          >
            Register Now
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-200 hover:text-white hover:border-white/25 transition-colors"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080C17] px-5 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="block py-2.5 text-sm font-medium text-slate-200 hover:text-white"
          >
            Home
          </Link>
          {NAV_LINKS.map((link) => (
            <button
              key={link.hash}
              type="button"
              onClick={() => handleSectionClick(link.hash)}
              className="block w-full text-left py-2.5 text-sm font-medium text-slate-200 hover:text-white"
            >
              {link.label}
            </button>
          ))}
          <Link
            to="/register"
            onClick={() => setMenuOpen(false)}
            className="mt-2 inline-flex w-full items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold text-white cta-glow"
          >
            Register Now
          </Link>
          <div className="pt-2 border-t border-white/10 flex items-center gap-6 text-xs text-slate-400">
            <Link to="/admin" onClick={() => setMenuOpen(false)} className="hover:text-white">
              Admin Portal
            </Link>
            <Link to="/privacy" onClick={() => setMenuOpen(false)} className="hover:text-white">
              Privacy
            </Link>
            <Link to="/terms" onClick={() => setMenuOpen(false)} className="hover:text-white">
              Terms
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

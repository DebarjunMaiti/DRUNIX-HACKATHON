import { Link } from 'react-router-dom';
import { Github, Globe, Linkedin, Mail, Phone } from 'lucide-react';
import { useAppContext } from '../context/AppContext';

export function Footer() {
  const { config } = useAppContext();

  return (
    <footer className="border-t border-white/10 bg-[#05070D]">
      <div className="mx-auto max-w-7xl px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <div className="font-display text-2xl font-bold tracking-tight text-white">
              {config.eventName}
            </div>
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              {config.tagline} Bringing together students, engineers, designers, and researchers for 36 hours of focused software and hardware innovation.
            </p>
            <div className="flex items-center gap-4 pt-1 text-slate-400">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DRUNIX on GitHub"
                className="hover:text-white transition-colors"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href="https://linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="DRUNIX on LinkedIn"
                className="hover:text-white transition-colors"
              >
                <Linkedin className="h-4 w-4" />
              </a>
              <a
                href={`mailto:${config.supportEmail}`}
                aria-label="Email DRUNIX team"
                className="hover:text-white transition-colors"
              >
                <Globe className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Event Links</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/register" className="hover:text-white transition-colors">
                  Team Registration
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition-colors">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white">Contact &amp; Support</h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#60A5FA] shrink-0" />
                <a href={`mailto:${config.supportEmail}`} className="hover:text-white transition-colors truncate">
                  {config.supportEmail}
                </a>
              </li>
              <li className="flex items-center gap-2 tabular-nums">
                <Phone className="h-4 w-4 text-[#60A5FA] shrink-0" />
                <span>{config.supportPhone}</span>
              </li>
              <li className="text-xs leading-relaxed text-slate-500 pt-1">
                {config.venue}
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 DRUNIX Hackathon Organizing Committee. All rights reserved.</p>
          <p>{config.mode}</p>
        </div>
      </div>
    </footer>
  );
}

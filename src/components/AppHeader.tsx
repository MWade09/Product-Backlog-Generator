'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from './ThemeProvider';

const NAV = [
  { href: '/', label: 'Generator' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/pipeline', label: 'Pipeline' },
];

export default function AppHeader() {
  const pathname = usePathname();
  const { theme, toggle } = useTheme();

  return (
    <header style={{ borderBottom: '2.5px solid var(--ink)', background: 'var(--paper)' }}>
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
        {/* Wordmark */}
        <div className="flex items-baseline gap-3">
          <Link href="/" style={{ textDecoration: 'none' }}>
            <span
              className="font-black"
              style={{ fontSize: '1.35rem', letterSpacing: '-0.05em', color: 'var(--ink)' }}
            >
              FEEDBACK<span style={{ color: 'var(--red)' }}>FORGE</span>
            </span>
          </Link>
          <span
            className="font-mono text-xs uppercase tracking-widest hidden sm:block"
            style={{ color: 'var(--muted)', borderLeft: '1.5px solid var(--rule)', paddingLeft: '12px' }}
          >
            AI Backlog Generator
          </span>
        </div>

        {/* Nav + controls */}
        <div className="flex items-center gap-2">
          {NAV.map(({ href, label }) => {
            const active = pathname === href;
            return (
              <Link key={href} href={href} style={{ textDecoration: 'none' }}>
                <span
                  className="font-mono text-xs uppercase tracking-wider px-3 py-1.5 inline-block"
                  style={{
                    border: '1.5px solid var(--ink)',
                    background: active ? 'var(--ink)' : 'transparent',
                    color: active ? 'var(--paper)' : 'var(--ink)',
                  }}
                >
                  {label}
                </span>
              </Link>
            );
          })}

          {/* Dark mode toggle */}
          <button
            onClick={toggle}
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="font-mono text-xs px-3 py-1.5"
            style={{ border: '1.5px solid var(--ink)', color: 'var(--ink)', background: 'transparent', cursor: 'pointer' }}
          >
            {theme === 'light' ? '◑ Dark' : '◐ Light'}
          </button>

          {/* GitHub */}
          <a
            href="https://github.com/MWade09/Product-Backlog-Generator"
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs uppercase tracking-wider px-3 py-1.5 hidden sm:inline-block"
            style={{ border: '1.5px solid var(--ink)', color: 'var(--ink)', textDecoration: 'none' }}
            onMouseEnter={(e) => { const el = e.currentTarget; el.style.background = 'var(--ink)'; el.style.color = 'var(--paper)'; }}
            onMouseLeave={(e) => { const el = e.currentTarget; el.style.background = 'transparent'; el.style.color = 'var(--ink)'; }}
          >
            GitHub
          </a>
        </div>
      </div>
    </header>
  );
}

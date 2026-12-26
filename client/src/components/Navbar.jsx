import { Link } from 'react-router-dom';
import AccountMenu from './AccountMenu.jsx';

export default function Navbar() {
  return (
    <nav className="app-navbar sticky top-0 z-20 border-b border-rule bg-paper" aria-label="Primary navigation">
      <div className="mx-auto flex min-h-[60px] max-w-[1440px] items-center justify-between px-4 sm:min-h-16 sm:px-8 lg:min-h-[72px] lg:px-12">
        <Link className="inline-flex min-h-11 items-center font-display text-[22px] font-semibold tracking-[-0.04em] text-ink" to="/">
          <span className="mr-2.5 h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          Oratrum
        </Link>
        <div className="flex items-center gap-2">
          <div className="mobile-streak-root" id="mobile-streak-root" />
          <AccountMenu />
        </div>
      </div>
    </nav>
  );
}

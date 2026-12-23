import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Button from './Button.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
  }

  const linkClass = ({ isActive }) =>
    `inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold transition-colors ${
      isActive ? 'bg-accent-soft text-accent-hover' : 'text-text-muted hover:bg-surface-raised hover:text-text'
    }`;

  return (
    <nav className="sticky top-0 z-20 border-b border-border bg-bg/95 backdrop-blur" aria-label="Primary navigation">
      <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link className="inline-flex min-h-11 items-center text-base font-bold text-text" to="/">
          <span className="mr-2 h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />
          Podium
        </Link>
        <div className="flex items-center gap-1">
          <NavLink className={linkClass} to="/prep">Prep</NavLink>
          <NavLink className={linkClass} to="/practice">Practice</NavLink>
        </div>
        <div className="hidden items-center gap-2 sm:flex">
          {user?.handle && <span className="text-sm text-text-muted">@{user.handle}</span>}
          <Button variant="ghost" onClick={handleLogout}>Logout</Button>
        </div>
        <Button className="px-2 sm:hidden" variant="ghost" onClick={handleLogout} aria-label="Log out">
          Exit
        </Button>
      </div>
    </nav>
  );
}

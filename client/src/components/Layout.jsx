import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getTheme } from '../theme';

const nav = [
  { to: '/', label: 'Dashboard' },
  { to: '/track', label: 'Track Shipment' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/reports', label: 'Reports', roles: ['regulatory_admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const theme = getTheme(user?.role);
  const links = nav.filter((item) => !item.roles || item.roles?.includes(user?.role));

  const cssVars = {
    '--bg': theme.bg,
    '--bg-card': theme.bgCard,
    '--border': theme.border,
    '--text': theme.text,
    '--text-muted': theme.textMuted,
    '--accent': theme.accent,
    '--accent-hover': theme.accentHover,
    '--accent-text': theme.accentText,
    '--accent-light': theme.accentLight,
    '--accent-ring': theme.accentRing,
    '--input-bg': theme.inputBg,
  };

  return (
    <div className="app-shell theme-root" style={{ ...cssVars, backgroundColor: theme.bg }}>
      <header className="app-header" style={{ backgroundColor: theme.bgCard, borderColor: theme.border }}>
        <div className="app-header-inner">
          <NavLink to="/" className="theme-text" style={{ fontWeight: 600, fontSize: '1.125rem', letterSpacing: '-0.025em', textDecoration: 'none' }}>
            SupplyChain
          </NavLink>
          <nav className="nav-links">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}
                style={({ isActive }) => (isActive ? { backgroundColor: theme.accent, color: theme.accentText } : {})}
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex flex-items-center gap-3">
            <span className="header-role">{user?.role?.replace('_', ' ')}</span>
            <button type="button" onClick={() => { logout(); navigate('/login'); }} className="btn-signout">
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}

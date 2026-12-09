import { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Video,
  Sun,
  Moon,
  LayoutDashboard,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';

export default function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const isLanding = pathname === '/';

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setDropdownOpen(false);
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 dark:border-white/10 bg-[#FAF9F6]/85 dark:bg-[#060911]/85 backdrop-blur-xl text-slate-900 dark:text-slate-100 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-sky-600 flex items-center justify-center shadow-lg shadow-emerald-600/20 group-hover:scale-105 transition-transform">
            <Video className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold font-display tracking-tight text-slate-900 dark:text-white">
            NexMeet
          </span>
        </Link>

        {isLanding && (
          <nav
            aria-label="Landing sections"
            className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-full border border-stone-200 dark:border-white/10 bg-white/80 dark:bg-white/[0.04] shadow-sm"
          >
            {[
              { label: 'Story', href: '#story' },
              { label: 'Surfaces', href: '#reel' },
              { label: 'Workflow', href: '#workflow' },
              { label: 'Architecture', href: '#architecture' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-all"
              >
                {item.label}
              </a>
            ))}
          </nav>
        )}

        {/* Desktop controls */}
        <div className="hidden md:flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2.5 rounded-full border border-stone-200/80 dark:border-white/10 bg-white/80 dark:bg-white/[0.05] text-slate-700 dark:text-emerald-400 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <Link
                to="/dashboard"
                className="px-3.5 py-2 rounded-full text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10 transition-colors flex items-center gap-2"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Dashboard
              </Link>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen((o) => !o)}
                  className="flex items-center gap-2.5 pl-1.5 pr-3 py-1.5 rounded-full border border-stone-200 dark:border-white/15 bg-white dark:bg-white/[0.05] hover:border-emerald-500/50 transition-all"
                >
                  <Avatar src={user?.profilePicture} name={user?.username} size="sm" />
                  <span className="text-sm font-semibold max-w-[120px] truncate">
                    {user?.username}
                  </span>
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl glass-panel shadow-2xl p-1.5 animate-fade-in">
                    <div className="px-3 py-2 border-b border-stone-200/80 dark:border-white/10 mb-1">
                      <p className="text-sm font-semibold truncate">{user?.username}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {user?.email}
                      </p>
                    </div>
                    <Link
                      to="/dashboard"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
                    >
                      <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Dashboard
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
                    >
                      <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      Profile & Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-4 py-2 rounded-full text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white hover:bg-stone-100 dark:hover:bg-white/10 transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 rounded-full text-sm font-semibold text-white dark:text-slate-950 bg-slate-900 dark:bg-emerald-400 hover:bg-slate-800 dark:hover:bg-emerald-300 shadow-sm transition-all"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full border border-stone-200 dark:border-white/10 text-slate-700 dark:text-emerald-400 hover:bg-stone-100 dark:hover:bg-white/10"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10"
            aria-label="Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 dark:border-white/10 bg-[#FAF9F6] dark:bg-[#060911] px-4 py-3 space-y-2 animate-fade-in">
          {isLanding && (
            <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-stone-200 dark:border-white/10">
              {[
                { label: 'Story', href: '#story' },
                { label: 'Surfaces', href: '#reel' },
                { label: 'Workflow', href: '#workflow' },
                { label: 'Architecture', href: '#architecture' },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-stone-100 dark:hover:bg-white/10"
                >
                  {item.label}
                </a>
              ))}
            </div>
          )}
          {isAuthenticated ? (
            <>
              <div className="flex items-center gap-3 px-2 py-2">
                <Avatar src={user?.profilePicture} name={user?.username} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{user?.username}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
              </div>
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-100 dark:hover:bg-white/10"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Dashboard
              </Link>
              <Link
                to="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-100 dark:hover:bg-white/10"
              >
                <Settings className="w-4 h-4" />
                Profile & Settings
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-secondary w-full"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileMenuOpen(false)}
                className="btn-primary w-full"
              >
                Get Started Free
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

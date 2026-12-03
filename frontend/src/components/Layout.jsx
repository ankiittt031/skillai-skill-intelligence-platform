import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  BrainCircuit,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }) {
  const { user, personas, switchPersona, staticDemo, darkMode, setDarkMode } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const isAdminOrTrainer = user?.role === 'Administrator' || user?.role === 'Trainer';

  const navItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/profile', label: 'Profile', icon: UserCircle2 },
    { to: '/competencies', label: 'Competencies', icon: Award },
    { to: '/assessment', label: 'Assessment', icon: ClipboardCheck },
    { to: '/skill-gaps', label: 'Skill Gaps', icon: BrainCircuit },
    { to: '/recommendations', label: 'Courses', icon: BookOpen },
    { to: '/pathways', label: 'Pathways', icon: Compass },
    { to: '/assistant', label: 'AI Assistant', icon: Bot },
    ...(isAdminOrTrainer
      ? [{ to: '/admin', label: 'Workforce Analytics', icon: BarChart3 }]
      : []),
  ];

  const currentNav = navItems.find((item) => location.pathname.startsWith(item.to));

  const handleRoleSwitch = async (e) => {
    const nextUser = await switchPersona(e.target.value);
    if (nextUser.role === 'Learner' && location.pathname.startsWith('/admin')) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Subtle 3px Sovereign Accent Top Strip */}
      <div className="h-1 w-full india-accent-strip" />

      {/* Top Brand + Navigation Shell (Zero Left Sidebar) */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1.5 rounded-md border border-stone-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-zinc-900 dark:bg-teal-700 text-white flex items-center justify-center">
                <ShieldCheck className="h-5 w-5 text-teal-400 dark:text-white" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight text-zinc-900 dark:text-white">
                    SkillAI
                  </span>
                  <span className="text-[10px] font-mono font-semibold uppercase px-1.5 py-0.5 rounded bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-zinc-700">
                    MoSPI • NSSTA
                  </span>
                </div>
                <p className="hidden sm:block text-[11px] text-stone-500 dark:text-zinc-400">
                  Official Statistical System • {currentNav?.label || 'Workspace'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono bg-stone-100 dark:bg-zinc-800 text-stone-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700">
              <span className={`h-1.5 w-1.5 rounded-full ${staticDemo ? 'bg-amber-500' : 'bg-emerald-500'}`} />
              {staticDemo ? 'Static Demo Engine' : 'FastAPI Connected'}
            </span>

            {/* Instant Persona / Role Switcher (No Login Required) */}
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-100/90 dark:bg-zinc-800 border border-stone-200 dark:border-zinc-700">
              <Users className="h-3.5 w-3.5 text-teal-700 dark:text-teal-400 shrink-0" />
              <select
                aria-label="Switch Active Officer Role"
                value={user?.email || personas[0].email}
                onChange={handleRoleSwitch}
                className="bg-transparent text-xs font-semibold text-zinc-900 dark:text-white outline-none cursor-pointer"
              >
                {personas.map((p) => (
                  <option key={p.email} value={p.email} className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white">
                    {p.full_name} ({p.role})
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'Light Theme' : 'Dark Theme'}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-zinc-700 transition-colors"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Row 2: Desktop Horizontal Tab Bar */}
        <div className="hidden lg:block border-t border-stone-200/80 dark:border-zinc-800 bg-stone-50/70 dark:bg-zinc-900/60">
          <nav className="max-w-[1380px] mx-auto px-6 flex items-center gap-1 overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold border-b-2 whitespace-nowrap transition-colors ${
                      isActive
                        ? 'border-teal-700 text-teal-800 dark:border-teal-400 dark:text-teal-300 bg-white dark:bg-zinc-900'
                        : 'border-transparent text-stone-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:border-stone-300'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 grid grid-cols-2 gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ${
                      isActive
                        ? 'bg-teal-700 text-white'
                        : 'bg-stone-100 dark:bg-zinc-800 text-stone-700 dark:text-zinc-300'
                    }`
                  }
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6">
        {children}
      </main>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, KeyRound, Lock, Mail, ShieldCheck, User, UserPlus } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Learner',
    name: 'Piyush Yadav (Statistical Officer, NSSO)',
    email: 'learner@mospi.gov.in',
    password: 'Learner@123',
  },
  {
    role: 'Trainer',
    name: 'Ankit Singh (Faculty, NSSTA)',
    email: 'trainer@nssta.gov.in',
    password: 'Trainer@123',
  },
  {
    role: 'Administrator',
    name: 'Sudarshan Sharma (Director, DIID)',
    email: 'admin@mospi.gov.in',
    password: 'Admin@123',
  },
];

export default function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login'); // login | register | forgot
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('Learner');

  // Forgot / Reset form
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [generatedTokenHint, setGeneratedTokenHint] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(user.role === 'Administrator' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({
        full_name: regName,
        email: regEmail,
        password: regPassword,
        role: regRole,
      });
      navigate(user.role === 'Administrator' ? '/admin' : '/profile');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await api.forgotPassword({ email: forgotEmail });
      setInfo(res.message);
      if (res.demo_reset_token) {
        setGeneratedTokenHint(res.demo_reset_token);
        setResetToken(res.demo_reset_token);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setSubmitting(true);
    try {
      const res = await api.resetPassword({
        email: forgotEmail,
        reset_token: resetToken,
        new_password: newPassword,
      });
      setInfo(res.message);
      setTab('login');
      setEmail(forgotEmail);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setTab('login');
    setEmail(acc.email);
    setPassword(acc.password);
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-zinc-900 rounded-2xl shadow-[0_16px_50px_-12px_rgba(24,24,27,0.16)] overflow-hidden border border-stone-200 dark:border-zinc-800">
        {/* Left Editorial Charcoal Panel */}
        <div className="lg:col-span-5 bg-zinc-900 text-white p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1.5 india-accent-strip" />
          <div>
            <div className="flex items-center gap-3 mb-6 mt-1">
              <div className="h-10 w-10 rounded-lg bg-teal-700 flex items-center justify-center">
                <ShieldCheck className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">SkillAI</h1>
                <p className="text-xs text-stone-300">India&apos;s Official Statistical System</p>
              </div>
            </div>

            <h2 className="text-2xl font-bold leading-snug mb-3">
              Workforce Skill Intelligence &amp; Training Advisory
            </h2>
            <p className="text-sm text-stone-300 leading-relaxed mb-6">
              Evaluate competencies across Statistical, Technical, Digital Governance, and Managerial pillars; quantify role skill gaps; and map iGOT Karmayogi &amp; NSSTA TPAC pathways.
            </p>

            <div className="rounded-xl bg-zinc-800/90 border border-zinc-700 p-4">
              <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-400 mb-3">
                Demo Accounts (Sample Data)
              </div>
              <div className="space-y-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className="w-full text-left p-2.5 rounded-lg bg-zinc-900/70 hover:bg-zinc-700/70 border border-zinc-700/80 transition-colors flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">{acc.role}</div>
                      <div className="text-[11px] text-stone-300 truncate">{acc.name}</div>
                      <div className="text-[11px] text-teal-400 font-mono">{acc.email}</div>
                    </div>
                    <span className="text-[11px] px-2.5 py-1 rounded bg-teal-700 text-white font-medium shrink-0">
                      Use
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800 text-[11px] text-stone-400 font-mono">
            AI Skill Intelligence Module • Ankit&apos;s Module
          </div>
        </div>

        {/* Right Auth Forms Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex gap-2 border-b border-slate-200 dark:border-slate-800 mb-6 pb-2">
            <button
              type="button"
              onClick={() => { setTab('login'); setError(''); setInfo(''); }}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === 'login'
                  ? 'bg-navy-50 text-navy-800 dark:bg-navy-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setTab('register'); setError(''); setInfo(''); }}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === 'register'
                  ? 'bg-navy-50 text-navy-800 dark:bg-navy-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Register Officer
            </button>
            <button
              type="button"
              onClick={() => { setTab('forgot'); setError(''); setInfo(''); }}
              className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === 'forgot'
                  ? 'bg-navy-50 text-navy-800 dark:bg-navy-800 dark:text-white'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
              }`}
            >
              Forgot Password
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}
          {info && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              {info}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h3 className="text-xl font-semibold text-navy-900 dark:text-white">
                  Sign in to SkillAI
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Enter your official email or select a demo account on the left.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Official Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="officer@mospi.gov.in"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-navy-800 hover:bg-navy-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                {submitting ? 'Authenticating...' : 'Sign In'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h3 className="text-xl font-semibold text-navy-900 dark:text-white">
                  Create Officer Account
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Register with role-based access to create your skill profile.
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="e.g., Sneha Kulkarni"
                    className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="name@mospi.gov.in"
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Role
                  </label>
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                  >
                    <option value="Learner">Learner</option>
                    <option value="Trainer">Trainer</option>
                    <option value="Administrator">Administrator</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="w-full px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-navy-800 hover:bg-navy-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xl font-semibold text-navy-900 dark:text-white">
                  Password Recovery
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                  Generate a time-limited password reset token and set a new password.
                </p>
              </div>
              <form onSubmit={handleRequestReset} className="space-y-3">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Registered Email
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="learner@mospi.gov.in"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none"
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium"
                  >
                    Generate Token
                  </button>
                </div>
              </form>

              {generatedTokenHint && (
                <div className="p-2.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-xs font-mono">
                  Local Demo Reset Token: {generatedTokenHint}
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    required
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste reset token"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                    New Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 rounded-lg bg-navy-800 hover:bg-navy-700 text-white font-medium text-sm flex items-center justify-center gap-2"
                >
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

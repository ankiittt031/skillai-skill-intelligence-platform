import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, ProviderBadge } from '../components/Badges';

export default function LearnerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .getLearnerDashboard(user.id)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Loading your Skill Intelligence dashboard...</div>;
  }
  if (error) {
    return <div className="p-4 rounded-lg bg-rose-50 text-rose-700 border border-rose-200">{error}</div>;
  }

  const radarData = (data?.competency_distribution || []).map((d) => ({
    domain: d.domain.replace(' Competencies', '').replace(' and Managerial', ''),
    Current: d.current_avg,
    Required: d.required_avg,
  }));

  const pathSummary = data?.learning_path?.summary || {
    total_courses: 0,
    completed: 0,
    in_progress: 0,
    pending: 0,
    progress_percent: 0,
  };

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="rounded-xl bg-zinc-900 text-white p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border border-zinc-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 india-accent-strip" />
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-amber-300 bg-zinc-800 px-2.5 py-1 rounded mb-2 border border-zinc-700">
            <Sparkles className="h-3.5 w-3.5" />
            SKILL INTELLIGENCE BRIEFING
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            Welcome back, {data?.user?.full_name || user?.full_name}
          </h2>
          <p className="text-sm text-stone-300 mt-1">
            {data?.user?.designation || 'Statistical Officer'} • {data?.user?.department_name || 'Official Statistical System'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/assessment"
            className="px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-600 text-white text-sm font-medium inline-flex items-center gap-1.5 transition-colors"
          >
            <ClipboardCheck className="h-4 w-4" />
            Run Assessment
          </Link>
          <Link
            to="/skill-gaps"
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white text-sm font-medium inline-flex items-center gap-1.5 border border-zinc-700 transition-colors"
          >
            View Full Gap Report
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="gov-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Overall Competency
            </span>
            <TrendingUp className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-navy-900 dark:text-white">
              {data?.overall_competency_score ?? 0}%
            </span>
            <span className="text-xs text-slate-500">role readiness</span>
          </div>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-sky-600 rounded-full transition-all"
              style={{ width: `${Math.min(100, data?.overall_competency_score ?? 0)}%` }}
            />
          </div>
        </div>

        <div className="gov-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Skills Assessed
            </span>
            <Award className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-navy-900 dark:text-white">
              {data?.skills_assessed_count ?? 0}
            </span>
            <span className="text-xs text-slate-500">of {data?.total_framework_skills || 34} framework skills</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Verified: {data?.verification_breakdown?.assessment_verified || 0} • AI-Inferred:{' '}
            {data?.verification_breakdown?.ai_inferred || 0}
          </div>
        </div>

        <div className="gov-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Needs Improvement
            </span>
            <BookOpen className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-navy-900 dark:text-white">
              {data?.skills_requiring_improvement ?? 0}
            </span>
            <span className="text-xs text-slate-500">role competencies</span>
          </div>
          <div className="mt-2 text-xs text-emerald-600 font-medium">
            {data?.achieved_count ?? 0} competencies already achieved
          </div>
        </div>

        <div className="gov-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Critical Skill Gaps
            </span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-rose-600">
              {data?.critical_gaps_count ?? 0}
            </span>
            <span className="text-xs text-slate-500">high-priority deficits</span>
          </div>
          <div className="mt-2 text-xs text-slate-500">
            Pathway Progress: {pathSummary.progress_percent}% ({pathSummary.completed}/{pathSummary.total_courses} modules)
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="gov-card p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-1">
            Competency Distribution vs Role Requirement
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Average current level (0–5) compared against {data?.user?.job_role_title} benchmark
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={{ fontSize: 10 }} />
                <Radar name="Required" dataKey="Required" stroke="#3f3f46" fill="#52525b" fillOpacity={0.14} />
                <Radar name="Current" dataKey="Current" stroke="#0f766e" fill="#0f766e" fillOpacity={0.38} />
                <Legend />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-1">
            Domain Attainment Breakdown (%)
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Percentage readiness across the four official statistical competency pillars
          </p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(data?.competency_distribution || []).map((d) => ({
                  name: d.domain.split(' ')[0],
                  Attainment: d.attainment_percent,
                }))}
                margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="Attainment" fill="#0f766e" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical Gaps & Learning Pathway Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="gov-card p-5 lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
              Priority Critical Skill Gaps
            </h3>
            <Link to="/skill-gaps" className="text-xs font-medium text-sky-600 hover:underline">
              Full Analysis →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.critical_skill_gaps || []).length === 0 ? (
              <div className="text-sm text-emerald-600 flex items-center gap-2 py-4">
                <CheckCircle2 className="h-4 w-4" /> No critical skill gaps detected for your role.
              </div>
            ) : (
              data.critical_skill_gaps.map((g) => (
                <div
                  key={g.competency_id}
                  className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-medium text-navy-900 dark:text-white">
                      {g.competency_name}
                    </div>
                    <div className="text-xs text-slate-500">
                      Current: {g.current_level}/5 ({g.current_label}) • Required: {g.required_level}/5
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-rose-600">Gap: -{g.gap}</span>
                    <PriorityBadge priority={g.priority} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
              Personalized Learning Pathway Progress
            </h3>
            <Link to="/pathways" className="text-xs font-medium text-sky-600 hover:underline">
              Open Roadmap →
            </Link>
          </div>
          <div className="p-3.5 rounded-lg bg-navy-50/70 dark:bg-slate-800/60 border border-navy-100 dark:border-slate-700 mb-4">
            <div className="flex items-center justify-between text-xs font-medium mb-1.5">
              <span>Overall Pathway Completion</span>
              <span className="text-navy-800 dark:text-sky-300">{pathSummary.progress_percent}%</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full"
                style={{ width: `${pathSummary.progress_percent}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-slate-500 mt-1.5">
              <span>Completed: {pathSummary.completed}</span>
              <span>In Progress: {pathSummary.in_progress}</span>
              <span>Pending: {pathSummary.pending}</span>
            </div>
          </div>

          <div className="space-y-2.5">
            {(data?.learning_path?.pathways || []).slice(0, 3).map((pw) => (
              <div key={pw.id} className="p-3 rounded-lg border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4 w-4 text-sky-600" />
                    <span className="text-sm font-medium">{pw.title}</span>
                  </div>
                  <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
                    {pw.pathway_progress_percent}%
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Level {pw.current_level} → Target {pw.target_level} • {(pw.steps || []).length} sequenced modules
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommended Courses & Recent Assessments */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="gov-card p-5 lg:col-span-7">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
                Top Recommended Courses (Sample Catalogue)
              </h3>
              <p className="text-xs text-slate-500">
                Ranked using gap severity, semantic profile match, and difficulty alignment
              </p>
            </div>
            <Link to="/recommendations" className="text-xs font-medium text-sky-600 hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.recommended_courses || []).slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-lg border border-slate-200/80 dark:border-slate-800 hover:border-sky-300 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-semibold text-navy-900 dark:text-white">{c.title}</span>
                  <div className="flex items-center gap-1.5">
                    <ProviderBadge provider={c.provider} />
                    <PriorityBadge priority={c.priority} />
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">{c.reason}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-4">
            Recent Assessment History
          </h3>
          <div className="space-y-3">
            {(data?.recent_assessments || []).length === 0 ? (
              <p className="text-sm text-slate-500">No assessments recorded yet.</p>
            ) : (
              data.recent_assessments.map((a) => (
                <div key={a.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs font-semibold mb-1">
                    <span className="uppercase tracking-wide text-navy-700 dark:text-sky-300">
                      {a.assessment_type.replaceAll('_', ' ')}
                    </span>
                    <span className="text-emerald-600">{a.overall_score}%</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{a.summary}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

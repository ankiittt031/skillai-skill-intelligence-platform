import React, { useEffect, useState } from 'react';
import { RefreshCw, Target } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, SourceBadge } from '../components/Badges';

export default function SkillGapPage() {
  const { user } = useAuth();
  const [report, setReport] = useState(null);
  const [filterPriority, setFilterPriority] = useState('All');
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const fetchReport = () => {
    setLoading(true);
    api
      .getSkillGap(user.id)
      .then(setReport)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) fetchReport();
  }, [user]);

  const handleReanalyze = async () => {
    setAnalyzing(true);
    setError('');
    try {
      const rep = await api.analyzeSkillGap(user.id);
      await api.generateRecommendations(user.id);
      setReport(rep);
    } catch (err) {
      setError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Computing skill gap report...</div>;
  if (error) return <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{error}</div>;

  const items = report?.detailed_items || [];
  const filteredItems =
    filterPriority === 'All' ? items : items.filter((i) => i.priority === filterPriority);

  const chartData = items.slice(0, 12).map((i) => ({
    name: i.competency_name.length > 14 ? i.competency_name.slice(0, 13) + '…' : i.competency_name,
    Required: i.required_level,
    Current: i.current_level,
    Gap: i.gap,
  }));

  return (
    <div className="space-y-6">
      {/* Header Summary Card */}
      <div className="gov-card p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700 dark:text-sky-300">
              <Target className="h-4 w-4" /> Role Benchmark: {report?.job_role_title}
            </div>
            <h2 className="text-xl font-bold text-navy-900 dark:text-white mt-1">
              Overall Competency Score: {report?.overall_competency_score}%
            </h2>
          </div>
          <button
            onClick={handleReanalyze}
            disabled={analyzing}
            className="px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium inline-flex items-center gap-2 self-start"
          >
            <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
            {analyzing ? 'Recalculating...' : 'Re-run Skill Gap Analysis'}
          </button>
        </div>

        <p className="text-sm text-slate-700 dark:text-slate-300 bg-navy-50/60 dark:bg-slate-800/60 p-4 rounded-lg border border-navy-100 dark:border-slate-700">
          {report?.narrative_summary}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-lg border border-rose-200 bg-rose-50/50 dark:bg-rose-950/30 dark:border-rose-900">
            <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">Critical Gaps</div>
            <div className="text-2xl font-bold text-rose-700 dark:text-rose-200 mt-1">
              {report?.priority_breakdown?.Critical ?? 0}
            </div>
          </div>
          <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50 dark:bg-amber-950/30 dark:border-amber-900">
            <div className="text-xs text-amber-700 dark:text-amber-300 font-medium">High Priority</div>
            <div className="text-2xl font-bold text-amber-700 dark:text-amber-200 mt-1">
              {report?.priority_breakdown?.High ?? 0}
            </div>
          </div>
          <div className="p-3.5 rounded-lg border border-sky-200 bg-sky-50/50 dark:bg-sky-950/30 dark:border-sky-900">
            <div className="text-xs text-sky-700 dark:text-sky-300 font-medium">Missing (Level 0)</div>
            <div className="text-2xl font-bold text-sky-700 dark:text-sky-200 mt-1">
              {(report?.missing_skills || []).length}
            </div>
          </div>
          <div className="p-3.5 rounded-lg border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/30 dark:border-emerald-900">
            <div className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Achieved</div>
            <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-200 mt-1">
              {report?.priority_breakdown?.Achieved ?? 0}
            </div>
          </div>
        </div>
      </div>

      {/* Required vs Current Chart */}
      <div className="gov-card p-5">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white mb-1">
          Required vs Current Competency Levels (Top Role Skills)
        </h3>
        <p className="text-xs text-slate-500 mb-4">Formula: Skill Gap = Required Level − Current Level</p>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 35 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" angle={-25} textAnchor="end" interval={0} tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 5]} tickCount={6} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="Required" fill="#27272a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Current" fill="#0f766e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Domain Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(report?.domain_scores || {}).map(([domain, stats]) => (
          <div key={domain} className="gov-card p-4">
            <div className="text-xs font-semibold text-navy-800 dark:text-sky-300 truncate">{domain}</div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-bold">{stats.attainment_percent}%</span>
              <span className="text-xs text-slate-500">{stats.gap_count} gap(s)</span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-navy-700 dark:bg-sky-500 rounded-full"
                style={{ width: `${stats.attainment_percent}%` }}
              />
            </div>
            <div className="mt-2 text-[11px] text-slate-500">
              Avg Current: {stats.current_avg} / Required: {stats.required_avg}
            </div>
          </div>
        ))}
      </div>

      {/* Detailed Gap Table */}
      <div className="gov-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">Detailed Priority-Wise Competency Gap Matrix</h3>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'Critical', 'High', 'Medium', 'Achieved'].map((p) => (
              <button
                key={p}
                onClick={() => setFilterPriority(p)}
                className={`px-3 py-1 rounded-lg text-xs font-medium ${
                  filterPriority === p
                    ? 'bg-navy-800 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Competency</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Current</th>
                <th className="py-3 px-4">Required</th>
                <th className="py-3 px-4">Gap</th>
                <th className="py-3 px-4">Verification</th>
                <th className="py-3 px-4">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredItems.map((item) => (
                <tr key={item.competency_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-medium text-navy-900 dark:text-white">{item.competency_name}</td>
                  <td className="py-3 px-4 text-xs text-slate-500">{item.category}</td>
                  <td className="py-3 px-4 text-xs">
                    <span className="font-semibold">{item.current_level}/5</span> ({item.current_label})
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className="font-semibold">{item.required_level}/5</span> ({item.required_label})
                  </td>
                  <td className="py-3 px-4 font-semibold text-xs">
                    {item.gap > 0 ? (
                      <span className="text-rose-600">-{item.gap}</span>
                    ) : (
                      <span className="text-emerald-600">0</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <SourceBadge sourceType={item.source_type} />
                  </td>
                  <td className="py-3 px-4">
                    <PriorityBadge priority={item.priority} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

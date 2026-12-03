import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, ExternalLink, Info, RefreshCw } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PriorityBadge, ProviderBadge } from '../components/Badges';

export default function RecommendationsPage() {
  const { user } = useAuth();
  const [recs, setRecs] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [providerFilter, setProviderFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      const [recData, intData] = await Promise.all([
        api.getRecommendations(user.id),
        api.getIntegrationsStatus(),
      ]);
      setRecs(recData);
      setIntegrations(intData.integrations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const handleRegenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const data = await api.generateRecommendations(user.id);
      setRecs(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleProgress = async (resourceId, status) => {
    try {
      await api.updateLearningProgress({
        user_id: user.id,
        resource_id: resourceId,
        status,
        progress_percent: status === 'completed' ? 100 : 50,
      });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading AI course recommendations...</div>;

  const filtered = recs.filter((r) => {
    if (providerFilter !== 'All' && r.provider !== providerFilter) return false;
    if (priorityFilter !== 'All' && r.priority !== priorityFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Sample Catalogue & Integration Readiness Notice */}
      <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <Info className="h-5 w-5 text-sky-600 shrink-0 mt-0.5" />
          <div className="text-xs text-sky-900 dark:text-sky-200 space-y-1">
            <div className="font-semibold">
              Sample Catalogue Data &amp; API Integration Readiness
            </div>
            <p>
              Courses below come from clearly labelled sample catalogues for <strong>iGOT Karmayogi</strong>,{' '}
              <strong>NSSTA TPAC</strong>, and <strong>Internal Learning</strong>. Official API adapters are ready and switch automatically when portal credentials are configured.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {integrations.map((intg) => (
                <span
                  key={intg.provider}
                  className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/70 border border-sky-200 dark:border-sky-700 text-[11px]"
                >
                  {intg.provider}: {intg.live_api_configured ? 'Live Connected' : 'Sample Catalogue Mode'}
                </span>
              ))}
            </div>
          </div>
        </div>
        <button
          onClick={handleRegenerate}
          disabled={generating}
          className="px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-medium inline-flex items-center gap-1.5 shrink-0 self-start"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
          {generating ? 'Ranking Courses...' : 'Regenerate Recommendations'}
        </button>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {/* Filters */}
      <div className="gov-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Source:</span>
          {['All', 'iGOT Karmayogi', 'NSSTA TPAC', 'Internal Learning'].map((p) => (
            <button
              key={p}
              onClick={() => setProviderFilter(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                providerFilter === p
                  ? 'bg-navy-800 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Priority:</span>
          {['All', 'Critical', 'High', 'Medium', 'Low'].map((pr) => (
            <button
              key={pr}
              onClick={() => setPriorityFilter(pr)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                priorityFilter === pr
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {pr}
            </button>
          ))}
        </div>
      </div>

      {/* Recommendations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((rec) => (
          <div key={rec.id} className="gov-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <ProviderBadge provider={rec.provider} />
                    <PriorityBadge priority={rec.priority} />
                    {rec.is_sample_catalogue && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">
                        Sample Catalogue
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-navy-900 dark:text-white flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-sky-600 shrink-0" />
                    {rec.title}
                  </h3>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Match Score</div>
                  <div className="text-lg font-bold text-navy-800 dark:text-sky-300">
                    {rec.relevance_score}%
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Skill: <strong className="text-slate-800 dark:text-slate-200">{rec.related_skill}</strong>
                </span>
                <span>• Level: {rec.difficulty_level}</span>
                <span className="inline-flex items-center gap-1">
                  • <Clock className="h-3.5 w-3.5" /> {rec.duration_hours} hrs
                </span>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-xs space-y-1">
                <div className="font-semibold text-navy-800 dark:text-sky-300">Why Recommended:</div>
                <p className="text-slate-600 dark:text-slate-300">{rec.reason}</p>
                <div className="pt-1 text-slate-500">
                  <strong>Expected Outcome:</strong> {rec.expected_outcome}
                </div>
              </div>

              {/* Transparent Ranking Breakdown */}
              <div className="grid grid-cols-4 gap-1.5 text-[11px] text-center">
                <div className="p-1.5 rounded bg-navy-50 dark:bg-slate-800">
                  <div className="text-slate-500">Gap</div>
                  <div className="font-semibold">{rec.score_breakdown?.gap_component ?? 0}/45</div>
                </div>
                <div className="p-1.5 rounded bg-navy-50 dark:bg-slate-800">
                  <div className="text-slate-500">Semantic</div>
                  <div className="font-semibold">{rec.score_breakdown?.semantic_component ?? 0}/25</div>
                </div>
                <div className="p-1.5 rounded bg-navy-50 dark:bg-slate-800">
                  <div className="text-slate-500">Level Fit</div>
                  <div className="font-semibold">{rec.score_breakdown?.difficulty_alignment ?? 0}/20</div>
                </div>
                <div className="p-1.5 rounded bg-navy-50 dark:bg-slate-800">
                  <div className="text-slate-500">Novelty</div>
                  <div className="font-semibold">{rec.score_breakdown?.novelty_component ?? 0}/10</div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-2">
                <button
                  onClick={() => handleProgress(rec.resource_id, 'in_progress')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                    rec.progress_status === 'in_progress'
                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                      : 'border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  In Progress
                </button>
                <button
                  onClick={() => handleProgress(rec.resource_id, 'completed')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                    rec.progress_status === 'completed'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-navy-800 hover:bg-navy-700 text-white'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {rec.progress_status === 'completed' ? 'Completed' : 'Mark Completed'}
                </button>
              </div>
              {rec.course_url && (
                <a
                  href={rec.course_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-medium text-sky-600 hover:underline inline-flex items-center gap-1"
                >
                  Portal Reference <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

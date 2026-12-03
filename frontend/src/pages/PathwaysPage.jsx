import React, { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, Compass, PlayCircle } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ProviderBadge } from '../components/Badges';

export default function PathwaysPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPathways = () => {
    setLoading(true);
    api
      .getLearningPath(user.id)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user) loadPathways();
  }, [user]);

  const handleStatusChange = async (resourceId, status) => {
    try {
      await api.updateLearningProgress({
        user_id: user.id,
        resource_id: resourceId,
        status,
        progress_percent: status === 'completed' ? 100 : status === 'in_progress' ? 50 : 0,
      });
      loadPathways();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Building personalized learning pathways...</div>;
  if (error) return <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{error}</div>;

  const summary = data?.summary || { total_courses: 0, completed: 0, in_progress: 0, pending: 0, progress_percent: 0 };
  const pathways = data?.pathways || [];

  return (
    <div className="space-y-6">
      {/* Summary Header */}
      <div className="gov-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-900 dark:text-white flex items-center gap-2">
              <Compass className="h-5 w-5 text-sky-600" />
              Personalized Learning Roadmap (Beginner → Advanced)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Sequenced step-by-step curriculum aligned to your critical skill gaps and target competency levels.
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-navy-900 dark:text-white">{summary.progress_percent}%</div>
            <div className="text-xs text-slate-500">
              {summary.completed} completed • {summary.in_progress} in progress • {summary.pending} pending
            </div>
          </div>
        </div>
        <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-sky-600 to-emerald-500 rounded-full transition-all"
            style={{ width: `${summary.progress_percent}%` }}
          />
        </div>
      </div>

      {/* Pathways */}
      <div className="space-y-6">
        {pathways.map((pw) => (
          <div key={pw.id} className="gov-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800 mb-5">
              <div>
                <h3 className="text-base font-bold text-navy-900 dark:text-white">{pw.title}</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Target Competency: <strong>{pw.target_competency}</strong> • Current Level {pw.current_level}/5 → Goal Level {pw.target_level}/5 • Expected Improvement: <strong className="text-emerald-600">+{pw.expected_improvement} levels</strong>
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-navy-50 dark:bg-navy-800 text-navy-800 dark:text-sky-200 text-xs font-semibold">
                Pathway Progress: {pw.pathway_progress_percent}%
              </div>
            </div>

            <div className="space-y-4">
              {(pw.steps || []).map((step) => {
                const isDone = step.status === 'completed';
                const isProg = step.status === 'in_progress';
                return (
                  <div
                    key={`${pw.id}-${step.resource_id}`}
                    className={`p-4 rounded-xl border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isDone
                        ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900'
                        : isProg
                        ? 'bg-amber-50/40 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className="mt-0.5">
                        {isDone ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        ) : isProg ? (
                          <PlayCircle className="h-5 w-5 text-amber-600" />
                        ) : (
                          <Circle className="h-5 w-5 text-slate-400" />
                        )}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-sky-700 dark:text-sky-300">
                            Step {step.step_number}
                          </span>
                          <span className="font-semibold text-sm text-navy-900 dark:text-white">
                            {step.title}
                          </span>
                          <ProviderBadge provider={step.provider} />
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {step.difficulty_level}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {step.expected_outcome}
                        </p>
                        <div className="text-[11px] text-slate-500 flex items-center gap-3">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {step.duration_hours} hours
                          </span>
                          <span>Target Proficiency: Level {step.target_level}/5</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleStatusChange(step.resource_id, 'pending')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                          step.status === 'pending'
                            ? 'bg-slate-200 dark:bg-slate-700 border-slate-300'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        Pending
                      </button>
                      <button
                        onClick={() => handleStatusChange(step.resource_id, 'in_progress')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border ${
                          isProg
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        In Progress
                      </button>
                      <button
                        onClick={() => handleStatusChange(step.resource_id, 'completed')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                          isDone
                            ? 'bg-emerald-600 text-white'
                            : 'bg-navy-800 hover:bg-navy-700 text-white'
                        }`}
                      >
                        Completed
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

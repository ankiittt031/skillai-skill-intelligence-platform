import React, { useEffect, useState } from 'react';
import { Brain, CheckCircle2, ClipboardList, HelpCircle, ShieldAlert, Sliders } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SourceBadge } from '../components/Badges';

export default function AssessmentPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('ai'); // ai | questionnaire | manual
  const [userComps, setUserComps] = useState([]);
  const [allComps, setAllComps] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [manualLevels, setManualLevels] = useState({});
  const [history, setHistory] = useState([]);
  const [latestResult, setLatestResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const loadAll = async () => {
    if (!user) return;
    try {
      const [uc, comps, qs, hist] = await Promise.all([
        api.getUserCompetencies(user.id),
        api.getCompetencies(),
        api.getQuestions(),
        api.getAssessmentHistory(user.id),
      ]);
      setUserComps(uc);
      setAllComps(comps);
      setQuestions(qs);
      setHistory(hist);
      const initManual = {};
      uc.forEach((item) => {
        initManual[item.competency_id] = item.current_level;
      });
      setManualLevels(initManual);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, [user]);

  const handleRunAiAnalysis = async () => {
    setRunning(true);
    setError('');
    try {
      const res = await api.runAssessment({ user_id: user.id, mode: 'ai_profile_analysis' });
      await api.analyzeSkillGap(user.id);
      await api.generateRecommendations(user.id);
      setLatestResult(res);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitQuestionnaire = async (e) => {
    e.preventDefault();
    setRunning(true);
    setError('');
    try {
      const payloadAnswers = Object.entries(answers).map(([question_id, selected_option_index]) => ({
        question_id,
        selected_option_index: Number(selected_option_index),
      }));
      const res = await api.runAssessment({
        user_id: user.id,
        mode: 'questionnaire',
        questionnaire_answers: payloadAnswers,
      });
      await api.analyzeSkillGap(user.id);
      await api.generateRecommendations(user.id);
      setLatestResult(res);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitManual = async (e) => {
    e.preventDefault();
    setRunning(true);
    setError('');
    try {
      const items = allComps.map((c) => ({
        competency_id: c.id,
        level: Number(manualLevels[c.id] ?? 0),
      }));
      const res = await api.runAssessment({
        user_id: user.id,
        mode: 'manual_assessment',
        manual_skills: items,
      });
      await api.analyzeSkillGap(user.id);
      await api.generateRecommendations(user.id);
      setLatestResult(res);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher */}
      <div className="gov-card p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-900 dark:text-white">
              AI Competency Assessment Engine
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Distinguishes between <strong>Self-Declared</strong>, <strong>AI-Inferred</strong>, and{' '}
              <strong>Assessment-Verified</strong> competencies with full explainability.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTab('ai')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                tab === 'ai' ? 'bg-navy-800 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Brain className="h-4 w-4" /> AI Profile Analysis
            </button>
            <button
              onClick={() => setTab('questionnaire')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                tab === 'questionnaire' ? 'bg-navy-800 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <HelpCircle className="h-4 w-4" /> Verification Questionnaire
            </button>
            <button
              onClick={() => setTab('manual')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                tab === 'manual' ? 'bg-navy-800 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sliders className="h-4 w-4" /> Manual Rating
            </button>
          </div>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}

      {latestResult && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Assessment Completed ({latestResult.assessment_type.replaceAll('_', ' ')})
            </span>
            <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
              Score: {latestResult.overall_score}%
            </span>
          </div>
          <p className="text-xs text-emerald-900/80 dark:text-emerald-200/80">{latestResult.summary}</p>
        </div>
      )}

      {tab === 'ai' && (
        <div className="space-y-6">
          <div className="gov-card p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-semibold text-navy-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-sky-600" />
                Conservative Explainable NLP + Semantic Scoring
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Extracts skills from your qualifications, assignments, and training history. Skills mentioned only in your profile are conservatively capped (Basic/Intermediate) until verified via Questionnaire or Trainer review.
              </p>
            </div>
            <button
              onClick={handleRunAiAnalysis}
              disabled={running}
              className="px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-sm font-medium shrink-0"
            >
              {running ? 'Analyzing Profile...' : 'Run AI Profile Assessment'}
            </button>
          </div>

          {/* Current Competency Ledger with Provenance & Explanations */}
          <div className="gov-card overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold">Assessed Competency Breakdown &amp; AI Explanations</h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {userComps
                .filter((uc) => uc.current_level > 0 || uc.ai_inferred_level > 0)
                .map((uc) => (
                  <div key={uc.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-sm text-navy-900 dark:text-white">
                          {uc.competency_name}
                        </span>
                        <span className="text-xs text-slate-400">• {uc.category}</span>
                        <SourceBadge sourceType={uc.source_type} />
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400">{uc.explanation}</p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0 text-xs">
                      <div className="text-center">
                        <div className="text-slate-400">Self</div>
                        <div className="font-semibold">{uc.self_declared_level ?? '-'}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-slate-400">AI Inferred</div>
                        <div className="font-semibold text-indigo-600">{uc.ai_inferred_level ?? '-'}</div>
                      </div>
                      <div className="text-center">
                        <div className="text-slate-400">Verified</div>
                        <div className="font-semibold text-emerald-600">{uc.verified_level ?? '-'}</div>
                      </div>
                      <div className="px-3 py-1.5 rounded-lg bg-navy-50 dark:bg-navy-800 text-navy-900 dark:text-white font-bold">
                        {uc.current_level}/5
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'questionnaire' && (
        <form onSubmit={handleSubmitQuestionnaire} className="space-y-4">
          <div className="gov-card p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Official Statistics &amp; Technical Verification Quiz</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Correct responses grant Assessment-Verified proficiency levels in your competency ledger.
              </p>
            </div>
            <button
              type="submit"
              disabled={running || Object.keys(answers).length === 0}
              className="px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium disabled:opacity-50"
            >
              {running ? 'Grading...' : `Submit (${Object.keys(answers).length}/${questions.length})`}
            </button>
          </div>

          {questions.map((q, idx) => (
            <div key={q.id} className="gov-card p-5 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-sky-700 dark:text-sky-300">
                  Question {idx + 1} • {q.competency_name}
                </span>
                <span className="text-slate-500">{q.category}</span>
              </div>
              <p className="text-sm font-medium text-navy-900 dark:text-white">{q.question}</p>
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className={`flex items-start gap-2.5 p-3 rounded-lg border text-sm cursor-pointer transition-colors ${
                      answers[q.id] === optIdx
                        ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/40'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={answers[q.id] === optIdx}
                      onChange={() => setAnswers({ ...answers, [q.id]: optIdx })}
                      className="mt-0.5"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </form>
      )}

      {tab === 'manual' && (
        <form onSubmit={handleSubmitManual} className="gov-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h3 className="text-sm font-semibold">Manual Self-Assessment (0–5 Scale)</h3>
              <p className="text-xs text-slate-500">
                Updates self-declared levels (does not override Trainer/Quiz-verified ratings).
              </p>
            </div>
            <button
              type="submit"
              disabled={running}
              className="px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium"
            >
              {running ? 'Saving...' : 'Save Manual Assessment'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allComps.map((c) => (
              <div key={c.id} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">{c.name}</div>
                  <div className="text-xs text-slate-500">{c.category}</div>
                </div>
                <select
                  value={manualLevels[c.id] ?? 0}
                  onChange={(e) => setManualLevels({ ...manualLevels, [c.id]: Number(e.target.value) })}
                  className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
                >
                  {[0, 1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      Level {n}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </form>
      )}

      {/* Assessment History */}
      <div className="gov-card p-5">
        <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-sky-600" />
          Stored Assessment Audit Log
        </h3>
        <div className="space-y-2.5">
          {history.map((h) => (
            <div key={h.id} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs">
              <div className="flex justify-between font-semibold mb-1">
                <span className="uppercase">{h.assessment_type.replaceAll('_', ' ')}</span>
                <span>Score: {h.overall_score}% • {h.skills_evaluated_count} competencies</span>
              </div>
              <p className="text-slate-600 dark:text-slate-400">{h.summary}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

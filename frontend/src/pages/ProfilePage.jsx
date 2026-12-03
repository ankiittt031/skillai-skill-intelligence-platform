import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Save, Sparkles, X } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

function SkillTagInput({ label, skills, onChange, placeholder }) {
  const [draft, setDraft] = useState('');

  const addSkill = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!skills.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
      onChange([...skills, trimmed]);
    }
    setDraft('');
  };

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
        {label}
      </label>
      <div className="flex gap-2 mb-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addSkill();
            }
          }}
          placeholder={placeholder}
          className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-sky-500"
        />
        <button
          type="button"
          onClick={addSkill}
          className="px-3 py-2 rounded-lg bg-navy-50 text-navy-800 dark:bg-slate-800 dark:text-sky-300 border border-navy-200 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1 hover:bg-navy-100"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <span
            key={skill}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-sky-50 text-sky-800 border border-sky-200 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800"
          >
            {skill}
            <button
              type="button"
              onClick={() => onChange(skills.filter((s) => s !== skill))}
              className="hover:text-rose-600"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user } = useAuth();
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState({
    employee_id: '',
    name: '',
    email: '',
    department_name: '',
    designation: '',
    job_role_title: '',
    current_assignment: '',
    educational_qualification: '',
    work_experience_years: 0,
    work_experience_summary: '',
    previous_training: '',
    existing_technical_skills: [],
    statistical_skills: [],
    behavioural_skills: [],
    career_goals: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([api.getDepartments(), api.getRoles(), api.getProfile(user.id).catch(() => null)])
      .then(([depts, roleList, prof]) => {
        setDepartments(depts);
        setRoles(roleList);
        if (prof) {
          setForm({
            employee_id: prof.employee_id || '',
            name: prof.name || user.full_name,
            email: prof.email || user.email,
            department_name: prof.department_name || (depts[0]?.name || ''),
            designation: prof.designation || '',
            job_role_title: prof.job_role_title || (roleList[0]?.title || ''),
            current_assignment: prof.current_assignment || '',
            educational_qualification: prof.educational_qualification || '',
            work_experience_years: prof.work_experience_years || 0,
            work_experience_summary: prof.work_experience_summary || '',
            previous_training: prof.previous_training || '',
            existing_technical_skills: prof.existing_technical_skills || [],
            statistical_skills: prof.statistical_skills || [],
            behavioural_skills: prof.behavioural_skills || [],
            career_goals: prof.career_goals || '',
          });
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user]);

  const handleSave = async (runAiAfter = false) => {
    setError('');
    setStatusMsg('');
    setSaving(true);
    try {
      await api.saveProfile(user.id, {
        ...form,
        work_experience_years: Number(form.work_experience_years) || 0,
      });
      if (runAiAfter) {
        await api.runAssessment({ user_id: user.id, mode: 'ai_profile_analysis' });
        await api.analyzeSkillGap(user.id);
        await api.generateRecommendations(user.id);
        setStatusMsg(
          'Profile saved, AI Competency Assessment completed, Skill Gap Report updated, and Course Recommendations refreshed.'
        );
      } else {
        setStatusMsg('Employee profile saved successfully to the database.');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-slate-500">Loading employee profile...</div>;

  return (
    <div className="space-y-6">
      <div className="gov-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 mb-6">
          <div>
            <h2 className="text-lg font-semibold text-navy-900 dark:text-white">
              Officer Competency &amp; Career Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Used by the AI Assessment Engine to extract skills and compare against official role benchmarks.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(false)}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Save className="h-4 w-4" />
              Save Profile
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave(true)}
              className="px-4 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-sm font-medium inline-flex items-center gap-1.5"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? 'Processing...' : 'Save & Run AI Skill Analysis'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
            {error}
          </div>
        )}
        {statusMsg && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Employee ID</label>
            <input
              type="text"
              value={form.employee_id}
              onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Full Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Official Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Department / Division</label>
            <select
              value={form.department_name}
              onChange={(e) => setForm({ ...form, department_name: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Designation</label>
            <input
              type="text"
              value={form.designation}
              onChange={(e) => setForm({ ...form, designation: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Target Job Role Benchmark</label>
            <select
              value={form.job_role_title}
              onChange={(e) => setForm({ ...form, job_role_title: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              {roles.map((r) => (
                <option key={r.id} value={r.title}>
                  {r.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Educational Qualification</label>
            <input
              type="text"
              value={form.educational_qualification}
              onChange={(e) => setForm({ ...form, educational_qualification: e.target.value })}
              placeholder="e.g., M.Sc. in Statistics, University of Delhi"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Work Experience (Years)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              max="50"
              value={form.work_experience_years}
              onChange={(e) => setForm({ ...form, work_experience_years: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-medium mb-1">Current Assignment</label>
            <textarea
              rows={2}
              value={form.current_assignment}
              onChange={(e) => setForm({ ...form, current_assignment: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-medium mb-1">Work Experience Summary</label>
            <textarea
              rows={2}
              value={form.work_experience_summary}
              onChange={(e) => setForm({ ...form, work_experience_summary: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-medium mb-1">Previous Training (iGOT / NSSTA / Other)</label>
            <textarea
              rows={2}
              value={form.previous_training}
              onChange={(e) => setForm({ ...form, previous_training: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <SkillTagInput
              label="Existing Technical Skills"
              skills={form.existing_technical_skills}
              onChange={(v) => setForm({ ...form, existing_technical_skills: v })}
              placeholder="e.g., Python, SQL, R Programming"
            />
            <SkillTagInput
              label="Statistical Skills"
              skills={form.statistical_skills}
              onChange={(v) => setForm({ ...form, statistical_skills: v })}
              placeholder="e.g., Survey Design, Sampling Techniques"
            />
            <SkillTagInput
              label="Behavioural Skills"
              skills={form.behavioural_skills}
              onChange={(v) => setForm({ ...form, behavioural_skills: v })}
              placeholder="e.g., Ethics, Communication"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-medium mb-1">Career Goals &amp; Learning Priorities</label>
            <textarea
              rows={2}
              value={form.career_goals}
              onChange={(e) => setForm({ ...form, career_goals: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

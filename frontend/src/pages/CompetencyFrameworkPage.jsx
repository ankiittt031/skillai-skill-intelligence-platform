import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Plus, Save, SlidersHorizontal } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { SourceBadge } from '../components/Badges';

const SCALE_LABELS = [
  '0 = No Knowledge',
  '1 = Beginner',
  '2 = Basic',
  '3 = Intermediate',
  '4 = Advanced',
  '5 = Expert',
];

const CATEGORIES = [
  'Statistical Competencies',
  'Technical Competencies',
  'Digital Governance',
  'Behavioural and Managerial',
];

export default function CompetencyFrameworkPage() {
  const { user } = useAuth();
  const isAdminOrTrainer = user?.role === 'Administrator' || user?.role === 'Trainer';

  const [competencies, setCompetencies] = useState([]);
  const [userCompMap, setUserCompMap] = useState({});
  const [roles, setRoles] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [roleReqs, setRoleReqs] = useState({});
  const [activeCategory, setActiveCategory] = useState('All');
  const [savingRole, setSavingRole] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Add Competency form (Admin/Trainer)
  const [showAdd, setShowAdd] = useState(false);
  const [newComp, setNewComp] = useState({
    code: '',
    name: '',
    category: 'Statistical Competencies',
    description: '',
    keywords: '',
    is_emerging: false,
  });

  const loadData = async () => {
    try {
      const [allComps, userComps, roleList] = await Promise.all([
        api.getCompetencies(),
        api.getUserCompetencies(user.id),
        api.getRoles(),
      ]);
      setCompetencies(allComps);
      const map = {};
      userComps.forEach((uc) => {
        map[uc.competency_id] = uc;
      });
      setUserCompMap(map);
      setRoles(roleList);
      if (roleList.length > 0 && !selectedRoleId) {
        setSelectedRoleId(roleList[0].id);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  useEffect(() => {
    if (!selectedRoleId) return;
    api
      .getRoleCompetencies(selectedRoleId)
      .then((res) => {
        const map = {};
        res.requirements.forEach((r) => {
          map[r.competency_id] = { required_level: r.required_level, priority_weight: r.priority_weight };
        });
        setRoleReqs(map);
      })
      .catch((err) => setError(err.message));
  }, [selectedRoleId]);

  const handleRoleLevelChange = (compId, level) => {
    setRoleReqs((prev) => ({
      ...prev,
      [compId]: {
        required_level: Number(level),
        priority_weight: prev[compId]?.priority_weight || 1.2,
      },
    }));
  };

  const handleSaveRoleMatrix = async () => {
    setSavingRole(true);
    setMsg('');
    setError('');
    try {
      const reqList = competencies.map((c) => ({
        competency_id: c.id,
        required_level: roleReqs[c.id]?.required_level ?? 0,
        priority_weight: roleReqs[c.id]?.priority_weight ?? 1.0,
      }));
      const res = await api.updateRoleCompetencies(selectedRoleId, reqList);
      setMsg(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingRole(false);
    }
  };

  const handleAddCompetency = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.createCompetency({
        ...newComp,
        keywords: newComp.keywords
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setShowAdd(false);
      setNewComp({
        code: '',
        name: '',
        category: 'Statistical Competencies',
        description: '',
        keywords: '',
        is_emerging: false,
      });
      setMsg('New competency added to the framework.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const filtered =
    activeCategory === 'All'
      ? competencies
      : competencies.filter((c) => c.category === activeCategory);

  return (
    <div className="space-y-6">
      {/* Scale Legend */}
      <div className="gov-card p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-navy-900 dark:text-white flex items-center gap-2">
              <Award className="h-5 w-5 text-sky-600" />
              Official Statistical Competency Framework ({competencies.length} Competencies)
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Structured 0–5 proficiency scale across Statistical, Technical, Digital Governance, and Behavioural pillars.
            </p>
          </div>
          {isAdminOrTrainer && (
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="px-3.5 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" /> Add Competency
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4">
          {SCALE_LABELS.map((lbl) => (
            <div
              key={lbl}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-center"
            >
              {lbl}
            </div>
          ))}
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">{error}</div>}
      {msg && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          {msg}
        </div>
      )}

      {showAdd && isAdminOrTrainer && (
        <form onSubmit={handleAddCompetency} className="gov-card p-5 space-y-4">
          <h3 className="text-sm font-semibold">Add New Framework Competency</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              required
              placeholder="Code (e.g., BIG_DATA)"
              value={newComp.code}
              onChange={(e) => setNewComp({ ...newComp, code: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <input
              required
              placeholder="Competency Name"
              value={newComp.name}
              onChange={(e) => setNewComp({ ...newComp, name: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <select
              value={newComp.category}
              onChange={(e) => setNewComp({ ...newComp, category: e.target.value })}
              className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <input
            required
            placeholder="Description"
            value={newComp.description}
            onChange={(e) => setNewComp({ ...newComp, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <div className="flex flex-wrap items-center gap-4">
            <input
              placeholder="Keywords (comma-separated)"
              value={newComp.keywords}
              onChange={(e) => setNewComp({ ...newComp, keywords: e.target.value })}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
            />
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={newComp.is_emerging}
                onChange={(e) => setNewComp({ ...newComp, is_emerging: e.target.checked })}
              />
              Emerging Skill
            </label>
            <button type="submit" className="px-4 py-2 rounded-lg bg-sky-600 text-white text-sm font-medium">
              Create
            </button>
          </div>
        </form>
      )}

      {/* Role Benchmark Configuration Bar */}
      <div className="gov-card p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <SlidersHorizontal className="h-4 w-4 text-navy-700 dark:text-sky-400" />
          <span className="text-sm font-medium">Job Role Benchmark Matrix:</span>
          <select
            value={selectedRoleId || ''}
            onChange={(e) => setSelectedRoleId(Number(e.target.value))}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.grade})
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                activeCategory === cat
                  ? 'bg-navy-800 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              {cat === 'All' ? 'All Categories' : cat.replace(' Competencies', '')}
            </button>
          ))}
          {isAdminOrTrainer && (
            <button
              onClick={handleSaveRoleMatrix}
              disabled={savingRole}
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {savingRole ? 'Saving...' : 'Save Role Matrix'}
            </button>
          )}
        </div>
      </div>

      {/* Competency Cards Table */}
      <div className="gov-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <th className="py-3 px-4">Competency</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Your Current Level</th>
                <th className="py-3 px-4">Provenance</th>
                <th className="py-3 px-4">Role Required Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {filtered.map((c) => {
                const uc = userCompMap[c.id];
                const req = roleReqs[c.id]?.required_level ?? 0;
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4">
                      <div className="font-medium text-navy-900 dark:text-white flex items-center gap-2">
                        {c.name}
                        {c.is_emerging && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200">
                            Emerging
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500 max-w-md">{c.description}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{c.category}</td>
                    <td className="py-3 px-4">
                      <span className="font-semibold text-navy-800 dark:text-sky-300">
                        {uc ? `${uc.current_level} / 5` : '0 / 5'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <SourceBadge sourceType={uc?.source_type || 'not_assessed'} />
                    </td>
                    <td className="py-3 px-4">
                      {isAdminOrTrainer ? (
                        <select
                          value={req}
                          onChange={(e) => handleRoleLevelChange(c.id, e.target.value)}
                          className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
                        >
                          {[0, 1, 2, 3, 4, 5].map((n) => (
                            <option key={n} value={n}>
                              Level {n} {n === 0 ? '(Not Required)' : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {req > 0 ? `Level ${req} / 5` : 'Optional (0)'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

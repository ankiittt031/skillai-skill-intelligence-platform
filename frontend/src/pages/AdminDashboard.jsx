import React, { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Filter, GraduationCap, Sparkles, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api/client';

const COLORS = ['#0f766e', '#d97706', '#18181b', '#15803d', '#b45309'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [deptFilter, setDeptFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = async (dept = deptFilter, role = roleFilter) => {
    setLoading(true);
    setError('');
    try {
      const [dash, depts, roleList] = await Promise.all([
        api.getAdminDashboard({ department: dept || undefined, job_role: role || undefined }),
        departments.length ? Promise.resolve(departments) : api.getDepartments(),
        roles.length ? Promise.resolve(roles) : api.getRoles(),
      ]);
      setData(dash);
      setDepartments(depts);
      setRoles(roleList);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics('', '');
  }, []);

  const handleFilterApply = (nextDept, nextRole) => {
    setDeptFilter(nextDept);
    setRoleFilter(nextRole);
    loadAnalytics(nextDept, nextRole);
  };

  if (loading && !data) return <div className="p-8 text-center text-slate-500">Loading Workforce Analytics...</div>;
  if (error) return <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{error}</div>;

  const eff = data?.training_effectiveness || {};

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="gov-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-navy-900 dark:text-white">
          <Filter className="h-4 w-4 text-sky-600" />
          Workforce Competency Filters
        </div>
        <div className="flex flex-wrap gap-3">
          <select
            value={deptFilter}
            onChange={(e) => handleFilterApply(e.target.value, roleFilter)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm"
          >
            <option value="">All Departments / Divisions</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>{d.name}</option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) => handleFilterApply(deptFilter, e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs sm:text-sm"
          >
            <option value="">All Job Roles</option>
            {roles.map((r) => (
              <option key={r.id} value={r.title}>{r.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="gov-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 uppercase font-medium">
            Registered Officers <Users className="h-4 w-4 text-sky-600" />
          </div>
          <div className="text-3xl font-bold text-navy-900 dark:text-white mt-2">
            {data?.total_registered_employees ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Matching active filters</div>
        </div>
        <div className="gov-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 uppercase font-medium">
            Avg Workforce Score <BarChart3 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold text-navy-900 dark:text-white mt-2">
            {data?.avg_workforce_competency_score ?? 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">Weighted role attainment</div>
        </div>
        <div className="gov-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 uppercase font-medium">
            Active Recommendations <BookOpen className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold text-navy-900 dark:text-white mt-2">
            {data?.total_active_recommendations ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1">Across iGOT, NSSTA &amp; Internal</div>
        </div>
        <div className="gov-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 uppercase font-medium">
            Training Completion <GraduationCap className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-3xl font-bold text-navy-900 dark:text-white mt-2">
            {eff.completion_rate_percent ?? 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {eff.completed_modules ?? 0} completed • {eff.in_progress_modules ?? 0} active
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="gov-card p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold mb-1">Department-wise Competency Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Average readiness score (%) by statistical division</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={(data?.department_competency_distribution || []).map((d) => ({
                  dept: d.department.split('(')[0].trim().slice(0, 18),
                  Score: d.avg_competency_score,
                }))}
                margin={{ top: 10, right: 20, left: 0, bottom: 25 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="dept" angle={-15} textAnchor="end" interval={0} tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Score" fill="#0f766e" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-6">
          <h3 className="text-sm font-semibold mb-1">Most Common Missing / Gap Skills</h3>
          <p className="text-xs text-slate-500 mb-4">Number of officers with unmet requirements per competency</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={(data?.most_common_missing_skills || []).slice(0, 8)}
                margin={{ top: 5, right: 20, left: 60, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="skill" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="officers_with_gap" name="Officers with Gap" fill="#d97706" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Role Gaps, Provider Pie, & Emerging Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="gov-card p-5 lg:col-span-5">
          <h3 className="text-sm font-semibold mb-3">Job-Role-Wise Skill Gaps</h3>
          <div className="space-y-2.5">
            {(data?.job_role_skill_gaps || []).map((jr) => (
              <div key={jr.job_role} className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-semibold text-navy-900 dark:text-white">{jr.job_role}</div>
                  <div className="text-slate-500">{jr.employees} officer(s)</div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-sky-700 dark:text-sky-300">{jr.avg_score}% avg</div>
                  <div className="text-rose-600">{jr.total_critical_gaps} critical gaps</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-4">
          <h3 className="text-sm font-semibold mb-1">Training Provider Distribution</h3>
          <p className="text-xs text-slate-500 mb-2">Recommended modules by training source</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={eff.recommendations_by_provider || []}
                  dataKey="count"
                  nameKey="provider"
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  label
                >
                  {(eff.recommendations_by_provider || []).map((entry, idx) => (
                    <Cell key={entry.provider} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="gov-card p-5 lg:col-span-3">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-sky-600" />
            Emerging Skill Needs
          </h3>
          <div className="space-y-2">
            {(data?.emerging_skill_requirements || []).map((em) => (
              <div key={em.skill} className="flex items-center justify-between text-xs p-2 rounded bg-sky-50/70 dark:bg-slate-800">
                <span className="font-medium">{em.skill}</span>
                <span className="font-bold text-sky-700 dark:text-sky-300">{em.officers_needing_upskilling}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Employee Directory Table */}
      <div className="gov-card overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold">Registered Statistical Officers Directory</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/70 text-xs uppercase text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 px-4">Employee ID</th>
                <th className="py-3 px-4">Officer Name</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Job Role</th>
                <th className="py-3 px-4">Readiness Score</th>
                <th className="py-3 px-4">Critical Gaps</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {(data?.employee_directory || []).map((emp) => (
                <tr key={emp.user_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-4 font-mono text-xs">{emp.employee_id}</td>
                  <td className="py-3 px-4 font-medium">{emp.name}</td>
                  <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">{emp.department_name}</td>
                  <td className="py-3 px-4 text-xs">{emp.job_role_title}</td>
                  <td className="py-3 px-4 font-semibold text-navy-800 dark:text-sky-300">{emp.overall_score}%</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-semibold ${emp.critical_gaps_count > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {emp.critical_gaps_count}
                    </span>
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

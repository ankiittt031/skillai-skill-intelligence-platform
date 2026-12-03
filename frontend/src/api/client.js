const API_BASE = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const token = localStorage.getItem('skillai_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401) {
    localStorage.removeItem('skillai_token');
    localStorage.removeItem('skillai_user');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.detail || data.message || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  // Auth
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (payload) => request('/api/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) => request('/api/auth/reset-password', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/api/auth/me'),

  // Profile & Reference
  getDepartments: () => request('/api/departments'),
  getRoles: () => request('/api/roles'),
  getProfile: (userId) => request(`/api/profile/${userId}`),
  saveProfile: (userId, payload) =>
    request(`/api/profile/${userId}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Competencies
  getCompetencies: (category = '') =>
    request(`/api/competencies${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  createCompetency: (payload) =>
    request('/api/competencies', { method: 'POST', body: JSON.stringify(payload) }),
  getUserCompetencies: (userId) => request(`/api/competencies/user/${userId}`),
  getRoleCompetencies: (roleId) => request(`/api/roles/${roleId}/competencies`),
  updateRoleCompetencies: (roleId, requirements) =>
    request(`/api/roles/${roleId}/competencies`, {
      method: 'PUT',
      body: JSON.stringify({ requirements }),
    }),

  // Assessment
  getQuestions: () => request('/api/assessment/questions'),
  runAssessment: (payload) =>
    request('/api/assessment', { method: 'POST', body: JSON.stringify(payload) }),
  getAssessmentHistory: (userId) => request(`/api/assessment/${userId}`),

  // Skill Gap
  analyzeSkillGap: (userId) =>
    request('/api/skill-gap/analyze', { method: 'POST', body: JSON.stringify({ user_id: userId }) }),
  getSkillGap: (userId) => request(`/api/skill-gap/${userId}`),

  // Recommendations & Pathways
  generateRecommendations: (userId) =>
    request('/api/recommendations/generate', { method: 'POST', body: JSON.stringify({ user_id: userId }) }),
  getRecommendations: (userId) => request(`/api/recommendations/${userId}`),
  getLearningPath: (userId) => request(`/api/learning-path/${userId}`),
  updateLearningProgress: (payload) =>
    request('/api/learning-progress', { method: 'POST', body: JSON.stringify(payload) }),
  getIntegrationsStatus: () => request('/api/integrations/status'),

  // Dashboards & Assistant
  getLearnerDashboard: (userId) => request(`/api/dashboard/learner/${userId}`),
  getAdminDashboard: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.department) qs.set('department', params.department);
    if (params.job_role) qs.set('job_role', params.job_role);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/dashboard/admin${suffix}`);
  },
  askAssistant: (question, userId) =>
    request('/api/assistant/ask', { method: 'POST', body: JSON.stringify({ question, user_id: userId }) }),
};

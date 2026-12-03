import { handleStaticRequest } from './staticDemoEngine';

const API_BASE = import.meta.env.VITE_API_URL || '';
let useStaticFallback = false;

export function isStaticMode() {
  return useStaticFallback;
}

async function request(path, options = {}) {
  if (useStaticFallback && !path.startsWith('/api/auth/')) {
    return handleStaticRequest(path, options);
  }

  const token = localStorage.getItem('skillai_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      // Static hosts like Netlify return HTML 200/404 for unknown /api routes
      useStaticFallback = true;
      return handleStaticRequest(path, options);
    }

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      if (response.status === 404 && !API_BASE) {
        useStaticFallback = true;
        return handleStaticRequest(path, options);
      }
      throw new Error(data.detail || data.message || `Request failed (${response.status})`);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError' || err instanceof TypeError) {
      useStaticFallback = true;
      return handleStaticRequest(path, options);
    }
    throw err;
  }
}

export const api = {
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/api/auth/me'),

  getDepartments: () => request('/api/departments'),
  getRoles: () => request('/api/roles'),
  getProfile: (userId) => request(`/api/profile/${userId}`),
  saveProfile: (userId, payload) =>
    request(`/api/profile/${userId}`, { method: 'PUT', body: JSON.stringify(payload) }),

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

  getQuestions: () => request('/api/assessment/questions'),
  runAssessment: (payload) =>
    request('/api/assessment', { method: 'POST', body: JSON.stringify(payload) }),
  getAssessmentHistory: (userId) => request(`/api/assessment/${userId}`),

  analyzeSkillGap: (userId) =>
    request('/api/skill-gap/analyze', { method: 'POST', body: JSON.stringify({ user_id: userId }) }),
  getSkillGap: (userId) => request(`/api/skill-gap/${userId}`),

  generateRecommendations: (userId) =>
    request('/api/recommendations/generate', { method: 'POST', body: JSON.stringify({ user_id: userId }) }),
  getRecommendations: (userId) => request(`/api/recommendations/${userId}`),
  getLearningPath: (userId) => request(`/api/learning-path/${userId}`),
  updateLearningProgress: (payload) =>
    request('/api/learning-progress', { method: 'POST', body: JSON.stringify(payload) }),
  getIntegrationsStatus: () => request('/api/integrations/status'),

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

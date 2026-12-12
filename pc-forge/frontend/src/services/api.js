const rawApiBase = (import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api').trim().replace(/\/+$/, '');
const API_BASE = rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`;

// Helper to get stored auth token
const getToken = () => {
  return localStorage.getItem('forge_auth_token') || sessionStorage.getItem('forge_auth_token');
};

// Helper to attach headers with Token authentication if token is present
const getAuthHeaders = (extraHeaders = {}) => {
  const token = getToken();
  const headers = { ...extraHeaders };
  if (token) {
    headers['Authorization'] = `Token ${token}`;
  }
  return headers;
};

export const api = {
  getCategories: async () => {
    const res = await fetch(`${API_BASE}/categories/`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    return res.json();
  },

  getComponents: async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${API_BASE}/components/${query ? `?${query}` : ''}`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    return res.json();
  },

  getComponentById: async (id) => {
    const res = await fetch(`${API_BASE}/components/${id}/`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    return res.json();
  },

  checkCompatibility: async (componentIds) => {
    const res = await fetch(`${API_BASE}/compatibility/check/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ component_ids: componentIds }),
    });
    return res.json();
  },

  recommendBuild: async (budget, purpose) => {
    const res = await fetch(`${API_BASE}/recommendations/generate/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ budget, purpose }),
    });
    return res.json();
  },

  getSavedBuilds: async () => {
    const res = await fetch(`${API_BASE}/saved-builds/`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        return { unauthenticated: true };
      }
      return [];
    }
    return res.json();
  },

  saveBuild: async (buildData) => {
    const res = await fetch(`${API_BASE}/saved-builds/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(buildData),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { error: errData.error || errData.detail || "Failed to save build" };
    }
    return res.json();
  },

  getSavedBuildById: async (id) => {
    const res = await fetch(`${API_BASE}/saved-builds/${id}/`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) return null;
    return res.json();
  },

  updateSavedBuild: async (id, buildData) => {
    const res = await fetch(`${API_BASE}/saved-builds/${id}/`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(buildData),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return { error: errData.error || errData.detail || "Failed to update build" };
    }
    return res.json();
  },

  analyzeBuildWorkload: async (componentIds, purpose, budget = null) => {
    const res = await fetch(`${API_BASE}/builds/analyze-workload/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({
        component_ids: componentIds,
        purpose,
        budget
      }),
    });
    return res.json();
  },

  deleteSavedBuild: async (id) => {
    const res = await fetch(`${API_BASE}/saved-builds/${id}/`, {
      method: 'DELETE',
      headers: getAuthHeaders(),
      credentials: 'include',
    });
    return res.ok;
  },

  exportPdf: async (buildData) => {
    const res = await fetch(`${API_BASE}/reports/export-pdf/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify(buildData),
    });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PC_FORGE_${(buildData.title || 'build').replace(/\s+/g, '_')}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  },

  login: async (identifier, password) => {
    const res = await fetch(`${API_BASE}/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ identifier, password }),
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('forge_auth_token', data.token);
    }
    return data;
  },

  register: async ({ fullName, username, email, password, confirmPassword }) => {
    const res = await fetch(`${API_BASE}/auth/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        full_name: fullName,
        username,
        email,
        password,
        confirm_password: confirmPassword
      }),
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('forge_auth_token', data.token);
    }
    return data;
  },

  logout: async () => {
    try {
      await fetch(`${API_BASE}/auth/logout/`, {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        credentials: 'include',
      });
    } finally {
      localStorage.removeItem('forge_auth_token');
      sessionStorage.removeItem('forge_auth_token');
    }
    return { message: 'Logged out' };
  },

  getUserProfile: async () => {
    const res = await fetch(`${API_BASE}/auth/profile/`, {
      headers: getAuthHeaders(),
      credentials: 'include'
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        // Token is invalid or expired
        localStorage.removeItem('forge_auth_token');
        sessionStorage.removeItem('forge_auth_token');
      }
      return { user: null };
    }
    return res.json();
  },

  updateUserProfile: async ({ fullName, username, email }) => {
    const res = await fetch(`${API_BASE}/auth/profile/`, {
      method: 'PUT',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({
        full_name: fullName,
        username,
        email
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { error: data.error || data.detail || 'Failed to update profile' };
    }
    return data;
  },

  changePassword: async ({ currentPassword, newPassword, confirmPassword }) => {
    const res = await fetch(`${API_BASE}/auth/change-password/`, {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
      }),
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem('forge_auth_token', data.token);
    }
    if (!res.ok) {
      return { error: data.error || data.detail || 'Failed to change password' };
    }
    return data;
  }
};

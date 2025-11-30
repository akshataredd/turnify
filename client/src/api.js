import axios from "axios";

const API_URL = "http://localhost:5000/api";

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json"
  }
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  getProfile: () => api.get("/auth/me")
};

// Groups API
export const groupsAPI = {
  create: (data) => api.post("/groups", data),
  getAll: () => api.get("/groups"),
  getById: (id) => api.get(`/groups/${id}`),
  join: (inviteCode) => api.post("/groups/join", { inviteCode }),
  getLeaderboard: (id) => api.get(`/groups/${id}/leaderboard`),
  addMember: (id, data) => api.post(`/groups/${id}/add-member`, data),
  removeMember: (id, memberId) => api.delete(`/groups/${id}/members/${memberId}`)
};

// Tasks API
export const tasksAPI = {
  create: (data) => api.post("/tasks", data),
  getByGroup: (groupId) => api.get(`/tasks/group/${groupId}`),
  getMyAssignments: () => api.get("/tasks/my-assignments"),
  getAllGroupAssignments: () => api.get("/tasks/all-group-assignments"),
  getGroupAssignments: (groupId) => api.get(`/tasks/assignments/group/${groupId}`),
  completeAssignment: (id, notes) => api.put(`/tasks/assignments/${id}/complete`, { notes }),
  deleteTask: (id) => api.delete(`/tasks/${id}`)
};

export default api;

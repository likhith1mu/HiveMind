import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || '/api',
  timeout: 10000
});

// Attach token to every request
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('hm_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401
API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('hm_token');
      localStorage.removeItem('hm_user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (data) => API.post('/auth/register', data);
export const login = (data) => API.post('/auth/login', data);
export const getMe = () => API.get('/auth/me');

// Profiles
export const getProfile = (username) => API.get(`/profiles/${username}`);
export const updateProfile = (data) => API.put('/profiles/me', data);
export const listProfiles = (params) => API.get('/profiles', { params });

// Posts
export const getPosts = (params) => API.get('/posts', { params });
export const getPost = (id) => API.get(`/posts/${id}`);
export const createPost = (data) => API.post('/posts', data);
export const updatePost = (id, data) => API.put(`/posts/${id}`, data);
export const deletePost = (id) => API.delete(`/posts/${id}`);
export const votePost = (id, vote_type) => API.post(`/posts/${id}/vote`, { vote_type });
export const addComment = (postId, data) => API.post(`/posts/${postId}/comments`, data);
export const acceptSolution = (postId, commentId) =>
  API.put(`/posts/${postId}/comments/${commentId}/accept`);

export default API;

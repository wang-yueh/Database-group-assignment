import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3003/api',
});

// 登录
export const loginApi = (userId, password) => api.post('/login', { userId, password });
// 注册
export const registerApi = (data) => api.post('/register', data);

// 用户指标
export const getUserApi = (userId) => api.get(`/user/${userId}`);
export const updateUserApi = (userId, data) => api.put(`/user/${userId}`, data);

// 膳食
export const getDietApi = (userId) => api.get(`/diet/${userId}`);
export const addDietApi = (data) => api.post('/diet', data);
export const updateDietApi = (id, data) => api.put(`/diet/${id}`, data);
export const deleteDietApi = (id) => api.delete(`/diet/${id}`);

// 运动
export const getExerciseApi = (userId) => api.get(`/exercise/${userId}`);
export const addExerciseApi = (data) => api.post('/exercise', data);
export const deleteExerciseApi = (id) => api.delete(`/exercise/${id}`);

// 目标
export const getGoalsApi = (userId) => api.get(`/goals/${userId}`);
export const updateGoalsApi = (userId, data) => api.put(`/goals/${userId}`, data);

// 账户注销
export const deleteUserApi = (userId) => api.delete(`/user/${userId}`);
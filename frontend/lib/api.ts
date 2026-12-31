import axios from 'axios';
import type { Session, Task, TaskFields, User } from './models';

export const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api';

const api = axios.create({
  baseURL: apiBaseUrl,
  timeout: 20000,
});

function authorization(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

export function login(email: string, password: string) {
  return api.post<Session>('/auth/login', { email, password }).then(({ data }) => data);
}

export function listUsers(signal?: AbortSignal) {
  return api.get<User[]>('/users', { signal }).then(({ data }) => data);
}

export function listTasks(signal?: AbortSignal) {
  return api.get<Task[]>('/tasks', { signal }).then(({ data }) => data);
}

export function createTask(fields: TaskFields, token: string) {
  return api.post<Task>('/tasks', fields, authorization(token)).then(({ data }) => data);
}

export function updateTask(id: number, fields: Partial<TaskFields>, token: string) {
  return api.put<Task>(`/tasks/${id}`, fields, authorization(token)).then(({ data }) => data);
}

export function deleteTask(id: number, token: string) {
  return api.delete(`/tasks/${id}`, authorization(token));
}

export function isUnauthorized(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const detail: unknown = error.response?.data?.detail;
  return typeof detail === 'string' ? detail : fallback;
}

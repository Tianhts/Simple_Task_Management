'use client';

import React, { useState, useEffect, useCallback, useRef, useSyncExternalStore } from 'react';
import axios from 'axios';
import {
  CheckCircle2, Clock, AlertCircle, Plus, Trash2, Edit3,
  User, Calendar, LogOut, Bot, Send, X, Sparkles, Filter, Search
} from 'lucide-react';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 20000,
});

const taskStatuses = ['Todo', 'In Progress', 'Done'] as const;
type TaskStatus = (typeof taskStatuses)[number];

interface UserItem {
  id: number;
  name: string;
  email: string;
}

interface TaskItem {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: string | null;
  assignee_id: number | null;
  assignee?: UserItem | null;
  created_at: string;
}

interface LoginResponse {
  access_token: string;
  user: UserItem;
}

const sessionEvent = 'moonlay-session-change';

function subscribeToSession(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener(sessionEvent, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(sessionEvent, listener);
  };
}

function getSessionSnapshot() {
  try {
    const token = localStorage.getItem('moonlay_token');
    const user = localStorage.getItem('moonlay_user');
    return token && user ? JSON.stringify([token, user]) : null;
  } catch {
    return null;
  }
}

function parseSession(snapshot: string | null): LoginResponse | null {
  if (!snapshot) return null;
  try {
    const [accessToken, savedUser] = JSON.parse(snapshot) as [string, string];
    const user: UserItem = JSON.parse(savedUser);
    return user && typeof user.name === 'string' ? { access_token: accessToken, user } : null;
  } catch {
    return null;
  }
}

function errorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) return fallback;
  const detail = error.response?.data?.detail;
  return typeof detail === 'string' ? detail : fallback;
}

export default function Home() {
  const session = parseSession(useSyncExternalStore(subscribeToSession, getSessionSnapshot, () => null));
  const token = session?.access_token;
  const currentUser = session?.user;
  const loginEmailRef = useRef<HTMLInputElement>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Task & User State
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [usersError, setUsersError] = useState('');
  const [taskError, setTaskError] = useState('');
  const [pendingTaskAction, setPendingTaskAction] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Modal State (Create / Edit)
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formStatus, setFormStatus] = useState<TaskStatus>('Todo');
  const [formDeadline, setFormDeadline] = useState('');
  const [formAssigneeId, setFormAssigneeId] = useState<number | ''>('');
  const [formError, setFormError] = useState('');
  const taskDialogRef = useRef<HTMLDialogElement>(null);

  // AI Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ sender: 'user' | 'bot'; text: string }>>([
    { sender: 'bot', text: 'Halo! Saya AI Assistant Task Management Moonlay. Ada yang bisa saya bantu terkait data tugas di sistem ini?' }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatLogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isModalOpen) taskDialogRef.current?.showModal();
  }, [isModalOpen]);

  useEffect(() => {
    const log = chatLogRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [isChatOpen, chatMessages, chatLoading]);

  const fetchUsers = useCallback((signal?: AbortSignal) => {
    return api.get<UserItem[]>('/users', { signal })
      .then(({ data }) => {
        setUsers(data);
        setUsersError('');
      })
      .catch((error: unknown) => {
        if (!axios.isCancel(error)) setUsersError('Daftar assignee gagal dimuat.');
      });
  }, []);

  const fetchTasks = useCallback((signal?: AbortSignal) => {
    return api.get<TaskItem[]>('/tasks', { signal })
      .then(({ data }) => {
        setTasks(data);
        setLoadError('');
      })
      .catch((error: unknown) => {
        if (!axios.isCancel(error)) setLoadError('Daftar task gagal dimuat. Coba lagi setelah API tersedia.');
      })
      .finally(() => {
        if (!signal?.aborted) setLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchUsers(controller.signal);
    void fetchTasks(controller.signal);
    return () => controller.abort();
  }, [fetchUsers, fetchTasks]);

  // Handle Login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await api.post<LoginResponse>('/auth/login', {
        email: loginEmail.trim(),
        password: loginPassword,
      });
      const { access_token, user } = res.data;
      localStorage.setItem('moonlay_user', JSON.stringify(user));
      localStorage.setItem('moonlay_token', access_token);
      window.dispatchEvent(new Event(sessionEvent));
      setLoginPassword('');
    } catch (error) {
      const invalidCredentials = axios.isAxiosError(error) && error.response?.status === 401;
      setAuthError(invalidCredentials ? 'Email atau kata sandi salah.' : 'Tidak dapat masuk. Coba lagi.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('moonlay_token');
    localStorage.removeItem('moonlay_user');
    window.dispatchEvent(new Event(sessionEvent));
  };

  const requireLogin = () => {
    if (token) return true;
    setAuthError('Masuk untuk menambah atau mengubah task.');
    loginEmailRef.current?.focus();
    return false;
  };

  const handleTaskError = (error: unknown, fallback: string, report: (message: string) => void) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      handleLogout();
      setIsModalOpen(false);
      setAuthError('Sesi Anda telah berakhir. Silakan masuk kembali.');
      return;
    }
    report(errorMessage(error, fallback));
  };

  // Open Create Modal
  const openCreateModal = () => {
    if (!requireLogin()) return;
    setEditingTask(null);
    setFormTitle('');
    setFormDesc('');
    setFormStatus('Todo');
    setFormDeadline('');
    setFormAssigneeId('');
    setFormError('');
    setIsModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (task: TaskItem) => {
    if (!requireLogin()) return;
    setEditingTask(task);
    setFormTitle(task.title);
    setFormDesc(task.description || '');
    setFormStatus(task.status);
    setFormDeadline(task.deadline ? task.deadline.split('T')[0] : '');
    setFormAssigneeId(task.assignee_id ?? '');
    setFormError('');
    setIsModalOpen(true);
  };

  // Submit Create / Edit Task
  const handleSaveTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLogin() || pendingTaskAction) return;

    const title = formTitle.trim();
    if (!title) {
      setFormError('Judul task wajib diisi.');
      return;
    }

    const payload = {
      title,
      description: formDesc.trim() || null,
      status: formStatus,
      deadline: formDeadline || null,
      assignee_id: formAssigneeId === '' ? null : formAssigneeId,
    };

    const headers = { Authorization: `Bearer ${token}` };

    setPendingTaskAction(true);
    setFormError('');
    setTaskError('');
    try {
      const { data: savedTask } = editingTask
        ? await api.put<TaskItem>(`/tasks/${editingTask.id}`, payload, { headers })
        : await api.post<TaskItem>('/tasks', payload, { headers });
      setTasks((items) => editingTask
        ? items.map((task) => task.id === savedTask.id ? savedTask : task)
        : [savedTask, ...items]);
      setIsModalOpen(false);
    } catch (error) {
      handleTaskError(error, 'Gagal menyimpan task. Periksa isian dan coba lagi.', setFormError);
    } finally {
      setPendingTaskAction(false);
    }
  };

  // Quick Change Status
  const handleQuickStatusChange = async (taskId: number, newStatus: TaskStatus) => {
    if (!requireLogin() || pendingTaskAction) return;
    setPendingTaskAction(true);
    setTaskError('');
    try {
      const { data: updatedTask } = await api.put<TaskItem>(
        `/tasks/${taskId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTasks((items) => items.map((task) => task.id === taskId ? updatedTask : task));
    } catch (error) {
      handleTaskError(error, 'Gagal memperbarui status.', setTaskError);
    } finally {
      setPendingTaskAction(false);
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId: number) => {
    if (!requireLogin() || pendingTaskAction) return;
    if (!confirm('Apakah Anda yakin ingin menghapus task ini?')) return;

    setPendingTaskAction(true);
    setTaskError('');
    try {
      await api.delete(`/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks((items) => items.filter((task) => task.id !== taskId));
    } catch (error) {
      handleTaskError(error, 'Gagal menghapus task.', setTaskError);
    } finally {
      setPendingTaskAction(false);
    }
  };

  // Send Message to AI Chatbot
  const handleSendChat = async (msgToSend?: string) => {
    const message = (msgToSend || chatInput).trim();
    if (!message || chatLoading) return;

    const newHistory = [...chatMessages, { sender: 'user' as const, text: message }];
    setChatMessages(newHistory);
    if (!msgToSend) setChatInput('');
    setChatLoading(true);

    try {
      const res = await api.post<{ reply: string }>('/chatbot', { message });
      setChatMessages([...newHistory, { sender: 'bot', text: res.data.reply }]);
    } catch {
      setChatMessages([
        ...newHistory,
        { sender: 'bot', text: 'Layanan AI Assistant gagal merespons. Coba lagi.' },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // Filter Tasks
  const query = searchQuery.trim().toLowerCase();
  const filteredTasks = tasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(query) ||
      t.description?.toLowerCase().includes(query) ||
      t.assignee?.name.toLowerCase().includes(query);
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const countTodo = tasks.filter((t) => t.status === 'Todo').length;
  const countInProgress = tasks.filter((t) => t.status === 'In Progress').length;
  const countDone = tasks.filter((t) => t.status === 'Done').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* NAVBAR */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              M
            </div>
            <div>
              <h1 className="font-bold text-lg text-slate-900 leading-tight">Moonlay TaskFlow</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3 bg-slate-100 py-1.5 px-3 rounded-full text-sm">
                <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-semibold">
                  {currentUser.name[0]}
                </div>
                <span className="font-medium text-slate-700 hidden sm:inline">{currentUser.name}</span>
                <button
                  onClick={handleLogout}
                  className="text-slate-400 hover:text-red-500 transition ml-1"
                  aria-label="Keluar"
                  title="Keluar"
                >
                  <LogOut size={16} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setLoginEmail('septian@moonlay.com');
                  setLoginPassword('password123');
                  setAuthError('');
                  loginEmailRef.current?.focus();
                }}
                className="text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 font-semibold px-3 py-1.5 rounded-lg transition"
              >
                Isi akun demo
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* LOGIN CARD JIKA BELUM LOGIN */}
        {!currentUser && (
          <div className="mb-8 p-6 bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl font-bold">Masuk untuk Kelola Task</h2>
              <p className="text-blue-100 text-sm">
                Lihat daftar task dan tanya AI Assistant sebagai tamu. Masuk untuk menambah, mengubah, atau menghapus task.
              </p>
            </div>

            <form onSubmit={handleLogin} className="w-full md:w-auto grid sm:grid-cols-[1fr_1fr_auto] gap-2 bg-white/10 p-3 rounded-xl backdrop-blur-md">
              <input
                ref={loginEmailRef}
                type="email"
                aria-label="Email"
                autoComplete="username"
                placeholder="Email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="min-w-0 px-3 py-2 rounded-lg bg-white text-slate-800 text-sm placeholder:text-slate-400"
              />
              <input
                type="password"
                aria-label="Kata sandi"
                autoComplete="current-password"
                placeholder="Kata sandi"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                className="min-w-0 px-3 py-2 rounded-lg bg-white text-slate-800 text-sm placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={authLoading}
                className="px-4 py-2 bg-white text-blue-600 font-bold rounded-lg hover:bg-blue-50 transition text-sm whitespace-nowrap shadow"
              >
                {authLoading ? 'Masuk...' : 'Masuk'}
              </button>
            </form>
          </div>
        )}

        {authError && (
          <div role="alert" className="mb-6 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{authError}</span>
          </div>
        )}

        {/* STATS OVERVIEW */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Task</span>
            <div className="text-2xl font-black text-slate-800 mt-1">{tasks.length}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-amber-100 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Todo</span>
              <AlertCircle size={18} className="text-amber-500" />
            </div>
            <div className="text-2xl font-black text-slate-800 mt-1">{countTodo}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-blue-100 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">In Progress</span>
              <Clock size={18} className="text-blue-500" />
            </div>
            <div className="text-2xl font-black text-slate-800 mt-1">{countInProgress}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl border border-emerald-100 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Done</span>
              <CheckCircle2 size={18} className="text-emerald-500" />
            </div>
            <div className="text-2xl font-black text-slate-800 mt-1">{countDone}</div>
          </div>
        </div>

        {/* ACTION BAR: SEARCH, FILTER, CREATE BUTTON */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
          <div className="flex flex-1 w-full md:w-auto flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative w-full sm:max-w-sm">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Cari task"
                placeholder="Cari task, deskripsi, atau assignee..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 transition shadow-sm"
              />
            </div>

            <div role="group" aria-label="Filter status" className="flex w-fit flex-wrap items-center gap-1 bg-white p-1 border border-slate-200 rounded-xl shadow-sm text-xs font-medium">
              {(['All', ...taskStatuses] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  aria-pressed={statusFilter === st}
                  className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap ${statusFilter === st ? 'bg-blue-600 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                >
                  {st === 'All' ? 'Semua' : st}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={openCreateModal}
            disabled={loading || Boolean(loadError) || pendingTaskAction}
            className="w-full md:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-4 py-2.5 rounded-xl transition text-sm shadow-md shadow-blue-500/20 disabled:opacity-50"
          >
            <Plus size={18} />
            <span>Tambah Task Baru</span>
          </button>
        </div>

        {taskError && (
          <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {taskError}
          </p>
        )}

        {/* TASK LIST (CARDS) */}
        {loading ? (
          <div role="status" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            <span className="sr-only">Memuat task...</span>
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white p-6 rounded-2xl border border-slate-200 animate-pulse space-y-4">
                <div className="h-4 bg-slate-200 rounded w-1/3"></div>
                <div className="h-6 bg-slate-200 rounded w-3/4"></div>
                <div className="h-12 bg-slate-100 rounded"></div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="bg-white border border-red-200 rounded-2xl p-8 text-center text-slate-700">
            <p role="alert">{loadError}</p>
            <button
              onClick={() => {
                setLoading(true);
                void fetchTasks();
                void fetchUsers();
              }}
              className="mt-3 text-sm font-semibold text-blue-700 hover:underline"
            >
              Muat ulang task
            </button>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-500">
            <Filter size={36} className="mx-auto text-slate-300 mb-3" />
            <p className="font-semibold text-base">Tidak ada task yang ditemukan</p>
            <p className="text-sm text-slate-600 mt-1">{tasks.length ? 'Coba ubah kata kunci atau filter status.' : 'Mulai dengan menambah task baru.'}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Status Dropdown & Action Buttons */}
                  <div className="flex items-center justify-between mb-3">
                    <select
                      value={task.status}
                      aria-label={`Status ${task.title}`}
                      onChange={(e) => handleQuickStatusChange(task.id, e.target.value as TaskStatus)}
                      disabled={pendingTaskAction}
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full cursor-pointer border disabled:opacity-60 ${task.status === 'Done'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : task.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                    >
                      {taskStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(task)}
                        aria-label={`Edit ${task.title}`}
                        disabled={pendingTaskAction}
                        className="p-1.5 text-slate-500 hover:text-blue-600 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                        title="Edit Task"
                      >
                        <Edit3 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        aria-label={`Hapus ${task.title}`}
                        disabled={pendingTaskAction}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-slate-50 transition disabled:opacity-50"
                        title="Hapus Task"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <h3 className="font-bold text-slate-900 text-base mb-2 leading-snug wrap-break-word">{task.title}</h3>
                  <p className="text-slate-600 text-sm leading-relaxed mb-4 whitespace-pre-wrap wrap-break-word">
                    {task.description || <span className="text-slate-400 italic">Tidak ada deskripsi</span>}
                  </p>
                </div>

                {/* Footer: Assignee & Deadline */}
                <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-2 items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <User size={14} className="text-slate-400" />
                    <span className="font-medium text-slate-700">
                      {task.assignee ? task.assignee.name : 'Belum ditugaskan'}
                    </span>
                  </div>

                  {task.deadline && (
                    <div className="flex items-center gap-1.5">
                      <Calendar size={14} className="text-slate-400" />
                      <time dateTime={task.deadline}>{task.deadline}</time>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* MODAL TAMBAH / EDIT TASK */}
      {isModalOpen && (
        <dialog
          ref={taskDialogRef}
          aria-labelledby="task-dialog-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pendingTaskAction) setIsModalOpen(false);
          }}
          className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white text-slate-900 shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
        >
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 id="task-dialog-title" className="font-bold text-slate-900 text-lg">
              {editingTask ? 'Edit Task' : 'Tambah Task Baru'}
            </h3>
            <button
              onClick={() => setIsModalOpen(false)}
              aria-label="Tutup formulir task"
              disabled={pendingTaskAction}
              className="text-slate-400 hover:text-slate-600 p-1"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSaveTask} className="p-6 space-y-4">
            <div>
              <label htmlFor="task-title" className="block text-xs font-bold text-slate-700 uppercase mb-1">Judul Task *</label>
              <input
                id="task-title"
                type="text"
                required
                autoFocus
                maxLength={200}
                placeholder="Misal: Slicing Halaman Dashboard"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="task-description" className="block text-xs font-bold text-slate-700 uppercase mb-1">Deskripsi</label>
              <textarea
                id="task-description"
                rows={3}
                placeholder="Deskripsi detail tugas..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="task-status" className="block text-xs font-bold text-slate-700 uppercase mb-1">Status</label>
                <select
                  id="task-status"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
                  className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-white"
                >
                  {taskStatuses.map((status) => <option key={status}>{status}</option>)}
                </select>
              </div>

              <div>
                <label htmlFor="task-deadline" className="block text-xs font-bold text-slate-700 uppercase mb-1">Deadline</label>
                <input
                  id="task-deadline"
                  type="date"
                  value={formDeadline}
                  onChange={(e) => setFormDeadline(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-white"
                />
              </div>
            </div>

            {/* DROPDOWN ASSIGNEE DARI API */}
            <div>
              <label htmlFor="task-assignee" className="block text-xs font-bold text-slate-700 uppercase mb-1">
                Assignee
              </label>
              <select
                id="task-assignee"
                value={formAssigneeId}
                onChange={(e) => setFormAssigneeId(e.target.value ? Number(e.target.value) : '')}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm outline-none focus:border-blue-500 bg-white"
              >
                <option value="">Belum ditugaskan</option>
                {editingTask?.assignee && !users.some((user) => user.id === editingTask.assignee_id) && (
                  <option value={editingTask.assignee.id}>{editingTask.assignee.name}</option>
                )}
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
              {usersError && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-red-700">
                  <p role="alert">{usersError}</p>
                  <button type="button" className="font-semibold underline" onClick={() => void fetchUsers()}>
                    Muat ulang assignee
                  </button>
                </div>
              )}
            </div>

            {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}

            <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                disabled={pendingTaskAction}
                className="px-4 py-2 border border-slate-200 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={pendingTaskAction}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-sm transition shadow-md shadow-blue-500/20 disabled:opacity-50"
              >
                {pendingTaskAction ? 'Menyimpan...' : editingTask ? 'Perbarui Task' : 'Simpan Task'}
              </button>
            </div>
          </form>
        </dialog>
      )}

      {/* FLOATING AI CHATBOT WIDGET (BONUS NILAI PLUS) */}
      <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
        {!isChatOpen && (
          <button
            onClick={() => setIsChatOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 text-white px-4 py-3 rounded-full shadow-2xl transition duration-200 font-semibold text-sm group"
          >
            <Bot size={20} />
            <span>Tanya AI Task</span>
            <Sparkles size={16} className="text-yellow-300" />
          </button>
        )}

        {isChatOpen && (
          <section aria-label="AI Task Assistant" className="bg-white rounded-2xl w-[min(400px,calc(100vw_-_2rem))] h-[min(520px,calc(100dvh_-_2rem))] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Header Chat */}
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                  <Bot size={18} />
                </div>
                <div>
                  <h2 className="font-bold text-sm leading-tight">AI Task Assistant</h2>
                </div>
              </div>
              <button aria-label="Tutup AI Task Assistant" onClick={() => setIsChatOpen(false)} className="text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>

            {/* Quick Prompt Suggestions */}
            <div className="p-2.5 bg-slate-50 border-b border-slate-100 flex gap-1.5 overflow-x-auto text-[11px]">
              <button
                onClick={() => handleSendChat('Tampilkan semua task yang statusnya belum selesai.')}
                disabled={chatLoading}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-full whitespace-nowrap hover:bg-blue-50 hover:text-blue-600 transition disabled:opacity-50"
              >
                Task belum selesai?
              </button>
              <button
                onClick={() => handleSendChat('Berapa jumlah task yang sudah selesai?')}
                disabled={chatLoading}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-full whitespace-nowrap hover:bg-blue-50 hover:text-blue-600 transition disabled:opacity-50"
              >
                Berapa yang selesai?
              </button>
              <button
                onClick={() => handleSendChat('Tugas apa saja yang deadlinenya hari ini?')}
                disabled={chatLoading}
                className="px-2.5 py-1 bg-white border border-slate-200 rounded-full whitespace-nowrap hover:bg-blue-50 hover:text-blue-600 transition disabled:opacity-50"
              >
                Deadline hari ini?
              </button>
            </div>

            {/* Chat Body */}
            <div ref={chatLogRef} role="log" aria-label="Percakapan" className="flex-1 p-4 overflow-y-auto space-y-3 text-sm">
              {chatMessages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl whitespace-pre-line wrap-break-word text-xs sm:text-sm leading-relaxed ${msg.sender === 'user'
                        ? 'bg-blue-600 text-white rounded-br-none'
                        : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-200'
                      }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 text-slate-500 p-3 rounded-2xl rounded-bl-none text-xs flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
                    <span>Sedang memproses data task...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={(event) => {
              event.preventDefault();
              void handleSendChat();
            }} className="p-3 border-t border-slate-100 flex items-center gap-2">
              <input
                type="text"
                aria-label="Pertanyaan seputar task"
                maxLength={2000}
                placeholder="Ketik pertanyaan seputar task..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="min-w-0 flex-1 px-3.5 py-2 border border-slate-200 rounded-xl text-xs outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                aria-label="Kirim pertanyaan"
                disabled={chatLoading || !chatInput.trim()}
                className="p-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition disabled:opacity-50"
              >
                <Send size={16} />
              </button>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}

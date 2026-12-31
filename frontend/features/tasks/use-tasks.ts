import { useEffect, useState } from 'react';
import { createTask, deleteTask, listTasks, listUsers, updateTask } from '@/lib/api';
import type { Task, TaskFields, TaskStatus, User } from '@/lib/models';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [taskAttempt, setTaskAttempt] = useState(0);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersError, setUsersError] = useState('');
  const [usersAttempt, setUsersAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    listTasks(controller.signal)
      .then((items) => {
        setTasks(items);
        setLoadError('');
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError('Daftar task gagal dimuat. Coba lagi setelah API tersedia.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [taskAttempt]);

  useEffect(() => {
    const controller = new AbortController();
    listUsers(controller.signal)
      .then((items) => {
        setUsers(items);
        setUsersError('');
      })
      .catch(() => {
        if (!controller.signal.aborted) setUsersError('Daftar assignee gagal dimuat.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setUsersLoading(false);
      });
    return () => controller.abort();
  }, [usersAttempt]);

  function reloadUsers() {
    setUsersLoading(true);
    setUsersError('');
    setUsersAttempt((attempt) => attempt + 1);
  }

  function reloadTasks() {
    setLoading(true);
    setTaskAttempt((attempt) => attempt + 1);
    reloadUsers();
  }

  function replaceTask(updated: Task) {
    setTasks((items) => items.map((task) => task.id === updated.id ? updated : task));
  }

  async function save(id: number | undefined, fields: TaskFields, token: string) {
    if (id === undefined) {
      const task = await createTask(fields, token);
      setTasks((items) => [task, ...items]);
      return;
    }
    replaceTask(await updateTask(id, fields, token));
  }

  async function changeStatus(id: number, status: TaskStatus, token: string) {
    replaceTask(await updateTask(id, { status }, token));
  }

  async function remove(id: number, token: string) {
    await deleteTask(id, token);
    setTasks((items) => items.filter((task) => task.id !== id));
  }

  return {
    tasks, loading, loadError, reloadTasks,
    users, usersLoading, usersError, reloadUsers,
    save, changeStatus, remove,
  };
}

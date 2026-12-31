'use client';

import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { AuthAlert, DashboardHeader, LoginForm } from '@/features/auth/auth-panel';
import { useSession } from '@/features/auth/use-session';
import { ChatWidget } from '@/features/chat/chat-widget';
import { TaskBoard } from '@/features/tasks/task-board';
import { TaskDialog } from '@/features/tasks/task-dialog';
import { TaskStats } from '@/features/tasks/task-stats';
import { useTasks } from '@/features/tasks/use-tasks';
import { errorMessage, isUnauthorized } from '@/lib/api';
import type { Task, TaskFields, TaskStatus } from '@/lib/models';

interface Editor {
  task: Task | null;
  token: string;
}

export function TaskDashboard() {
  const auth = useSession();
  const board = useTasks();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [taskError, setTaskError] = useState('');
  const [pending, setPending] = useState(false);
  const actionInProgress = useRef(false);
  const chatExampleTask = board.tasks.find((task) => task.assignee) ?? board.tasks[0];

  function openEditor(task: Task | null) {
    if (board.loading || actionInProgress.current) return;
    const token = auth.requireToken();
    if (token) setEditor({ task, token });
  }

  async function runTaskAction(
    token: string,
    action: () => Promise<void>,
    fallback: string,
    reportError: (message: string) => void = setTaskError,
  ) {
    if (board.loading || actionInProgress.current) return;
    actionInProgress.current = true;
    setPending(true);
    setTaskError('');
    try {
      await action();
    } catch (error) {
      if (isUnauthorized(error)) {
        auth.expireToken(token);
        setEditor((current) => current?.token === token ? null : current);
      } else {
        reportError(errorMessage(error, fallback));
      }
    } finally {
      actionInProgress.current = false;
      setPending(false);
    }
  }

  async function saveTask(fields: TaskFields, reportError: (message: string) => void) {
    if (!editor) return;
    const token = auth.requireToken();
    if (token !== editor.token) return;
    await runTaskAction(token, async () => {
      await board.save(editor.task?.id, fields, token);
      setEditor((current) => current === editor ? null : current);
    }, 'Gagal menyimpan task. Periksa isian dan coba lagi.', reportError);
  }

  function changeStatus(id: number, status: TaskStatus) {
    const token = auth.requireToken();
    if (token) {
      void runTaskAction(token, () => board.changeStatus(id, status, token), 'Gagal memperbarui status.');
    }
  }

  function deleteTask(id: number) {
    const token = auth.requireToken();
    if (!token || actionInProgress.current) return;
    if (confirm('Apakah Anda yakin ingin menghapus task ini?')) {
      void runTaskAction(token, () => board.remove(id, token), 'Gagal menghapus task.');
    }
  }

  function logout() {
    setEditor(null);
    auth.logout();
  }

  return (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <DashboardHeader user={auth.session?.user} onLogout={logout} />
      <main className="mx-auto grid max-w-[74rem] gap-6 px-4 pt-6 pb-28 sm:px-6 sm:pt-9 lg:gap-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl leading-tight font-semibold tracking-tight sm:text-4xl">Ruang kerja</h1>
          <button
            type="button"
            onClick={() => openEditor(null)}
            disabled={board.loading || Boolean(board.loadError) || pending}
            className="app-button bg-accent text-white shadow-sm hover:bg-accent-strong"
          >
            <Plus size={18} aria-hidden="true" />
            Tambah Task Baru
          </button>
        </div>
        <TaskStats tasks={board.tasks} ready={!board.loading && !board.loadError} />
        {!auth.session && (
          <LoginForm {...auth.loginForm} error={auth.error} onFillDemo={auth.fillDemoAccount} />
        )}
        {auth.session && auth.error && <AuthAlert message={auth.error} />}
        <TaskBoard
          tasks={board.tasks}
          loading={board.loading}
          loadError={board.loadError}
          taskError={taskError}
          pending={pending}
          onReload={board.reloadTasks}
          onEdit={openEditor}
          onChangeStatus={changeStatus}
          onDelete={deleteTask}
        />
      </main>
      {editor && auth.session?.access_token === editor.token && (
        <TaskDialog
          editingTask={editor.task}
          users={board.users}
          usersLoading={board.usersLoading}
          usersError={board.usersError}
          onReloadUsers={board.reloadUsers}
          pending={pending}
          onSave={saveTask}
          onClose={() => setEditor(null)}
        />
      )}
      <ChatWidget isSignedIn={Boolean(auth.session)} exampleTaskTitle={chatExampleTask?.title} />
    </div>
  );
}

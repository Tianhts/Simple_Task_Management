import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import { taskStatuses, type Task, type TaskFields, type TaskStatus, type User } from '@/lib/models';

interface TaskDialogProps {
  editingTask: Task | null;
  users: User[];
  usersLoading: boolean;
  usersError: string;
  onReloadUsers: () => void;
  pending: boolean;
  onSave: (payload: TaskFields, showError: (message: string) => void) => Promise<void>;
  onClose: () => void;
}

export function TaskDialog({
  editingTask, users, usersLoading, usersError, onReloadUsers, pending, onSave, onClose,
}: TaskDialogProps) {
  const taskDialogRef = useRef<HTMLDialogElement>(null);
  const [formTitle, setFormTitle] = useState(editingTask?.title ?? '');
  const [formDesc, setFormDesc] = useState(editingTask?.description ?? '');
  const [formStatus, setFormStatus] = useState<TaskStatus>(editingTask?.status ?? 'Todo');
  const [formDeadline, setFormDeadline] = useState(editingTask?.deadline?.split('T')[0] ?? '');
  const [formAssigneeId, setFormAssigneeId] = useState<number | ''>(editingTask?.assignee_id ?? '');
  const [formError, setFormError] = useState('');
  const existingAssigneeId = editingTask?.assignee_id;
  const showExistingAssignee = existingAssigneeId != null && !users.some((user) => user.id === existingAssigneeId);

  useEffect(() => {
    const dialog = taskDialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function handleSaveTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const title = formTitle.trim();
    if (!title) {
      setFormError('Judul task wajib diisi.');
      return;
    }

    setFormError('');
    await onSave({
      title,
      description: formDesc.trim() || null,
      status: formStatus,
      deadline: formDeadline || null,
      assignee_id: formAssigneeId === '' ? null : formAssigneeId,
    }, setFormError);
  }

  return (
    <dialog
      ref={taskDialogRef}
      aria-labelledby="task-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onClose();
      }}
      className="m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border border-line bg-surface text-ink shadow-2xl backdrop:bg-slate-900/50"
    >
      <div className="flex items-center justify-between gap-3 border-b border-line bg-canvas px-4 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-strong">
            {editingTask ? <Pencil size={18} /> : <Plus size={20} />}
          </div>
          <h2 id="task-dialog-title" className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
            {editingTask ? 'Edit Task' : 'Tambah Task Baru'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup formulir task"
          disabled={pending}
          className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink disabled:opacity-55"
        >
          <X size={19} aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSaveTask} className="space-y-4 p-4 sm:p-6">
        <div>
          <label htmlFor="task-title" className="mb-1.5 block text-sm font-medium">Judul Task *</label>
          <input
            id="task-title"
            type="text"
            required
            autoFocus
            maxLength={200}
            placeholder="Judul singkat task"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            className="app-field placeholder:text-muted"
          />
        </div>

        <div>
          <label htmlFor="task-description" className="mb-1.5 block text-sm font-medium">Deskripsi</label>
          <textarea
            id="task-description"
            rows={3}
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            className="app-field resize-y"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-status" className="mb-1.5 block text-sm font-medium">Status</label>
            <select
              id="task-status"
              value={formStatus}
              onChange={(e) => setFormStatus(e.target.value as TaskStatus)}
              className="app-field"
            >
              {taskStatuses.map((status) => <option key={status}>{status}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="task-deadline" className="mb-1.5 block text-sm font-medium">Deadline</label>
            <input
              id="task-deadline"
              type="date"
              value={formDeadline}
              onChange={(e) => setFormDeadline(e.target.value)}
              className="app-field"
            />
          </div>
        </div>

        <div>
          <label htmlFor="task-assignee" className="mb-1.5 block text-sm font-medium">
            Assignee
          </label>
          <select
            id="task-assignee"
            disabled={usersLoading}
            value={formAssigneeId}
            onChange={(e) => setFormAssigneeId(e.target.value ? Number(e.target.value) : '')}
            className="app-field"
          >
            <option value="">Belum ditugaskan</option>
            {showExistingAssignee && (
              <option value={existingAssigneeId}>{editingTask?.assignee?.name ?? `Assignee #${existingAssigneeId}`}</option>
            )}
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.email})
              </option>
            ))}
          </select>
          {usersLoading && <p role="status" className="mt-2 text-xs text-muted">Memuat daftar assignee...</p>}
          {usersError && (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-red-700">
              <p role="alert">{usersError}</p>
              <button type="button" className="font-semibold underline" onClick={onReloadUsers}>
                Muat ulang assignee
              </button>
            </div>
          )}
        </div>

        {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{formError}</p>}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            className="app-button border-field-line text-ink hover:bg-canvas"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={pending}
            className="app-button bg-accent text-white hover:bg-accent-strong"
          >
            {pending ? 'Menyimpan...' : editingTask ? 'Perbarui Task' : 'Simpan Task'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

import { CalendarDays, ChevronDown, Pencil, Trash2, UserRound } from 'lucide-react';
import { taskStatuses, type Task, type TaskStatus } from '@/lib/models';

const statusClasses: Record<TaskStatus, string> = {
  Todo: 'border-amber-200 bg-amber-50 text-amber-900',
  'In Progress': 'border-sky-200 bg-sky-50 text-sky-900',
  Done: 'border-emerald-200 bg-accent-soft text-accent-strong',
};

const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

interface TaskCardProps {
  task: Task;
  pending: boolean;
  onEdit: (task: Task) => void;
  onChangeStatus: (id: number, status: TaskStatus) => void;
  onDelete: (id: number) => void;
}

export function TaskCard({ task, pending, onEdit, onChangeStatus, onDelete }: TaskCardProps) {
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface transition-shadow hover:shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3.5 sm:px-5">
        <div className="relative">
          <select
            value={task.status}
            aria-label={`Status ${task.title}`}
            onChange={(event) => onChangeStatus(task.id, event.target.value as TaskStatus)}
            disabled={pending}
            className={`min-h-9 cursor-pointer appearance-none rounded-full border py-1.5 pr-8 pl-3 text-xs font-semibold disabled:opacity-60 ${statusClasses[task.status]}`}
          >
            {taskStatuses.map((status) => <option key={status} className="bg-surface text-ink">{status}</option>)}
          </select>
          <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted" aria-hidden="true" />
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
            title="Edit task"
            disabled={pending}
            className="inline-grid size-10 cursor-pointer place-items-center rounded-lg text-muted hover:bg-accent-soft hover:text-accent-strong disabled:opacity-50"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label={`Hapus ${task.title}`}
            title="Hapus task"
            disabled={pending}
            className="inline-grid size-10 cursor-pointer place-items-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="min-h-24 flex-1 px-4 pt-2 pb-4 sm:px-5">
        <h3 className="text-base leading-snug font-semibold wrap-break-word text-ink">{task.title}</h3>
        <p className="mt-2 text-sm leading-relaxed wrap-break-word whitespace-pre-wrap text-muted">
          {task.description || <span className="italic">Tidak ada deskripsi</span>}
        </p>
      </div>

      <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-b-2xl border-t border-line bg-canvas px-4 py-2.5 text-xs text-muted sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <div aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-soft font-semibold text-accent-strong">
            {task.assignee ? task.assignee.name.trim().charAt(0).toUpperCase() : <UserRound size={14} />}
          </div>
          <span className="min-w-0 font-medium wrap-break-word text-ink">{task.assignee?.name ?? 'Belum ditugaskan'}</span>
        </div>
        {task.deadline && (
          <div className="flex shrink-0 items-center gap-1.5">
            <CalendarDays size={15} aria-hidden="true" />
            <time dateTime={task.deadline}>
              <span className="sr-only">Tenggat </span>
              {dateFormat.format(new Date(task.deadline))}
            </time>
          </div>
        )}
      </div>
    </article>
  );
}

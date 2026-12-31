import { useState } from 'react';
import { CircleAlert, ListFilter, RotateCw, Search } from 'lucide-react';
import { taskStatuses, type Task, type TaskStatus } from '@/lib/models';
import { TaskCard } from './task-card';

interface TaskBoardProps {
  tasks: Task[];
  loading: boolean;
  loadError: string;
  taskError: string;
  pending: boolean;
  onReload: () => void;
  onEdit: (task: Task) => void;
  onChangeStatus: (id: number, status: TaskStatus) => void;
  onDelete: (id: number) => void;
}

type StatusFilter = TaskStatus | 'All';
const filterOptions = ['All', ...taskStatuses] as const;
const taskGrid = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';

export function TaskBoard({
  tasks, loading, loadError, taskError, pending, onReload, onEdit, onChangeStatus, onDelete,
}: TaskBoardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const query = searchQuery.trim().toLowerCase();
  const filteredTasks = tasks.filter((task) => {
    const matchSearch = task.title.toLowerCase().includes(query) ||
      task.description?.toLowerCase().includes(query) ||
      task.assignee?.name.toLowerCase().includes(query);
    return matchSearch && (statusFilter === 'All' || task.status === statusFilter);
  });
  const ready = !loading && !loadError;
  const hasFilters = query.length > 0 || statusFilter !== 'All';

  function clearFilters() {
    setSearchQuery('');
    setStatusFilter('All');
  }

  return (
    <section aria-labelledby="task-list-heading" className="grid min-w-0 gap-4">
      <div className="grid gap-4 border-b border-line pb-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="task-list-heading" className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">Daftar task</h2>
          {ready && (
            <p role="status" className="text-sm text-muted">
              {hasFilters ? `${filteredTasks.length} dari ${tasks.length} task` : `${tasks.length} task`}
            </p>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative min-w-0 md:w-80">
            <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              aria-label="Cari task"
              placeholder="Cari task atau assignee"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="app-field pl-10 placeholder:text-muted"
            />
          </div>
          <div role="group" aria-label="Filter status" className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-line bg-surface p-1">
            {filterOptions.map((status) => (
              <button
                type="button"
                key={status}
                aria-pressed={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={`min-h-9 cursor-pointer rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3 sm:text-sm ${statusFilter === status
                  ? 'bg-accent-strong text-white'
                  : 'text-muted hover:bg-canvas hover:text-ink'}`}
              >
                {status === 'All' ? 'Semua' : status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {taskError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{taskError}</p>
      )}

      {loading ? (
        <div role="status" aria-busy="true" className={taskGrid}>
          <span className="sr-only">Memuat task...</span>
          {[1, 2, 3].map((key) => (
            <div key={key} aria-hidden="true" className="grid gap-4 rounded-2xl border border-line bg-surface p-5 motion-safe:animate-pulse">
              <div className="h-7 w-20 rounded-full bg-canvas" />
              <div className="h-5 w-2/3 rounded-md bg-canvas" />
              <div className="h-9 rounded-md bg-canvas" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-line bg-surface p-8 text-center">
          <CircleAlert size={24} className="text-red-700" aria-hidden="true" />
          <p role="alert" className="text-sm text-muted">{loadError}</p>
          <button type="button" onClick={onReload} className="app-button bg-accent-soft text-accent-strong hover:bg-emerald-100">
            <RotateCw size={15} aria-hidden="true" /> Muat ulang task
          </button>
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-field-line bg-surface px-5 py-10 text-center">
          <div aria-hidden="true" className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent-strong">
            <ListFilter size={22} />
          </div>
          <div>
            <h3 className="font-semibold text-ink">{hasFilters ? 'Tidak ada task yang ditemukan' : 'Belum ada task'}</h3>
            <p className="mt-1 text-sm text-muted">{hasFilters ? 'Ubah kata kunci atau filter status.' : 'Gunakan Tambah Task Baru untuk memulai.'}</p>
          </div>
          {hasFilters && (
            <button type="button" onClick={clearFilters} className="app-button bg-accent-soft text-accent-strong hover:bg-emerald-100">
              Bersihkan filter
            </button>
          )}
        </div>
      ) : (
        <div className={taskGrid}>
          {filteredTasks.map((task) => (
            <TaskCard key={task.id} task={task} pending={pending} onEdit={onEdit} onChangeStatus={onChangeStatus} onDelete={onDelete} />
          ))}
        </div>
      )}
    </section>
  );
}

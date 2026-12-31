import { CircleCheck, Clock3, Layers3, ListTodo } from 'lucide-react';
import type { Task } from '@/lib/models';

export function TaskStats({ tasks, ready }: { tasks: Task[]; ready: boolean }) {
  const counts = { Todo: 0, 'In Progress': 0, Done: 0 };
  for (const task of tasks) counts[task.status] += 1;

  const donePercent = tasks.length ? Math.round((counts.Done / tasks.length) * 100) : 0;
  const metrics = [
    { label: 'Total task', value: tasks.length, icon: Layers3, color: 'bg-canvas text-ink' },
    { label: 'Todo', value: counts.Todo, icon: ListTodo, color: 'bg-amber-50 text-amber-900' },
    { label: 'In Progress', value: counts['In Progress'], icon: Clock3, color: 'bg-sky-50 text-sky-900' },
    { label: 'Done', value: counts.Done, icon: CircleCheck, color: 'bg-accent-soft text-accent-strong' },
  ];

  return (
    <section aria-label="Ringkasan task">
      <dl className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {metrics.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="relative min-w-0 rounded-2xl border border-line bg-surface p-3.5 sm:p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-muted sm:text-sm">
              <span className={`grid size-8 shrink-0 place-items-center rounded-lg sm:size-9 ${color}`} aria-hidden="true">
                <Icon size={18} />
              </span>
              {label}
            </dt>
            <dd className="mt-2.5 flex items-baseline gap-2 text-2xl font-semibold tracking-tight text-ink tabular-nums sm:text-3xl">
              {ready ? value : '–'}
              {label === 'Done' && ready && tasks.length > 0 && (
                <span className="text-xs font-medium tracking-normal text-accent-strong sm:text-sm">{donePercent}%<span className="sr-only"> selesai</span></span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

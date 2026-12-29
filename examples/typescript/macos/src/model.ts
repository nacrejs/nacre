export type Filter = 'all' | 'active' | 'done';

export interface Task {
  id: number;
  title: string;
  done: boolean;
}

export const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'done', label: 'Done' },
];

export function filterTasks(tasks: readonly Task[], filter: Filter): Task[] {
  if (filter === 'active') return tasks.filter((t) => !t.done);
  if (filter === 'done') return tasks.filter((t) => t.done);
  return [...tasks];
}

export function summaryText(tasks: readonly Task[]): string {
  const doneCount = tasks.filter((t) => t.done).length;
  return `${tasks.length} total, ${doneCount} done`;
}

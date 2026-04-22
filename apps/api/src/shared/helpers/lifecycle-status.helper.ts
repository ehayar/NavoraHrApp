export type TaskLite = {
  status: string;
  dueDate: Date | null;
};

export function deriveTaskStatus(task: TaskLite) {
  if (task.status === 'COMPLETED') return 'COMPLETED';

  if (task.dueDate && task.dueDate.getTime() < Date.now()) {
    return 'OVERDUE';
  }

  return 'PENDING';
}

export function deriveChecklistStatus(tasks: TaskLite[]) {
  if (!tasks.length) return 'IN_PROGRESS';

  const allCompleted = tasks.every((t) => t.status === 'COMPLETED');

  if (allCompleted) return 'COMPLETED';

  const hasOverdue = tasks.some((t) => {
    if (t.status === 'OVERDUE') return true;
    if (t.status === 'COMPLETED') return false;

    return t.dueDate && t.dueDate.getTime() < Date.now();
  });

  return hasOverdue ? 'OVERDUE' : 'IN_PROGRESS';
}

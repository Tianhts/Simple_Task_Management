export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Session {
  access_token: string;
  user: User;
}

export const taskStatuses = ['Todo', 'In Progress', 'Done'] as const;
export type TaskStatus = (typeof taskStatuses)[number];

export interface TaskFields {
  title: string;
  description: string | null;
  status: TaskStatus;
  deadline: string | null;
  assignee_id: number | null;
}

export interface Task extends TaskFields {
  id: number;
  assignee: User | null;
  created_at: string;
}

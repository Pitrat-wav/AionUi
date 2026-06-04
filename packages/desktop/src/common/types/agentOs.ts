export const AGENT_OS_TASK_STATUSES = ['inbox', 'todo', 'doing', 'agentWorking', 'review', 'done'] as const;

export const AGENT_OS_TASK_PRIORITIES = ['high', 'medium', 'low'] as const;

export type AgentOsTaskStatus = (typeof AGENT_OS_TASK_STATUSES)[number];

export type AgentOsTaskPriority = (typeof AGENT_OS_TASK_PRIORITIES)[number];

export type AgentOsTask = {
  id: string;
  projectId: string;
  column: AgentOsTaskStatus;
  title: string;
  owner: string;
  knowledge: string[];
  files: string[];
  priority: AgentOsTaskPriority;
  tags: string[];
  position: number;
  createdAt: number;
  updatedAt: number;
};

export type AgentOsTaskDraft = {
  title: string;
  owner: string;
  column: AgentOsTaskStatus;
  knowledge: string[];
  files: string[];
  priority: AgentOsTaskPriority;
  tags: string[];
};

export type AgentOsTaskSeed = Partial<Pick<AgentOsTask, 'id' | 'position'>> & AgentOsTaskDraft;

export type AgentOsBoardColumn = {
  key: AgentOsTaskStatus;
  title: string;
};

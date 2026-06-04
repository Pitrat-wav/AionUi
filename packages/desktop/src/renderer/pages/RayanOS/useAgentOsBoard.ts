import {
  AGENT_OS_TASK_PRIORITIES,
  AGENT_OS_TASK_STATUSES,
  type AgentOsBoardColumn,
  type AgentOsTask,
  type AgentOsTaskDraft,
  type AgentOsTaskPriority,
  type AgentOsTaskSeed,
  type AgentOsTaskStatus,
} from '@/common/types/agentOs';
import { arrayMove } from '@dnd-kit/sortable';
import { useCallback, useEffect, useMemo, useState } from 'react';

const BOARD_STORAGE_VERSION = 1;
const POSITION_STEP = 1000;

type StoredBoard = {
  version: number;
  tasks: unknown[];
};

type UseAgentOsBoardOptions = {
  projectId: string;
  columns: AgentOsBoardColumn[];
  seedTasks: AgentOsTaskSeed[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stringArray = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const isTaskStatus = (value: unknown): value is AgentOsTaskStatus =>
  typeof value === 'string' && AGENT_OS_TASK_STATUSES.includes(value as AgentOsTaskStatus);

const isTaskPriority = (value: unknown): value is AgentOsTaskPriority =>
  typeof value === 'string' && AGENT_OS_TASK_PRIORITIES.includes(value as AgentOsTaskPriority);

const timestamp = (): number => Date.now();

const createId = (): string => {
  const maybeCrypto = globalThis.crypto as Crypto | undefined;
  if (maybeCrypto?.randomUUID) return maybeCrypto.randomUUID();
  return `task-${timestamp()}-${Math.random().toString(36).slice(2, 9)}`;
};

const boardStorageKey = (projectId: string): string => `rayan.agent-os.board.${BOARD_STORAGE_VERSION}.${projectId}`;

const byPosition = (a: AgentOsTask, b: AgentOsTask): number =>
  a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id);

const normalizeSeedTasks = (projectId: string, seedTasks: AgentOsTaskSeed[]): AgentOsTask[] => {
  const now = timestamp();
  return seedTasks.map((task, index) => ({
    id: task.id ?? createId(),
    projectId,
    column: task.column,
    title: task.title,
    owner: task.owner,
    knowledge: [...task.knowledge],
    files: [...task.files],
    priority: task.priority,
    tags: [...task.tags],
    position: task.position ?? (index + 1) * POSITION_STEP,
    createdAt: now,
    updatedAt: now,
  }));
};

const normalizeStoredTask = (value: unknown, projectId: string): AgentOsTask | null => {
  if (!isRecord(value)) return null;
  if (typeof value.id !== 'string' || typeof value.title !== 'string' || typeof value.owner !== 'string') return null;
  if (!isTaskStatus(value.column) || !isTaskPriority(value.priority)) return null;

  return {
    id: value.id,
    projectId,
    column: value.column,
    title: value.title,
    owner: value.owner,
    knowledge: stringArray(value.knowledge),
    files: stringArray(value.files),
    priority: value.priority,
    tags: stringArray(value.tags),
    position: typeof value.position === 'number' ? value.position : POSITION_STEP,
    createdAt: typeof value.createdAt === 'number' ? value.createdAt : timestamp(),
    updatedAt: typeof value.updatedAt === 'number' ? value.updatedAt : timestamp(),
  };
};

const readStoredTasks = (projectId: string): AgentOsTask[] | null => {
  if (typeof localStorage === 'undefined') return null;
  const raw = localStorage.getItem(boardStorageKey(projectId));
  if (!raw) return null;

  const parsed = JSON.parse(raw) as unknown;
  if (!isRecord(parsed)) return null;
  const stored = parsed as StoredBoard;
  if (stored.version !== BOARD_STORAGE_VERSION || !Array.isArray(stored.tasks)) return null;

  return stored.tasks
    .map((task) => normalizeStoredTask(task, projectId))
    .filter((task): task is AgentOsTask => task !== null);
};

const writeStoredTasks = (projectId: string, tasks: AgentOsTask[]): void => {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(boardStorageKey(projectId), JSON.stringify({ version: BOARD_STORAGE_VERSION, tasks }));
};

const resequenceTasks = (tasks: AgentOsTask[], updatedAt = timestamp()): AgentOsTask[] =>
  AGENT_OS_TASK_STATUSES.flatMap((column) =>
    tasks
      .filter((task) => task.column === column)
      .toSorted(byPosition)
      .map((task, index) =>
        Object.assign({}, task, {
          position: (index + 1) * POSITION_STEP,
          updatedAt: task.updatedAt > updatedAt ? task.updatedAt : updatedAt,
        })
      )
  );

const applyColumnPositions = (tasks: AgentOsTask[]): AgentOsTask[] =>
  tasks.map((task, index) =>
    Object.assign({}, task, {
      position: (index + 1) * POSITION_STEP,
    })
  );

export function useAgentOsBoard({ projectId, columns, seedTasks }: UseAgentOsBoardOptions) {
  const [tasks, setTasks] = useState<AgentOsTask[]>(() => {
    try {
      return readStoredTasks(projectId) ?? normalizeSeedTasks(projectId, seedTasks);
    } catch {
      return normalizeSeedTasks(projectId, seedTasks);
    }
  });
  const [loadedProjectId, setLoadedProjectId] = useState(projectId);
  const [storageError, setStorageError] = useState<Error | null>(null);

  useEffect(() => {
    if (loadedProjectId === projectId) return;

    try {
      setTasks(readStoredTasks(projectId) ?? normalizeSeedTasks(projectId, seedTasks));
      setLoadedProjectId(projectId);
      setStorageError(null);
    } catch (error) {
      setTasks(normalizeSeedTasks(projectId, seedTasks));
      setLoadedProjectId(projectId);
      setStorageError(error instanceof Error ? error : new Error(String(error)));
    }
  }, [loadedProjectId, projectId, seedTasks]);

  useEffect(() => {
    if (loadedProjectId !== projectId) return;

    try {
      writeStoredTasks(projectId, tasks);
      setStorageError(null);
    } catch (error) {
      setStorageError(error instanceof Error ? error : new Error(String(error)));
    }
  }, [loadedProjectId, projectId, tasks]);

  const sortedTasks = useMemo(() => resequenceTasks(tasks, 0), [tasks]);

  const tasksByColumn = useMemo(() => {
    const grouped = new Map<AgentOsTaskStatus, AgentOsTask[]>();
    for (const column of AGENT_OS_TASK_STATUSES) {
      grouped.set(
        column,
        sortedTasks.filter((task) => task.column === column)
      );
    }
    return grouped;
  }, [sortedTasks]);

  const createTask = useCallback(
    (draft: AgentOsTaskDraft) => {
      const now = timestamp();
      const columnTasks = tasks.filter((task) => task.column === draft.column);
      const nextTask: AgentOsTask = {
        id: createId(),
        projectId,
        column: draft.column,
        title: draft.title,
        owner: draft.owner,
        knowledge: [...draft.knowledge],
        files: [...draft.files],
        priority: draft.priority,
        tags: [...draft.tags],
        position: (columnTasks.length + 1) * POSITION_STEP,
        createdAt: now,
        updatedAt: now,
      };
      setTasks((current) => resequenceTasks([...current, nextTask], now));
      return nextTask;
    },
    [projectId, tasks]
  );

  const updateTask = useCallback((taskId: string, draft: AgentOsTaskDraft) => {
    const now = timestamp();
    setTasks((current) =>
      resequenceTasks(
        current.map((task) =>
          task.id === taskId
            ? {
                ...task,
                column: draft.column,
                title: draft.title,
                owner: draft.owner,
                knowledge: [...draft.knowledge],
                files: [...draft.files],
                priority: draft.priority,
                tags: [...draft.tags],
                updatedAt: now,
              }
            : task
        ),
        now
      )
    );
  }, []);

  const moveTask = useCallback((taskId: string, nextColumn: AgentOsTaskStatus, overTaskId?: string) => {
    const now = timestamp();
    setTasks((current) => {
      const activeTask = current.find((task) => task.id === taskId);
      if (!activeTask || (overTaskId && overTaskId === taskId)) return current;

      if (activeTask.column === nextColumn) {
        const columnTasks = current.filter((task) => task.column === nextColumn).toSorted(byPosition);
        const activeIndex = columnTasks.findIndex((task) => task.id === taskId);
        const overIndex = overTaskId ? columnTasks.findIndex((task) => task.id === overTaskId) : columnTasks.length - 1;
        if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return current;

        const reordered = applyColumnPositions(
          arrayMove(columnTasks, activeIndex, overIndex).map((task) =>
            task.id === taskId ? Object.assign({}, task, { updatedAt: now }) : task
          )
        );
        return resequenceTasks([...current.filter((task) => task.column !== nextColumn), ...reordered], now);
      }

      const remaining = current.filter((task) => task.id !== taskId);
      const targetTasks = remaining.filter((task) => task.column === nextColumn).toSorted(byPosition);
      const insertIndex = overTaskId ? targetTasks.findIndex((task) => task.id === overTaskId) : targetTasks.length;
      targetTasks.splice(insertIndex < 0 ? targetTasks.length : insertIndex, 0, {
        ...activeTask,
        column: nextColumn,
        updatedAt: now,
      });

      return resequenceTasks(
        [...remaining.filter((task) => task.column !== nextColumn), ...applyColumnPositions(targetTasks)],
        now
      );
    });
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    const now = timestamp();
    setTasks((current) =>
      resequenceTasks(
        current.filter((task) => task.id !== taskId),
        now
      )
    );
  }, []);

  const resetBoard = useCallback(() => {
    setTasks(normalizeSeedTasks(projectId, seedTasks));
  }, [projectId, seedTasks]);

  return {
    columns,
    tasks: sortedTasks,
    tasksByColumn,
    storageError,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
    resetBoard,
  };
}

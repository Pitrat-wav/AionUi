import type { AgentOsBoardColumn, AgentOsTaskSeed } from '@/common/types/agentOs';
import { useAgentOsBoard } from '@/renderer/pages/RayanOS/useAgentOsBoard';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

const columns: AgentOsBoardColumn[] = [
  { key: 'inbox', title: 'Inbox' },
  { key: 'todo', title: 'Todo' },
  { key: 'doing', title: 'Doing' },
  { key: 'agentWorking', title: 'Agent Working' },
  { key: 'review', title: 'Review' },
  { key: 'done', title: 'Done' },
];

const seedTasks: AgentOsTaskSeed[] = [
  {
    id: 'seed-1',
    title: 'Seed task',
    owner: 'Codex',
    column: 'todo',
    priority: 'high',
    knowledge: ['Spec'],
    files: ['spec.md'],
    tags: ['code'],
  },
  {
    id: 'seed-2',
    title: 'Second task',
    owner: 'Hermes',
    column: 'todo',
    priority: 'medium',
    knowledge: [],
    files: [],
    tags: [],
  },
];

const storageKey = (projectId: string): string => `rayan.agent-os.board.1.${projectId}`;

describe('useAgentOsBoard', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('seeds empty boards and persists moved cards', async () => {
    const { result, unmount } = renderHook(() => useAgentOsBoard({ projectId: 'project-1', columns, seedTasks }));

    expect(result.current.tasks.map((task) => task.id)).toEqual(['seed-1', 'seed-2']);

    act(() => {
      result.current.moveTask('seed-1', 'doing');
    });

    await waitFor(() => {
      const stored = JSON.parse(localStorage.getItem(storageKey('project-1')) ?? '{}') as { tasks?: unknown[] };
      expect(stored.tasks).toEqual(
        expect.arrayContaining([expect.objectContaining({ id: 'seed-1', column: 'doing' })])
      );
    });

    unmount();
    const second = renderHook(() => useAgentOsBoard({ projectId: 'project-1', columns, seedTasks }));
    expect(second.result.current.tasks.find((task) => task.id === 'seed-1')?.column).toBe('doing');
  });

  it('supports create, update, reorder, and delete actions', () => {
    const { result } = renderHook(() => useAgentOsBoard({ projectId: 'project-2', columns, seedTasks }));

    let createdId = '';
    act(() => {
      const created = result.current.createTask({
        title: 'New task',
        owner: 'Gemini',
        column: 'inbox',
        priority: 'low',
        knowledge: ['Research'],
        files: ['research.md'],
        tags: ['strategy'],
      });
      createdId = created.id;
    });
    expect(result.current.tasks.find((task) => task.id === createdId)?.title).toBe('New task');

    act(() => {
      result.current.updateTask(createdId, {
        title: 'Updated task',
        owner: 'Gemini',
        column: 'review',
        priority: 'medium',
        knowledge: [],
        files: [],
        tags: [],
      });
    });
    expect(result.current.tasks.find((task) => task.id === createdId)?.column).toBe('review');

    act(() => {
      result.current.moveTask('seed-2', 'todo', 'seed-1');
    });
    expect(result.current.tasks.filter((task) => task.column === 'todo').map((task) => task.id)).toEqual([
      'seed-2',
      'seed-1',
    ]);

    act(() => {
      result.current.deleteTask(createdId);
    });
    expect(result.current.tasks.some((task) => task.id === createdId)).toBe(false);
  });

  it('falls back to seed tasks when stored board data is invalid', () => {
    localStorage.setItem(storageKey('project-invalid'), '{not-json');

    const { result } = renderHook(() => useAgentOsBoard({ projectId: 'project-invalid', columns, seedTasks }));

    expect(result.current.tasks.map((task) => task.id)).toEqual(['seed-1', 'seed-2']);
  });

  it('loads the next project before writing to its storage key', async () => {
    const nextSeed: AgentOsTaskSeed[] = [
      {
        id: 'next-1',
        title: 'Next project',
        owner: 'Codex',
        column: 'inbox',
        priority: 'medium',
        knowledge: [],
        files: [],
        tags: [],
      },
    ];

    const { result, rerender } = renderHook(
      ({ projectId, items }: { projectId: string; items: AgentOsTaskSeed[] }) =>
        useAgentOsBoard({ projectId, columns, seedTasks: items }),
      { initialProps: { projectId: 'project-a', items: seedTasks } }
    );

    act(() => {
      result.current.moveTask('seed-1', 'done');
    });

    rerender({ projectId: 'project-b', items: nextSeed });

    await waitFor(() => {
      expect(result.current.tasks.map((task) => task.id)).toEqual(['next-1']);
    });

    const stored = JSON.parse(localStorage.getItem(storageKey('project-b')) ?? '{}') as {
      tasks?: Array<{ id: string }>;
    };
    expect(stored.tasks?.map((task) => task.id)).toEqual(['next-1']);
  });
});

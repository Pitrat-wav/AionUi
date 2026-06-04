import type { AgentOsBoardColumn, AgentOsTask } from '@/common/types/agentOs';
import BoardView from '@/renderer/pages/RayanOS/components/BoardView';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const columns: AgentOsBoardColumn[] = [
  { key: 'inbox', title: 'Inbox' },
  { key: 'todo', title: 'Todo' },
  { key: 'doing', title: 'Doing' },
  { key: 'agentWorking', title: 'Agent Working' },
  { key: 'review', title: 'Review' },
  { key: 'done', title: 'Done' },
];

const task: AgentOsTask = {
  id: 'task-1',
  projectId: 'project-1',
  column: 'todo',
  title: 'Review NotebookLM notes',
  owner: 'Codex',
  knowledge: ['NotebookLM'],
  files: ['notes.md'],
  priority: 'high',
  tags: ['research'],
  position: 1000,
  createdAt: 1,
  updatedAt: 1,
};

const labels = {
  addTask: 'Add task',
  emptyColumn: 'No tasks',
  layerNote: 'Live board',
  owner: 'Owner',
  knowledge: 'Knowledge',
  files: 'Files',
  edit: 'Edit',
  delete: 'Delete',
  drag: 'Move card',
  priorities: {
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  },
};

const priorityColor = {
  high: 'red',
  medium: 'orange',
  low: 'green',
};

describe('BoardView', () => {
  it('renders board cards and exposes create, edit, and delete actions', () => {
    const onCreateTask = vi.fn();
    const onEditTask = vi.fn();
    const onDeleteTask = vi.fn();

    render(
      <BoardView
        columns={columns}
        tasks={[task]}
        labels={labels}
        priorityColor={priorityColor}
        onCreateTask={onCreateTask}
        onEditTask={onEditTask}
        onDeleteTask={onDeleteTask}
        onMoveTask={vi.fn()}
      />
    );

    expect(screen.getByText('Review NotebookLM notes')).toBeInTheDocument();
    expect(screen.getByText('Todo')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Add task' }));
    expect(onCreateTask).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByLabelText('Edit'));
    expect(onEditTask).toHaveBeenCalledWith(task);

    fireEvent.click(screen.getByLabelText('Delete'));
    expect(onDeleteTask).toHaveBeenCalledWith('task-1');
  });

  it('keeps empty columns visible', () => {
    render(
      <BoardView
        columns={columns}
        tasks={[]}
        labels={labels}
        priorityColor={priorityColor}
        onCreateTask={vi.fn()}
        onEditTask={vi.fn()}
        onDeleteTask={vi.fn()}
        onMoveTask={vi.fn()}
      />
    );

    expect(screen.getAllByText('No tasks')).toHaveLength(columns.length);
  });
});

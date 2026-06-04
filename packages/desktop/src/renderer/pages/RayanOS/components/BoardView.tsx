import type { AgentOsBoardColumn, AgentOsTask, AgentOsTaskStatus } from '@/common/types/agentOs';
import { AGENT_OS_TASK_STATUSES } from '@/common/types/agentOs';
import { Button, Tag } from '@arco-design/web-react';
import { closestCenter, DndContext, type DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { Plus } from '@icon-park/react';
import React, { useCallback } from 'react';
import styles from '../RayanOS.module.css';
import BoardColumn from './BoardColumn';

type BoardViewLabels = {
  addTask: string;
  emptyColumn: string;
  layerNote: string;
  owner: string;
  knowledge: string;
  files: string;
  edit: string;
  delete: string;
  drag: string;
  priorities: Record<AgentOsTask['priority'], string>;
};

type BoardViewProps = {
  columns: AgentOsBoardColumn[];
  tasks: AgentOsTask[];
  labels: BoardViewLabels;
  priorityColor: Record<AgentOsTask['priority'], string>;
  onCreateTask: () => void;
  onEditTask: (task: AgentOsTask) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTask: (taskId: string, nextColumn: AgentOsTaskStatus, overTaskId?: string) => void;
};

const isTaskStatus = (value: string): value is AgentOsTaskStatus =>
  AGENT_OS_TASK_STATUSES.includes(value as AgentOsTaskStatus);

const getColumnTasks = (items: AgentOsTask[], status: AgentOsTaskStatus): AgentOsTask[] =>
  items.filter((item) => item.column === status);

const BoardView: React.FC<BoardViewProps> = ({
  columns,
  tasks,
  labels,
  priorityColor,
  onCreateTask,
  onEditTask,
  onDeleteTask,
  onMoveTask,
}) => {
  const sensors = useSensors(useSensor(PointerSensor));
  const resolveColumn = useCallback(
    (overId: string): AgentOsTaskStatus | null => {
      const columnPrefix = 'column:';
      if (overId.startsWith(columnPrefix)) {
        const status = overId.slice(columnPrefix.length);
        return isTaskStatus(status) ? status : null;
      }

      return tasks.find((task) => task.id === overId)?.column ?? null;
    },
    [tasks]
  );
  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over) return;

      const taskId = String(active.id);
      const overId = String(over.id);
      const nextColumn = resolveColumn(overId);
      if (!nextColumn) return;

      onMoveTask(taskId, nextColumn, overId.startsWith('column:') ? undefined : overId);
    },
    [onMoveTask, resolveColumn]
  );

  return (
    <div className={styles.boardShell}>
      <div className={styles.boardToolbar}>
        <Tag color='arcoblue'>{labels.layerNote}</Tag>
        <Button type='primary' icon={<Plus theme='outline' size='14' />} onClick={onCreateTask}>
          {labels.addTask}
        </Button>
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className={styles.board}>
          {columns.map((column) => (
            <BoardColumn
              key={column.key}
              column={column}
              tasks={getColumnTasks(tasks, column.key)}
              emptyText={labels.emptyColumn}
              ownerLabel={labels.owner}
              knowledgeLabel={labels.knowledge}
              filesLabel={labels.files}
              editLabel={labels.edit}
              deleteLabel={labels.delete}
              dragLabel={labels.drag}
              priorityLabels={labels.priorities}
              priorityColor={priorityColor}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
            />
          ))}
        </div>
      </DndContext>
    </div>
  );
};

export default BoardView;

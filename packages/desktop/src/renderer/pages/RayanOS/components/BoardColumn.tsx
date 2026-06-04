import type { AgentOsBoardColumn, AgentOsTask } from '@/common/types/agentOs';
import { Empty, Tag } from '@arco-design/web-react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import classNames from 'classnames';
import React from 'react';
import styles from '../RayanOS.module.css';
import BoardCard from './BoardCard';

type BoardColumnProps = {
  column: AgentOsBoardColumn;
  tasks: AgentOsTask[];
  emptyText: string;
  ownerLabel: string;
  knowledgeLabel: string;
  filesLabel: string;
  editLabel: string;
  deleteLabel: string;
  dragLabel: string;
  priorityLabels: Record<AgentOsTask['priority'], string>;
  priorityColor: Record<AgentOsTask['priority'], string>;
  onEdit: (task: AgentOsTask) => void;
  onDelete: (taskId: string) => void;
};

const BoardColumn: React.FC<BoardColumnProps> = ({
  column,
  tasks,
  emptyText,
  ownerLabel,
  knowledgeLabel,
  filesLabel,
  editLabel,
  deleteLabel,
  dragLabel,
  priorityLabels,
  priorityColor,
  onEdit,
  onDelete,
}) => {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${column.key}` });

  return (
    <div ref={setNodeRef} className={classNames(styles.column, { [styles.columnOver]: isOver })}>
      <div className={styles.columnHeader}>
        <h4 className={styles.columnTitle}>{column.title}</h4>
        <Tag size='small'>{tasks.length}</Tag>
      </div>
      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className={styles.columnBody}>
          {tasks.map((task) => (
            <BoardCard
              key={task.id}
              task={task}
              priorityLabel={priorityLabels[task.priority]}
              priorityColor={priorityColor[task.priority]}
              ownerLabel={ownerLabel}
              knowledgeLabel={knowledgeLabel}
              filesLabel={filesLabel}
              editLabel={editLabel}
              deleteLabel={deleteLabel}
              dragLabel={dragLabel}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
          {tasks.length === 0 && <Empty className={styles.columnEmpty} description={emptyText} />}
        </div>
      </SortableContext>
    </div>
  );
};

export default BoardColumn;

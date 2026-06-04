import type { AgentOsTask } from '@/common/types/agentOs';
import { Button, Tag, Tooltip } from '@arco-design/web-react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DeleteOne, Drag, EditOne } from '@icon-park/react';
import classNames from 'classnames';
import React from 'react';
import styles from '../RayanOS.module.css';

type BoardCardProps = {
  task: AgentOsTask;
  priorityLabel: string;
  priorityColor: string;
  ownerLabel: string;
  knowledgeLabel: string;
  filesLabel: string;
  editLabel: string;
  deleteLabel: string;
  dragLabel: string;
  onEdit: (task: AgentOsTask) => void;
  onDelete: (taskId: string) => void;
};

const BoardCard: React.FC<BoardCardProps> = ({
  task,
  priorityLabel,
  priorityColor,
  ownerLabel,
  knowledgeLabel,
  filesLabel,
  editLabel,
  deleteLabel,
  dragLabel,
  onEdit,
  onDelete,
}) => {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    data: { type: 'task', column: task.column },
  });

  return (
    <div
      ref={setNodeRef}
      className={classNames(styles.taskCard, { [styles.taskCardDragging]: isDragging })}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-testid={`rayan-board-card-${task.id}`}
    >
      <div className='flex items-start justify-between gap-8px'>
        <div className='flex items-start gap-6px min-w-0'>
          <Tooltip content={dragLabel}>
            <Button
              ref={setActivatorNodeRef}
              type='text'
              size='mini'
              shape='circle'
              className={styles.dragButton}
              aria-label={dragLabel}
              {...attributes}
              {...listeners}
            >
              <Drag theme='outline' size='14' />
            </Button>
          </Tooltip>
          <h4 className={styles.taskTitle}>{task.title}</h4>
        </div>
        <Tag color={priorityColor} size='small'>
          {priorityLabel}
        </Tag>
      </div>
      <div className={styles.fieldGrid}>
        <span className={styles.fieldLabel}>{ownerLabel}</span>
        <span className={styles.fieldValue}>{task.owner}</span>
        <span className={styles.fieldLabel}>{knowledgeLabel}</span>
        <span className={styles.fieldValue}>{task.knowledge.join(', ')}</span>
        <span className={styles.fieldLabel}>{filesLabel}</span>
        <span className={styles.fieldValue}>{task.files.join(', ')}</span>
      </div>
      <div className={styles.taskFooter}>
        <div className={styles.tagRow}>
          {task.tags.map((tag) => (
            <Tag key={tag} size='small'>
              {tag}
            </Tag>
          ))}
        </div>
        <div className={styles.cardActions}>
          <Tooltip content={editLabel}>
            <Button type='text' size='mini' shape='circle' aria-label={editLabel} onClick={() => onEdit(task)}>
              <EditOne theme='outline' size='14' />
            </Button>
          </Tooltip>
          <Tooltip content={deleteLabel}>
            <Button
              type='text'
              status='danger'
              size='mini'
              shape='circle'
              aria-label={deleteLabel}
              onClick={() => onDelete(task.id)}
            >
              <DeleteOne theme='outline' size='14' />
            </Button>
          </Tooltip>
        </div>
      </div>
    </div>
  );
};

export default BoardCard;

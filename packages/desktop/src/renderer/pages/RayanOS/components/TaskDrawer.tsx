import type { AgentOsBoardColumn, AgentOsTask, AgentOsTaskDraft, AgentOsTaskPriority } from '@/common/types/agentOs';
import { AGENT_OS_TASK_PRIORITIES } from '@/common/types/agentOs';
import { Button, Drawer, Input, Radio, Select } from '@arco-design/web-react';
import React, { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from '../RayanOS.module.css';

type TaskDrawerProps = {
  visible: boolean;
  task: AgentOsTask | null;
  columns: AgentOsBoardColumn[];
  ownerOptions: string[];
  onCancel: () => void;
  onSubmit: (draft: AgentOsTaskDraft, taskId?: string) => void;
};

const splitList = (value: string): string[] =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

const TaskDrawer: React.FC<TaskDrawerProps> = ({ visible, task, columns, ownerOptions, onCancel, onSubmit }) => {
  const { t } = useTranslation();
  const defaultColumn: AgentOsTask['column'] = 'inbox';
  const defaultOwner = ownerOptions[0] ?? t('rayan.task.unassigned');
  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(defaultOwner);
  const [column, setColumn] = useState<AgentOsTask['column']>(defaultColumn);
  const [priority, setPriority] = useState<AgentOsTaskPriority>('medium');
  const [knowledge, setKnowledge] = useState('');
  const [files, setFiles] = useState('');
  const [tags, setTags] = useState('');

  useEffect(() => {
    if (!visible) return;
    setTitle(task?.title ?? '');
    setOwner(task?.owner ?? defaultOwner);
    setColumn(task?.column ?? defaultColumn);
    setPriority(task?.priority ?? 'medium');
    setKnowledge((task?.knowledge ?? []).join(', '));
    setFiles((task?.files ?? []).join(', '));
    setTags((task?.tags ?? []).join(', '));
  }, [defaultColumn, defaultOwner, task, visible]);
  const ownerItems = useMemo(
    () =>
      Array.from(new Set([defaultOwner, ...ownerOptions, task?.owner].filter((item): item is string => Boolean(item)))),
    [defaultOwner, ownerOptions, task?.owner]
  );
  const canSubmit = title.trim().length > 0;
  const submit = () => {
    if (!canSubmit) return;
    onSubmit(
      {
        title: title.trim(),
        owner: owner.trim() || defaultOwner,
        column,
        priority,
        knowledge: splitList(knowledge),
        files: splitList(files),
        tags: splitList(tags),
      },
      task?.id
    );
  };

  return (
    <Drawer
      title={task ? t('rayan.task.editTitle') : t('rayan.task.createTitle')}
      visible={visible}
      placement='right'
      width={420}
      onCancel={onCancel}
      footer={
        <div className='flex items-center justify-end gap-8px'>
          <Button onClick={onCancel}>{t('rayan.task.cancel')}</Button>
          <Button type='primary' disabled={!canSubmit} onClick={submit}>
            {task ? t('rayan.task.save') : t('rayan.task.create')}
          </Button>
        </div>
      }
    >
      <div className={styles.taskDrawerForm}>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.task.title')}</span>
          <Input value={title} placeholder={t('rayan.task.titlePlaceholder')} onChange={setTitle} />
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.fields.owner')}</span>
          <Select value={owner} onChange={(value) => setOwner(String(value))}>
            {ownerItems.map((item) => (
              <Select.Option key={item} value={item}>
                {item}
              </Select.Option>
            ))}
          </Select>
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.task.column')}</span>
          <Select value={column} onChange={(value) => setColumn(value as AgentOsTask['column'])}>
            {columns.map((item) => (
              <Select.Option key={item.key} value={item.key}>
                {item.title}
              </Select.Option>
            ))}
          </Select>
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.task.priority')}</span>
          <Radio.Group value={priority} onChange={(value) => setPriority(value as AgentOsTaskPriority)}>
            {AGENT_OS_TASK_PRIORITIES.map((item) => (
              <Radio key={item} value={item}>
                {t(`rayan.priorities.${item}`)}
              </Radio>
            ))}
          </Radio.Group>
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.fields.knowledge')}</span>
          <Input.TextArea
            value={knowledge}
            placeholder={t('rayan.task.listPlaceholder')}
            autoSize={{ minRows: 2, maxRows: 4 }}
            onChange={setKnowledge}
          />
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.fields.files')}</span>
          <Input.TextArea
            value={files}
            placeholder={t('rayan.task.listPlaceholder')}
            autoSize={{ minRows: 2, maxRows: 4 }}
            onChange={setFiles}
          />
        </div>
        <div className={styles.taskDrawerField}>
          <span className={styles.fieldLabel}>{t('rayan.task.tags')}</span>
          <Input value={tags} placeholder={t('rayan.task.listPlaceholder')} onChange={setTags} />
        </div>
      </div>
    </Drawer>
  );
};

export default TaskDrawer;

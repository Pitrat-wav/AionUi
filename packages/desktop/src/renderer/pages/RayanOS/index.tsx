import { ipcBridge } from '@/common';
import type {
  AgentOsBoardColumn,
  AgentOsTask,
  AgentOsTaskDraft,
  AgentOsTaskPriority,
  AgentOsTaskSeed,
} from '@/common/types/agentOs';
import { useAgents } from '@/renderer/hooks/agent/useAgents';
import { toSessionMcpServer } from '@/renderer/hooks/mcp/catalog';
import { useMcpServers } from '@/renderer/hooks/mcp/useMcpServers';
import { buildCliAgentParams } from '@/renderer/pages/conversation/utils/createConversationParams';
import { useAllCronJobs } from '@/renderer/pages/cron/useCronJobs';
import { useTeamList } from '@/renderer/pages/team/hooks/useTeamList';
import { emitter } from '@/renderer/utils/emitter';
import { Button, Input, Message, Progress, Tabs, Tag, Tooltip } from '@arco-design/web-react';
import { AlarmClock, Brain, FileText, Puzzle, Refresh, Robot } from '@icon-park/react';
import classNames from 'classnames';
import React, { useEffect, useState } from 'react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import BoardView from './components/BoardView';
import TaskDrawer from './components/TaskDrawer';
import { useNotebookLm } from './hooks/useNotebookLm';
import { useObsidianMemory } from './hooks/useObsidianMemory';
import styles from './RayanOS.module.css';
import { useAgentOsBoard } from './useAgentOsBoard';

type RayanTab = 'overview' | 'board' | 'knowledge' | 'notebooklm' | 'agents' | 'files' | 'activity';
type DetectedAgent = ReturnType<typeof useAgents>['agents'][number];
type TeamRecord = ReturnType<typeof useTeamList>['teams'][number];
type CronJobRecord = ReturnType<typeof useAllCronJobs>['jobs'][number];

type DashboardAgent = {
  id: string;
  name: string;
  backend: string;
  source: string;
  available: boolean;
  teamCapable: boolean;
};

type StatItem = {
  label: string;
  value: string;
};

const routeToTab: Record<string, RayanTab> = {
  '/projects': 'overview',
  '/boards': 'board',
  '/knowledge': 'knowledge',
  '/notebooklm': 'notebooklm',
  '/agent-dashboard': 'agents',
};

const tabToPath: Record<RayanTab, string> = {
  overview: '/projects',
  board: '/boards',
  knowledge: '/knowledge',
  notebooklm: '/notebooklm',
  agents: '/agent-dashboard',
  files: '/projects?tab=files',
  activity: '/projects?tab=activity',
};

const priorityColor: Record<AgentOsTaskPriority, string> = {
  high: 'red',
  medium: 'orange',
  low: 'green',
};

const agentMatches = (agent: DashboardAgent, label: string): boolean =>
  `${agent.name} ${agent.backend}`.toLowerCase().includes(label.toLowerCase());

const firstMatchingAgent = (agents: DashboardAgent[], label: string, fallback: string): string =>
  agents.find((agent) => agentMatches(agent, label))?.name ?? fallback;

const toDashboardAgent = (agent: DetectedAgent): DashboardAgent => ({
  id: agent.id,
  name: agent.name,
  backend: agent.backend ?? agent.agent_type,
  source: agent.agent_source,
  available: agent.available,
  teamCapable: agent.team_capable === true,
});

const scheduleLabel = (job: CronJobRecord): string => job.schedule.description || job.schedule.kind;

const RayanOS: React.FC = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { agents, refreshCustomAgents, isLoading: agentsLoading } = useAgents();
  const { allMcpServers, isMcpServersLoading } = useMcpServers();
  const { teams } = useTeamList();
  const { jobs, activeCount } = useAllCronJobs();
  const obsidianMemory = useObsidianMemory();
  const notebookLmSettings = useNotebookLm();
  const [notebooklmInput, setNotebooklmInput] = useState('');
  const [notebooklmStarting, setNotebooklmStarting] = useState(false);
  const [taskDrawerVisible, setTaskDrawerVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<AgentOsTask | null>(null);

  const activeTab = useMemo<RayanTab>(() => {
    const searchTab = new URLSearchParams(location.search).get('tab') as RayanTab | null;
    if (searchTab === 'files' || searchTab === 'activity') return searchTab;
    return routeToTab[location.pathname] ?? 'overview';
  }, [location.pathname, location.search]);

  const activeProject = useMemo(() => {
    const primaryTeam = teams[0];
    return {
      id: primaryTeam?.id ?? 'oml',
      name: primaryTeam?.name ?? t('rayan.demoProjectName'),
      workspace: primaryTeam?.workspace || t('rayan.workspace.awaitingWorkspace'),
      team: primaryTeam,
    };
  }, [teams, t]);

  const dashboardAgents = useMemo<DashboardAgent[]>(() => {
    if (agents.length > 0) return agents.map(toDashboardAgent);

    return ['Codex', 'Claude', 'Gemini', 'OpenClaw', 'Hermes'].map((name) => ({
      id: `fallback-${name.toLowerCase()}`,
      name,
      backend: name.toLowerCase(),
      source: t('rayan.status.unavailable'),
      available: false,
      teamCapable: false,
    }));
  }, [agents, t]);

  const enabledMcpServers = useMemo(() => allMcpServers.filter((server) => server.enabled), [allMcpServers]);
  const notebooklmMcp = useMemo(
    () => allMcpServers.find((server) => (server.name || server.id).toLowerCase() === 'notebooklm'),
    [allMcpServers]
  );

  const seedTasks = useMemo<AgentOsTaskSeed[]>(() => {
    const codex = firstMatchingAgent(dashboardAgents, 'codex', 'Codex');
    const gemini = firstMatchingAgent(dashboardAgents, 'gemini', 'Gemini');
    const claude = firstMatchingAgent(dashboardAgents, 'claude', 'Claude');

    return [
      {
        id: 'oml-parser-fix',
        column: 'agentWorking',
        title: t('rayan.cards.omlParser.title'),
        owner: codex,
        knowledge: [t('rayan.knowledge.omlDocs'), t('rayan.knowledge.parserSpec')],
        files: ['parser.ts', 'oml.md'],
        priority: 'high',
        tags: [t('rayan.tags.code'), t('rayan.tags.parser')],
      },
      {
        id: 'market-research',
        column: 'doing',
        title: t('rayan.cards.marketResearch.title'),
        owner: gemini,
        knowledge: [t('rayan.knowledge.researchNotes'), t('rayan.knowledge.githubContext')],
        files: ['research.md'],
        priority: 'medium',
        tags: [t('rayan.tags.research'), t('rayan.tags.strategy')],
      },
      {
        id: 'architecture-review',
        column: 'review',
        title: t('rayan.cards.architectureReview.title'),
        owner: claude,
        knowledge: [t('rayan.knowledge.architectureNotes'), t('rayan.knowledge.mcpCatalog')],
        files: ['architecture.md'],
        priority: 'medium',
        tags: [t('rayan.tags.architecture'), t('rayan.tags.review')],
      },
    ];
  }, [dashboardAgents, t]);

  const columns = useMemo<AgentOsBoardColumn[]>(
    () => [
      { key: 'inbox' as const, title: t('rayan.columns.inbox') },
      { key: 'todo' as const, title: t('rayan.columns.todo') },
      { key: 'doing' as const, title: t('rayan.columns.doing') },
      { key: 'agentWorking' as const, title: t('rayan.columns.agentWorking') },
      { key: 'review' as const, title: t('rayan.columns.review') },
      { key: 'done' as const, title: t('rayan.columns.done') },
    ],
    [t]
  );
  const {
    tasks: boardCards,
    createTask,
    updateTask,
    moveTask,
    deleteTask,
    storageError,
  } = useAgentOsBoard({
    projectId: activeProject.id,
    columns,
    seedTasks,
  });

  useEffect(() => {
    if (storageError) Message.error(t('rayan.task.storageFailed'));
  }, [storageError, t]);

  const taskOwnerOptions = useMemo(() => {
    const names = dashboardAgents.map((agent) => agent.name).filter((name) => name.trim().length > 0);
    return names.length > 0 ? names : [t('rayan.task.unassigned')];
  }, [dashboardAgents, t]);

  const openTaskCreate = () => {
    setEditingTask(null);
    setTaskDrawerVisible(true);
  };

  const openTaskEdit = (task: AgentOsTask) => {
    setEditingTask(task);
    setTaskDrawerVisible(true);
  };

  const closeTaskDrawer = () => {
    setTaskDrawerVisible(false);
    setEditingTask(null);
  };

  const handleTaskSubmit = (draft: AgentOsTaskDraft, taskId?: string) => {
    if (taskId) {
      updateTask(taskId, draft);
    } else {
      createTask(draft);
    }
    closeTaskDrawer();
  };

  const stats = useMemo<StatItem[]>(
    () => [
      { label: t('rayan.stats.projects'), value: String(Math.max(teams.length, 1)) },
      { label: t('rayan.stats.boardCards'), value: String(boardCards.length) },
      {
        label: t('rayan.stats.availableAgents'),
        value: String(dashboardAgents.filter((agent) => agent.available).length),
      },
      { label: t('rayan.stats.connectedTools'), value: String(enabledMcpServers.length) },
    ],
    [boardCards.length, dashboardAgents, enabledMcpServers.length, teams.length, t]
  );

  const memoryGroups = useMemo(
    () => [
      {
        title: t('rayan.memory.goals'),
        items: [t('rayan.memory.goalAgentOS'), t('rayan.memory.goalCoreSafe'), t('rayan.memory.goalProjectFlow')],
      },
      {
        title: t('rayan.memory.knowledge'),
        items: [t('rayan.knowledge.omlDocs'), t('rayan.knowledge.githubContext'), t('rayan.knowledge.mcpCatalog')],
      },
      {
        title: t('rayan.memory.execution'),
        items: [
          t('rayan.memory.executionBoard'),
          t('rayan.memory.executionAssignment'),
          t('rayan.memory.executionContext'),
        ],
      },
    ],
    [t]
  );

  const linkedFiles = useMemo(() => Array.from(new Set(boardCards.flatMap((card) => card.files))), [boardCards]);
  const linkedKnowledge = useMemo(
    () => Array.from(new Set(boardCards.flatMap((card) => card.knowledge))),
    [boardCards]
  );

  const tabs = useMemo(
    () => [
      { key: 'overview' as const, title: t('rayan.tabs.overview') },
      { key: 'board' as const, title: t('rayan.tabs.board') },
      { key: 'knowledge' as const, title: t('rayan.tabs.knowledge') },
      { key: 'notebooklm' as const, title: t('rayan.tabs.notebooklm') },
      { key: 'agents' as const, title: t('rayan.tabs.agents') },
      { key: 'files' as const, title: t('rayan.tabs.files') },
      { key: 'activity' as const, title: t('rayan.tabs.activity') },
    ],
    [t]
  );

  const activityRows = useMemo(() => {
    const teamRows = teams.slice(0, 3).map((team: TeamRecord) => ({
      title: team.name,
      meta: team.workspace || t('rayan.workspace.awaitingWorkspace'),
      status: t('rayan.activity.teamProject'),
    }));
    const cronRows = jobs.slice(0, 3).map((job) => ({
      title: job.name,
      meta: scheduleLabel(job),
      status: job.enabled ? t('rayan.status.active') : t('rayan.status.idle'),
    }));
    const rows = [...teamRows, ...cronRows];

    if (rows.length > 0) return rows;

    return [
      {
        title: t('rayan.activity.layerInstalled'),
        meta: t('rayan.activity.layerInstalledMeta'),
        status: t('rayan.status.ready'),
      },
    ];
  }, [jobs, teams, t]);

  const notebooklmCommands = useMemo(
    () => [
      { label: t('rayan.notebooklm.commands.start'), value: 'aionui-notebooklm' },
      { label: t('rayan.notebooklm.commands.mcp'), value: 'aionui-notebooklm mcp' },
      { label: t('rayan.notebooklm.commands.http'), value: 'aionui-notebooklm http' },
      { label: t('rayan.notebooklm.commands.auth'), value: 'aionui-notebooklm auth' },
      { label: t('rayan.notebooklm.commands.doctor'), value: 'aionui-notebooklm doctor' },
    ],
    [t]
  );

  const notebooklmWorkflows = useMemo(
    () => [
      {
        title: t('rayan.notebooklm.workflows.ask.title'),
        description: t('rayan.notebooklm.workflows.ask.description'),
        owner: firstMatchingAgent(dashboardAgents, 'gemini', 'Gemini'),
      },
      {
        title: t('rayan.notebooklm.workflows.sources.title'),
        description: t('rayan.notebooklm.workflows.sources.description'),
        owner: firstMatchingAgent(dashboardAgents, 'codex', 'Codex'),
      },
      {
        title: t('rayan.notebooklm.workflows.export.title'),
        description: t('rayan.notebooklm.workflows.export.description'),
        owner: firstMatchingAgent(dashboardAgents, 'claude', 'Claude'),
      },
    ],
    [dashboardAgents, t]
  );

  const notebooklmChatAgent = useMemo<DetectedAgent | undefined>(() => {
    const availableAgents = agents.filter((agent) => agent.available);
    const pickByName = (label: string) =>
      availableAgents.find((agent) =>
        `${agent.name} ${agent.backend ?? agent.agent_type}`.toLowerCase().includes(label)
      );

    return pickByName('gemini') ?? pickByName('codex') ?? pickByName('claude') ?? availableAgents[0] ?? agents[0];
  }, [agents]);

  const startNotebooklmChat = async () => {
    const input = notebooklmInput.trim();
    if (!input) {
      Message.warning(t('rayan.notebooklm.errors.emptyPrompt'));
      return;
    }
    if (!notebooklmMcp) {
      Message.warning(t('rayan.notebooklm.errors.noMcp'));
      return;
    }
    if (!notebooklmChatAgent) {
      Message.warning(t('rayan.notebooklm.errors.noAgent'));
      return;
    }

    const prompt = `${t('rayan.notebooklm.chat.systemPrompt')}\n\n${input}`;
    const workspace = activeProject.team?.workspace || '';

    setNotebooklmStarting(true);
    try {
      const baseParams = await buildCliAgentParams(notebooklmChatAgent, workspace);
      const params = {
        ...baseParams,
        name: t('rayan.notebooklm.chat.conversationName'),
        extra: {
          ...baseParams.extra,
          default_files: [] as string[],
          selected_mcp_server_ids: notebooklmMcp.builtin === true ? [] : [notebooklmMcp.id],
          selected_session_mcp_servers: [toSessionMcpServer(notebooklmMcp)],
        },
      };
      const conversation = await ipcBridge.conversation.create.invoke(params);
      if (!conversation?.id) {
        Message.error(t('rayan.notebooklm.errors.startFailed'));
        return;
      }

      const storagePrefix =
        params.type === 'aionrs'
          ? 'aionrs'
          : params.type === 'openclaw-gateway'
            ? 'openclaw'
            : params.type === 'nanobot'
              ? 'nanobot'
              : params.type === 'remote'
                ? 'remote'
                : 'acp';

      sessionStorage.setItem(`${storagePrefix}_initial_message_${conversation.id}`, JSON.stringify({ input: prompt }));
      emitter.emit('chat.history.refresh');
      setNotebooklmInput('');
      await navigate(`/conversation/${conversation.id}`);
    } catch (error) {
      console.error('Failed to start NotebookLM chat:', error);
      Message.error(t('rayan.notebooklm.errors.startFailed'));
    } finally {
      setNotebooklmStarting(false);
    }
  };

  const handleTabChange = (key: string) => {
    const nextTab = key as RayanTab;
    void navigate(tabToPath[nextTab] ?? '/projects');
  };

  const renderBoard = () => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.agenticBoard')}</h3>
          <span className={styles.sectionMeta}>{t('rayan.sections.agenticBoardMeta')}</span>
        </div>
      </div>
      <BoardView
        columns={columns}
        tasks={boardCards}
        labels={{
          addTask: t('rayan.task.add'),
          emptyColumn: t('rayan.empty.noTasks'),
          layerNote: t('rayan.layerNote'),
          owner: t('rayan.fields.owner'),
          knowledge: t('rayan.fields.knowledge'),
          files: t('rayan.fields.files'),
          edit: t('rayan.task.edit'),
          delete: t('rayan.task.delete'),
          drag: t('rayan.task.drag'),
          priorities: {
            high: t('rayan.priorities.high'),
            medium: t('rayan.priorities.medium'),
            low: t('rayan.priorities.low'),
          },
        }}
        priorityColor={priorityColor}
        onCreateTask={openTaskCreate}
        onEditTask={openTaskEdit}
        onDeleteTask={deleteTask}
        onMoveTask={moveTask}
      />
    </section>
  );

  const renderOverview = () => (
    <section className={styles.section}>
      <div className={styles.overviewGrid}>
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>{t('rayan.sections.projectOverview')}</h3>
            <Tag color='green'>{t('rayan.liveData')}</Tag>
          </div>
          <div className={styles.memoryGroup}>
            <div className='flex items-start justify-between gap-12px'>
              <div className='min-w-0'>
                <h4 className={styles.taskTitle}>{activeProject.name}</h4>
                <p className='m-0 mt-4px text-13px leading-20px text-t-secondary'>{activeProject.workspace}</p>
              </div>
              <Tag>{activeProject.team ? t('rayan.project.teamBacked') : t('rayan.project.presentationShell')}</Tag>
            </div>
            <div className='mt-14px grid grid-cols-3 gap-8px max-[900px]:grid-cols-1'>
              <div className={styles.metric}>
                <span className={styles.metricValue}>{activeProject.team?.agents.length ?? 0}</span>
                <span className={styles.metricLabel}>{t('rayan.metrics.projectAgents')}</span>
              </div>
              <div className={styles.metric}>
                <span className={styles.metricValue}>{activeCount}</span>
                <span className={styles.metricLabel}>{t('rayan.metrics.activeAutomations')}</span>
              </div>
              <div className={styles.metric}>
                <span className={styles.metricValue}>{enabledMcpServers.length}</span>
                <span className={styles.metricLabel}>{t('rayan.metrics.mcpTools')}</span>
              </div>
            </div>
          </div>
        </div>
        <div className={styles.section}>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.workspaceMemory')}</h3>
          <div className={styles.memoryGrid}>
            {memoryGroups.map((group) => (
              <div key={group.title} className={styles.memoryGroup}>
                <h4 className={styles.memoryTitle}>{group.title}</h4>
                <ul className={styles.list}>
                  {group.items.map((item) => (
                    <li key={item} className={styles.listItem}>
                      <Brain theme='outline' size='14' />
                      <span className='min-w-0 overflow-hidden text-ellipsis whitespace-nowrap'>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );

  const renderKnowledge = () => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.knowledgeHub')}</h3>
          <span className={styles.sectionMeta}>{t('rayan.sections.knowledgeHubMeta')}</span>
        </div>
        <Button
          type='secondary'
          onClick={() => {
            void navigate('/settings/agent-os');
          }}
        >
          {t('rayan.actions.openAgentOSSettings')}
        </Button>
      </div>
      <div className={styles.memoryGroup}>
        <div className='flex items-start justify-between gap-8px'>
          <div className='min-w-0'>
            <h4 className={styles.memoryTitle}>{t('settings.agentOS.memory.title')}</h4>
            <span className={styles.sectionMeta}>{t('settings.agentOS.memory.description')}</span>
          </div>
          <Tag color={obsidianMemory.config.enabled ? 'green' : 'gray'}>
            {obsidianMemory.config.enabled ? t('rayan.status.enabled') : t('rayan.status.idle')}
          </Tag>
        </div>
        <div className='mt-10px'>
          <div className={styles.fieldGrid}>
            <span className={styles.fieldLabel}>{t('settings.agentOS.memory.folderLabel')}</span>
            <span className={styles.fieldValue}>
              {obsidianMemory.config.vaultPath || t('settings.agentOS.memory.folderPlaceholder')}
            </span>
            <span className={styles.fieldLabel}>{t('settings.agentOS.memory.syncMode')}</span>
            <span className={styles.fieldValue}>
              {t(`settings.agentOS.memory.syncModes.${obsidianMemory.config.syncMode}`)}
            </span>
          </div>
        </div>
      </div>
      <div className={styles.tableLike}>
        {[
          t('rayan.sources.obsidian'),
          t('rayan.sources.markdown'),
          t('rayan.sources.github'),
          t('rayan.sources.pdf'),
          t('rayan.sources.documents'),
        ].map((source, index) => (
          <div key={source} className={styles.row}>
            <span className={styles.rowTitle}>{source}</span>
            <span className={styles.rowMeta}>
              {linkedKnowledge[index % linkedKnowledge.length] ?? t('rayan.empty.noKnowledge')}
            </span>
            <Tag color={index < 2 ? 'green' : 'gray'}>
              {index < 2 ? t('rayan.status.enabled') : t('rayan.status.ready')}
            </Tag>
          </div>
        ))}
      </div>
    </section>
  );

  const renderNotebookLM = () => {
    const isEnabled = notebooklmMcp?.enabled === true;
    const samplePrompts = [
      t('rayan.notebooklm.chat.samples.list'),
      t('rayan.notebooklm.chat.samples.ask'),
      t('rayan.notebooklm.chat.samples.sources'),
    ];

    return (
      <section className={styles.section}>
        <div className={styles.notebookHero}>
          <div className='min-w-0'>
            <div className='flex items-center gap-8px flex-wrap'>
              <Tag color={isEnabled ? 'green' : 'orange'}>
                {isEnabled ? t('rayan.notebooklm.status.enabled') : t('rayan.notebooklm.status.needsSetup')}
              </Tag>
              <Tag color={notebookLmSettings.config.mode === 'enterprise' ? 'arcoblue' : 'orange'}>
                {t(`settings.agentOS.notebooklm.modes.${notebookLmSettings.config.mode}`)}
              </Tag>
              <Tag>{t('rayan.notebooklm.status.localCli')}</Tag>
            </div>
            <h3 className={styles.notebookTitle}>{t('rayan.notebooklm.title')}</h3>
            <p className={styles.notebookSubtitle}>{t('rayan.notebooklm.subtitle')}</p>
          </div>
          <div className={styles.notebookActions}>
            <Button
              type='primary'
              onClick={() => {
                void startNotebooklmChat();
              }}
              loading={notebooklmStarting}
              disabled={!isEnabled || !notebooklmChatAgent || !notebooklmInput.trim()}
            >
              {t('rayan.notebooklm.chat.send')}
            </Button>
            <Button
              type='secondary'
              onClick={() => {
                void navigate('/settings/capabilities?tab=tools');
              }}
            >
              {t('rayan.notebooklm.actions.openMcp')}
            </Button>
            <Button
              type='secondary'
              onClick={() => {
                void navigate('/settings/agent-os');
              }}
            >
              {t('rayan.actions.openAgentOSSettings')}
            </Button>
          </div>
        </div>

        <div className={styles.notebookChatShell}>
          <div className={styles.notebookChatHeader}>
            <div>
              <h4 className={styles.notebookChatTitle}>{t('rayan.notebooklm.chat.title')}</h4>
              <span className={styles.sectionMeta}>{t('rayan.notebooklm.chat.meta')}</span>
            </div>
            <div className={styles.tagRow}>
              <Tag color={notebooklmChatAgent?.available ? 'green' : 'gray'}>
                {notebooklmChatAgent?.name ?? t('rayan.notebooklm.errors.noAgent')}
              </Tag>
              <Tag color={isEnabled ? 'arcoblue' : 'orange'}>{notebooklmMcp?.name ?? 'notebooklm'}</Tag>
            </div>
          </div>
          <div className={styles.notebookMessages}>
            <div className={styles.notebookBubbleAssistant}>
              <Robot theme='outline' size='16' />
              <div className='min-w-0'>
                <strong>{t('rayan.notebooklm.chat.assistantName')}</strong>
                <p>{t('rayan.notebooklm.chat.assistantIntro')}</p>
              </div>
            </div>
            <div className={styles.notebookPromptGrid}>
              {samplePrompts.map((prompt) => (
                <Button key={prompt} size='small' type='secondary' onClick={() => setNotebooklmInput(prompt)}>
                  {prompt}
                </Button>
              ))}
            </div>
          </div>
          <div className={styles.notebookComposer}>
            <Input.TextArea
              value={notebooklmInput}
              onChange={setNotebooklmInput}
              placeholder={t('rayan.notebooklm.chat.placeholder')}
              autoSize={{ minRows: 3, maxRows: 8 }}
            />
            <Button
              type='primary'
              loading={notebooklmStarting}
              disabled={!isEnabled || !notebooklmChatAgent || !notebooklmInput.trim()}
              onClick={() => {
                void startNotebooklmChat();
              }}
            >
              {t('rayan.notebooklm.chat.send')}
            </Button>
          </div>
        </div>

        <div className={styles.notebookGrid}>
          <div className={styles.notebookCard}>
            <h4 className={styles.memoryTitle}>{t('rayan.notebooklm.cards.runtime')}</h4>
            <div className={styles.fieldGrid}>
              <span className={styles.fieldLabel}>{t('rayan.notebooklm.fields.mcp')}</span>
              <span className={styles.fieldValue}>{notebooklmMcp?.name ?? t('rayan.notebooklm.status.notFound')}</span>
              <span className={styles.fieldLabel}>{t('settings.agentOS.notebooklm.mode')}</span>
              <span className={styles.fieldValue}>
                {t(`settings.agentOS.notebooklm.modes.${notebookLmSettings.config.mode}`)}
              </span>
              <span className={styles.fieldLabel}>{t('settings.agentOS.notebooklm.projectNumber')}</span>
              <span className={styles.fieldValue}>
                {notebookLmSettings.config.enterpriseProjectNumber ||
                  t('settings.agentOS.notebooklm.projectNumberPlaceholder')}
              </span>
              <span className={styles.fieldLabel}>{t('settings.agentOS.notebooklm.defaultNotebookId')}</span>
              <span className={styles.fieldValue}>
                {notebookLmSettings.config.defaultNotebookId ||
                  t('settings.agentOS.notebooklm.defaultNotebookIdPlaceholder')}
              </span>
              <span className={styles.fieldLabel}>{t('settings.agentOS.notebooklm.enterpriseEndpoint')}</span>
              <span className={styles.fieldValue}>{notebookLmSettings.enterpriseEndpoint}</span>
              <span className={styles.fieldLabel}>{t('rayan.notebooklm.fields.mode')}</span>
              <span className={styles.fieldValue}>stdio</span>
              <span className={styles.fieldLabel}>{t('rayan.notebooklm.fields.auth')}</span>
              <span className={styles.fieldValue}>~/.notebooklm, ~/.notebooklm-sync</span>
            </div>
          </div>

          <div className={styles.notebookCard}>
            <h4 className={styles.memoryTitle}>{t('rayan.notebooklm.cards.cli')}</h4>
            <div className={styles.commandList}>
              {notebooklmCommands.map((command) => (
                <div key={command.value} className={styles.commandRow}>
                  <span className={styles.commandLabel}>{command.label}</span>
                  <code className={styles.commandValue}>{command.value}</code>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.notebookCard}>
            <h4 className={styles.memoryTitle}>{t('rayan.notebooklm.cards.sources')}</h4>
            <ul className={styles.list}>
              {[
                '~/Documents/NotebookLM',
                '~/Documents/NotebookLM_Export',
                '~/Documents/opencode/notebooklm-integration',
                '~/.notebooklm-sync/storage_state.json',
              ].map((source) => (
                <li key={source} className={styles.listItem}>
                  <FileText theme='outline' size='14' />
                  <span className='min-w-0 overflow-hidden text-ellipsis whitespace-nowrap'>{source}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className={styles.notebookWorkflowGrid}>
          {notebooklmWorkflows.map((workflow) => (
            <div key={workflow.title} className={styles.taskCard}>
              <div className='flex items-start justify-between gap-8px'>
                <h4 className={styles.taskTitle}>{workflow.title}</h4>
                <Tag>{workflow.owner}</Tag>
              </div>
              <p className={styles.notebookWorkflowText}>{workflow.description}</p>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const renderAgents = () => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.agentDashboard')}</h3>
          <span className={styles.sectionMeta}>{t('rayan.sections.agentDashboardMeta')}</span>
        </div>
        <Button
          type='secondary'
          loading={agentsLoading}
          icon={<Refresh theme='outline' size='14' />}
          onClick={() => {
            void refreshCustomAgents();
          }}
        >
          {t('rayan.actions.refreshAgents')}
        </Button>
      </div>
      <div className={styles.agentGrid}>
        {dashboardAgents.map((agent) => {
          const assignedTasks = boardCards.filter((card) => card.owner === agent.name).length;
          const readiness = agent.available ? 88 : 24;
          return (
            <div key={agent.id} className={styles.agentCard}>
              <div className={styles.agentHeader}>
                <div className='flex items-center gap-8px min-w-0'>
                  <Robot theme='outline' size='18' />
                  <h4 className={styles.agentName}>{agent.name}</h4>
                </div>
                <Tag color={agent.available ? 'green' : 'gray'}>
                  {agent.available ? t('rayan.status.available') : t('rayan.status.unavailable')}
                </Tag>
              </div>
              <div className={styles.metricGrid}>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>{assignedTasks}</span>
                  <span className={styles.metricLabel}>{t('rayan.metrics.assignedTasks')}</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>{enabledMcpServers.length}</span>
                  <span className={styles.metricLabel}>{t('rayan.metrics.knowledgeSources')}</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>{Math.max(teams.length, 1)}</span>
                  <span className={styles.metricLabel}>{t('rayan.metrics.activeProjects')}</span>
                </div>
                <div className={styles.metric}>
                  <span className={styles.metricValue}>{t('rayan.status.notTracked')}</span>
                  <span className={styles.metricLabel}>{t('rayan.metrics.cost')}</span>
                </div>
              </div>
              <div>
                <div className='mb-6px flex items-center justify-between text-12px text-t-secondary'>
                  <span>{t('rayan.metrics.readiness')}</span>
                  <span>{readiness}%</span>
                </div>
                <Progress percent={readiness} showText={false} size='small' />
              </div>
              <div className={styles.tagRow}>
                <Tag size='small'>{agent.backend}</Tag>
                <Tag size='small'>{agent.source}</Tag>
                {agent.teamCapable && <Tag size='small'>{t('rayan.metrics.teamCapable')}</Tag>}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  const renderFiles = () => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.projectFiles')}</h3>
          <span className={styles.sectionMeta}>{activeProject.workspace}</span>
        </div>
      </div>
      <div className={styles.tableLike}>
        {linkedFiles.map((file, index) => (
          <div key={file} className={styles.row}>
            <span className={styles.rowTitle}>{file}</span>
            <span className={styles.rowMeta}>{boardCards[index % boardCards.length]?.title ?? activeProject.name}</span>
            <Tag>{t('rayan.fields.linked')}</Tag>
          </div>
        ))}
      </div>
    </section>
  );

  const renderActivity = () => (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <h3 className={styles.sectionTitle}>{t('rayan.sections.activity')}</h3>
          <span className={styles.sectionMeta}>{t('rayan.sections.activityMeta')}</span>
        </div>
      </div>
      <div className={styles.tableLike}>
        {activityRows.map((row) => (
          <div key={`${row.title}-${row.status}`} className={styles.row}>
            <span className={styles.rowTitle}>{row.title}</span>
            <span className={styles.rowMeta}>{row.meta}</span>
            <Tag>{row.status}</Tag>
          </div>
        ))}
      </div>
    </section>
  );

  const renderActiveTab = () => {
    if (activeTab === 'board') return renderBoard();
    if (activeTab === 'knowledge') return renderKnowledge();
    if (activeTab === 'notebooklm') return renderNotebookLM();
    if (activeTab === 'agents') return renderAgents();
    if (activeTab === 'files') return renderFiles();
    if (activeTab === 'activity') return renderActivity();
    return renderOverview();
  };

  const renderContextList = (items: string[], icon: React.ReactNode, empty: string) => {
    if (items.length === 0) {
      return <span className={styles.contextValue}>{empty}</span>;
    }
    return (
      <ul className={styles.list}>
        {items.slice(0, 5).map((item) => (
          <li key={item} className={styles.listItem}>
            {icon}
            <span className='min-w-0 overflow-hidden text-ellipsis whitespace-nowrap'>{item}</span>
          </li>
        ))}
      </ul>
    );
  };

  const mcpNames = enabledMcpServers.map((server) => server.name || server.id);
  const activeAgentNames = dashboardAgents.filter((agent) => agent.available).map((agent) => agent.name);

  return (
    <div className={styles.shell}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <div className={styles.titleBlock}>
            <div className='flex items-center gap-8px flex-wrap'>
              <Tag color='arcoblue'>{t('rayan.projectLabel')}</Tag>
              <Tag>{activeProject.name}</Tag>
            </div>
            <h1 className={styles.title}>{t('rayan.title')}</h1>
            <p className={styles.subtitle}>{t('rayan.subtitle')}</p>
          </div>
          <div className={styles.toolbar}>
            <Tooltip content={t('rayan.actions.openTeamModeTooltip')}>
              <Button
                type='secondary'
                icon={<Robot theme='outline' size='14' />}
                disabled={!activeProject.team}
                onClick={() => {
                  if (activeProject.team) void navigate(`/team/${activeProject.team.id}`);
                }}
              >
                {t('rayan.actions.openTeamMode')}
              </Button>
            </Tooltip>
            <Button
              type='secondary'
              icon={<AlarmClock theme='outline' size='14' />}
              onClick={() => {
                void navigate('/scheduled');
              }}
            >
              {t('rayan.actions.openAutomations')}
            </Button>
          </div>
        </header>

        <div className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.statItem}>
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </div>
          ))}
        </div>

        <div className={styles.workspaceGrid}>
          <main className={styles.main}>
            <Tabs activeTab={activeTab} onChange={handleTabChange}>
              {tabs.map((tab) => (
                <Tabs.TabPane key={tab.key} title={tab.title} />
              ))}
            </Tabs>
            {renderActiveTab()}
          </main>

          <aside className={styles.contextPanel}>
            <div className='flex items-center justify-between gap-10px'>
              <h3 className={styles.sectionTitle}>{t('rayan.context.title')}</h3>
              <Tag color={isMcpServersLoading ? 'gray' : 'green'}>{t('rayan.liveData')}</Tag>
            </div>
            <div className={styles.contextSection}>
              <h4 className={styles.contextTitle}>{t('rayan.context.files')}</h4>
              {renderContextList(linkedFiles, <FileText theme='outline' size='14' />, t('rayan.empty.noFiles'))}
            </div>
            <div className={styles.contextSection}>
              <h4 className={styles.contextTitle}>{t('rayan.context.memory')}</h4>
              {renderContextList(linkedKnowledge, <Brain theme='outline' size='14' />, t('rayan.empty.noKnowledge'))}
            </div>
            <div className={styles.contextSection}>
              <h4 className={styles.contextTitle}>{t('rayan.context.mcpTools')}</h4>
              {renderContextList(mcpNames, <Puzzle theme='outline' size='14' />, t('rayan.empty.noMcpTools'))}
            </div>
            <div className={styles.contextSection}>
              <h4 className={styles.contextTitle}>{t('rayan.context.activeAgents')}</h4>
              {renderContextList(
                activeAgentNames,
                <Robot theme='outline' size='14' />,
                t('rayan.empty.noActiveAgents')
              )}
            </div>
            <div className={classNames(styles.contextSection, 'pt-2px')}>
              <h4 className={styles.contextTitle}>{t('rayan.context.notes')}</h4>
              <span className={styles.contextValue}>{t('rayan.context.noteCoreSafe')}</span>
            </div>
          </aside>
        </div>
        <TaskDrawer
          visible={taskDrawerVisible}
          task={editingTask}
          columns={columns}
          ownerOptions={taskOwnerOptions}
          onCancel={closeTaskDrawer}
          onSubmit={handleTaskSubmit}
        />
      </div>
    </div>
  );
};

export default RayanOS;

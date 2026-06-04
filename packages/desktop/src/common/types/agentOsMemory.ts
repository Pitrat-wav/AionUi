export const AGENT_OS_MEMORY_SYNC_MODES = ['manual', 'onSave'] as const;
export const AGENT_OS_MEMORY_LEVELS = ['session', 'project', 'longTerm'] as const;

export type AgentOsMemorySyncMode = (typeof AGENT_OS_MEMORY_SYNC_MODES)[number];
export type AgentOsMemoryLevel = (typeof AGENT_OS_MEMORY_LEVELS)[number];

export type AgentOsMemoryConfig = {
  enabled: boolean;
  vaultPath: string;
  restBaseUrl: string;
  restApiKey: string;
  syncMode: AgentOsMemorySyncMode;
  defaultLevel: AgentOsMemoryLevel;
};

export type AgentOsMemoryConfigPatch = Partial<AgentOsMemoryConfig>;

export const DEFAULT_AGENT_OS_MEMORY_CONFIG: AgentOsMemoryConfig = {
  enabled: false,
  vaultPath: '',
  restBaseUrl: 'http://127.0.0.1:27123',
  restApiKey: '',
  syncMode: 'manual',
  defaultLevel: 'project',
};

import { ipcBridge } from '@/common';
import { configService } from '@/common/config/configService';
import {
  AGENT_OS_MEMORY_LEVELS,
  AGENT_OS_MEMORY_SYNC_MODES,
  DEFAULT_AGENT_OS_MEMORY_CONFIG,
  type AgentOsMemoryConfig,
  type AgentOsMemoryConfigPatch,
  type AgentOsMemoryLevel,
  type AgentOsMemorySyncMode,
} from '@/common/types/agentOsMemory';
import { useCallback, useEffect, useState } from 'react';

type UseObsidianMemoryResult = {
  config: AgentOsMemoryConfig;
  isReady: boolean;
  isSaving: boolean;
  error: Error | null;
  updateConfig: (patch: AgentOsMemoryConfigPatch) => Promise<void>;
  chooseVaultPath: () => Promise<string | null>;
  resetConfig: () => Promise<void>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stringValue = (value: unknown): string => (typeof value === 'string' ? value : '');

const booleanValue = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);

const isSyncMode = (value: unknown): value is AgentOsMemorySyncMode =>
  typeof value === 'string' && AGENT_OS_MEMORY_SYNC_MODES.includes(value as AgentOsMemorySyncMode);

const isMemoryLevel = (value: unknown): value is AgentOsMemoryLevel =>
  typeof value === 'string' && AGENT_OS_MEMORY_LEVELS.includes(value as AgentOsMemoryLevel);

export const normalizeAgentOsMemoryConfig = (value: unknown): AgentOsMemoryConfig => {
  if (!isRecord(value)) return DEFAULT_AGENT_OS_MEMORY_CONFIG;

  return {
    enabled: booleanValue(value.enabled, DEFAULT_AGENT_OS_MEMORY_CONFIG.enabled),
    vaultPath: stringValue(value.vaultPath),
    restBaseUrl: stringValue(value.restBaseUrl) || DEFAULT_AGENT_OS_MEMORY_CONFIG.restBaseUrl,
    restApiKey: stringValue(value.restApiKey),
    syncMode: isSyncMode(value.syncMode) ? value.syncMode : DEFAULT_AGENT_OS_MEMORY_CONFIG.syncMode,
    defaultLevel: isMemoryLevel(value.defaultLevel) ? value.defaultLevel : DEFAULT_AGENT_OS_MEMORY_CONFIG.defaultLevel,
  };
};

export function useObsidianMemory(): UseObsidianMemoryResult {
  const [config, setConfig] = useState<AgentOsMemoryConfig>(DEFAULT_AGENT_OS_MEMORY_CONFIG);
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;

    configService
      .whenReady()
      .then(() => {
        if (!active) return;
        setConfig(normalizeAgentOsMemoryConfig(configService.get('agentOS.memory')));
        setIsReady(true);
      })
      .catch((nextError) => {
        if (!active) return;
        setError(nextError instanceof Error ? nextError : new Error(String(nextError)));
        setIsReady(true);
      });

    const unsubscribe = configService.subscribe('agentOS.memory', (value) => {
      setConfig(normalizeAgentOsMemoryConfig(value));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const saveConfig = useCallback(async (nextConfig: AgentOsMemoryConfig) => {
    setConfig(nextConfig);
    setIsSaving(true);
    setError(null);
    try {
      await configService.set('agentOS.memory', nextConfig);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError : new Error(String(nextError)));
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updateConfig = useCallback(
    async (patch: AgentOsMemoryConfigPatch) => {
      await saveConfig({ ...config, ...patch });
    },
    [config, saveConfig]
  );

  const chooseVaultPath = useCallback(async () => {
    const paths = await ipcBridge.dialog.showOpen.invoke({
      defaultPath: config.vaultPath || undefined,
      properties: ['openDirectory', 'createDirectory'],
    });
    const nextPath = paths?.[0] ?? null;
    if (!nextPath) return null;

    await saveConfig({ ...config, enabled: true, vaultPath: nextPath });
    return nextPath;
  }, [config, saveConfig]);

  const resetConfig = useCallback(async () => {
    await saveConfig(DEFAULT_AGENT_OS_MEMORY_CONFIG);
  }, [saveConfig]);

  return { config, isReady, isSaving, error, updateConfig, chooseVaultPath, resetConfig };
}

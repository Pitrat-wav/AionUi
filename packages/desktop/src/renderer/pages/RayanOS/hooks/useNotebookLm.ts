import { configService } from '@/common/config/configService';
import {
  DEFAULT_NOTEBOOK_LM_CONFIG,
  NOTEBOOK_LM_LOCATIONS,
  NOTEBOOK_LM_MODES,
  type NotebookLmConfig,
  type NotebookLmConfigPatch,
  type NotebookLmLocation,
  type NotebookLmMode,
} from '@/common/types/notebooklm';
import { useCallback, useEffect, useMemo, useState } from 'react';

type UseNotebookLmResult = {
  config: NotebookLmConfig;
  isReady: boolean;
  isSaving: boolean;
  error: Error | null;
  enterpriseEndpoint: string;
  updateConfig: (patch: NotebookLmConfigPatch) => Promise<void>;
  resetConfig: () => Promise<void>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const stringValue = (value: unknown): string => (typeof value === 'string' ? value : '');

const booleanValue = (value: unknown, fallback: boolean): boolean => (typeof value === 'boolean' ? value : fallback);

const isNotebookLmMode = (value: unknown): value is NotebookLmMode =>
  typeof value === 'string' && NOTEBOOK_LM_MODES.includes(value as NotebookLmMode);

const isNotebookLmLocation = (value: unknown): value is NotebookLmLocation =>
  typeof value === 'string' && NOTEBOOK_LM_LOCATIONS.includes(value as NotebookLmLocation);

const endpointPrefix = (location: NotebookLmLocation): string => {
  if (location === 'global') return 'global-';
  return `${location}-`;
};

export const buildNotebookLmEnterpriseEndpoint = (config: NotebookLmConfig): string =>
  `https://${endpointPrefix(config.enterpriseLocation)}discoveryengine.googleapis.com/v1alpha/projects/${config.enterpriseProjectNumber || '{PROJECT_NUMBER}'}/locations/${config.enterpriseLocation}/notebooks`;

export const normalizeNotebookLmConfig = (value: unknown): NotebookLmConfig => {
  if (!isRecord(value)) return DEFAULT_NOTEBOOK_LM_CONFIG;

  return {
    mode: isNotebookLmMode(value.mode) ? value.mode : DEFAULT_NOTEBOOK_LM_CONFIG.mode,
    enterpriseProjectNumber: stringValue(value.enterpriseProjectNumber),
    enterpriseLocation: isNotebookLmLocation(value.enterpriseLocation)
      ? value.enterpriseLocation
      : DEFAULT_NOTEBOOK_LM_CONFIG.enterpriseLocation,
    defaultNotebookId: stringValue(value.defaultNotebookId),
    personalNotebookUrl: stringValue(value.personalNotebookUrl),
    personalMirrorEnabled: booleanValue(value.personalMirrorEnabled, DEFAULT_NOTEBOOK_LM_CONFIG.personalMirrorEnabled),
  };
};

export function useNotebookLm(): UseNotebookLmResult {
  const [config, setConfig] = useState<NotebookLmConfig>(DEFAULT_NOTEBOOK_LM_CONFIG);
  const [isReady, setIsReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let active = true;

    configService
      .whenReady()
      .then(() => {
        if (!active) return;
        setConfig(normalizeNotebookLmConfig(configService.get('agentOS.notebooklm')));
        setIsReady(true);
      })
      .catch((nextError) => {
        if (!active) return;
        setError(nextError instanceof Error ? nextError : new Error(String(nextError)));
        setIsReady(true);
      });

    const unsubscribe = configService.subscribe('agentOS.notebooklm', (value) => {
      setConfig(normalizeNotebookLmConfig(value));
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const saveConfig = useCallback(async (nextConfig: NotebookLmConfig) => {
    setConfig(nextConfig);
    setIsSaving(true);
    setError(null);
    try {
      await configService.set('agentOS.notebooklm', nextConfig);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError : new Error(String(nextError)));
    } finally {
      setIsSaving(false);
    }
  }, []);

  const updateConfig = useCallback(
    async (patch: NotebookLmConfigPatch) => {
      await saveConfig({ ...config, ...patch });
    },
    [config, saveConfig]
  );

  const resetConfig = useCallback(async () => {
    await saveConfig(DEFAULT_NOTEBOOK_LM_CONFIG);
  }, [saveConfig]);

  const enterpriseEndpoint = useMemo(() => buildNotebookLmEnterpriseEndpoint(config), [config]);

  return { config, isReady, isSaving, error, enterpriseEndpoint, updateConfig, resetConfig };
}

import { configService } from '@/common/config/configService';
import { ipcBridge } from '@/common';
import { renderHook, waitFor } from '@testing-library/react';
import { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildNotebookLmEnterpriseEndpoint,
  normalizeNotebookLmConfig,
} from '@/renderer/pages/RayanOS/hooks/useNotebookLm';
import { normalizeAgentOsMemoryConfig, useObsidianMemory } from '@/renderer/pages/RayanOS/hooks/useObsidianMemory';

vi.mock('@/common/config/configService', () => ({
  configService: {
    whenReady: vi.fn(),
    get: vi.fn(),
    set: vi.fn(),
    subscribe: vi.fn(),
  },
}));

vi.mock('@/common', () => ({
  ipcBridge: {
    dialog: {
      showOpen: {
        invoke: vi.fn(),
      },
    },
  },
}));

describe('Agent OS integration settings hooks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(configService.whenReady).mockResolvedValue(undefined);
    vi.mocked(configService.get).mockReturnValue(undefined);
    vi.mocked(configService.set).mockResolvedValue(undefined);
    vi.mocked(configService.subscribe).mockReturnValue(() => {});
  });

  it('normalizes invalid Obsidian memory config to defaults', () => {
    const config = normalizeAgentOsMemoryConfig({ enabled: 'yes', syncMode: 'fast', defaultLevel: 'forever' });

    expect(config.enabled).toBe(false);
    expect(config.vaultPath).toBe('');
    expect(config.syncMode).toBe('manual');
    expect(config.defaultLevel).toBe('project');
  });

  it('saves the selected Obsidian shared memory folder', async () => {
    vi.mocked(ipcBridge.dialog.showOpen.invoke).mockResolvedValue(['/vault/AionMemory']);

    const { result } = renderHook(() => useObsidianMemory());

    await waitFor(() => {
      expect(result.current.isReady).toBe(true);
    });

    await act(async () => {
      await result.current.chooseVaultPath();
    });

    expect(configService.set).toHaveBeenCalledWith(
      'agentOS.memory',
      expect.objectContaining({
        enabled: true,
        vaultPath: '/vault/AionMemory',
      })
    );
  });

  it('normalizes NotebookLM config and builds the Enterprise endpoint', () => {
    const config = normalizeNotebookLmConfig({
      mode: 'enterprise',
      enterpriseProjectNumber: '123456789',
      enterpriseLocation: 'eu',
      defaultNotebookId: 'notebook-1',
    });

    expect(config.mode).toBe('enterprise');
    expect(buildNotebookLmEnterpriseEndpoint(config)).toBe(
      'https://eu-discoveryengine.googleapis.com/v1alpha/projects/123456789/locations/eu/notebooks'
    );
  });
});

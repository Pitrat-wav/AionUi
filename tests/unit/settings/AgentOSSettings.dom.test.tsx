import AgentOSSettings from '@/renderer/pages/settings/AgentOSSettings';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const chooseVaultPath = vi.fn();
const updateMemoryConfig = vi.fn();
const updateNotebookLmConfig = vi.fn();
const resetNotebookLmConfig = vi.fn();

vi.mock('@arco-design/web-react', async () => {
  const actual = await vi.importActual<typeof import('@arco-design/web-react')>('@arco-design/web-react');
  return {
    ...actual,
    Message: {
      error: vi.fn(),
      success: vi.fn(),
    },
  };
});

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

vi.mock('@/renderer/pages/settings/components/SettingsPageWrapper', () => ({
  default: ({ children }: { children: React.ReactNode }) => <div data-testid='settings-wrapper'>{children}</div>,
}));

vi.mock('@/renderer/pages/RayanOS/hooks/useObsidianMemory', () => ({
  useObsidianMemory: () => ({
    config: {
      enabled: true,
      vaultPath: '/vault/AionMemory',
      restBaseUrl: 'http://127.0.0.1:27123',
      restApiKey: '',
      syncMode: 'manual',
      defaultLevel: 'project',
    },
    isReady: true,
    isSaving: false,
    error: null,
    updateConfig: updateMemoryConfig,
    chooseVaultPath,
    resetConfig: vi.fn(),
  }),
}));

vi.mock('@/renderer/pages/RayanOS/hooks/useNotebookLm', () => ({
  useNotebookLm: () => ({
    config: {
      mode: 'enterprise',
      enterpriseProjectNumber: '123456789',
      enterpriseLocation: 'global',
      defaultNotebookId: 'notebook-1',
      personalNotebookUrl: '',
      personalMirrorEnabled: false,
    },
    isReady: true,
    isSaving: false,
    error: null,
    enterpriseEndpoint:
      'https://global-discoveryengine.googleapis.com/v1alpha/projects/123456789/locations/global/notebooks',
    updateConfig: updateNotebookLmConfig,
    resetConfig: resetNotebookLmConfig,
  }),
}));

describe('AgentOSSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    chooseVaultPath.mockResolvedValue('/vault/AionMemory');
  });

  it('renders Obsidian shared memory and NotebookLM settings', () => {
    render(<AgentOSSettings />);

    expect(screen.getByText('settings.agentOS.memory.title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('/vault/AionMemory')).toBeInTheDocument();
    expect(screen.getByText('settings.agentOS.notebooklm.title')).toBeInTheDocument();
    expect(screen.getByDisplayValue('123456789')).toBeInTheDocument();
  });

  it('opens the folder picker from the shared memory section', async () => {
    render(<AgentOSSettings />);

    fireEvent.click(screen.getByRole('button', { name: /settings.agentOS.memory.chooseFolder/i }));

    await waitFor(() => {
      expect(chooseVaultPath).toHaveBeenCalledTimes(1);
    });
  });
});

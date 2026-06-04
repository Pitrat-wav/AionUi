import type { AgentOsMemoryLevel, AgentOsMemorySyncMode } from '@/common/types/agentOsMemory';
import type { NotebookLmLocation, NotebookLmMode } from '@/common/types/notebooklm';
import { AGENT_OS_MEMORY_LEVELS, AGENT_OS_MEMORY_SYNC_MODES } from '@/common/types/agentOsMemory';
import { NOTEBOOK_LM_LOCATIONS, NOTEBOOK_LM_MODES } from '@/common/types/notebooklm';
import { useNotebookLm } from '@/renderer/pages/RayanOS/hooks/useNotebookLm';
import { useObsidianMemory } from '@/renderer/pages/RayanOS/hooks/useObsidianMemory';
import { Alert, Button, Input, Message, Select, Switch, Tag } from '@arco-design/web-react';
import { Brain, FileText, FolderSearch, Refresh } from '@icon-park/react';
import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import SettingsPageWrapper from './components/SettingsPageWrapper';

const AgentOSSettings: React.FC = () => {
  const { t } = useTranslation();
  const memory = useObsidianMemory();
  const notebookLm = useNotebookLm();

  useEffect(() => {
    if (memory.error) Message.error(t('settings.agentOS.memory.saveFailed'));
  }, [memory.error, t]);

  useEffect(() => {
    if (notebookLm.error) Message.error(t('settings.agentOS.notebooklm.saveFailed'));
  }, [notebookLm.error, t]);

  const chooseMemoryFolder = async () => {
    const path = await memory.chooseVaultPath();
    if (path) Message.success(t('settings.agentOS.memory.folderSaved'));
  };

  return (
    <SettingsPageWrapper contentClassName='max-w-980px'>
      <div className='flex flex-col gap-18px'>
        <div>
          <div className='flex items-center gap-8px'>
            <Brain theme='outline' size='20' />
            <h1 className='m-0 text-22px leading-30px font-650'>{t('settings.agentOS.title')}</h1>
          </div>
          <p className='m-0 mt-6px text-13px leading-20px text-t-secondary'>{t('settings.agentOS.subtitle')}</p>
        </div>

        <section className='flex flex-col gap-14px border border-b-base rd-8px bg-bg-2 p-16px'>
          <div className='flex items-start justify-between gap-12px'>
            <div className='min-w-0'>
              <div className='flex items-center gap-8px'>
                <FolderSearch theme='outline' size='18' />
                <h2 className='m-0 text-16px leading-24px font-650'>{t('settings.agentOS.memory.title')}</h2>
              </div>
              <p className='m-0 mt-4px text-13px leading-20px text-t-secondary'>
                {t('settings.agentOS.memory.description')}
              </p>
            </div>
            <Switch
              checked={memory.config.enabled}
              disabled={!memory.isReady || memory.isSaving}
              onChange={(checked) => {
                void memory.updateConfig({ enabled: checked });
              }}
            />
          </div>

          <Alert type='info' content={t('settings.agentOS.memory.folderHint')} />

          <div className='flex flex-col gap-6px'>
            <span className='text-12px leading-18px font-600 text-t-secondary'>
              {t('settings.agentOS.memory.folderLabel')}
            </span>
            <div className='grid grid-cols-[minmax(0,1fr)_auto] gap-8px max-[720px]:grid-cols-1'>
              <Input
                value={memory.config.vaultPath}
                placeholder={t('settings.agentOS.memory.folderPlaceholder')}
                readOnly
              />
              <Button
                type='primary'
                icon={<FolderSearch theme='outline' size='14' />}
                loading={memory.isSaving}
                onClick={() => {
                  void chooseMemoryFolder();
                }}
              >
                {t('settings.agentOS.memory.chooseFolder')}
              </Button>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-12px max-[720px]:grid-cols-1'>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.memory.syncMode')}
              </span>
              <Select
                value={memory.config.syncMode}
                disabled={memory.isSaving}
                onChange={(value) => {
                  void memory.updateConfig({ syncMode: value as AgentOsMemorySyncMode });
                }}
              >
                {AGENT_OS_MEMORY_SYNC_MODES.map((mode) => (
                  <Select.Option key={mode} value={mode}>
                    {t(`settings.agentOS.memory.syncModes.${mode}`)}
                  </Select.Option>
                ))}
              </Select>
            </div>

            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.memory.defaultLevel')}
              </span>
              <Select
                value={memory.config.defaultLevel}
                disabled={memory.isSaving}
                onChange={(value) => {
                  void memory.updateConfig({ defaultLevel: value as AgentOsMemoryLevel });
                }}
              >
                {AGENT_OS_MEMORY_LEVELS.map((level) => (
                  <Select.Option key={level} value={level}>
                    {t(`settings.agentOS.memory.levels.${level}`)}
                  </Select.Option>
                ))}
              </Select>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-12px max-[720px]:grid-cols-1'>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.memory.restBaseUrl')}
              </span>
              <Input
                value={memory.config.restBaseUrl}
                disabled={memory.isSaving}
                onChange={(value) => {
                  void memory.updateConfig({ restBaseUrl: value });
                }}
              />
            </div>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.memory.restApiKey')}
              </span>
              <Input.Password
                value={memory.config.restApiKey}
                placeholder={t('settings.agentOS.memory.restApiKeyPlaceholder')}
                disabled={memory.isSaving}
                onChange={(value) => {
                  void memory.updateConfig({ restApiKey: value });
                }}
              />
            </div>
          </div>
        </section>

        <section className='flex flex-col gap-14px border border-b-base rd-8px bg-bg-2 p-16px'>
          <div className='flex items-start justify-between gap-12px'>
            <div className='min-w-0'>
              <div className='flex items-center gap-8px'>
                <FileText theme='outline' size='18' />
                <h2 className='m-0 text-16px leading-24px font-650'>{t('settings.agentOS.notebooklm.title')}</h2>
              </div>
              <p className='m-0 mt-4px text-13px leading-20px text-t-secondary'>
                {t('settings.agentOS.notebooklm.description')}
              </p>
            </div>
            <Tag color={notebookLm.config.mode === 'enterprise' ? 'arcoblue' : 'orange'}>
              {t(`settings.agentOS.notebooklm.modes.${notebookLm.config.mode}`)}
            </Tag>
          </div>

          <Alert type='warning' content={t('settings.agentOS.notebooklm.apiBoundary')} />

          <div className='grid grid-cols-2 gap-12px max-[720px]:grid-cols-1'>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.notebooklm.mode')}
              </span>
              <Select
                value={notebookLm.config.mode}
                disabled={notebookLm.isSaving}
                onChange={(value) => {
                  void notebookLm.updateConfig({ mode: value as NotebookLmMode });
                }}
              >
                {NOTEBOOK_LM_MODES.map((mode) => (
                  <Select.Option key={mode} value={mode}>
                    {t(`settings.agentOS.notebooklm.modes.${mode}`)}
                  </Select.Option>
                ))}
              </Select>
            </div>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.notebooklm.location')}
              </span>
              <Select
                value={notebookLm.config.enterpriseLocation}
                disabled={notebookLm.isSaving}
                onChange={(value) => {
                  void notebookLm.updateConfig({ enterpriseLocation: value as NotebookLmLocation });
                }}
              >
                {NOTEBOOK_LM_LOCATIONS.map((location) => (
                  <Select.Option key={location} value={location}>
                    {t(`settings.agentOS.notebooklm.locations.${location}`)}
                  </Select.Option>
                ))}
              </Select>
            </div>
          </div>

          <div className='grid grid-cols-2 gap-12px max-[720px]:grid-cols-1'>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.notebooklm.projectNumber')}
              </span>
              <Input
                value={notebookLm.config.enterpriseProjectNumber}
                placeholder={t('settings.agentOS.notebooklm.projectNumberPlaceholder')}
                disabled={notebookLm.isSaving}
                onChange={(value) => {
                  void notebookLm.updateConfig({ enterpriseProjectNumber: value });
                }}
              />
            </div>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.notebooklm.defaultNotebookId')}
              </span>
              <Input
                value={notebookLm.config.defaultNotebookId}
                placeholder={t('settings.agentOS.notebooklm.defaultNotebookIdPlaceholder')}
                disabled={notebookLm.isSaving}
                onChange={(value) => {
                  void notebookLm.updateConfig({ defaultNotebookId: value });
                }}
              />
            </div>
          </div>

          <div className='flex flex-col gap-6px'>
            <span className='text-12px leading-18px font-600 text-t-secondary'>
              {t('settings.agentOS.notebooklm.enterpriseEndpoint')}
            </span>
            <Input value={notebookLm.enterpriseEndpoint} readOnly />
          </div>

          <div className='grid grid-cols-[minmax(0,1fr)_auto] gap-12px items-end max-[720px]:grid-cols-1'>
            <div className='flex flex-col gap-6px'>
              <span className='text-12px leading-18px font-600 text-t-secondary'>
                {t('settings.agentOS.notebooklm.personalNotebookUrl')}
              </span>
              <Input
                value={notebookLm.config.personalNotebookUrl}
                placeholder={t('settings.agentOS.notebooklm.personalNotebookUrlPlaceholder')}
                disabled={notebookLm.isSaving}
                onChange={(value) => {
                  void notebookLm.updateConfig({ personalNotebookUrl: value });
                }}
              />
            </div>
            <div className='flex items-center gap-8px h-32px'>
              <Switch
                checked={notebookLm.config.personalMirrorEnabled}
                disabled={notebookLm.isSaving}
                onChange={(checked) => {
                  void notebookLm.updateConfig({ personalMirrorEnabled: checked });
                }}
              />
              <span className='text-13px text-t-secondary'>{t('settings.agentOS.notebooklm.personalMirror')}</span>
            </div>
          </div>

          <div className='flex justify-end'>
            <Button
              type='secondary'
              icon={<Refresh theme='outline' size='14' />}
              loading={notebookLm.isSaving}
              onClick={() => {
                void notebookLm.resetConfig();
              }}
            >
              {t('settings.agentOS.reset')}
            </Button>
          </div>
        </section>
      </div>
    </SettingsPageWrapper>
  );
};

export default AgentOSSettings;

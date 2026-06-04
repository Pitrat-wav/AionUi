export const NOTEBOOK_LM_MODES = ['enterprise', 'personalMirror'] as const;
export const NOTEBOOK_LM_LOCATIONS = ['global', 'us', 'eu'] as const;

export type NotebookLmMode = (typeof NOTEBOOK_LM_MODES)[number];
export type NotebookLmLocation = (typeof NOTEBOOK_LM_LOCATIONS)[number];

export type NotebookLmConfig = {
  mode: NotebookLmMode;
  enterpriseProjectNumber: string;
  enterpriseLocation: NotebookLmLocation;
  defaultNotebookId: string;
  personalNotebookUrl: string;
  personalMirrorEnabled: boolean;
};

export type NotebookLmConfigPatch = Partial<NotebookLmConfig>;

export const DEFAULT_NOTEBOOK_LM_CONFIG: NotebookLmConfig = {
  mode: 'enterprise',
  enterpriseProjectNumber: '',
  enterpriseLocation: 'global',
  defaultNotebookId: '',
  personalNotebookUrl: '',
  personalMirrorEnabled: false,
};

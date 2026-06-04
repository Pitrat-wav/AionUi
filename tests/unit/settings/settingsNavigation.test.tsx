import { getBuiltinSettingsNavItems } from '@/renderer/pages/settings/components/SettingsPageWrapper';
import { describe, expect, it } from 'vitest';

const t = (key: string): string => key;

describe('settings navigation', () => {
  it('includes Agent OS settings in the built-in navigation', () => {
    const items = getBuiltinSettingsNavItems(true, t);

    expect(items.map((item) => item.path)).toContain('agent-os');
  });
});

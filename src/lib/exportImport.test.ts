import { describe, expect, it } from 'vitest';
import { validateImportBundle } from './exportImport';
import { createDefaultProfile } from './nutrition';

describe('validateImportBundle', () => {
  it('accepts a valid Mizan export bundle', () => {
    const res = validateImportBundle({
      app: 'Mizan',
      schemaVersion: 1,
      exportedAt: '2026-12-27T01:00:00.000Z',
      data: {
        profile: createDefaultProfile(),
        foods: [],
        recipes: [],
        mealEntries: [],
        workoutPlans: [],
        workoutSessions: [],
      },
    });
    expect(res.valid).toBe(true);
    expect(res.summary?.hasProfile).toBe(true);
  });

  it('rejects non-Mizan JSON', () => {
    const res = validateImportBundle({ app: 'OtherApp', data: {} });
    expect(res.valid).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it('rejects unsupported future schema versions', () => {
    const res = validateImportBundle({
      app: 'Mizan',
      schemaVersion: 99,
      data: {},
    });
    expect(res.valid).toBe(false);
  });
});

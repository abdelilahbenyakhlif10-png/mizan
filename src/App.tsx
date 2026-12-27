import React, { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db/database';
import { seedFoodsAndRecipesIfNeeded } from './data/moroccanFoods';
import { Layout } from './components/Layout';
import { ProfileView } from './components/ProfileView';
import { TodayView } from './components/TodayView';
import { JournalView } from './components/JournalView';
import { WorkoutView } from './components/WorkoutView';
import { ProgressView } from './components/ProgressView';
import {
  calculateNutritionTargets,
  createDefaultProfile,
  getTodayISO,
} from './lib/nutrition';
import type { AppTab, ThemeMode, UserProfile } from './types';

function applyTheme(theme: ThemeMode) {
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', shouldBeDark);
}

export const App: React.FC = () => {
  const storedProfile = useLiveQuery(
    async () => (await db.profile.get('default')) ?? null,
    []
  );
  const isLoading = storedProfile === undefined;
  const profile: UserProfile = storedProfile ?? createDefaultProfile();
  const isFirstSetup = !isLoading && storedProfile === null;

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const todayISO = getTodayISO();

  useEffect(() => {
    seedFoodsAndRecipesIfNeeded().catch(console.error);
  }, []);

  useEffect(() => {
    applyTheme(profile.theme);
  }, [profile.theme]);

  const targets = useMemo(() => calculateNutritionTargets(profile), [profile]);

  const handleSaveProfile = async (next: UserProfile) => {
    await db.profile.put({ ...next, id: 'default' });
    await db.bodyWeights.add({ date: todayISO, weightKg: next.weightKg });
    if (isFirstSetup) {
      setActiveTab('today');
    }
  };

  const handleToggleTheme = async () => {
    const nextTheme: ThemeMode = profile.theme === 'dark' ? 'light' : 'dark';
    const nextProfile: UserProfile = {
      ...profile,
      theme: nextTheme,
      updatedAt: new Date().toISOString(),
    };
    if (storedProfile) {
      await db.profile.put(nextProfile);
    } else {
      applyTheme(nextTheme);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)] text-[var(--ink-muted)] text-sm">
        Chargement de Mizan...
      </div>
    );
  }

  return (
    <Layout
      activeTab={isFirstSetup ? 'profile' : activeTab}
      onTabChange={(tab) => setActiveTab(isFirstSetup ? 'profile' : tab)}
      theme={profile.theme}
      onToggleTheme={handleToggleTheme}
    >
      {isFirstSetup ? (
        <ProfileView profile={profile} isFirstSetup onSave={handleSaveProfile} />
      ) : activeTab === 'profile' ? (
        <ProfileView profile={profile} onSave={handleSaveProfile} />
      ) : activeTab === 'today' ? (
        <TodayView
          profile={profile}
          targets={targets}
          onNavigate={setActiveTab}
        />
      ) : activeTab === 'journal' ? (
        <JournalView profile={profile} targets={targets} />
      ) : activeTab === 'workout' ? (
        <WorkoutView profile={profile} />
      ) : (
        <ProgressView />
      )}
    </Layout>
  );
};

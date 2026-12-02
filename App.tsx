import { useEffect, useState } from 'react';
import { sb, isConfigured } from './lib/supabaseClient';
import type { Session } from '@supabase/supabase-js';
import Auth from './pages/Auth';
import BottomNav, { TabKey } from './components/BottomNav';
import DayPage from './pages/DayPage';
import FoodPage from './pages/FoodPage';
import WorkoutsPage from './pages/WorkoutsPage';
import WeekPage from './pages/WeekPage';
import MeasuresPage from './pages/MeasuresPage';
import ArchivePage from './pages/ArchivePage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<TabKey>('day');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const handler = () => setSettingsOpen(true);
    window.addEventListener('open-settings', handler);
    return () => window.removeEventListener('open-settings', handler);
  }, []);

  useEffect(() => {
    if (!isConfigured) { setReady(true); return; }
    sb.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!ready) return <div className="app"><p className="muted">Загрузка…</p></div>;

  if (!isConfigured) {
    return (
      <div className="app">
        <div className="card">
          <h2>Нужна настройка ♡</h2>
          <p>
            Файл <code>.env</code> не найден. Создай его в корне проекта по образцу из
            <code>.env.example</code> (ключи Supabase) и перезапусти приложение.
          </p>
        </div>
      </div>
    );
  }

  if (!session) return <Auth />;

  return (
    <div className="app">
      {tab === 'day' && <DayPage />}
      {tab === 'food' && <FoodPage />}
      {tab === 'workouts' && <WorkoutsPage />}
      {tab === 'week' && <WeekPage />}
      {tab === 'measures' && <MeasuresPage />}
      {tab === 'archive' && <ArchivePage />}
      <BottomNav tab={tab} setTab={setTab} />
      <SettingsPage open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}

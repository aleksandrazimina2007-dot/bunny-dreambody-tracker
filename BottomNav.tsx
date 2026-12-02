export const TABS = [
  { key: 'day', label: 'День' },
  { key: 'food', label: 'Питание' },
  { key: 'workouts', label: 'Тренировки' },
  { key: 'week', label: 'Неделя' },
  { key: 'measures', label: 'Замеры' },
  { key: 'archive', label: 'Архив' },
] as const;

export type TabKey = typeof TABS[number]['key'];

export default function BottomNav({ tab, setTab }: { tab: TabKey; setTab: (t: TabKey) => void }) {
  return (
    <nav className="bottomnav">
      {TABS.map((t) => (
        <button key={t.key} className={'navbtn' + (tab === t.key ? ' active' : '')} onClick={() => setTab(t.key)}>
          {t.label}
        </button>
      ))}
    </nav>
  );
}

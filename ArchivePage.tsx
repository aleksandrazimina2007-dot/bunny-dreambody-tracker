import { useCallback, useEffect, useState } from 'react';
import { getFoodRange, getWorkouts, getMeasurements, getActivityRange, getFrequent, getProfile } from '../lib/api';
import { sb } from '../lib/supabaseClient';
import { rigaToday, addDays, humanDate, summarizeDay } from '../lib/date';

function download(name: string, content: string, mime: string) {
  const blob = new Blob(['\ufeff' + content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function ArchivePage() {
  const [from, setFrom] = useState(addDays(rigaToday(), -30));
  const [to, setTo] = useState(rigaToday());
  const [food, setFood] = useState<any[]>([]);
  const [workouts, setWorkouts] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFood(await getFoodRange(from, to));
    setWorkouts(await getWorkouts(from, to));
  }, [from, to]);

  useEffect(() => { load(); }, [load]);

  function exportCsv() {
    const rows = [['Дата', 'Приём', 'Продукт', 'Бренд', 'Граммы', 'Ккал', 'Белки', 'Жиры', 'Углеводы', 'Источник', 'Оценка']];
    for (const e of food) {
      rows.push([e.entry_date, e.meal, e.name, e.brand || '', e.grams, e.kcal, e.protein, e.fat, e.carbs, e.source || '', e.is_estimate ? 'да' : 'нет']);
    }
    download('bunny-food-' + from + '_' + to + '.csv', rows.map((r) => r.map((c) => '"' + String(c).replaceAll('"', '""') + '"').join(';')).join('\n'), 'text/csv;charset=utf-8');
  }

  async function backup() {
    setBusy(true);
    const dump: Record<string, any[]> = {};
    for (const [table, fn] of [
      ['food_entries', () => getFoodRange('1900-01-01', '2999-12-31')],
      ['workouts', () => getWorkouts('1900-01-01', '2999-12-31')],
      ['daily_activity', () => getActivityRange('1900-01-01', '2999-12-31')],
      ['body_measurements', () => getMeasurements()],
      ['frequent_products', () => getFrequent()],
      ['profiles', () => getProfile().then((p) => [p].filter(Boolean))],
    ] as [string, () => Promise<any>][] ) {
      dump[table] = await fn();
    }
    download('bunny-backup-' + rigaToday() + '.json', JSON.stringify(dump, null, 2), 'application/json');
    setBusy(false);
  }

  async function restore(file: File) {
    const text = await file.text();
    const dump = JSON.parse(text);
    for (const table of ['food_entries', 'daily_activity', 'body_measurements', 'frequent_products', 'workouts']) {
      const rows = dump[table] || [];
      if (!rows.length) continue;
      const clean = rows.map((r: any) => { const { id, created_at, ...rest } = r; return rest; });
      const { error } = await sb.from(table).upsert(clean);
      if (error) { alert('Ошибка восстановления ' + table + ': ' + error.message); return; }
    }
    alert('Данные восстановлены ♡');
    load();
  }

  const byDate = new Map<string, any[]>();
  for (const e of food) {
    const arr = byDate.get(e.entry_date) || [];
    arr.push(e);
    byDate.set(e.entry_date, arr);
  }

  return (
    <>
      <div className="topbar"><h1>Архив</h1></div>

      <div className="card row wrap">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 'auto' }} />
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 'auto' }} />
      </div>

      {[...byDate.keys()].sort().reverse().map((d) => {
        const items = byDate.get(d)!;
        const s = summarizeDay(items);
        return (
          <div key={d} className="card">
            <div className="row spread"><b>{humanDate(d)}</b><span className="muted">{s.kcal} ккал</span></div>
            {items.map((e) => (
              <div key={e.id} className="food-item">
                {e.meal}: <b>{e.name}</b>, {e.grams} г · {e.kcal} ккал
              </div>
            ))}
          </div>
        );
      })}

      {workouts.map((w) => (
        <div key={w.id} className="card">
          <b>{humanDate(w.entry_date)} · {w.title}</b>
          <div className="muted">{w.category}{w.duration_min ? ' · ' + w.duration_min + ' мин' : ''}</div>
        </div>
      ))}

      <div className="card">
        <h2>Резервное копирование</h2>
        <button className="btn-primary" style={{ width: '100%' }} onClick={backup} disabled={busy}>
          {busy ? 'Готовлю…' : 'Скачать полную резервную копию (JSON)'}
        </button>
        <label style={{ marginTop: 12 }}>Восстановить из копии</label>
        <input type="file" accept=".json" onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
        <button className="btn-primary" style={{ width: '100%', marginTop: 14 }} onClick={exportCsv}>Экспорт питания в CSV</button>
      </div>
    </>
  );
}

import { useCallback, useEffect, useState } from 'react';
import Bunny from '../components/Bunny';
import CalorieRing from '../components/CalorieRing';
import AddFoodSheet, { FoodDraft, calcTotals } from '../components/AddFoodSheet';
import AiBar from '../components/AiBar';
import { getProfile, getFoodEntries, getActivity, getWorkouts, getMeasurements, getFoodRange, summarizeDay, addFoodEntry, deleteFoodEntry, updateFoodEntry, saveActivity, deleteFrequent } from '../lib/api';
import { rigaToday, addDays, humanDate, greeting, lastNDays, shortDate } from '../lib/date';
import type { Profile, FoodEntry, DailyActivity, Workout, Measurement, FrequentProduct } from '../lib/types';
import { getFrequent } from '../lib/api';

const MEALS = ['завтрак', 'обед', 'перекус', 'ужин'];
const HUGS = [
  'Привет! Давай посмотрим, как проходит твой день ♡',
  'Помни: это твой дневник, а не отчёт. Всё в порядке.',
  'Маленькие шаги тоже считаются.',
  'Сегодня можно немного замедлиться. Отдых тоже часть прогресса.',
  'Я рядом. Записывай — а остальное потом ♡',
];

export default function DayPage() {
  const [date, setDate] = useState(rigaToday());
  const [profile, setProfile] = useState<Profile | null>(null);
  const [food, setFood] = useState<FoodEntry[]>([]);
  const [activity, setActivity] = useState<DailyActivity | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [measure, setMeasure] = useState<Measurement | null>(null);
  const [freq, setFreq] = useState<FrequentProduct[]>([]);
  const [week, setWeek] = useState<{ day: string; kcal: number }[]>([]);
  const [lastWorkout, setLastWorkout] = useState<Workout | null>(null);
  const [openMeal, setOpenMeal] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ meal: string; initial?: FoodDraft } | null>(null);
  const [stepsInput, setStepsInput] = useState('');

  const load = useCallback(async () => {
    setProfile(await getProfile());
    const f = await getFoodEntries(date);
    setFood(f);
    const a = await getActivity(date);
    setActivity(a);
    setStepsInput(a ? String(a.steps) : '');
    const from = addDays(date, -6);
    const ws = await getWorkouts(from, date);
    setWorkouts(ws);
    setLastWorkout(ws[0] || null);
    const ms = await getMeasurements();
    setMeasure(ms[0] || null);
    setFreq(await getFrequent());
    const fr = await getFoodRange(from, date);
    setWeek(lastNDays(7).map((d) => ({ day: d, kcal: summarizeDay(fr.filter((e) => e.entry_date === d)).kcal })));
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const totals = summarizeDay(food);
  const hug = HUGS[new Date().getDate() % HUGS.length];

  async function quickAddFreq(f: FrequentProduct, meal: string) {
    await addFoodEntry({
      entry_date: date, meal, name: f.name, brand: f.brand, grams: f.default_grams,
      kcal: Math.round((f.kcal100 * f.default_grams) / 100),
      protein: Math.round((f.protein100 * f.default_grams) / 100),
      fat: Math.round((f.fat100 * f.default_grams) / 100),
      carbs: Math.round((f.carbs100 * f.default_grams) / 100),
      source: 'частый продукт', is_estimate: false,
    });
    load();
  }

  async function saveSteps() {
    const steps = parseInt(stepsInput, 10) || 0;
    await saveActivity({
      entry_date: date,
      steps,
      walk_min: activity?.walk_min || 0,
      active_min: activity?.active_min || 0,
      cardio_min: activity?.cardio_min || 0,
      note: activity?.note || null,
      kcal_known: activity?.kcal_known ?? null,
    });
    load();
  }

  const steps = activity?.steps || 0;
  const stepGoal = profile?.step_goal || 15000;
  const knownBurn = (activity?.kcal_known || 0) + workouts.reduce((a, w) => a + (w.kcal || 0), 0);

  return (
    <>
      <div className="topbar">
        <div>
          <div className="muted">{humanDate(date)}</div>
          <h1 style={{ fontSize: '1.3rem' }}>{greeting()} ♡</h1>
        </div>
        <div className="row">
          <input
            type="date" value={date} onChange={(e) => setDate(e.target.value)}
            style={{ width: 'auto', padding: '6px 10px' }}
          />
          <button className="btn-ghost" title="Настройки" onClick={() => window.dispatchEvent(new CustomEvent('open-settings'))}>⚙︎</button>
        </div>
      </div>

      <div className="card" style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
        <Bunny size={64} />
        <div>
          <p style={{ margin: 0 }}>{hug}</p>
        </div>
      </div>

      <div className="card">
        <h2>Питание</h2>
        <CalorieRing eaten={totals.kcal} goal={profile?.kcal_goal || 1800} />
        {[
          { label: 'Белки', v: totals.p, goal: profile?.protein_goal || 0, unit: ' г' },
          { label: 'Жиры', v: totals.f, goal: profile?.fat_goal || 0, unit: ' г' },
          { label: 'Углеводы', v: totals.c, goal: profile?.carb_goal || 0, unit: ' г' },
        ].map((m) => (
          <div key={m.label} style={{ marginTop: 10 }}>
            <div className="row spread"><span>{m.label}</span><b>{m.v}{m.unit} / {m.goal}</b></div>
            <div className={'bar' + (m.v > m.goal && m.goal > 0 ? ' over' : '')}>
              <div style={{ width: (m.goal ? Math.min(100, (m.v / m.goal) * 100) : 0) + '%' }} />
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2>Активность</h2>
        <div className="row spread"><span>Шаги</span><b>{steps} / {stepGoal}</b></div>
        <div className="bar"><div style={{ width: Math.min(100, (steps / stepGoal) * 100) + '%' }} /></div>
        <div className="row" style={{ marginTop: 10 }}>
          <input type="number" inputMode="numeric" placeholder="ввести шаги вручную" value={stepsInput}
            onChange={(e) => setStepsInput(e.target.value)} />
          <button className="btn-primary btn-sm" onClick={saveSteps}>Записать</button>
        </div>
        <p className="muted">
          Прогулки: {activity?.walk_min || 0} мин · Активные минуты: {activity?.active_min || 0} ·
          Кардио: {activity?.cardio_min || 0} мин
        </p>
      </div>

      <AiBar onConfirmed={load} profile={profile} extraContext={'текущий экран: День, дата ' + date} />

      <div className="card">
        <h2>Приёмы пищи</h2>
        {MEALS.map((m) => {
          const items = food.filter((e) => e.meal === m);
          const s = summarizeDay(items);
          return (
            <div key={m} className="meal-block">
              <div className="row spread" onClick={() => setOpenMeal(openMeal === m ? null : m)} style={{ cursor: 'pointer' }}>
                <b>{m}</b>
                <span className="muted">{items.length ? s.kcal + ' ккал' : '—'} {openMeal === m ? '▾' : '▸'}</span>
              </div>
              {openMeal === m && (
                <div>
                  {items.map((e) => (
                    <div key={e.id} className="food-item">
                      <div className="row spread">
                        <span>{e.name}{e.brand ? ' · ' + e.brand : ''}, {e.grams} г</span>
                        <button className="btn-danger btn-sm" onClick={async () => { await deleteFoodEntry(e.id); load(); }}>×</button>
                      </div>
                      <div className="muted">
                        {e.kcal} ккал · Б {e.protein} · Ж {e.fat} · У {e.carbs}
                        {e.is_estimate && <span className="chip estimate-tag">оценка</span>}
                      </div>
                    </div>
                  ))}
                  <button className="btn-sm" onClick={() => setSheet({ meal: m, initial: { entry_date: date, meal: m, name: '', brand: '', grams: 100, kcal100: 0, protein100: 0, fat100: 0, carbs100: 0, source: '', is_estimate: true } })}>
                    + Добавить в «{m}»
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {freq.length > 0 && (
        <div className="card">
          <h2>Частые продукты</h2>
          {freq.map((f) => (
            <div key={f.id} className="food-item row spread">
              <span onClick={() => quickAddFreq(f, 'завтрак')} style={{ cursor: 'pointer' }}>
                <b>{f.name}</b> · {f.default_grams} г · {Math.round((f.kcal100 * f.default_grams) / 100)} ккал
                <div className="muted">нажми, чтобы записать в завтрак</div>
              </span>
              <button className="btn-ghost" onClick={async () => { await deleteFrequent(f.id); load(); }}>×</button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <h2>Баланс дня</h2>
        <table className="table">
          <tbody>
            <tr><td>Съедено</td><td><b>{totals.kcal} ккал</b></td></tr>
            <tr><td>Известный расход</td><td>{knownBurn > 0 ? knownBurn + ' ккал' : <span className="muted">нет данных</span>}</td></tr>
            <tr><td>Базовый обмен</td><td className="muted">{profile?.height_cm && profile?.age ? 'см. «Неделя»' : 'нет данных'}</td></tr>
            <tr><td>Разница</td><td>{knownBurn > 0 ? totals.kcal - knownBurn + ' ккал' : <span className="muted">нет данных</span>}</td></tr>
          </tbody>
        </table>
        <p className="muted">Расход считается только по данным, которые ты ввела сама. Дефицит — не цель и не оценка дня.</p>
      </div>

      <div className="card">
        <h2>Моя неделя</h2>
        <div className="row wrap">
          {week.map((w) => (
            <span key={w.day} className="chip">{shortDate(w.day)} · {w.kcal || '—'}</span>
          ))}
        </div>
      </div>

      {lastWorkout && (
        <div className="card">
          <h2>Последняя тренировка</h2>
          <b>{lastWorkout.title}</b>
          <p className="muted">
            {humanDate(lastWorkout.entry_date)} · {lastWorkout.category}
            {lastWorkout.duration_min ? ' · ' + lastWorkout.duration_min + ' мин' : ''}
          </p>
        </div>
      )}

      {measure && (
        <div className="card">
          <h2>Мои замеры</h2>
          <p>
            {measure.weight ? 'Вес: ' + measure.weight + ' кг · ' : ''}
            {measure.waist ? 'талия: ' + measure.waist + ' см · ' : ''}
            {measure.hips ? 'бёдра: ' + measure.hips + ' см' : ''}
          </p>
          <p className="muted">{humanDate(measure.entry_date)}</p>
        </div>
      )}

      {sheet && (
        <AddFoodSheet
          title="Добавить продукт"
          initial={sheet.initial!}
          onClose={() => setSheet(null)}
          onSave={async (d, t) => {
            await addFoodEntry({
              entry_date: d.entry_date, meal: d.meal, name: d.name.trim(),
              brand: d.brand || null, grams: Number(d.grams),
              kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs,
              source: d.source || 'вручную', is_estimate: d.is_estimate,
            });
            load();
          }}
        />
      )}
    </>
  );
}

import { useCallback, useEffect, useState } from 'react';
import AddFoodSheet, { FoodDraft, num } from '../components/AddFoodSheet';
import { getFoodEntries, deleteFoodEntry, updateFoodEntry, addFoodEntry, addFrequent } from '../lib/api';
import { rigaToday, addDays, humanDate, summarizeDay } from '../lib/date';
import type { FoodEntry, FrequentProduct } from '../lib/types';

const MEALS = ['завтрак', 'обед', 'перекус', 'ужин'];

function draftFrom(e: FoodEntry): FoodDraft {
  const g = e.grams || 1;
  return {
    id: e.id, entry_date: e.entry_date, meal: e.meal,
    name: e.name, brand: e.brand || '',
    grams: e.grams,
    kcal100: Math.round((e.kcal / g) * 100 * 10) / 10,
    protein100: Math.round(((e.protein || 0) / g) * 100 * 10) / 10,
    fat100: Math.round(((e.fat || 0) / g) * 100 * 10) / 10,
    carbs100: Math.round(((e.carbs || 0) / g) * 100 * 10) / 10,
    source: e.source || '', is_estimate: e.is_estimate,
  };
}

export default function FoodPage() {
  const [date, setDate] = useState(rigaToday());
  const [food, setFood] = useState<FoodEntry[]>([]);
  const [sheet, setSheet] = useState<FoodDraft | null>(null);
  const [freq, setFreq] = useState<FrequentProduct[]>([]);

  const load = useCallback(async () => {
    setFood(await getFoodEntries(date));
  }, [date]);

  useEffect(() => { load(); }, [load]);

  const totals = summarizeDay(food);

  async function moveEntry(e: FoodEntry, newDate: string) {
    if (!newDate) return;
    await updateFoodEntry(e.id, { entry_date: newDate });
    load();
  }

  return (
    <>
      <div className="topbar">
        <h1>Питание</h1>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 'auto' }} />
      </div>

      <div className="card">
        <b>Итог дня: {totals.kcal} ккал · Б {totals.p} · Ж {totals.f} · У {totals.c}</b>
      </div>

      <button className="btn-primary" style={{ width: '100%' }}
        onClick={() => setSheet({ entry_date: date, meal: 'перекус', name: '', brand: '', grams: 100, kcal100: 0, protein100: 0, fat100: 0, carbs100: 0, source: '', is_estimate: true })}>
        + Добавить продукт
      </button>

      {MEALS.map((m) => {
        const items = food.filter((e) => e.meal === m);
        if (!items.length) return null;
        const s = summarizeDay(items);
        return (
          <div key={m} className="card">
            <div className="row spread"><h3>{m}</h3><span className="muted">{s.kcal} ккал</span></div>
            {items.map((e) => (
              <div key={e.id} className="food-item">
                <div className="row spread">
                  <span onClick={() => setSheet(draftFrom(e))} style={{ cursor: 'pointer' }}>
                    <b>{e.name}</b>{e.brand ? ' · ' + e.brand : ''}, {e.grams} г
                  </span>
                  <button className="btn-danger btn-sm" onClick={async () => { await deleteFoodEntry(e.id); load(); }}>×</button>
                </div>
                <div className="muted">
                  {e.kcal} ккал · Б {e.protein} · Ж {e.fat} · У {e.carbs}
                  {e.is_estimate && <span className="chip estimate-tag">оценка</span>}
                  {e.source && <span className="chip">{e.source}</span>}
                </div>
                <div className="row wrap" style={{ marginTop: 6 }}>
                  <button className="btn-sm" onClick={async () => {
                    const g = prompt('Новая граммовка, г:', String(e.grams));
                    if (!g) return;
                    const ng = num(g);
                    const scale = ng / (e.grams || 1);
                    await updateFoodEntry(e.id, {
                      grams: ng, kcal: Math.round(e.kcal * scale), protein: Math.round(e.protein * scale),
                      fat: Math.round(e.fat * scale), carbs: Math.round(e.carbs * scale),
                    });
                    load();
                  }}>Изменить граммовку</button>
                  <button className="btn-sm" onClick={async () => {
                    await addFrequent({
                      name: e.name, brand: e.brand || null, default_grams: e.grams,
                      kcal100: Math.round((e.kcal / (e.grams || 1)) * 100),
                      protein100: Math.round(((e.protein || 0) / (e.grams || 1)) * 100),
                      fat100: Math.round(((e.fat || 0) / (e.grams || 1)) * 100),
                      carbs100: Math.round(((e.carbs || 0) / (e.grams || 1)) * 100),
                    });
                    load();
                  }}>★ В частые</button>
                  <label className="muted" style={{ display: 'inline' }}>перенести на:
                    <input type="date" style={{ width: 'auto', padding: '4px 8px', marginLeft: 6 }}
                      onChange={(ev) => moveEntry(e, ev.target.value)} min={addDays(rigaToday(), -365)} />
                  </label>
                </div>
              </div>
            ))}
          </div>
        );
      })}

      {sheet && (
        <AddFoodSheet
          title={sheet.id ? 'Редактировать' : 'Добавить продукт'}
          initial={sheet}
          onClose={() => setSheet(null)}
          onSave={async (d, t) => {
            if (d.id) {
              await updateFoodEntry(d.id, {
                entry_date: d.entry_date, meal: d.meal, name: d.name.trim(), brand: d.brand || null,
                grams: num(d.grams), kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs,
                source: d.source || 'вручную', is_estimate: d.is_estimate,
              });
            } else {
              await addFoodEntry({
                entry_date: d.entry_date, meal: d.meal, name: d.name.trim(), brand: d.brand || null,
                grams: num(d.grams), kcal: t.kcal, protein: t.protein, fat: t.fat, carbs: t.carbs,
                source: d.source || 'вручную', is_estimate: d.is_estimate,
              });
            }
            load();
          }}
        />
      )}
    </>
  );
}

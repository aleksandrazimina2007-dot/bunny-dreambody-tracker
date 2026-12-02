import { useEffect, useState } from 'react';
import Modal from './Modal';
import { searchProducts, getFrequent, addProduct } from '../lib/api';
import type { Product, FrequentProduct, FoodEntry } from '../lib/types';

const MEALS = ['завтрак', 'обед', 'перекус', 'ужин'];

export interface FoodDraft {
  id?: string;
  entry_date: string;
  meal: string;
  name: string;
  brand: string;
  grams: number;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  source: string;
  is_estimate: boolean;
}

export function calcTotals(d: FoodDraft) {
  const g = Number(d.grams) || 0;
  const k = (n: number) => Math.round(((Number(n) || 0) * g) / 100 * 10) / 10;
  return {
    kcal: k(d.kcal100), protein: k(d.protein100), fat: k(d.fat100), carbs: k(d.carbs100),
  };
}

export function num(v: any) { const n = Number(v); return isFinite(n) ? n : 0; }

export default function AddFoodSheet(props: {
  title: string;
  initial: FoodDraft;
  onClose: () => void;
  onSave: (d: FoodDraft, totals: ReturnType<typeof calcTotals>) => Promise<void>;
}) {
  const [d, setD] = useState<FoodDraft>(props.initial);
  const [results, setResults] = useState<(Product | FrequentProduct)[]>([]);
  const [busy, setBusy] = useState(false);
  const totals = calcTotals(d);

  useEffect(() => {
    const q = d.name.trim();
    if (q.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const [prods, freq] = await Promise.all([searchProducts(q), getFrequent()]);
      const ffiltered = freq.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()));
      setResults([...ffiltered, ...prods].slice(0, 8));
    }, 250);
    return () => clearTimeout(t);
  }, [d.name]);

  function set(patch: Partial<FoodDraft>) { setD((x) => ({ ...x, ...patch })); }

  function pick(p: any) {
    set({
      name: p.name,
      brand: p.brand || '',
      kcal100: num(p.kcal100),
      protein100: num(p.protein100),
      fat100: num(p.fat100),
      carbs100: num(p.carbs100),
      source: (p as Product).source || 'частый продукт',
      is_estimate: Boolean((p as Product).is_estimate),
    });
    setResults([]);
  }

  async function save() {
    setBusy(true);
    try {
      // если продукт новый — сохраняем в базу продуктов для будущего поиска
      if (d.name.trim() && !results.length && Number(d.kcal100) > 0) {
        await addProduct({
          user_id: null, name: d.name.trim(), brand: d.brand || null,
          kcal100: num(d.kcal100), protein100: num(d.protein100),
          fat100: num(d.fat100), carbs100: num(d.carbs100),
          source: d.source || 'данные пользователя', is_estimate: d.is_estimate,
        });
      }
      await props.onSave(d, totals);
      props.onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={props.title} onClose={props.onClose}>
      <label>Продукт</label>
      <input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="Например: творог 5%" />
      {results.length > 0 && (
        <div className="food-item">
          {results.map((r: any) => (
            <div key={r.id} style={{ padding: '6px 0', borderBottom: '1px solid #f6e6ec', cursor: 'pointer' }} onClick={() => pick(r)}>
              <b>{r.name}</b> {r.brand && <span className="muted">· {r.brand}</span>}
              <div className="muted">{r.kcal100} ккал · Б {r.protein100} · Ж {r.fat100} · У {r.carbs100} на 100 г
                {(r as Product).is_estimate && <span className="chip estimate-tag">оценка</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="statgrid">
        <div>
          <label>Бренд</label>
          <input value={d.brand || ''} onChange={(e) => set({ brand: e.target.value })} placeholder="необязательно" />
        </div>
        <div>
          <label>Граммовка</label>
          <input type="number" inputMode="decimal" value={d.grams} onChange={(e) => set({ grams: num(e.target.value) })} />
        </div>
      </div>

      <label>Приём пищи</label>
      <div className="row wrap">
        {MEALS.map((m) => (
          <button key={m} className={'btn-sm' + (d.meal === m ? ' btn-primary' : '')} onClick={() => set({ meal: m })}>{m}</button>
        ))}
      </div>

      <div className="statgrid">
        <div><label>Ккал на 100 г</label><input type="number" inputMode="decimal" value={d.kcal100} onChange={(e) => set({ kcal100: num(e.target.value) })} /></div>
        <div><label>Белки на 100 г</label><input type="number" inputMode="decimal" value={d.protein100} onChange={(e) => set({ protein100: num(e.target.value) })} /></div>
        <div><label>Жиры на 100 г</label><input type="number" inputMode="decimal" value={d.fat100} onChange={(e) => set({ fat100: num(e.target.value) })} /></div>
        <div><label>Углеводы на 100 г</label><input type="number" inputMode="decimal" value={d.carbs100} onChange={(e) => set({ carbs100: num(e.target.value) })} /></div>
      </div>

      <label>Источник данных</label>
      <input value={d.source} onChange={(e) => set({ source: e.target.value })} placeholder="упаковка / справочник / оценка" />

      <div className="row">
        <input type="checkbox" id="est" checked={d.is_estimate} onChange={(e) => set({ is_estimate: e.target.checked })} style={{ width: 'auto' }} />
        <label htmlFor="est" style={{ margin: 0 }}>Пометить как «оценка»</label>
      </div>

      <div className="card" style={{ margin: '14px 0 8px', background: '#fdf6f8', boxShadow: 'none' }}>
        <b>Итого за порцию ({d.grams} г):</b><br />
        {totals.kcal} ккал · Б {totals.protein} · Ж {totals.fat} · У {totals.carbs}
      </div>

      <button className="btn-primary" style={{ width: '100%' }} disabled={busy || !d.name.trim()} onClick={save}>
        {busy ? 'Сохраняю…' : 'Сохранить'}
      </button>
    </Modal>
  );
}

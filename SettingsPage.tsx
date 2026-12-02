import { useEffect, useState } from 'react';
import Modal from '../components/Modal';
import { getProfile, saveProfile, getMeasurements } from '../lib/api';
import { sb } from '../lib/supabaseClient';
import type { Profile } from '../lib/types';

export default function SettingsPage({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [p, setP] = useState<Profile | null>(null);
  const [weight, setWeight] = useState<number | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    getProfile().then(setP);
    getMeasurements().then((ms) => setWeight(ms[0]?.weight ?? null));
  }, [open]);

  if (!open || !p) return null;

  // Базовый обмен (Миффлин — Сан Жеор): считаем только если есть все данные.
  let bmr: number | null = null;
  if (weight && p.height_cm && p.age) {
    const base = 10 * weight + 6.25 * p.height_cm - 5 * p.age;
    bmr = Math.round(p.sex === 'мужской' ? base + 5 : base - 161);
  }

  async function save() {
    await saveProfile(p);
    setMsg('Сохранено ♡');
    setTimeout(() => setMsg(''), 1500);
  }

  async function wipeAll() {
    if (!confirm('Удалить ВСЕ данные дневника безвозвратно?')) return;
    const uid = (await sb.auth.getUser()).data.user?.id;
    for (const t of ['exercise_sets', 'exercises', 'workouts', 'food_entries', 'daily_activity', 'body_measurements', 'frequent_products', 'products']) {
      await sb.from(t).delete().neq('id', '00000000-0000-0000-0000-000000000000');
    }
    if (uid) await sb.from('profiles').delete().eq('id', uid);
    alert('Данные удалены. Аккаунт в Supabase можно удалить в dashboard.');
  }

  const f = (k: keyof Profile) => (e: any) => setP({ ...p, [k]: e.target.value });

  return (
    <Modal title="Настройки" onClose={onClose}>
      <label>Имя</label>
      <input value={p.nickname || ''} onChange={f('nickname')} />

      <div className="statgrid">
        <div><label>Ориентир калорий</label><input type="number" value={p.kcal_goal} onChange={(e) => setP({ ...p, kcal_goal: Number(e.target.value) })} /></div>
        <div><label>Цель шагов</label><input type="number" value={p.step_goal} onChange={(e) => setP({ ...p, step_goal: Number(e.target.value) })} /></div>
        <div><label>Белки, г</label><input type="number" value={p.protein_goal} onChange={(e) => setP({ ...p, protein_goal: Number(e.target.value) })} /></div>
        <div><label>Жиры, г</label><input type="number" value={p.fat_goal} onChange={(e) => setP({ ...p, fat_goal: Number(e.target.value) })} /></div>
        <div><label>Углеводы, г</label><input type="number" value={p.carb_goal} onChange={(e) => setP({ ...p, carb_goal: Number(e.target.value) })} /></div>
        <div><label>Рост, см</label><input type="number" value={p.height_cm ?? ''} onChange={(e) => setP({ ...p, height_cm: e.target.value ? Number(e.target.value) : null })} /></div>
        <div><label>Возраст</label><input type="number" value={p.age ?? ''} onChange={(e) => setP({ ...p, age: e.target.value ? Number(e.target.value) : null })} /></div>
        <div>
          <label>Пол (для расчёта обмена)</label>
          <select value={p.sex || ''} onChange={(e) => setP({ ...p, sex: e.target.value || null })}>
            <option value="">не указан</option>
            <option>женский</option>
            <option>мужской</option>
          </select>
        </div>
      </div>

      <div className="hintbox" style={{ marginTop: 12 }}>
        Базовый обмен: {bmr ? bmr + ' ккал/день (расчёт Миффлина — Сан Жеора)' : 'нет данных — заполни вес, рост и возраст'}
        <br />Ориентиры питания — твои настройки, а не медицинская норма.
      </div>

      <button className="btn-primary" style={{ width: '100%', marginTop: 12 }} onClick={save}>Сохранить</button>
      {msg && <p className="muted" style={{ textAlign: 'center' }}>{msg}</p>}

      <button className="btn-danger" style={{ width: '100%', marginTop: 16 }} onClick={wipeAll}>Удалить все мои данные</button>
      <p className="muted">Выйти из аккаунта можно в меню ниже.</p>
      <button className="btn-ghost" style={{ width: '100%' }} onClick={() => sb.auth.signOut()}>Выйти</button>
    </Modal>
  );
}

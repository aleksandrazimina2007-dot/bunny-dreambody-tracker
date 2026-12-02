import { sb } from './supabaseClient';
import type { FoodEntry, Product, FrequentProduct, Workout, DailyActivity, Measurement, Profile } from './types';

// ---------- Профиль ----------
export async function getProfile(): Promise<Profile | null> {
  const { data } = await sb.from('profiles').select('*').maybeSingle();
  return data as Profile | null;
}

export async function saveProfile(patch: Partial<Profile>) {
  const uid = (await sb.auth.getUser()).data.user?.id;
  if (!uid) throw new Error('нет сессии');
  const { error } = await sb.from('profiles').update(patch).eq('id', uid);
  if (error) throw error;
}

// ---------- Питание ----------
export async function getFoodEntries(date: string): Promise<FoodEntry[]> {
  const { data, error } = await sb.from('food_entries').select('*').eq('entry_date', date).order('created_at');
  if (error) throw error;
  return (data || []) as FoodEntry[];
}

export async function getFoodRange(from: string, to: string): Promise<FoodEntry[]> {
  const { data, error } = await sb.from('food_entries').select('*').gte('entry_date', from).lte('entry_date', to).order('entry_date');
  if (error) throw error;
  return (data || []) as FoodEntry[];
}

export async function addFoodEntry(e: Omit<FoodEntry, 'id'>) {
  const { data, error } = await sb.from('food_entries').insert(e).select().single();
  if (error) throw error;
  return data as FoodEntry;
}

export async function updateFoodEntry(id: string, patch: Partial<FoodEntry>) {
  const { error } = await sb.from('food_entries').update(patch).eq('id', id);
  if (error) throw error;
}

export async function deleteFoodEntry(id: string) {
  const { error } = await sb.from('food_entries').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Продукты ----------
export async function searchProducts(q: string): Promise<Product[]> {
  const { data } = await sb.from('products').select('*').ilike('name', '%' + q + '%').limit(12);
  return (data || []) as Product[];
}

export async function addProduct(p: Omit<Product, 'id'>) {
  const { data, error } = await sb.from('products').insert({ ...p, user_id: (await sb.auth.getUser()).data.user?.id ?? null }).select().single();
  if (error) throw error;
  return data as Product;
}

// ---------- Частые продукты ----------
export async function getFrequent(): Promise<FrequentProduct[]> {
  const { data } = await sb.from('frequent_products').select('*').order('name');
  return (data || []) as FrequentProduct[];
}

export async function addFrequent(f: Omit<FrequentProduct, 'id'>) {
  const { error } = await sb.from('frequent_products').upsert(f, { onConflict: 'user_id,name' });
  if (error) throw error;
}

export async function deleteFrequent(id: string) {
  await sb.from('frequent_products').delete().eq('id', id);
}

// ---------- Активность ----------
export async function getActivity(date: string): Promise<DailyActivity | null> {
  const { data } = await sb.from('daily_activity').select('*').eq('entry_date', date).maybeSingle();
  return (data || null) as DailyActivity | null;
}

export async function getActivityRange(from: string, to: string): Promise<DailyActivity[]> {
  const { data } = await sb.from('daily_activity').select('*').gte('entry_date', from).lte('entry_date', to).order('entry_date');
  return (data || []) as DailyActivity[];
}

export async function saveActivity(a: DailyActivity) {
  const { error } = await sb.from('daily_activity').upsert(a, { onConflict: 'user_id,entry_date' });
  if (error) throw error;
}

// ---------- Тренировки ----------
export async function getWorkouts(from: string, to: string): Promise<Workout[]> {
  const { data, error } = await sb.from('workouts')
    .select('*, exercises(*, exercise_sets(*))')
    .gte('entry_date', from).lte('entry_date', to)
    .order('entry_date', { ascending: false });
  if (error) throw error;
  return (data || []) as Workout[];
}

export interface WorkoutDraft {
  entry_date: string;
  title: string;
  category: string;
  duration_min: number | null;
  notes: string | null;
  feeling: string | null;
  kcal: number | null;
  kcal_is_estimate: boolean;
  exercises: { name: string; sets: { set_number: number; weight: number | null; reps: number | null }[] }[];
}

export async function addWorkout(d: WorkoutDraft) {
  const { data: w, error } = await sb.from('workouts').insert({
    entry_date: d.entry_date, title: d.title, category: d.category,
    duration_min: d.duration_min, notes: d.notes, feeling: d.feeling,
    kcal: d.kcal, kcal_is_estimate: d.kcal_is_estimate,
  }).select().single();
  if (error) throw error;
  for (let i = 0; i < d.exercises.length; i++) {
    const ex = d.exercises[i];
    const { data: e, error: e2 } = await sb.from('exercises').insert({
      workout_id: w.id, name: ex.name, position: i + 1,
    }).select().single();
    if (e2) throw e2;
    if (ex.sets.length) {
      const { error: s3 } = await sb.from('exercise_sets').insert(
        ex.sets.map((s, idx) => ({ exercise_id: e.id, set_number: idx + 1, weight: s.weight, reps: s.reps }))
      );
      if (s3) throw s3;
    }
  }
  return w as Workout;
}

export async function deleteWorkout(id: string) {
  const { error } = await sb.from('workouts').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Замеры ----------
export async function getMeasurements(): Promise<Measurement[]> {
  const { data } = await sb.from('body_measurements').select('*').order('entry_date', { ascending: false });
  return (data || []) as Measurement[];
}

export async function saveMeasurement(m: Partial<Measurement> & { entry_date: string }) {
  const { error } = await sb.from('body_measurements').upsert(m, { onConflict: 'user_id,entry_date' });
  if (error) throw error;
}

export async function deleteMeasurement(id: string) {
  await sb.from('body_measurements').delete().eq('id', id);
}

// ---------- Сводка дня ----------
export function summarizeDay(food: FoodEntry[]) {
  const s = food.reduce(
    (a, e) => ({ kcal: a.kcal + Number(e.kcal), p: a.p + Number(e.protein), f: a.f + Number(e.fat), c: a.c + Number(e.carbs) }),
    { kcal: 0, p: 0, f: 0, c: 0 }
  );
  return { kcal: Math.round(s.kcal), p: Math.round(s.p), f: Math.round(s.f), c: Math.round(s.c) };
}

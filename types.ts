export interface Profile {
  id: string;
  nickname: string;
  kcal_goal: number;
  protein_goal: number;
  fat_goal: number;
  carb_goal: number;
  step_goal: number;
  sex: string | null;
  height_cm: number | null;
  age: number | null;
}

export interface FoodEntry {
  id: string;
  entry_date: string;
  meal: string;
  name: string;
  brand: string | null;
  grams: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  source: string | null;
  is_estimate: boolean;
}

export interface Product {
  id: string;
  user_id: string | null;
  name: string;
  brand: string | null;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
  source: string | null;
  is_estimate: boolean;
}

export interface FrequentProduct {
  id: string;
  name: string;
  brand: string | null;
  default_grams: number;
  kcal100: number;
  protein100: number;
  fat100: number;
  carbs100: number;
}

export interface SetRow {
  id: string;
  exercise_id: string;
  set_number: number;
  weight: number | null;
  reps: number | null;
}

export interface Exercise {
  id: string;
  workout_id: string;
  name: string;
  position: number;
  sets?: SetRow[];
}

export interface Workout {
  id: string;
  entry_date: string;
  title: string;
  category: string;
  duration_min: number | null;
  notes: string | null;
  feeling: string | null;
  kcal: number | null;
  kcal_is_estimate: boolean;
  exercises?: Exercise[];
}

export interface DailyActivity {
  entry_date: string;
  steps: number;
  walk_min: number;
  active_min: number;
  cardio_min: number;
  note: string | null;
  kcal_known: number | null;
}

export interface Measurement {
  id: string;
  entry_date: string;
  weight: number | null;
  waist: number | null;
  belly: number | null;
  hips: number | null;
  left_thigh: number | null;
  right_thigh: number | null;
  extra: Record<string, number> | null;
}

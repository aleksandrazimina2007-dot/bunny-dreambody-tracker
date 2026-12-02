import type { AiDraft } from '../components/AiBar';
import { addFoodEntry, saveActivity, addWorkout, updateFoodEntry, saveMeasurement } from './api';
import { rigaToday } from './date';

// Применяет подтверждённый черновик ИИ к базе данных.
export async function applyDraft(d: AiDraft) {
  const draft = d.draft || {};
  switch (d.intent) {
    case 'add_food': {
      const items = Array.isArray(draft.items) ? draft.items : [draft];
      for (const it of items) {
        await addFoodEntry({
          entry_date: it.date || rigaToday(),
          meal: it.meal || 'перекус',
          name: it.name,
          brand: it.brand || null,
          grams: Number(it.grams) || 0,
          kcal: Number(it.kcal) || 0,
          protein: Number(it.protein) || 0,
          fat: Number(it.fat) || 0,
          carbs: Number(it.carbs) || 0,
          source: it.source || 'оценка ИИ',
          is_estimate: it.is_estimate !== false,
        });
      }
      return;
    }
    case 'edit_food': {
      if (!draft.id) throw new Error('нет id записи');
      const patch: any = {};
      for (const k of ['name', 'brand', 'grams', 'kcal', 'protein', 'fat', 'carbs', 'meal', 'entry_date']) {
        if (draft[k] !== undefined && draft[k] !== null) patch[k] = draft[k];
      }
      if (patch.grams !== undefined) {
        const g = Number(patch.grams);
        if (draft.kcal100) {
          patch.kcal = Math.round((Number(draft.kcal100) * g) / 10) / 1;
          patch.protein = Math.round(((Number(draft.protein100) || 0) * g) / 10);
          patch.fat = Math.round(((Number(draft.fat100) || 0) * g) / 10);
          patch.carbs = Math.round(((Number(draft.carbs100) || 0) * g) / 10);
        }
      }
      await updateFoodEntry(draft.id, patch);
      return;
    }
    case 'add_steps': {
      await saveActivity({
        entry_date: draft.date || rigaToday(),
        steps: Number(draft.steps) || 0,
        walk_min: Number(draft.walk_min) || 0,
        active_min: Number(draft.active_min) || 0,
        cardio_min: Number(draft.cardio_min) || 0,
        note: draft.note || null,
        kcal_known: null,
      });
      return;
    }
    case 'add_workout': {
      await addWorkout({
        entry_date: draft.date || rigaToday(),
        title: draft.title || 'Тренировка',
        category: draft.category || 'силовые тренировки',
        duration_min: draft.duration_min ? Number(draft.duration_min) : null,
        notes: draft.notes || null,
        feeling: null,
        kcal: draft.kcal ? Number(draft.kcal) : null,
        kcal_is_estimate: true,
        exercises: Array.isArray(draft.exercises) ? draft.exercises : [],
      });
      return;
    }
    case 'add_measurement': {
      await saveMeasurement({
        entry_date: draft.date || rigaToday(),
        weight: draft.weight != null ? Number(draft.weight) : null,
        waist: draft.waist != null ? Number(draft.waist) : null,
        belly: draft.belly != null ? Number(draft.belly) : null,
        hips: draft.hips != null ? Number(draft.hips) : null,
        left_thigh: draft.left_thigh != null ? Number(draft.left_thigh) : null,
        right_thigh: draft.right_thigh != null ? Number(draft.right_thigh) : null,
        extra: null,
      });
      return;
    }
    default:
      throw new Error('неизвестное действие: ' + d.intent);
  }
}

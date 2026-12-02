import { useCallback, useEffect, useState } from 'react';
import Modal from '../components/Modal';
import { getWorkouts, addWorkout, deleteWorkout, WorkoutDraft } from '../lib/api';
import { rigaToday, humanDate } from '../lib/date';
import type { Workout } from '../lib/types';

const CATEGORIES = ['пилатес', 'силовые тренировки', 'кардио', 'растяжка', 'тренировки на кор', 'ноги и ягодицы', 'руки', 'спина', 'восстановление'];

interface ExDraft { name: string; sets: { weight: string; reps: string }[] }

export default function WorkoutsPage() {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [editor, setEditor] = useState<null | { draft: WorkoutDraft; prev?: Workout | null }>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setWorkouts(await getWorkouts(rigaToday().slice(0, 4) + '-01-01', rigaToday()));
  }, []);

  useEffect(() => { load(); }, [load]);

  function startNew(prefill?: Workout) {
    const draft: WorkoutDraft = prefill
      ? {
          entry_date: rigaToday(),
          title: prefill.title,
          category: prefill.category,
          duration_min: prefill.duration_min,
          notes: prefill.notes,
          feeling: null,
          kcal: null,
          kcal_is_estimate: true,
          exercises: (prefill.exercises || []).map((e) => ({
            name: e.name,
            sets: (e.sets || []).map((s) => ({ weight: s.weight != null ? String(s.weight) : '', reps: s.reps != null ? String(s.reps) : '' })),
          })),
        }
      : {
          entry_date: rigaToday(), title: '', category: 'силовые тренировки',
          duration_min: null, notes: null, feeling: null, kcal: null, kcal_is_estimate: true,
          exercises: [],
        };
    setEditor({ draft, prev: prefill ? findPrev(prefill) : null });
  }

  function findPrev(w: Workout): Workout | undefined {
    const same = workouts.filter((x) => x.title === w.title && x.id !== w.id);
    return same[0];
  }

  return (
    <>
      <div className="topbar">
        <h1>Тренировки</h1>
        <button className="btn-primary btn-sm" onClick={() => startNew()}>+ Новая</button>
      </div>

      {workouts.length === 0 && (
        <div className="card"><p className="muted">Пока пусто. Добавь первую тренировку — или просто прогуляйся ♡</p></div>
      )}

      {workouts.map((wk) => (
        <div key={wk.id} className="card">
          <div className="row spread" onClick={() => setOpenId(openId === wk.id ? null : wk.id)} style={{ cursor: 'pointer' }}>
            <div>
              <b>{wk.title}</b>
              <div className="muted">{humanDate(wk.entry_date)} · {wk.category}
                {wk.duration_min ? ' · ' + wk.duration_min + ' мин' : ''}
                {wk.kcal ? ' · ' + wk.kcal + ' ккал' + (wk.kcal_is_estimate ? ' (оценка)' : '') : ''}
              </div>
            </div>
            <span>{openId === wk.id ? '▾' : '▸'}</span>
          </div>

          {openId === wk.id && (
            <div>
              {(wk.exercises || []).map((ex) => (
                <div key={ex.id} className="food-item">
                  <b>{ex.name}</b>
                  {(ex.sets || []).map((s) => (
                    <div key={s.id} className="muted">
                      {s.set_number}. {s.weight != null ? s.weight + ' кг' : 'без веса'} × {s.reps ?? '—'}
                    </div>
                  ))}
                </div>
              ))}
              {wk.feeling && <p className="muted">Ощущения: {wk.feeling}</p>}
              {wk.notes && <p className="muted">Заметки: {wk.notes}</p>}
              <div className="row">
                <button className="btn-sm" onClick={() => startNew(wk)}>Повторить с подсказками</button>
                <button className="btn-danger btn-sm" onClick={async () => { await deleteWorkout(wk.id); load(); }}>Удалить</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {editor && <WorkoutEditor state={editor} onClose={() => { setEditor(null); load(); }} />}
    </>
  );
}

function WorkoutEditor({ state, onClose }: { state: { draft: WorkoutDraft; prev?: Workout | null }; onClose: () => void }) {
  const [d, setD] = useState<WorkoutDraft>(state.draft);
  const prevEx = state.prev?.exercises || [];

  function patch(p: Partial<WorkoutDraft>) { setD((x) => ({ ...x, ...p })); }

  function addExercise() {
    patch({ exercises: [...d.exercises, { name: '', sets: [{ weight: '', reps: '' }] }] });
  }

  function setEx(i: number, p: Partial<ExDraft>) {
    const ex = [...d.exercises];
    ex[i] = { ...ex[i], ...p };
    patch({ exercises: ex });
  }

  function setSet(i: number, j: number, field: 'weight' | 'reps', v: string) {
    const ex = [...d.exercises];
    const sets = [...ex[i].sets];
    sets[j] = { ...sets[j], [field]: v };
    ex[i] = { ...ex[i], sets };
    patch({ exercises: ex });
  }

  const prevOf = (name: string) => prevEx.find((e) => e.name.toLowerCase() === name.toLowerCase());

  async function save() {
    await addWorkout({
      ...d,
      title: d.title.trim() || 'Тренировка',
      duration_min: d.duration_min ? Number(d.duration_min) : null,
      exercises: d.exercises
        .filter((e) => e.name.trim())
        .map((e) => ({
          name: e.name.trim(),
          sets: e.sets.filter((s) => s.weight || s.reps).map((s) => ({
            set_number: 0, weight: s.weight ? Number(s.weight) : null, reps: s.reps ? parseInt(s.reps, 10) : null,
          })),
        })),
    });
    onClose();
  }

  return (
    <Modal title="Новая тренировка" onClose={onClose}>
      <div className="statgrid">
        <div>
          <label>Название</label>
          <input value={d.title} onChange={(e) => patch({ title: e.target.value })} placeholder="Например: Ноги и ягодицы" />
        </div>
        <div>
          <label>Дата</label>
          <input type="date" value={d.entry_date} onChange={(e) => patch({ entry_date: e.target.value })} />
        </div>
      </div>

      <label>Категория</label>
      <select value={d.category} onChange={(e) => patch({ category: e.target.value })}>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>

      <div className="statgrid">
        <div><label>Длительность, мин</label><input type="number" inputMode="numeric" value={d.duration_min ?? ''} onChange={(e) => patch({ duration_min: Number(e.target.value) || null })} /></div>
        <div><label>Ккал (если знаешь)</label><input type="number" inputMode="numeric" value={d.kcal ?? ''} onChange={(e) => patch({ kcal: Number(e.target.value) || null })} /></div>
      </div>

      <label>Ощущения</label>
      <select value={d.feeling || ''} onChange={(e) => patch({ feeling: e.target.value || null })}>
        <option value="">—</option>
        <option>легко</option>
        <option>в меру</option>
        <option>интенсивно</option>
        <option>тяжело</option>
      </select>

      <label>Заметки о технике</label>
      <textarea rows={2} value={d.notes || ''} onChange={(e) => patch({ notes: e.target.value })} />

      <h3>Упражнения</h3>
      {d.exercises.map((ex, i) => {
        const p = prevOf(ex.name);
        return (
          <div key={i} className="food-item">
            <input value={ex.name} placeholder="Название упражнения" onChange={(e) => setEx(i, { name: e.target.value })} />
            {p && <div className="muted">Прошлый раз: {p.sets?.map((s) => (s.weight != null ? s.weight + ' кг×' + s.reps : s.reps + ' раз')).join(', ')}</div>}
            {ex.sets.map((s, j) => (
              <div key={j} className="row">
                <input placeholder="кг" type="number" inputMode="decimal" value={s.weight} onChange={(e) => setSet(i, j, 'weight', e.target.value)} />
                <input placeholder="повторы" type="number" inputMode="numeric" value={s.reps} onChange={(e) => setSet(i, j, 'reps', e.target.value)} />
                <button className="btn-ghost" onClick={() => { const c = [...d.exercises]; c[i].sets.splice(j, 1); patch({ exercises: c }); }}>×</button>
              </div>
            ))}
            <button className="btn-sm" onClick={() => setEx(i, { sets: [...ex.sets, { weight: '', reps: '' }] })}>+ подход</button>
          </div>
        );
      })}
      <button className="btn-sm" onClick={addExercise}>+ Упражнение</button>

      <button className="btn-primary" style={{ width: '100%', marginTop: 12 }} onClick={save}>Сохранить тренировку</button>
    </Modal>
  );
}

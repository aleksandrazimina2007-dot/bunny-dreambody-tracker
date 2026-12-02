import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getFoodRange, getActivityRange, getMeasurements } from '../lib/api';
import { rigaToday, addDays, shortDate } from '../lib/date';

type Period = '7' | '30' | 'custom';

export default function WeekPage() {
  const [period, setPeriod] = useState<Period>('7');
  const [from, setFrom] = useState(addDays(rigaToday(), -6));
  const [to, setTo] = useState(rigaToday());
  const [days, setDays] = useState<{ date: string; kcal: number; p: number; f: number; c: number; steps: number | null; weight: number | null }[]>([]);

  const range = useMemo((): [string, string] => {
    if (period === '7') return [addDays(rigaToday(), -6), rigaToday()];
    if (period === '30') return [addDays(rigaToday(), -29), rigaToday()];
    return [from, to];
  }, [period, from, to]);

  const load = useCallback(async () => {
    const [food, acts, ms] = await Promise.all([
      getFoodRange(range[0], range[1]),
      getActivityRange(range[0], range[1]),
      getMeasurements(),
    ]);
    const list: string[] = [];
    for (let d = range[0]; d <= range[1]; d = addDays(d, 1)) list.push(d);
    const byDate = new Map<string, { kcal: number; p: number; f: number; c: number; n: number }>();
    for (const e of food) {
      const cur = byDate.get(e.entry_date) || { kcal: 0, p: 0, f: 0, c: 0, n: 0 };
      cur.kcal += e.kcal; cur.p += e.protein; cur.f += e.fat; cur.c += e.carbs; cur.n++;
      byDate.set(e.entry_date, cur);
    }
    const actBy = new Map(acts.map((a) => [a.entry_date, a]));
    const weightBy = new Map(ms.map((m) => [m.entry_date, m.weight]));
    setDays(list.map((d) => {
      const s = byDate.get(d);
      const a = actBy.get(d);
      return {
        date: d,
        kcal: s ? Math.round(s.kcal) : 0,
        p: s ? Math.round(s.p) : 0, f: s ? Math.round(s.f) : 0, c: s ? Math.round(s.c) : 0,
        steps: a ? a.steps : null,
        weight: weightBy.get(d) ?? null,
      };
    }));
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const foodDays = days.filter((d) => d.kcal > 0);
  const stepDays = days.filter((d) => d.steps != null);
  const weightDays = days.filter((d) => d.weight != null);
  const avg = (arr: number[]) => (arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null);

  const fmt = (d: string) => shortDate(d);

  return (
    <>
      <div className="topbar">
        <h1>Неделя</h1>
        <div className="row">
          {(['7', '30', 'custom'] as Period[]).map((p) => (
            <button key={p} className={'btn-sm' + (period === p ? ' btn-primary' : '')}
              onClick={() => setPeriod(p)}>{p === '7' ? '7 дней' : p === '30' ? '30 дней' : 'Свой'}</button>
          ))}
        </div>
      </div>

      {period === 'custom' && (
        <div className="card row wrap">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} style={{ width: 'auto' }} />
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} style={{ width: 'auto' }} />
        </div>
      )}

      <div className="card">
        <h2>Средние значения</h2>
        <div className="statgrid">
          <div className="stat"><b>{foodDays.length ? avg(foodDays.map((d) => d.kcal)) : '—'}</b>ккал/день<div className="muted">по {foodDays.length} дням с записями</div></div>
          <div className="stat"><b>{foodDays.length ? avg(foodDays.map((d) => d.p)) : '—'}</b>белок, г</div>
          <div className="stat"><b>{foodDays.length ? avg(foodDays.map((d) => d.f)) : '—'}</b>жиры, г</div>
          <div className="stat"><b>{foodDays.length ? avg(foodDays.map((d) => d.c)) : '—'}</b>углеводы, г</div>
          <div className="stat"><b>{stepDays.length ? avg(stepDays.map((d) => d.steps!)) : '—'}</b>шаги<div className="muted">по {stepDays.length} дням с данными</div></div>
          <div className="stat"><b>{weightDays.length ? weightDays[0].weight + ' кг' : '—'}</b>последний вес</div>
        </div>
        <p className="muted">Дни без записей считаются пропущенными, а не нулевыми ♡</p>
      </div>

      <div className="card">
        <h2>Калории по дням</h2>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={days}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f6e6ec" />
            <XAxis dataKey="date" tickFormatter={fmt} fontSize={11} />
            <YAxis fontSize={11} />
            <Tooltip labelFormatter={(v: any) => v} />
            <Bar dataKey="kcal" fill="#f7a8c0" radius={[8, 8, 0, 0]} name="Ккал" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <h2>Шаги</h2>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={days.map((d) => ({ ...d, steps: d.steps ?? 0 }))}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f6e6ec" />
            <XAxis dataKey="date" tickFormatter={fmt} fontSize={11} />
            <YAxis fontSize={11} />
            <Tooltip />
            <Line type="monotone" dataKey="steps" stroke="#f4c4a0" strokeWidth={3} dot={false} name="Шаги" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {weightDays.length >= 2 && (
        <div className="card">
          <h2>Динамика веса</h2>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={weightDays.map((d) => ({ date: d.date, weight: d.weight }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f6e6ec" />
              <XAxis dataKey="date" tickFormatter={fmt} fontSize={11} />
              <YAxis domain={['dataMin - 1', 'dataMax + 1']} fontSize={11} />
              <Tooltip />
              <Line type="monotone" dataKey="weight" stroke="#f7a8c0" strokeWidth={3} name="Вес, кг" />
            </LineChart>
          </ResponsiveContainer>
          <p className="muted">Изменение: {Math.round((weightDays[0].weight! - weightDays[weightDays.length - 1].weight!) * 10) / 10} кг</p>
        </div>
      )}
    </>
  );
}

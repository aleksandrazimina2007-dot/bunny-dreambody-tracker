import { useCallback, useEffect, useState } from 'react';
import Modal from '../components/Modal';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { getMeasurements, saveMeasurement, deleteMeasurement } from '../lib/api';
import { rigaToday, humanDate, shortDate } from '../lib/date';
import type { Measurement } from '../lib/types';

const FIELDS: { key: keyof Measurement; label: string }[] = [
  { key: 'weight', label: 'Вес, кг' },
  { key: 'waist', label: 'Талия, см' },
  { key: 'belly', label: 'Живот, см' },
  { key: 'hips', label: 'Бёдра, см' },
  { key: 'left_thigh', label: 'Левая нога, см' },
  { key: 'right_thigh', label: 'Правая нога, см' },
];

export default function MeasuresPage() {
  const [list, setList] = useState<Measurement[]>([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => { setList(await getMeasurements()); }, []);
  useEffect(() => { load(); }, [load]);

  const prev = list[1];
  const chartData = [...list].reverse().map((m) => ({ date: shortDate(m.entry_date), weight: m.weight, waist: m.waist }));

  return (
    <>
      <div className="topbar">
        <h1>Замеры</h1>
        <button className="btn-primary btn-sm" onClick={() => setOpen(true)}>+ Замер</button>
      </div>

      {list.length === 0 && (
        <div className="card"><p className="muted">Замеров пока нет. Внеси актуальные — только то, что измерила сама ♡</p></div>
      )}

      {list.length >= 2 && (
        <div className="card">
          <h2>График</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f6e6ec" />
              <XAxis dataKey="date" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Line type="monotone" dataKey="weight" stroke="#f7a8c0" strokeWidth={3} name="Вес, кг" connectNulls />
              <Line type="monotone" dataKey="waist" stroke="#f4c4a0" strokeWidth={3} name="Талия, см" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="card">
        <h2>История</h2>
        {list.map((m, i) => (
          <div key={m.id} className="food-item">
            <div className="row spread">
              <b>{humanDate(m.entry_date)}</b>
              <button className="btn-danger btn-sm" onClick={async () => { await deleteMeasurement(m.id); load(); }}>×</button>
            </div>
            <div className="row wrap">
              {FIELDS.filter((f) => (m as any)[f.key] != null).map((f) => {
                const val = (m as any)[f.key];
                const pv = prev ? (prev as any)[f.key] : null;
                const delta = pv != null ? Math.round((val - pv) * 10) / 10 : null;
                return (
                  <span key={f.key} className="chip">
                    {f.label}: {val}{delta != null && delta !== 0 ? ` (${delta > 0 ? '+' : ''}${delta})` : ''}
                  </span>
                );
              })}
              {Object.entries(m.extra || {}).map(([k, v]) => (
                <span key={k} className="chip">{k}: {v}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <MeasureModal open={open} onClose={() => { setOpen(false); load(); }} />
    </>
  );
}

function MeasureModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [d, setD] = useState<Record<string, string>>({ entry_date: rigaToday() });
  if (!open) return null;
  const numOrNull = (v: string) => (v === '' || v == null ? null : Number(v));
  return (
    <Modal title="Новый замер" onClose={onClose}>
      <label>Дата</label>
      <input type="date" value={d.entry_date} onChange={(e) => setD({ ...d, entry_date: e.target.value })} />
      {FIELDS.map((f) => (
        <div key={String(f.key)}>
          <label>{f.label}</label>
          <input type="number" inputMode="decimal" value={d[String(f.key)] || ''} onChange={(e) => setD({ ...d, [f.key]: e.target.value })} />
        </div>
      ))}
      <label>Дополнительно (формат: бедро 58, охват груди 90)</label>
      <input value={d.extra || ''} onChange={(e) => setD({ ...d, extra: e.target.value })} placeholder="необязательно" />
      <button className="btn-primary" style={{ width: '100%', marginTop: 12 }}
        onClick={async () => {
          const extra: Record<string, number> = {};
          (d.extra || '').split(',').forEach((part) => {
            const [k, v] = part.split(/[: ]+/).filter(Boolean);
            if (k && v && isFinite(Number(v))) extra[k] = Number(v);
          });
          await saveMeasurement({
            entry_date: d.entry_date,
            weight: numOrNull(d.weight), waist: numOrNull(d.waist), belly: numOrNull(d.belly),
            hips: numOrNull(d.hips), left_thigh: numOrNull(d.left_thigh), right_thigh: numOrNull(d.right_thigh),
            extra: Object.keys(extra).length ? extra : null,
          });
          onClose();
        }}>Сохранить</button>
    </Modal>
  );
}

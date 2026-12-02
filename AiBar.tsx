import { useState } from 'react';
import Bunny from './Bunny';
import { rigaToday } from '../lib/date';
import { getFrequent, searchProducts } from '../lib/api';
import type { Profile } from '../lib/types';

export interface AiDraft {
  intent: string;
  reply: string;
  draft?: any;
}

interface Props {
  onConfirmed: () => void;
  profile: Profile | null;
  extraContext?: string;
}

export default function AiBar({ onConfirmed, profile, extraContext }: Props) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<AiDraft | null>(null);
  const [err, setErr] = useState('');
  const [listening, setListening] = useState(false);

  async function ask(message: string) {
    if (!message.trim()) return;
    setBusy(true); setErr('');
    try {
      const frequent = await getFrequent();
      const known = await searchProducts(message.slice(0, 60));
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          context: {
            today: rigaToday(),
            goals: profile
              ? { kcal: profile.kcal_goal, protein: profile.protein_goal, fat: profile.fat_goal, carbs: profile.carb_goal, steps: profile.step_goal }
              : null,
            frequent: frequent.map((f) => ({ name: f.name, brand: f.brand, grams: f.default_grams, kcal100: f.kcal100 })),
            catalogHits: known.map((p) => ({
              name: p.name, brand: p.brand, kcal100: p.kcal100, protein100: p.protein100,
              fat100: p.fat100, carbs100: p.carbs100, is_estimate: p.is_estimate,
            })),
            extra: extraContext || null,
          },
        }),
      });
      if (!res.ok) throw new Error(await res.text());
      const data: AiDraft = await res.json();
      if (data.intent === 'query' || data.intent === 'unknown' || !data.draft) {
        setDraft(null);
        setErr(data.reply || 'Готово');
      } else {
        setDraft(data);
      }
    } catch (e: any) {
      setErr('Не получилось связаться с Bunny-ИИ: ' + (e.message || 'ошибка'));
    }
    setBusy(false);
  }

  function startVoice() {
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) { setErr('Голосовой ввод не поддерживается этим браузером. Напиши текстом ♡'); return; }
    const rec = new SR();
    rec.lang = 'ru-RU'; rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev: any) => {
      const t = ev.results[0][0].transcript;
      setText(t);
      ask(t);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  function apply() {
    import('../lib/aiApply').then((m) => m.applyDraft(draft!)).then(() => {
      setDraft(null);
      setText('');
      onConfirmed();
    }).catch((e) => setErr('Не удалось сохранить: ' + e.message));
  }

  return (
    <div className="card">
      <div className="row">
        <Bunny size={46} />
        <div className="aibar" style={{ flex: 1 }}>
          <input
            placeholder="Запиши завтрак, шаги или тренировку…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && ask(text)}
          />
          <button className="btn-sm" onClick={startVoice} disabled={listening} aria-label="Голос">
            {listening ? '●' : '🎙'}
          </button>
          <button className="btn-primary btn-sm" onClick={() => ask(text)} disabled={busy}>
            {busy ? '…' : 'OK'}
          </button>
        </div>
      </div>

      {draft && (
        <div className="draft">
          <b>Bunny предлагает:</b>
          <pre style={{ whiteSpace: 'pre-wrap', margin: '6px 0', fontFamily: 'inherit', fontSize: '0.88rem' }}>
            {JSON.stringify(draft.draft, null, 1)}
          </pre>
          <p className="muted">{draft.reply}</p>
          <div className="row">
            <button className="btn-primary btn-sm" onClick={apply}>Сохранить</button>
            <button className="btn-sm" onClick={() => setDraft(null)}>Отмена</button>
          </div>
        </div>
      )}
      {!draft && err && <p className="muted" style={{ marginTop: 8 }}>{err}</p>}
    </div>
  );
}

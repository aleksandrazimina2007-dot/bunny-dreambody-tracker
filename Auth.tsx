import { useState } from 'react';
import { sb } from '../lib/supabaseClient';
import Bunny from '../components/Bunny';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function login() {
    setBusy(true); setErr('');
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (error) setErr(error.message);
    else setSent(true);
  }

  return (
    <div className="app" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', minHeight: '100%' }}>
      <div className="card" style={{ textAlign: 'center' }}>
        <Bunny size={110} />
        <h1 style={{ fontSize: '1.35rem' }}>Bunny Dreambody Tracker</h1>
        <p className="muted">Твой личный дневник. Без чужих глаз ♡</p>

        {sent ? (
          <>
            <div className="hintbox" style={{ marginTop: 12 }}>
              Письмо со ссылкой для входа отправлено на <b>{email}</b>.
              Открой его на этом телефоне и нажми на ссылку.
            </div>
            <button className="btn-ghost" onClick={() => setSent(false)}>Изменить e-mail</button>
          </>
        ) : (
          <>
            <label>Электронная почта</label>
            <input
              type="email" inputMode="email" autoComplete="email"
              placeholder="you@example.com"
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
            <button className="btn-primary" style={{ width: '100%', marginTop: 10 }} disabled={busy || !email} onClick={login}>
              {busy ? 'Отправляю…' : 'Войти по ссылке'}
            </button>
            {err && <p className="muted" style={{ color: '#c25572' }}>{err}</p>}
            <p className="muted" style={{ marginTop: 10 }}>
              Пароль не нужен: приходит magic link. Доступ только у тебя.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

import { useState } from 'react';
import { supabase } from './lib/supabaseClient';

export default function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) setError(error.message);
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-bunny">🐰</div>
        <h1>Bunny Dreambody Tracker</h1>
        <p className="auth-subtitle">Твой личный дневник. Без чужих глаз ♡</p>

        <form onSubmit={handleLogin}>
          <label className="auth-label">Электронная почта</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@gmail.com"
            required
          />

          <label className="auth-label">Пароль</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="твой пароль"
            required
          />

          <button type="submit" className="auth-button" disabled={loading}>
            {loading ? 'Входим…' : 'Войти'}
          </button>
        </form>

        {error && <p className="auth-error">{error}</p>}
      </div>
    </div>
  );
}

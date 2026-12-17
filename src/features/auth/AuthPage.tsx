// Scherm voor aanmelden en inloggen via Supabase Auth.

import { useAuthPage } from './useAuthPage'
export function AuthPage() {
  const { email, setEmail, password, setPassword, message, loading, login, register } = useAuthPage()
  return <main className="auth-page"><section className="login-card"><div className="brand-mark">TJ</div><h1>Trade Journal</h1><p className="subtitle">Analyseer je trades. Leer van je resultaten.</p><label>E-mail</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="trader@email.com" /><label>Wachtwoord</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && login()} placeholder="Minimaal 6 tekens" /><button onClick={login} disabled={loading || !email || !password}>Inloggen</button><button className="secondary-button" onClick={register} disabled={loading || !email || !password}>Account aanmaken</button>{message && <p className="message">{message}</p>}</section></main>
}

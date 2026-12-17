// Handle form inputs and Supabase Auth on the login screen.

import { useState } from 'react'
import { supabase } from '../../lib/supabase'

export function useAuthPage() {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [message, setMessage] = useState(''), [loading, setLoading] = useState(false)
  const login = async () => {
    setLoading(true);
    setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setMessage(error.message);
    setLoading(false)
  }
  const register = async () => {
    setLoading(true);
    setMessage('');
    const { data, error } = await supabase.auth.signUp({ email, password });
    setMessage(error ? error.message : data.session ? 'Account aangemaakt en je bent ingelogd!' : 'Account aangemaakt. Controleer je e-mail.');
    setLoading(false)
  }
  return { email, setEmail, password, setPassword, message, loading, login, register }
}

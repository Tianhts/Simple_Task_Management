import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { isUnauthorized, login } from '@/lib/api';
import type { Session, User } from '@/lib/models';

const tokenKey = 'moonlay_token';
const userKey = 'moonlay_user';
const sessionEvent = 'moonlay-session-change';
const demoEmails = {
  arka: 'arka-57@example.com',
  admin: 'admin@moonlay.com',
  nara: 'nara-84@example.com',
};
export type DemoAccount = keyof typeof demoEmails;

function subscribeToSession(listener: () => void) {
  window.addEventListener('storage', listener);
  window.addEventListener(sessionEvent, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(sessionEvent, listener);
  };
}

function getSessionSnapshot() {
  try {
    const token = localStorage.getItem(tokenKey);
    const user = localStorage.getItem(userKey);
    return token && user ? JSON.stringify([token, user]) : null;
  } catch {
    return null;
  }
}

function parseSession(snapshot: string | null): Session | null {
  if (!snapshot) return null;
  try {
    const [accessToken, savedUser] = JSON.parse(snapshot) as [string, string];
    const user: User = JSON.parse(savedUser);
    return user && typeof user.name === 'string' ? { access_token: accessToken, user } : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session) {
  localStorage.setItem(userKey, JSON.stringify(session.user));
  localStorage.setItem(tokenKey, session.access_token);
  window.dispatchEvent(new Event(sessionEvent));
}

export function useSession() {
  const session = parseSession(useSyncExternalStore(subscribeToSession, getSessionSnapshot, () => null));
  const emailRef = useRef<HTMLInputElement>(null);
  const loginPending = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loginPending.current) return;
    loginPending.current = true;
    setPending(true);
    setError('');
    try {
      saveSession(await login(email.trim(), password));
      setPassword('');
    } catch (error) {
      setError(isUnauthorized(error) ? 'Email atau kata sandi salah.' : 'Tidak dapat masuk. Coba lagi.');
    } finally {
      loginPending.current = false;
      setPending(false);
    }
  }

  function fillDemoAccount(account: DemoAccount) {
    if (loginPending.current) return;
    setEmail(demoEmails[account]);
    setPassword('password123');
    setError('');
    emailRef.current?.focus();
  }

  function logout() {
    localStorage.removeItem(tokenKey);
    localStorage.removeItem(userKey);
    window.dispatchEvent(new Event(sessionEvent));
  }

  function requireToken() {
    const token = parseSession(getSessionSnapshot())?.access_token;
    if (token) return token;

    setError('Masuk untuk menambah atau mengubah task.');
    emailRef.current?.focus();
  }

  function expireToken(token: string) {
    if (parseSession(getSessionSnapshot())?.access_token !== token) return;
    setError('Sesi Anda telah berakhir. Silakan masuk kembali.');
    logout();
  }

  return {
    session,
    error,
    loginForm: { email, password, emailRef, setEmail, setPassword, pending, submitLogin },
    fillDemoAccount,
    logout,
    requireToken,
    expireToken,
  };
}

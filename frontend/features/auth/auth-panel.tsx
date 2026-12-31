import type { FormEvent, RefObject } from 'react';
import { ArrowRight, CircleAlert, CircleUserRound, ListChecks, LogOut, UserRound } from 'lucide-react';
import type { User } from '@/lib/models';
import type { DemoAccount } from './use-session';

interface DashboardHeaderProps {
  user?: User;
  onLogout: () => void;
}

export function DashboardHeader({ user, onLogout }: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="mx-auto flex h-16 max-w-[74rem] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-white">
            <ListChecks size={21} />
          </div>
          <span className="line-clamp-2 text-sm leading-tight font-semibold tracking-tight text-ink min-[400px]:line-clamp-1 sm:text-base">Moonlay TaskFlow</span>
        </div>
        {user ? (
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <span aria-hidden="true" className="hidden size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong sm:grid">
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <span title={user.name} className="line-clamp-2 max-w-22 text-xs leading-tight font-semibold wrap-break-word text-ink min-[400px]:line-clamp-1 min-[400px]:max-w-32 sm:max-w-64 sm:text-sm">
              {user.name}
            </span>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-red-50 hover:text-red-700"
              aria-label="Keluar"
              title="Keluar"
            >
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-canvas px-2.5 py-1.5 text-xs font-medium text-muted">
            <UserRound size={14} aria-hidden="true" />
            Tamu
          </div>
        )}
      </div>
    </header>
  );
}

interface LoginFormProps {
  email: string;
  password: string;
  emailRef: RefObject<HTMLInputElement | null>;
  setEmail: (email: string) => void;
  setPassword: (password: string) => void;
  pending: boolean;
  submitLogin: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onFillDemo: (account: DemoAccount) => void;
  error: string;
}

export function LoginForm({
  email, password, emailRef, setEmail, setPassword, pending, submitLogin, onFillDemo, error,
}: LoginFormProps) {
  return (
    <section aria-labelledby="login-heading" className="grid items-center gap-5 rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:gap-8">
      <div>
        <div aria-hidden="true" className="mb-3 grid size-9 place-items-center rounded-xl bg-accent-soft text-accent-strong">
          <CircleUserRound size={20} />
        </div>
        <h2 id="login-heading" className="text-lg font-semibold tracking-tight text-ink sm:text-xl">Masuk untuk mengelola task</h2>
        <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">Daftar task dan asisten tersedia untuk tamu. Masuk untuk menambah, mengubah, atau menghapus task.</p>
      </div>

      <form onSubmit={submitLogin} className="grid min-w-0 gap-3">
        <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] sm:items-end">
          <label htmlFor="login-email" className="grid min-w-0 gap-1.5 text-sm font-medium">
            Email
            <input
              id="login-email"
              ref={emailRef}
              type="email"
              autoComplete="username"
              placeholder="nama@moonlay.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="app-field font-normal placeholder:text-muted"
            />
          </label>
          <label htmlFor="login-password" className="grid min-w-0 gap-1.5 text-sm font-medium">
            Kata sandi
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="app-field font-normal"
            />
          </label>
          <button type="submit" disabled={pending} className="app-button bg-accent whitespace-nowrap text-white hover:bg-accent-strong">
            {pending ? 'Masuk...' : 'Masuk'}
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        {error && <AuthAlert message={error} />}
        <div role="group" aria-label="Akun demo" className="flex flex-wrap gap-2">
          <button type="button" disabled={pending} onClick={() => onFillDemo('arka')} className="app-button bg-accent-soft text-accent-strong hover:bg-emerald-100">
            Isi akun demo
          </button>
          <button type="button" disabled={pending} onClick={() => onFillDemo('admin')} className="app-button border-field-line text-ink hover:bg-canvas">
            Akun admin demo
          </button>
          <button type="button" disabled={pending} onClick={() => onFillDemo('nara')} className="app-button border-field-line text-ink hover:bg-canvas">
            Akun Nara demo
          </button>
        </div>
      </form>
    </section>
  );
}

export function AuthAlert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <CircleAlert size={17} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

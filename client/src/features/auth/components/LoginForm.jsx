import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

export default function LoginForm({ account, setAccount, password, setPassword, isSubmitting, onSubmit, onForgotPassword, error }) {
  const [showPassword, setShowPassword] = useState(false);
  return <section className="flex flex-col justify-center bg-surface p-6 sm:p-8 lg:col-span-5 lg:p-10 [&_label]:text-body [&_label]:text-text [&_input]:text-body [&_input]:text-text [&_input]:bg-surface [&_input]:border-control-border [&_input]:rounded-control [&_input::placeholder]:text-text-muted [&_button]:text-body" aria-labelledby="login-title">
    <div className="mb-8 space-y-2">
      <h1 id="login-title" className="text-page font-semibold text-text">Đăng nhập</h1>
      <p className="text-body text-text-secondary">Chào mừng bạn trở lại FixGo.</p>
    </div>
    <form onSubmit={onSubmit} className="space-y-5" aria-busy={isSubmitting} aria-describedby={error ? 'login-form-error' : undefined}>
      {error ? <p id="login-form-error" role="alert" className="rounded-control border border-danger bg-danger-bg p-3 text-body text-text">{error}</p> : null}
      <Input id="account" label="Email hoặc tên đăng nhập" icon={User} autoComplete="username"
        value={account} onChange={e => setAccount(e.target.value)} placeholder="Nhập tài khoản FixGo"
        disabled={isSubmitting} required className="min-h-control rounded-control border-control-border bg-surface text-body text-text" />
      <div className="relative">
        <Input id="password" label="Mật khẩu" icon={Lock} type={showPassword ? 'text' : 'password'} autoComplete="current-password"
          value={password} onChange={e => setPassword(e.target.value)} placeholder="Nhập mật khẩu"
          disabled={isSubmitting} required className="min-h-control rounded-control border-control-border bg-surface pr-12 text-body text-text" />
        <button type="button" onClick={() => setShowPassword(v => !v)} disabled={isSubmitting}
          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} aria-pressed={showPassword}
          className="absolute bottom-0 right-0 flex min-h-control w-11 items-center justify-center rounded-control text-text-secondary hover:bg-brand-tint disabled:opacity-50">
          {showPassword ? <EyeOff aria-hidden="true" className="h-5 w-5" /> : <Eye aria-hidden="true" className="h-5 w-5" />}
        </button>
      </div>
      <div className="flex justify-end"><button type="button" onClick={onForgotPassword}
        className="min-h-touch text-body font-medium text-brand underline-offset-4 hover:underline">Quên mật khẩu?</button></div>
      <Button type="submit" loading={isSubmitting} disabled={isSubmitting} className="min-h-touch w-full rounded-control bg-brand text-body hover:bg-brand-pressed">
        {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </Button>
    </form>
    <p className="mt-6 text-body text-text-secondary">Chưa có tài khoản? <Link to="/register" className="inline-flex min-h-touch items-center font-semibold text-brand hover:underline">Đăng ký ngay</Link></p>
  </section>;
}

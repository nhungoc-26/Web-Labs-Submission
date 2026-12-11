import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../auth/AuthProvider';
import {
  CredentialsSchema,
  RegistrationSchema,
  toFieldErrors,
  type FieldErrors,
  type Registration,
} from '../lib/schemas';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

type Mode = 'signin' | 'register';

/**
 * Exercise 0.1 – accessible modal:
 *  - native <dialog> (focus trap + Esc handled by the browser)
 *  - every <input> has a <label htmlFor> wired with useId()
 *  - one <form onSubmit> instead of button-level onClick handlers
 *  - inputs are uncontrolled → no state update (and no auth effect) per keystroke
 */
export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { signIn, register } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [errors, setErrors] = useState<FieldErrors<Registration>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const titleId = useId();
  const emailId = useId();
  const passwordId = useId();
  const usernameId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    setFormError(null);

    const parsed = mode === 'register' ? RegistrationSchema.safeParse(raw) : CredentialsSchema.safeParse(raw);
    if (!parsed.success) {
      setErrors(toFieldErrors(parsed.error) as FieldErrors<Registration>);
      return;
    }
    setErrors({});
    setPending(true);
    try {
      if (mode === 'register') await register(parsed.data as Registration);
      else await signIn(parsed.data);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    } finally {
      setPending(false);
    }
  }

  const fieldError = (key: keyof Registration, id: string) =>
    errors[key] ? (
      <p className="field-error" id={`${id}-error`} role="alert">
        {errors[key]}
      </p>
    ) : null;

  return (
    <dialog ref={ref} aria-labelledby={titleId} onClose={onClose} className="auth-dialog">
      <form onSubmit={handleSubmit} noValidate>
        <h2 id={titleId}>{mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}</h2>

        {mode === 'register' && (
          <div className="field">
            <label htmlFor={usernameId}>Username</label>
            <input
              id={usernameId}
              name="username"
              autoComplete="username"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? `${usernameId}-error` : undefined}
            />
            {fieldError('username', usernameId)}
          </div>
        )}

        <div className="field">
          <label htmlFor={emailId}>Email</label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? `${emailId}-error` : undefined}
          />
          {fieldError('email', emailId)}
        </div>

        <div className="field">
          <label htmlFor={passwordId}>Mật khẩu</label>
          <input
            id={passwordId}
            name="password"
            type="password"
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? `${passwordId}-error` : undefined}
          />
          {fieldError('password', passwordId)}
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className="dialog-actions">
          <button type="submit" disabled={pending}>
            {pending ? 'Đang xử lý…' : mode === 'signin' ? 'Đăng nhập' : 'Đăng ký'}
          </button>
          <button
            type="button"
            className="link"
            onClick={() => {
              setErrors({});
              setMode(mode === 'signin' ? 'register' : 'signin');
            }}
          >
            {mode === 'signin' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Đóng
          </button>
        </div>
      </form>
    </dialog>
  );
}

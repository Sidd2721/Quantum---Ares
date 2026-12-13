import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useId, useState } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export function Button({ variant = 'primary', loading = false, children, className = '', disabled, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; loading?: boolean }) {
  return <button className={`qa-design-button qa-design-button-${variant} ${className}`.trim()} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>{loading && <LoaderCircle size={16} className="qa-spin" aria-hidden="true" />}{children}</button>;
}

export function IconButton({ label, children, variant = 'ghost', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; variant?: ButtonVariant }) {
  return <button className={`qa-design-icon-button qa-design-button-${variant} ${className}`.trim()} aria-label={label} title={label} {...props}>{children}</button>;
}

export function Field({ label, error, hint, children, required }: { label: string; error?: string; hint?: string; required?: boolean; children: ReactNode }) {
  const id = useId();
  return <div className="qa-design-field"><label htmlFor={id}>{label}{required && <span aria-hidden="true"> · required</span>}</label>{children && <div data-field-id={id}>{children}</div>}{hint && !error && <small>{hint}</small>}{error && <small className="qa-field-error" role="alert">{error}</small>}</div>;
}

export function Input({ label, error, hint, id, required, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string }) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return <div className="qa-design-field"><label htmlFor={inputId}>{label}{required && <span aria-hidden="true"> · required</span>}</label><input id={inputId} aria-invalid={Boolean(error)} aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined} required={required} {...props} />{hint && !error && <small id={`${inputId}-hint`}>{hint}</small>}{error && <small id={`${inputId}-error`} className="qa-field-error" role="alert">{error}</small>}</div>;
}

export function PasswordInput({ label = 'Password', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label?: string }) {
  const [visible, setVisible] = useState(false);
  return <div className="qa-design-password"><Input label={label} type={visible ? 'text' : 'password'} {...props} /><IconButton type="button" label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((current) => !current)}>{visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</IconButton></div>;
}

export function Tabs({ items, active, onChange }: { items: Array<{ id: string; label: string }>; active: string; onChange: (id: string) => void }) {
  return <div className="qa-design-tabs" role="tablist" aria-label="View sections">{items.map((item) => <button key={item.id} type="button" role="tab" aria-selected={active === item.id} className={active === item.id ? 'is-active' : ''} onClick={() => onChange(item.id)}>{item.label}</button>)}</div>;
}

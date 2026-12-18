import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Wrap {
  label?: string;
  error?: string;
  hint?: string;
  icon?: ReactNode;
}

export function FieldWrap({ label, error, hint, id, children }: Wrap & { id?: string; children: ReactNode }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="label">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-500">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Wrap>(
  ({ label, error, hint, icon, className, id, name, ...props }, ref) => {
    const fid = id || name;
    return (
      <FieldWrap label={label} error={error} hint={hint} id={fid}>
        <div className="relative">
          {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">{icon}</span>}
          <input
            ref={ref}
            id={fid}
            name={name}
            aria-invalid={!!error}
            className={cn('input', icon && 'pl-10', error && 'input-error', className)}
            {...props}
          />
        </div>
      </FieldWrap>
    );
  },
);
Input.displayName = 'Input';

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Wrap>(
  ({ label, error, hint, className, id, name, ...props }, ref) => {
    const fid = id || name;
    return (
      <FieldWrap label={label} error={error} hint={hint} id={fid}>
        <textarea
          ref={ref}
          id={fid}
          name={name}
          aria-invalid={!!error}
          className={cn('input min-h-24 resize-y', error && 'input-error', className)}
          {...props}
        />
      </FieldWrap>
    );
  },
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & Wrap>(
  ({ label, error, hint, className, id, name, children, ...props }, ref) => {
    const fid = id || name;
    return (
      <FieldWrap label={label} error={error} hint={hint} id={fid}>
        <select
          ref={ref}
          id={fid}
          name={name}
          aria-invalid={!!error}
          className={cn('input cursor-pointer appearance-none bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-10', error && 'input-error', className)}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
          }}
          {...props}
        >
          {children}
        </select>
      </FieldWrap>
    );
  },
);
Select.displayName = 'Select';

export function Checkbox({ label, className, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  return (
    <label className={cn('flex cursor-pointer items-center gap-2.5 text-sm text-slate-700 select-none dark:text-slate-300', className)}>
      <input
        type="checkbox"
        className="h-4 w-4 cursor-pointer rounded border-slate-300 accent-electric-500 dark:border-white/20"
        {...props}
      />
      {label}
    </label>
  );
}

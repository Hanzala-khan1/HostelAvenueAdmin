import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

import { cn } from '@/lib/utils/cn';

export const controlClasses =
  'w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 text-sm text-fg shadow-soft transition-[border-color,box-shadow] duration-150 placeholder:text-muted/80 hover:border-border-strong focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70 aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:ring-danger/20';

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  /** Numbers / phones / CNIC / money: Inter, LTR. */
  numeric?: boolean;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, numeric, type = 'text', ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(controlClasses, 'h-10', numeric && 'num text-start', className)}
      dir={numeric ? 'ltr' : undefined}
      {...props}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, rows = 3, ...props }, ref) {
  return (
    <textarea ref={ref} rows={rows} className={cn(controlClasses, 'py-2', className)} {...props} />
  );
});

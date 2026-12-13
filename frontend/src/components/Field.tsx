import { InputHTMLAttributes, forwardRef, useId } from 'react';

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string; hint?: string; multiline?: boolean };

export const Field = forwardRef<any, Props>(function Field({ label, error, hint, multiline, ...props }, ref) {
  const id = useId();
  const Control: any = multiline ? 'textarea' : 'input';
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control id={id} ref={ref} aria-invalid={!!error} aria-describedby={`${id}-note`} {...props} />
      <small id={`${id}-note`} className={error ? 'error' : 'muted'}>
        {error ?? hint}
      </small>
    </div>
  );
});

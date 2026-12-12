import {useId} from 'react';
import type {InputHTMLAttributes} from 'react';

// A labelled input. Every form on the site uses this, so labels, spacing and the input look stay the same.
type Props = InputHTMLAttributes<HTMLInputElement> & {label: string; hint?: string; error?: string};

export default function Field({label, hint, error, id, className = '', ...rest}: Props) {
  const auto = useId();
  const fid = id ?? auto;
  const note = `${fid}-note`;
  return (
    <div>
      <label htmlFor={fid} className="mb-1 block text-sm font-medium text-ink">{label}</label>
      <input
        id={fid}
        className={`field ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? note : undefined}
        {...rest}
      />
      {error ? (
        <p id={note} role="alert" className="mt-1 text-xs font-medium text-primary">{error}</p>
      ) : hint ? (
        <p id={note} className="mt-1 text-xs text-soft">{hint}</p>
      ) : null}
    </div>
  );
}

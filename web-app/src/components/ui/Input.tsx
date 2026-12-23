import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  rightSlot?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({ label, error, rightSlot, className = '', id, ...props }) => {
  const inputId = id || props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium uppercase tracking-wider text-ink-muted">
          {label}
        </label>
      )}
      <div className="relative">
        <input
          id={inputId}
          className={`w-full rounded-xl bg-ink-elevated border px-3.5 py-2.5 text-sm text-ink-text placeholder:text-ink-muted/60 focus:outline-none focus:ring-2 focus:ring-ink-accent/50 transition ${
            error ? 'border-red-500/70' : 'border-ink-border focus:border-ink-accent'
          } ${rightSlot ? 'pr-10' : ''} ${className}`}
          {...props}
        />
        {rightSlot && (
          <div className="absolute inset-y-0 right-2 flex items-center">{rightSlot}</div>
        )}
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
};

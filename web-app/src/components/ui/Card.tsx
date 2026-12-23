import React from 'react';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <div className={`rounded-2xl bg-ink-surface border border-ink-border/80 ${className}`}>
    {children}
  </div>
);

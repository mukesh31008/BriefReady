import React from 'react';

export function Logo({ className = '', light = false, size = 'md' }) {
  const box = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-8 w-8 rounded-lg';
  const text = size === 'sm' ? 'text-[15px]' : 'text-[17px]';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`${box} inline-flex items-center justify-center ${
          light ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'
        } shadow-sm`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 7h9" />
          <path d="M5 12h14" />
          <path d="M5 17h6" />
          <path d="m14.5 16.5 2 2 4-4.5" stroke={light ? '#4338CA' : '#818CF8'} strokeWidth="2.4" />
        </svg>
      </span>
      <span
        className={`font-display font-bold tracking-tight ${text} ${
          light ? 'text-white' : 'text-slate-900'
        }`}
      >
        Brief<span className={light ? 'text-indigo-300' : 'text-brand-600'}>Ready</span>
      </span>
    </span>
  );
}

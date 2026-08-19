'use client';

import React, { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';

interface NavItem {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  variant?: 'default' | 'highlight' | 'danger';
}

interface MobileNavProps {
  title: string;
  subtitle?: string;
  items: NavItem[];
  headerRight?: React.ReactNode;
}

export function MobileNav({ title, subtitle, items, headerRight }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  // Lock body scroll when open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  return (
    <>
      {/* Hamburger Button */}
      <button
        onClick={() => setOpen(true)}
        className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-700 transition-all active:scale-95"
        aria-label="Open navigation menu"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-lg flex flex-col"
          style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
            <div>
              <h2 className="text-base font-extrabold text-white tracking-wide">{title}</h2>
              {subtitle && <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">{subtitle}</p>}
            </div>
            <button
              onClick={() => setOpen(false)}
              className="p-2.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-all active:scale-95"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Nav Items */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-2">
            {items.map((item, idx) => (
              <button
                key={idx}
                disabled={item.disabled}
                onClick={() => {
                  item.onClick();
                  setOpen(false);
                }}
                className={`w-full text-left px-4 py-4 rounded-2xl font-semibold text-sm flex items-center gap-3 transition-all active:scale-[0.98] ${
                  item.disabled
                    ? 'opacity-40 cursor-not-allowed bg-slate-900/40'
                    : item.active
                    ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/20'
                    : item.variant === 'highlight'
                    ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/20'
                    : item.variant === 'danger'
                    ? 'bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500/20'
                    : 'bg-slate-800/60 text-slate-200 hover:bg-slate-700/80 border border-slate-700/60'
                }`}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                <span>{item.label}</span>
                {item.active && (
                  <span className="ml-auto w-2 h-2 rounded-full bg-white/60" />
                )}
              </button>
            ))}
          </div>

          {/* Footer right content (e.g. logout) */}
          {headerRight && (
            <div className="px-4 pb-4 border-t border-slate-800 pt-4">
              {headerRight}
            </div>
          )}
        </div>
      )}
    </>
  );
}

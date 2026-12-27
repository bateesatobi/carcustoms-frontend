import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';
import { useApp } from '../store/AppContext';
import { TranslatedRegion } from './TranslatedRegion';

export interface RowActionItem {
  label: string;
  icon?: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  dividerBefore?: boolean;
}

/**
 * Vertical three-dots (⋮) row action menu rendered via React Portal into document.body
 * so it is NEVER clipped by overflow-hidden/overflow-x-auto containers or offset by
 * ancestor CSS transforms/animations.
 */
export const RowActionsMenu: React.FC<{ items: RowActionItem[]; ariaLabel?: string }> = ({
  items,
  ariaLabel = 'Actions',
}) => {
  const { lang } = useApp();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; flipUp: boolean }>({
    top: 0,
    left: 0,
    flipUp: false,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const visibleItems = items.filter(Boolean);

  useEffect(() => {
    if (!open) return;

    const onDocPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || btnRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    const onResizeOrScroll = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener('mousedown', onDocPointerDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResizeOrScroll);
    window.addEventListener('scroll', onResizeOrScroll, true);

    return () => {
      document.removeEventListener('mousedown', onDocPointerDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResizeOrScroll);
      window.removeEventListener('scroll', onResizeOrScroll, true);
    };
  }, [open]);

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const menuWidth = 224;
      const estimatedHeight = visibleItems.length * 36 + 16;
      const spaceBelow = window.innerHeight - rect.bottom;
      const flipUp = spaceBelow < estimatedHeight && rect.top > estimatedHeight;
      const left = Math.min(
        window.innerWidth - menuWidth - 12,
        Math.max(12, rect.right - menuWidth)
      );
      setPos({
        top: flipUp ? rect.top - 6 : rect.bottom + 6,
        left,
        flipUp,
      });
    }
    setOpen(true);
  };

  if (visibleItems.length === 0) return null;

  const menuPortal =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: pos.flipUp ? undefined : pos.top,
              bottom: pos.flipUp ? window.innerHeight - pos.top : undefined,
              left: pos.left,
              width: 224,
              zIndex: 9999,
            }}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-lg shadow-xl border border-slate-200 py-1.5 text-left ring-1 ring-black/5"
          >
            <TranslatedRegion lang={lang}>
              {visibleItems.map((item, idx) => (
                <React.Fragment key={`${item.label}-${idx}`}>
                  {item.dividerBefore && <div className="my-1 border-t border-slate-100" />}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpen(false);
                      item.onClick();
                    }}
                    className={`w-full px-3.5 py-2 text-xs font-medium flex items-center gap-2.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      item.danger
                        ? 'text-rose-700 hover:bg-rose-50'
                        : 'text-[#102030] hover:bg-sovereign-50 hover:text-sovereign-900'
                    }`}
                  >
                    {item.icon && <span className="shrink-0 opacity-80">{item.icon}</span>}
                    <span className="truncate">{item.label}</span>
                  </button>
                </React.Fragment>
              ))}
            </TranslatedRegion>
          </div>,
          document.body
        )
      : null;

  return (
    <div className="inline-flex justify-end" onClick={(e) => e.stopPropagation()}>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={toggle}
        className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
          open
            ? 'bg-sovereign-900 text-white border-sovereign-900'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-sovereign-900'
        }`}
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      {menuPortal}
    </div>
  );
};

import { useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';

interface SwipeableRowProps {
  children: React.ReactNode;
  onClick: () => void;
  onEdit: () => void;
  onDelete: () => void;
  className?: string;
}

const SWIPE_THRESHOLD = 78;
const MAX_OFFSET = 112;

/**
 * Supports:
 * - Swipe Right -> Blue background with Edit icon (triggers Edit)
 * - Swipe Left  -> Red background with Delete icon (triggers Delete)
 * - Hover (Windows/Desktop) -> Subtle background highlight
 * - Single Click -> Opens detail view modal
 */
export function SwipeableRow({
  children,
  onClick,
  onEdit,
  onDelete,
  className = '',
}: SwipeableRowProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const movedRef = useRef(false);
  const lockedHorizontalRef = useRef<boolean | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, label, select, textarea')) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    movedRef.current = false;
    lockedHorizontalRef.current = null;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (lockedHorizontalRef.current === null && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      lockedHorizontalRef.current = Math.abs(dx) > Math.abs(dy);
    }

    if (lockedHorizontalRef.current === false) {
      return;
    }

    if (Math.abs(dx) > 8) {
      movedRef.current = true;
    }
    const clamped = Math.max(-MAX_OFFSET, Math.min(MAX_OFFSET, dx));
    setOffsetX(clamped);
  };

  const endDrag = () => {
    if (!dragging) return;
    const finalOffset = offsetX;
    setDragging(false);
    setOffsetX(0);
    lockedHorizontalRef.current = null;

    if (finalOffset >= SWIPE_THRESHOLD) {
      onEdit();
    } else if (finalOffset <= -SWIPE_THRESHOLD) {
      onDelete();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (movedRef.current) {
      movedRef.current = false;
      e.preventDefault();
      return;
    }
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, label, select, textarea')) return;
    onClick();
  };

  return (
    <div className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800 print-row">
      {/* Right-swipe reveal: Blue Edit */}
      <div
        className={`absolute inset-y-0 left-0 w-24 flex items-center justify-start pl-6 bg-blue-600 text-white transition-opacity ${
          offsetX > 4 ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      >
        <Pencil className="w-5 h-5" />
      </div>

      {/* Left-swipe reveal: Red Delete */}
      <div
        className={`absolute inset-y-0 right-0 w-24 flex items-center justify-end pr-6 bg-red-600 text-white transition-opacity ${
          offsetX < -4 ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      >
        <Trash2 className="w-5 h-5" />
      </div>

      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onClick={handleClick}
        style={{
          transform: offsetX !== 0 ? `translateX(${offsetX}px)` : undefined,
          transition: dragging ? 'none' : 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
          touchAction: 'pan-y',
        }}
        className={`relative z-10 bg-white dark:bg-[#111827] hover:bg-slate-100/80 dark:hover:bg-slate-800/60 focus-visible:bg-slate-100/80 dark:focus-visible:bg-slate-800/60 transition-colors cursor-pointer select-none ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

import { Plus, Pencil, Trash2, FileDown, Printer } from 'lucide-react';

interface AddButtonProps {
  label?: string;
  onClick: () => void;
  className?: string;
}

/**
 * Rule: Bold Green Add icon only. NO text, NO background fill.
 */
export function AddButton({ label = 'Add', onClick, className = '' }: AddButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`inline-flex items-center justify-center min-w-[40px] min-h-[40px] p-1.5 bg-transparent text-green-600 dark:text-green-400 hover:text-green-700 dark:hover:text-green-300 focus-visible:outline-2 focus-visible:outline-green-600 rounded-md transition-transform active:scale-95 shrink-0 cursor-pointer ${className}`}
    >
      <Plus className="w-6 h-6 stroke-[3]" aria-hidden="true" />
    </button>
  );
}

interface IconActionProps {
  onClick: (e: React.MouseEvent) => void;
  title?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Rule: Filled Blue icon. NO background fill.
 */
export function EditIconButton({
  onClick,
  title = 'Edit',
  ariaLabel = 'Edit',
  className = '',
}: IconActionProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-md transition-transform active:scale-95 cursor-pointer ${className}`}
    >
      <Pencil className="w-[18px] h-[18px] fill-blue-600 dark:fill-blue-400 stroke-white dark:stroke-[#111827]" strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}

/**
 * Rule: Filled Red icon. NO background fill.
 */
export function DeleteIconButton({
  onClick,
  title = 'Delete',
  ariaLabel = 'Delete',
  className = '',
}: IconActionProps) {
  return (
    <button
      type="button"
      title={title}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 bg-transparent text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 focus-visible:outline-2 focus-visible:outline-red-600 rounded-md transition-transform active:scale-95 cursor-pointer ${className}`}
    >
      <Trash2 className="w-[18px] h-[18px] fill-red-600 dark:fill-red-500 stroke-white dark:stroke-[#111827]" strokeWidth={1.6} aria-hidden="true" />
    </button>
  );
}

interface PdfPrintActionsProps {
  onPdf: () => void;
  onPrint: () => void;
}

export function PdfPrintActions({ onPdf, onPrint }: PdfPrintActionsProps) {
  return (
    <div className="flex items-center gap-1 no-print">
      <button
        type="button"
        onClick={onPdf}
        title="Generate PDF"
        aria-label="Generate PDF"
        className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors shrink-0 cursor-pointer"
      >
        <FileDown className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onPrint}
        title="Print"
        aria-label="Print"
        className="inline-flex items-center justify-center min-w-[38px] min-h-[38px] p-2 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-transparent hover:bg-slate-200/60 dark:hover:bg-slate-800/70 rounded-lg transition-colors shrink-0 cursor-pointer"
      >
        <Printer className="w-[18px] h-[18px]" aria-hidden="true" />
      </button>
    </div>
  );
}

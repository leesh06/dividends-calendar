import { useEffect } from 'react';
import type { ReactNode } from 'react';

interface BottomSheetProps {
  title: string;
  subtitle?: string;
  /** 저장 중처럼 닫으면 안 되는 동안 true */
  locked?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** 화면 아래에서 올라오는 입력 창 (저장 버튼이 가려지지 않도록 하단 탭 위에 표시) */
export default function BottomSheet({ title, subtitle, locked = false, onClose, children }: BottomSheetProps) {
  useEffect(() => {
    if (locked) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [locked, onClose]);

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-[60]" onClick={locked ? undefined : onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] max-h-[85dvh] overflow-y-auto bg-dark-surface rounded-t-2xl z-[60] px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] animate-slide-up"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-dark-text truncate">{title}</h3>
            {subtitle && <p className="text-xs text-dark-text-muted mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            className="shrink-0 min-h-11 px-2 -mt-2 -mr-2 text-sm text-dark-text-secondary disabled:opacity-40"
          >
            닫기
          </button>
        </div>
        {children}
      </div>
    </>
  );
}

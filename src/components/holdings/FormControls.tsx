import { formatNumericInput } from '../../utils/holdings';

/** iOS는 글씨가 16px보다 작은 입력칸을 누르면 화면을 확대하므로 text-base 사용 */
export const FIELD_CLASS =
  'w-full bg-dark-bg text-dark-text text-base rounded-xl px-3 py-2.5 border border-dark-border focus:border-accent outline-none';

interface NumberFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** 입력칸 오른쪽 단위 (주, ₩, $) */
  unit: string;
  placeholder?: string;
}

/** 콤마가 자동으로 들어가는 숫자 입력칸 */
export function NumberField({ label, value, onChange, unit, placeholder = '0' }: NumberFieldProps) {
  return (
    <label className="block">
      <span className="block text-xs text-dark-text-secondary mb-1.5">{label}</span>
      <span className="relative block">
        <input
          type="text"
          inputMode="decimal"
          aria-label={label}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(formatNumericInput(e.target.value))}
          className={`${FIELD_CLASS} pr-10 text-right tabular-nums`}
        />
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-dark-text-muted">
          {unit}
        </span>
      </span>
    </label>
  );
}

interface SegmentedProps<T extends string> {
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** 여러 개 중 하나를 고르는 버튼 묶음 */
export function Segmented<T extends string>({ options, value, onChange }: SegmentedProps<T>) {
  return (
    <div className="flex rounded-xl bg-dark-bg border border-dark-border p-1">
      {options.map((opt) => (
        <button
          key={opt.key}
          type="button"
          aria-pressed={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={`flex-1 min-h-11 rounded-lg text-sm font-medium transition-colors ${
            value === opt.key ? 'bg-accent text-on-accent' : 'text-dark-text-secondary'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

interface SaveButtonProps {
  isSaving: boolean;
  disabled: boolean;
  label?: string;
}

/** 폼 저장 버튼 */
export function SaveButton({ isSaving, disabled, label = '저장' }: SaveButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || isSaving}
      className="w-full min-h-12 rounded-xl bg-accent text-on-accent text-sm font-semibold disabled:opacity-40"
    >
      {isSaving ? '저장 중...' : label}
    </button>
  );
}

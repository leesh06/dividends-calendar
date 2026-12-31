import { STATUS_LABELS } from './formatters';
import type { StatusLabel } from './formatters';

/** 배당 상태별 모양 (홈·캘린더 공통, 정의는 index.css) */
export const STATUS_STYLES: Record<StatusLabel, string> = {
  [STATUS_LABELS.actual]: 'status-confirmed',
  [STATUS_LABELS.pending]: 'status-pending',
  [STATUS_LABELS.upcoming]: 'status-upcoming',
};

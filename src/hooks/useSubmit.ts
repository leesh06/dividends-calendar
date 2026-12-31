import { useCallback, useState } from 'react';

interface UseSubmitReturn {
  isSaving: boolean;
  error: string;
  /** 작업 실행 (성공하면 onDone, 실패하면 failMessage 표시) */
  submit: (task: () => Promise<void>, failMessage: string) => Promise<void>;
}

/** 저장 중 표시와 실패 문구 관리 */
export function useSubmit(onDone: () => void): UseSubmitReturn {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = useCallback(async (task: () => Promise<void>, failMessage: string) => {
    setIsSaving(true);
    setError('');
    try {
      await task();
      onDone();
    } catch {
      setError(failMessage);
      setIsSaving(false);
    }
  }, [onDone]);

  return { isSaving, error, submit };
}

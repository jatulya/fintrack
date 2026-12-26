import { useCallback, useState, type ReactNode } from 'react';
import { ConfirmModal } from '../components/ConfirmModal';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText: string;
  /** Throw to keep the dialog open and show the error. */
  onConfirm: () => Promise<void> | void;
}

/** Imperative confirm dialog: call `confirm(...)` and render the returned `dialog`. */
export function useConfirmDialog(): { confirm: (options: ConfirmOptions) => void; dialog: ReactNode } {
  const [pending, setPending] = useState<ConfirmOptions | null>(null);
  const confirm = useCallback((options: ConfirmOptions) => setPending(options), []);

  const dialog = pending ? (
    <ConfirmModal
      title={pending.title}
      message={pending.message}
      confirmText={pending.confirmText}
      onConfirm={pending.onConfirm}
      onClose={() => setPending(null)}
    />
  ) : null;

  return { confirm, dialog };
}

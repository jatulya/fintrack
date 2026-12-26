import React, { useState } from 'react';
import { CustomModal } from './CustomModal';

interface ConfirmModalProps {
  title: string;
  message: string;
  confirmText: string;
  /** Runs when confirmed. Throw to keep the dialog open and show the error. */
  onConfirm: () => Promise<void> | void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  title,
  message,
  confirmText,
  onConfirm,
  onClose,
}) => {
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConfirm = async () => {
    setIsWorking(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setIsWorking(false);
    }
  };

  return (
    <CustomModal
      title={title}
      onClose={onClose}
      onPrimary={handleConfirm}
      primaryText={isWorking ? 'Working...' : confirmText}
      secondaryText="Cancel"
      primaryDisabled={isWorking}
      secondaryDisabled={isWorking}
    >
      <p className="modal-body text-sm m-0">{message}</p>
      {error && <p className="modal-error text-sm m-0">{error}</p>}
    </CustomModal>
  );
};

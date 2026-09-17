"use client";

import Modal from "@/components/ui/Modal";

interface LogoutModalProps {
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutModal({ onClose, onConfirm }: LogoutModalProps) {
  return (
    <Modal
      open
      onClose={onClose}
      title="Log out"
      size="sm"
      sheetOnMobile={false}
      footer={
        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg bg-white/5 px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-10 rounded-lg bg-danger px-4 text-sm font-semibold text-white shadow-lg shadow-danger/25 transition-all hover:brightness-110"
          >
            Log out
          </button>
        </div>
      }
    >
      <p className="text-sm text-text-secondary">
        Are you sure you want to log out?
      </p>
    </Modal>
  );
}

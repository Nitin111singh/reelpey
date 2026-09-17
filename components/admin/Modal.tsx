"use client";

import BaseModal from "@/components/ui/Modal";

interface ModalProps {
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Use `wide` for forms that need more horizontal space */
  wide?: boolean;
}

/**
 * Admin dialog.
 *
 * Thin wrapper over the shared Modal primitive so every admin panel keeps its
 * existing call signature while gaining Escape-to-close, click-outside,
 * a focus trap, background scroll lock and the correct aria roles.
 */
export default function Modal({ onClose, title, children, wide }: ModalProps) {
  return (
    <BaseModal
      open
      onClose={onClose}
      title={title}
      size={wide ? "lg" : "sm"}
      // Admin is a desktop-first tool; a centred dialog reads better there.
      sheetOnMobile={false}
    >
      {children}
    </BaseModal>
  );
}

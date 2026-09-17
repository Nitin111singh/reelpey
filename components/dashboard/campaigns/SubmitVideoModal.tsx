"use client";

import { Link as LinkIcon, Loader2, Send, Video } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Field from "@/components/ui/Field";

interface SubmitVideoModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaignName: string;
  maxSubmissionsPerAccount: number;
  videoLink: string;
  onVideoLinkChange: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

const FORM_ID = "submit-video-form";

export default function SubmitVideoModal({
  isOpen,
  onClose,
  campaignName,
  maxSubmissionsPerAccount,
  videoLink,
  onVideoLinkChange,
  isSubmitting,
  onSubmit,
}: SubmitVideoModalProps) {
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Submit Video"
      subtitle={campaignName}
      icon={
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand/15 text-brand-soft">
          <Video className="h-4 w-4" aria-hidden="true" />
        </span>
      }
      footer={
        // The actions live in the sticky footer, so the form is submitted by id
        // rather than by nesting the buttons inside <form>.
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl bg-white/5 px-4 text-sm font-medium text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={FORM_ID}
            disabled={isSubmitting || !videoLink.trim()}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition-all hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            Submit
          </button>
        </div>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="space-y-5">
        <p className="text-sm leading-relaxed text-text-secondary">
          Paste the link to your{" "}
          <span className="font-medium text-text-primary">Instagram</span> reel
          or post. You can submit up to{" "}
          <span className="font-medium text-text-primary">
            {maxSubmissionsPerAccount}
          </span>{" "}
          videos for this campaign, and each link can only be submitted once.
        </p>

        <Field label="Instagram URL">
          {(props, inputClassName) => (
            <div className="relative">
              <LinkIcon
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-tertiary"
                aria-hidden="true"
              />
              <input
                {...props}
                // Extra left padding clears the icon sitting inside the field.
                className={`${inputClassName} pl-10`}
                type="url"
                inputMode="url"
                required
                value={videoLink}
                onChange={(e) => onVideoLinkChange(e.target.value)}
                placeholder="https://www.instagram.com/reel/..."
              />
            </div>
          )}
        </Field>
      </form>
    </Modal>
  );
}

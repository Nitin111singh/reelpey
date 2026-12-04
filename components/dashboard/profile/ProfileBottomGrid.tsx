"use client";

import { User, Trash2 } from "lucide-react";
import UsernameCard from "@/components/dashboard/profile/UsernameCard";
import PhoneNumberCard from "@/components/dashboard/profile/PhoneNumberCard";
import PaymentMethodCard from "@/components/dashboard/profile/PaymentMethodCard";

interface ProfileBottomGridProps {
  user: {
    username: string;
    email: string;
    phoneNumber?: string | null;
    upiId?: string | null;
  };
  onPhoneUpdated?: (phone: string | null) => void;
  onUpiUpdated?: (upiId: string | null) => void;
  onUsernameUpdated?: (username: string) => void;
}

export default function ProfileBottomGrid({
  user,
  onPhoneUpdated,
  onUpiUpdated,
  onUsernameUpdated,
}: ProfileBottomGridProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
      <PhoneNumberCard
        phoneNumber={user.phoneNumber}
        onPhoneUpdated={onPhoneUpdated}
      />
      <PaymentMethodCard upiId={user.upiId} onUpiUpdated={onUpiUpdated} />
      <LoginMethodsCard email={user.email} />
      <UsernameCard username={user.username} onUsernameUpdated={onUsernameUpdated} />
    </div>
  );
}

/* ── Login Methods ── */
function LoginMethodsCard({ email }: { email: string }) {
  return (
    <div className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-6">
      <h3 className="text-base sm:text-lg font-bold text-white mb-4 sm:mb-6">
        Login Methods
      </h3>
      <div className="space-y-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand/10 flex items-center justify-center text-brand-soft shrink-0">
            <User className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-text-secondary">Email</p>
            <p className="text-sm text-white font-medium truncate">{email}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 sm:gap-4 group">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-brand/10 flex items-center justify-center text-brand-soft shrink-0">
            <span className="font-bold text-sm sm:text-base">G</span>
          </div>
          <div className="flex-1">
            <p className="text-sm text-white font-medium">Google</p>
          </div>
          <button
            type="button"
            aria-label="Remove Google login"
            className="-m-2 flex h-10 w-10 items-center justify-center rounded-lg text-text-tertiary transition-all hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

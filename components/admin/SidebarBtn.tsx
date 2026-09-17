"use client";

interface SidebarBtnProps {
  icon: React.ElementType;
  label: string;
  active: boolean;
  onClick?: () => void;
}

/**
 * Icon-only sidebar navigation button.
 * Shows an active indicator line on the right edge when selected.
 */
export default function SidebarBtn({
  icon: Icon,
  label,
  active,
  onClick,
}: SidebarBtnProps) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={`relative flex h-11 w-11 items-center justify-center rounded-xl transition-all ${
        active
          ? "bg-brand text-white"
          : "text-text-tertiary hover:bg-white/5 hover:text-white"
      }`}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
      {active && (
        <span
          aria-hidden="true"
          className="absolute -right-[21px] top-1/2 hidden h-6 w-1 -translate-y-1/2 rounded-l-full bg-brand md:block"
        />
      )}
    </button>
  );
}

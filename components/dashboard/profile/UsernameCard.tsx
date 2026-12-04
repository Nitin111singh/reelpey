"use client";

import { useEffect, useState } from "react";
import { AtSign, Check, Copy, Loader2, Pencil, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface UsernameCardProps {
  username: string;
  /** Keeps the cached user (header, leaderboard "You") in sync with the server. */
  onUsernameUpdated?: (username: string) => void;
}

type Availability =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "ok" }
  | { state: "bad"; message: string };

const normalize = (v: string) => v.trim().replace(/^@+/, "").toLowerCase();

export default function UsernameCard({ username, onUsernameUpdated }: UsernameCardProps) {
  const [changesLeft, setChangesLeft] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [availability, setAvailability] = useState<Availability>({ state: "idle" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Load the real handle + remaining changes once. Also fixes a stale cached
  // username for sessions that started before handles existed.
  useEffect(() => {
    fetch("/api/user/username")
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) return;
        setChangesLeft(d.data.changesLeft);
        if (d.data.username !== username) onUsernameUpdated?.(d.data.username);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced availability check while typing.
  useEffect(() => {
    if (!editing) return;
    const name = normalize(draft);
    if (!name || name === username) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/user/username?check=${encodeURIComponent(name)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => {
          if (!d.success) setAvailability({ state: "bad", message: d.error?.message ?? "Couldn't check." });
          else if (d.data.available) setAvailability({ state: "ok" });
          else setAvailability({ state: "bad", message: d.data.error ?? "Not available." });
        })
        .catch(() => {});
    }, 400);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [draft, editing, username]);

  function startEdit() {
    setDraft(username);
    setError(null);
    setAvailability({ state: "idle" });
    setEditing(true);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/user/username", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: draft }),
      });
      const d = await res.json();
      if (!res.ok || !d.success) {
        setError(d.error?.message ?? "Couldn't change username.");
        return;
      }
      setChangesLeft(d.data.changesLeft);
      onUsernameUpdated?.(d.data.username);
      setEditing(false);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(username);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  const canEdit = (changesLeft ?? 0) > 0;
  const plural = (n: number) => `${n} change${n === 1 ? "" : "s"}`;

  return (
    <div className="bg-surface-2 border border-line rounded-2xl p-4 sm:p-6">
      <div className="mb-4 sm:mb-6 flex items-center justify-between gap-3">
        <h3 className="text-base sm:text-lg font-bold text-white">Username</h3>
        {changesLeft !== null && (
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-medium text-text-tertiary">
            {plural(changesLeft)} left
          </span>
        )}
      </div>

      {!editing ? (
        <div className="flex items-center bg-surface-1 border border-line rounded-xl px-3 sm:px-4 py-3 mb-4">
          <AtSign className="mr-2 h-4 w-4 shrink-0 text-text-tertiary" aria-hidden="true" />
          <span className="flex-1 truncate text-sm text-white">{username}</span>
          <button
            type="button"
            onClick={copy}
            aria-label="Copy username"
            className="-my-2 flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-brand-soft transition-colors hover:bg-white/5 hover:text-white"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
          </button>
          {canEdit && (
            <button
              type="button"
              onClick={startEdit}
              aria-label="Change username"
              className="-my-2 flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-brand-soft transition-colors hover:bg-white/5 hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Change</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mb-4 space-y-2">
          <div
            className={cn(
              "flex items-center bg-surface-1 border rounded-xl px-3 sm:px-4 py-2.5 transition-colors",
              availability.state === "bad" ? "border-danger/50" : availability.state === "ok" ? "border-success/50" : "border-line-strong",
            )}
          >
            <AtSign className="mr-2 h-4 w-4 shrink-0 text-text-tertiary" aria-hidden="true" />
            <input
              autoFocus
              value={draft}
              maxLength={20}
              onChange={(e) => {
                const value = e.target.value.toLowerCase();
                const name = normalize(value);
                setDraft(value);
                setAvailability(!name || name === username ? { state: "idle" } : { state: "checking" });
              }}
              onKeyDown={(e) => e.key === "Enter" && availability.state === "ok" && !saving && save()}
              aria-label="New username"
              className="w-full bg-transparent text-sm text-white outline-none"
              autoCapitalize="none"
              autoComplete="off"
              spellCheck={false}
            />
            {availability.state === "checking" && <Loader2 className="h-4 w-4 shrink-0 animate-spin text-text-tertiary" />}
            {availability.state === "ok" && <Check className="h-4 w-4 shrink-0 text-success" />}
          </div>

          <p className={cn("text-xs", availability.state === "bad" || error ? "text-danger" : "text-text-tertiary")}>
            {error ??
              (availability.state === "bad"
                ? availability.message
                : availability.state === "ok"
                  ? `Available. Saving uses 1 of your ${plural(changesLeft ?? 0)} left.`
                  : "3–20 characters: lowercase letters, numbers, dots and underscores.")}
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-text-secondary hover:bg-white/5 hover:text-white"
            >
              <X className="h-3.5 w-3.5" /> Cancel
            </button>
            <button
              type="button"
              onClick={save}
              disabled={availability.state !== "ok" || saving}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              Save
            </button>
          </div>
        </div>
      )}

      <p className="text-xs text-text-tertiary leading-relaxed">
        Your username is shown publicly on leaderboards instead of your email.
        {changesLeft === 0 && " You've used all your changes."}
      </p>
    </div>
  );
}

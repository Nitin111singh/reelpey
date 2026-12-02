"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Settings,
  Loader2,
  Check,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Instagram,
  Youtube,
  Facebook,
} from "lucide-react";

type SettingKey = "INSTAGRAM_SESSIONID" | "YOUTUBE_API_KEY" | "FACEBOOK_COOKIE";

interface SettingStatus {
  key: SettingKey;
  source: "admin" | "env" | null;
  masked: string | null;
  updatedAt: string | null;
}

const FIELDS: {
  key: SettingKey;
  title: string;
  Icon: React.ComponentType<{ className?: string }>;
  accent: string;
  placeholder: string;
  multiline?: boolean;
  help: React.ReactNode;
}[] = [
  {
    key: "INSTAGRAM_SESSIONID",
    title: "Instagram session ID",
    Icon: Instagram,
    accent: "text-pink-400",
    placeholder: "Paste the sessionid cookie value",
    help: (
      <>
        Makes Instagram view fetching reliable. Log into Instagram in a browser (preferably a spare
        account), open DevTools → Application → Cookies → instagram.com, and copy the{" "}
        <code className="text-violet-300">sessionid</code> value. It usually lasts months; if fetching
        starts failing with &ldquo;session expired&rdquo;, paste a fresh one. Automated access with a
        logged-in account is against Instagram&apos;s terms and the account may get flagged.
      </>
    ),
  },
  {
    key: "YOUTUBE_API_KEY",
    title: "YouTube API key (optional)",
    Icon: Youtube,
    accent: "text-red-400",
    placeholder: "AIza...",
    help: (
      <>
        Not required. YouTube fetching works without it. A free key from Google Cloud Console
        (enable &ldquo;YouTube Data API v3&rdquo; → Credentials → API key) adds an official source with
        10,000 lookups/day.
      </>
    ),
  },
  {
    key: "FACEBOOK_COOKIE",
    title: "Facebook cookies",
    Icon: Facebook,
    accent: "text-blue-400",
    placeholder: "c_user=1000...; xs=12%3Aabc...",
    multiline: true,
    help: (
      <>
        Facebook usually blocks logged-out requests. Log into Facebook in a browser (preferably a spare
        account), open DevTools → Application → Cookies → facebook.com, and paste{" "}
        <code className="text-violet-300">c_user=…; xs=…</code> (you can also paste the whole Cookie
        header). Logging out of that browser session invalidates them. Same terms-of-service caveat as
        Instagram applies.
      </>
    ),
  },
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<SettingStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<Record<string, { ok: boolean; text: string }>>({});

  const [testUrl, setTestUrl] = useState("");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.success) setSettings(data.data.settings);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function save(key: SettingKey, value: string | null) {
    setBusy((p) => ({ ...p, [key]: true }));
    setMsg((p) => { const n = { ...p }; delete n[key]; return n; });
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const data = await res.json();
      if (data.success) {
        setSettings(data.data.settings);
        setDrafts((p) => ({ ...p, [key]: "" }));
        setMsg((p) => ({ ...p, [key]: { ok: true, text: value ? "Saved" : "Cleared" } }));
      } else {
        setMsg((p) => ({ ...p, [key]: { ok: false, text: data.error?.message || "Save failed" } }));
      }
    } catch {
      setMsg((p) => ({ ...p, [key]: { ok: false, text: "Network error" } }));
    } finally {
      setBusy((p) => ({ ...p, [key]: false }));
    }
  }

  async function runTest() {
    if (!testUrl.trim()) return;
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/admin/settings/test-fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: testUrl.trim() }),
      });
      const data = await res.json();
      setTestResult(
        data.success
          ? { ok: true, text: `${data.data.views.toLocaleString()} views (via ${data.data.source})` }
          : { ok: false, text: data.error?.message || "Fetch failed" },
      );
    } catch {
      setTestResult({ ok: false, text: "Network error" });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="p-4 sm:p-8 max-w-3xl mx-auto text-white">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight flex items-center gap-3">
          <Settings className="w-7 h-7 text-violet-400" />
          Settings
        </h1>
        <p className="mt-1 text-sm text-text-tertiary">
          Credentials used by the &ldquo;Fetch views&rdquo; button. Values are stored encrypted and never shown again after saving.
        </p>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-24">
          <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
        </div>
      ) : (
        <div className="space-y-5">
          {FIELDS.map((f) => {
            const st = settings.find((s) => s.key === f.key);
            const draft = drafts[f.key] ?? "";
            const isBusy = !!busy[f.key];
            const m = msg[f.key];
            const inputCls =
              "w-full bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-text-tertiary focus:outline-none focus:border-violet-500/50 font-mono";
            return (
              <section key={f.key} className="bg-surface-1 border border-line rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h2 className="font-bold flex items-center gap-2">
                    <f.Icon className={`w-4 h-4 ${f.accent}`} />
                    {f.title}
                  </h2>
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                      st?.source
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                        : "bg-white/5 text-text-tertiary border-white/10"
                    }`}
                  >
                    {st?.source === "admin" ? "Set" : st?.source === "env" ? "Set via .env" : "Not set"}
                  </span>
                </div>
                <p className="text-xs text-text-tertiary leading-relaxed mb-3">{f.help}</p>
                {st?.masked && (
                  <p className="text-xs text-text-secondary mb-3">
                    Current: <code className="font-mono">{st.masked}</code>
                    {st.updatedAt && <> · updated {new Date(st.updatedAt).toLocaleString()}</>}
                  </p>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    {f.multiline && show[f.key] ? (
                      <textarea
                        rows={3}
                        value={draft}
                        onChange={(e) => setDrafts((p) => ({ ...p, [f.key]: e.target.value }))}
                        placeholder={f.placeholder}
                        className={`${inputCls} pr-10 resize-y`}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    ) : (
                      <input
                        type={show[f.key] ? "text" : "password"}
                        value={draft}
                        onChange={(e) => setDrafts((p) => ({ ...p, [f.key]: e.target.value }))}
                        placeholder={st?.source ? "Paste a new value to replace" : f.placeholder}
                        className={`${inputCls} pr-10`}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setShow((p) => ({ ...p, [f.key]: !p[f.key] }))}
                      className="absolute right-3 top-3 text-text-tertiary hover:text-white"
                      aria-label={show[f.key] ? "Hide value" : "Show value"}
                    >
                      {show[f.key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <div className="flex gap-2 sm:self-start">
                    <button
                      onClick={() => save(f.key, draft)}
                      disabled={isBusy || !draft.trim()}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                      Save
                    </button>
                    {st?.source === "admin" && (
                      <button
                        onClick={() => save(f.key, null)}
                        disabled={isBusy}
                        title="Remove the saved value"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 text-sm font-semibold transition-colors disabled:opacity-40"
                      >
                        <Trash2 className="w-4 h-4" />
                        Clear
                      </button>
                    )}
                  </div>
                </div>
                {m && <p className={`mt-2 text-xs ${m.ok ? "text-emerald-400" : "text-red-400"}`}>{m.text}</p>}
              </section>
            );
          })}

          <section className="bg-surface-1 border border-line rounded-2xl p-5">
            <h2 className="font-bold flex items-center gap-2 mb-1">
              <RefreshCw className="w-4 h-4 text-cyan-400" />
              Test view fetching
            </h2>
            <p className="text-xs text-text-tertiary mb-3">
              Paste any Instagram, YouTube or Facebook video link to check the settings above work. Nothing is saved.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                value={testUrl}
                onChange={(e) => setTestUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runTest()}
                placeholder="https://www.instagram.com/reel/..."
                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-text-tertiary focus:outline-none focus:border-cyan-500/50"
              />
              <button
                onClick={runTest}
                disabled={testing || !testUrl.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 text-sm font-semibold transition-colors disabled:opacity-40"
              >
                {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Test
              </button>
            </div>
            {testResult && (
              <p className={`mt-2 text-sm ${testResult.ok ? "text-emerald-400" : "text-red-400"}`}>{testResult.text}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

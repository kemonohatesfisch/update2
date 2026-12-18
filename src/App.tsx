import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  compileBookmarklet,
  DEFAULT_CONFIG,
  migrateLegacyConfig,
  type BookmarkletConfig,
} from './lib/bookmarkletCompiler';
import { BookmarkletBuilder } from './components/BookmarkletBuilder';
import { FastFlagManager } from './components/FastFlagManager';
import { IpadSetupGuide } from './components/IpadSetupGuide';
import { JoinPatchSimulator } from './components/JoinPatchSimulator';
import { IpadTroubleshoot } from './components/IpadTroubleshoot';

const CONFIG_STORAGE_KEY = 'playbridge:config:v3';

export default function App() {
  const [config, setConfig] = useState<BookmarkletConfig>(() => {
    try {
      const saved = localStorage.getItem(CONFIG_STORAGE_KEY);
      if (saved) {
        return migrateLegacyConfig(JSON.parse(saved));
      }
    } catch {
      // Ignore storage read errors
    }
    return DEFAULT_CONFIG;
  });

  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);

  // Debounced: typing in the user-agent / flag fields would otherwise hit storage per keystroke.
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
      } catch {
        // Ignore storage write errors
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [config]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  // Recompiling + re-syntax-checking a ~20 KB script is cheap, but deferring it keeps
  // typing responsive on older iPads.
  const deferredConfig = useDeferredValue(config);
  const compiled = useMemo(() => compileBookmarklet(deferredConfig), [deferredConfig]);

  const handleCopy = async () => {
    let success = false;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(compiled.uri);
        success = true;
      } catch {
        success = false;
      }
    }

    if (!success) {
      const temp = document.createElement('textarea');
      temp.value = compiled.uri;
      temp.setAttribute('readonly', '');
      temp.style.position = 'fixed';
      temp.style.opacity = '0';
      document.body.appendChild(temp);
      temp.focus();
      temp.select();
      temp.setSelectionRange(0, temp.value.length);
      try {
        success = document.execCommand('copy');
      } catch {
        success = false;
      }
      document.body.removeChild(temp);
    }

    if (success) {
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
          <a
            href="#builder"
            className="font-display text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
          >
            PlayBridge
          </a>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]"
          >
            <a
              href="#builder"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Builder
            </a>
            <a
              href="#fastflags"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              FastFlags
            </a>
            <a
              href="#setup"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              iPad Setup
            </a>
            <a
              href="#simulator"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Simulator
            </a>
            <a
              href="#troubleshoot"
              className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
            >
              Troubleshoot
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#244DC7] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#173BA8] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Bookmarklet
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-4 py-10 sm:px-6 sm:py-12">
        <BookmarkletBuilder
          config={config}
          compiled={compiled}
          copied={copied}
          onChangeConfig={setConfig}
          onCopy={handleCopy}
        />

        <FastFlagManager config={config} onChangeConfig={setConfig} />

        <IpadSetupGuide copied={copied} onCopy={handleCopy} compiledUri={compiled.uri} />

        <JoinPatchSimulator />

        <IpadTroubleshoot />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            PlayBridge · Built for iPad Safari without App Store access · Client-side only (no join
            tickets stored or transmitted)
          </div>
          <div>
            Supports initial, instance, reserved, and private Web Play joins via{' '}
            <span className="font-mono">qdmux.roblox.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

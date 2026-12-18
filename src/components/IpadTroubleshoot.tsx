import { useEffect, useState } from 'react';
import { CheckSquare, Square, AlertCircle, HelpCircle } from 'lucide-react';

interface ChecklistItem {
  id: string;
  title: string;
  detail: string;
  pathHint: string;
}

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'low-power-mode',
    title: 'Turn OFF iPadOS Low Power Mode before launching',
    detail:
      'Low Power Mode caps Safari frame rates, throttles CPU/GPU clocks, and stalls WebGPU initialization on the loading screen. Turning it off unlocks full WebGPU performance.',
    pathHint: 'Control Center (Battery icon) or Settings → Battery → Low Power Mode',
  },
  {
    id: 'favorites-bar',
    title: 'Show Safari Favorites Bar on iPad',
    detail:
      'Keeps your "Play Roblox" bookmarklet pinned right under the address bar so you can tap it instantaneously when Web Play starts loading.',
    pathHint: 'iPad Settings → Apps → Safari → Show Favorites Bar',
  },
  {
    id: 'webtransport-flag',
    title: 'Verify WebTransport is enabled in Safari',
    detail:
      'Roblox Web Play uses WebTransport and WebAssembly pthreads to connect to qdmux.roblox.com. Older iPadOS builds keep WebTransport behind Safari Feature Flags.',
    pathHint: 'iPad Settings → Apps → Safari → Advanced → Feature Flags → WebTransport',
  },
  {
    id: 'logged-in-safari',
    title: 'Sign into roblox.com inside Safari (not the Roblox app)',
    detail:
      'Web Play shares your Safari session cookies. Make sure you browse game pages directly inside Safari rather than handing off to the native app.',
    pathHint: 'Safari → www.roblox.com',
  },
  {
    id: 'tap-timing',
    title: 'Tap immediately on play.roblox.com/games/start',
    detail:
      'Because bookmarklets cannot auto-run at document_start, tap the Favorites Bar right as Web Play opens. If the HUD says "Hooked Late", tap Reload, then tap your Favorites bookmark again right away (a reload clears the hooks, so it must be tapped again).',
    pathHint: 'Top-right iPad HUD → Reload (if needed)',
  },
];

const STORAGE_KEY = 'playbridge:checklist:v1';

export function IpadTroubleshoot() {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section id="troubleshoot" className="scroll-mt-24 border-t border-[#E2E8F0] pt-12">
      <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            iPad Safari Compatibility &amp; Troubleshooting
          </h2>
          <p className="mt-2 max-w-2xl text-base text-[#475569]">
            Essential iPadOS settings and honest limitations when running Web Play without App
            Store extensions.
          </p>
        </div>
        <div className="text-sm font-medium text-[#475569] tabular-nums">
          {checkedIds.length} of {CHECKLIST_ITEMS.length} checked
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Checklist */}
        <div className="rounded-xl border border-[#E2E8F0] bg-white divide-y divide-[#E2E8F0] lg:col-span-7">
          {CHECKLIST_ITEMS.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className="flex min-h-[72px] w-full items-start gap-4 p-5 text-left transition-colors hover:bg-[#F8FAFC]"
              >
                <span className="mt-0.5 shrink-0 text-[#244DC7]">
                  {checked ? (
                    <CheckSquare className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Square className="h-5 w-5 text-[#94A3B8]" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`text-sm font-semibold ${
                      checked ? 'text-[#64748B] line-through' : 'text-[#0F172A]'
                    }`}
                  >
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#475569]">{item.detail}</p>
                  <div className="mt-2 font-mono text-[11px] text-[#64748B]">{item.pathHint}</div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Technical Notes */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Website Crashes When You Inject the Patch?
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                  Launching without injecting never enters the 3D engine; once patched, Roblox allocates
                  a 2 GB shared WASM buffer and starts 3D rendering. Lower{' '}
                  <strong>WASM Memory Cap</strong> from <span className="font-mono text-xs">2.0 GB</span>{' '}
                  to <span className="font-mono text-xs">1.5 GB</span> or{' '}
                  <span className="font-mono text-xs">1.0 GB</span>, use <strong>WebGL2</strong>{' '}
                  instead of WebGPU, switch to <strong>Crash-Safe Minimal</strong> if experimental
                  FastFlags crash, keep <span className="font-mono text-xs">0.5×</span> scale, and
                  close background tabs.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
            <div className="flex items-start gap-3">
              <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#244DC7]" aria-hidden="true" />
              <div>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Getting Error Code 277?
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
                  Error 277 means the join passed the gate, but the{' '}
                  <span className="font-mono text-xs">WebTransport</span> connection to{' '}
                  <span className="font-mono text-xs">qdmux.roblox.com</span> failed or timed out.
                  Tap <strong>Info</strong> → <strong>Copy Logs</strong> on the HUD to inspect{' '}
                  <span className="font-mono text-xs">XHR</span> and{' '}
                  <span className="font-mono text-xs">WT</span> errors, or disable{' '}
                  <strong>iCloud Private Relay</strong> / VPNs blocking QUIC UDP ports.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

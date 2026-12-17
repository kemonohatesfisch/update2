import { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Play,
  Share,
  SlidersHorizontal,
} from 'lucide-react';

interface IpadSetupGuideProps {
  copied: boolean;
  onCopy: () => void;
  compiledUri: string;
}

interface SetupStep {
  id: number;
  title: string;
  shortLabel: string;
  summary: string;
  details: string[];
  tip: string;
}

const SETUP_STEPS: SetupStep[] = [
  {
    id: 1,
    shortLabel: '1. Copy Code',
    title: 'Copy the compiled bookmarklet URI',
    summary:
      'Tap "Copy Bookmarklet" first so the entire self-contained JavaScript URL is ready on your iPad clipboard.',
    details: [
      'Everything lives inside the single copied javascript: link — no external script host or App Store app is needed.',
      'If iPad Safari asks to allow pasting later, tap Allow Paste.',
    ],
    tip: 'Use the "Bookmarklet URI" view (not Readable Source) when pasting into Safari.',
  },
  {
    id: 2,
    shortLabel: '2. Save Bookmark',
    title: 'Bookmark any page into Favorites',
    summary:
      'Safari on iPad does not let you create a blank bookmark directly, so save this page first as a temporary placeholder.',
    details: [
      'Tap the Share button (square with upward arrow) in the top-right Safari toolbar.',
      'Choose "Add Bookmark", rename it to "Play Roblox", set Location to "Favorites", and tap Save.',
    ],
    tip: 'Saving into Favorites lets you pin it right beneath the address bar in Step 4.',
  },
  {
    id: 3,
    shortLabel: '3. Paste URL',
    title: 'Replace the bookmark address with the bookmarklet',
    summary:
      'Open your Bookmarks panel, edit the placeholder bookmark you just saved, and swap its URL.',
    details: [
      'Tap the Bookmarks sidebar icon (top-left of Safari) and open Favorites.',
      'Tap "Edit" at the bottom, tap "Play Roblox", clear the Address field using the small × button, Paste the copied javascript: URI, and tap Done.',
    ],
    tip: 'Make sure the pasted text starts cleanly with javascript:(function(){',
  },
  {
    id: 4,
    shortLabel: '4. Pin Bar & Play',
    title: 'Show Favorites Bar for instant 1-tap timing',
    summary:
      'Turning on Safari’s Favorites Bar keeps "Play Roblox" one tap away on every page without opening menus.',
    details: [
      'Open iPad Settings → Apps → Safari and enable "Show Favorites Bar".',
      'Browse to any game on www.roblox.com/games/..., tap "Play Roblox" in the bar to open Web Play, then immediately tap "Play Roblox" again as Web Play begins loading.',
    ],
    tip: 'Tapping right as play.roblox.com starts loading lets the hook wrap the initial WebClient worker before it spawns.',
  },
];

type PreviewContext = 'game-page' | 'web-play-early' | 'web-play-late';

export function IpadSetupGuide({ copied, onCopy, compiledUri }: IpadSetupGuideProps) {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [previewContext, setPreviewContext] = useState<PreviewContext>('game-page');

  const currentStep = SETUP_STEPS.find((s) => s.id === activeStep) ?? SETUP_STEPS[0];

  return (
    <section id="setup" className="scroll-mt-24 border-t border-[#E2E8F0] pt-12">
      <div className="mb-8">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
          iPad Safari Setup Guide (No App Store Needed)
        </h2>
        <p className="mt-2 max-w-2xl text-base text-[#475569]">
          Follow these four steps directly on your iPad. Once saved in Safari&apos;s Favorites Bar,
          launching and patching Web Play takes two quick taps.
        </p>
      </div>

      {/* Step Selector Tabs */}
      <div
        role="tablist"
        aria-label="iPad Safari installation steps"
        className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {SETUP_STEPS.map((step) => {
          const isActive = step.id === activeStep;
          return (
            <button
              key={step.id}
              role="tab"
              aria-selected={isActive}
              type="button"
              onClick={() => setActiveStep(step.id)}
              className={`min-h-[48px] rounded-lg border px-4 py-2.5 text-left text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
                isActive
                  ? 'border-[#244DC7] bg-[#244DC7] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              {step.shortLabel}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Step Instructions */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-6">
          <div>
            <div className="text-xs font-semibold text-[#244DC7] tabular-nums">
              Step {currentStep.id} of 4
            </div>
            <h3 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
              {currentStep.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#475569]">{currentStep.summary}</p>

            <ol className="mt-5 space-y-3">
              {currentStep.details.map((item, idx) => (
                <li key={idx} className="flex items-start gap-3 text-sm text-[#0F172A]">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F1F5F9] font-mono text-xs font-semibold text-[#334155] tabular-nums">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>

            <div className="mt-6 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs leading-relaxed text-[#475569]">
              <strong className="font-semibold text-[#0F172A]">Tip:</strong> {currentStep.tip}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-5">
            {currentStep.id === 1 ? (
              <button
                type="button"
                onClick={onCopy}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#244DC7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173BA8] whitespace-nowrap"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied Bookmarklet' : 'Copy Bookmarklet Now'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveStep(currentStep.id - 1)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#334155] hover:bg-[#F8FAFC] whitespace-nowrap"
              >
                Previous Step
              </button>
            )}

            {currentStep.id < 4 ? (
              <button
                type="button"
                onClick={() => setActiveStep(currentStep.id + 1)}
                className="inline-flex min-h-[44px] items-center rounded-lg border border-[#0F172A] bg-[#0F172A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E293B] whitespace-nowrap"
              >
                Next: Step {currentStep.id + 1}
              </button>
            ) : (
              <a
                href={compiledUri}
                onClick={(e) => {
                  // Allow running directly in this tab as a safe demo toast if user taps it here!
                  e.preventDefault();
                  try {
                    const fn = new Function(compiledUri.replace(/^javascript:/, ''));
                    fn();
                  } catch {
                    onCopy();
                  }
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#244DC7] px-4 py-2 text-sm font-semibold text-white hover:bg-[#173BA8] whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Test Bookmarklet Here
              </a>
            )}
          </div>
        </div>

        {/* Visual iPad Safari Mockup */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F1F5F9] p-6 lg:col-span-6">
          <div className="rounded-xl border border-[#CBD5E1] bg-white shadow-xs overflow-hidden">
            {/* Simulated iPad Safari Top Chrome */}
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-md border ${
                      activeStep === 3
                        ? 'border-[#244DC7] bg-[#244DC7] text-white'
                        : 'border-transparent text-[#475569]'
                    }`}
                  >
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-medium text-[#64748B]">Safari on iPadOS</span>
                </div>

                <div className="flex-1 max-w-xs rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-center font-mono text-xs text-[#475569] truncate">
                  {activeStep === 4 ? 'www.roblox.com/games/189707' : 'playbridge.app'}
                </div>

                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-md border ${
                    activeStep === 2
                      ? 'border-[#244DC7] bg-[#244DC7] text-white'
                      : 'border-transparent text-[#475569]'
                  }`}
                >
                  <Share className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              {/* Favorites Bar preview */}
              <div
                className={`mt-2.5 flex items-center gap-3 rounded-md border px-3 py-1.5 text-xs ${
                  activeStep === 4
                    ? 'border-[#244DC7] bg-[#244DC7]/[0.08] text-[#173BA8]'
                    : 'border-[#E2E8F0] bg-white text-[#64748B]'
                }`}
              >
                <span className="font-semibold">Favorites Bar:</span>
                <span className="rounded bg-[#244DC7] px-2 py-0.5 font-semibold text-white">
                  Play Roblox
                </span>
                <span className="hidden sm:inline text-[#64748B]">← 1-tap trigger</span>
              </div>
            </div>

            {/* Step-specific inner preview */}
            <div className="p-5 min-h-[210px] flex flex-col justify-center">
              {activeStep === 1 && (
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-[#64748B]">Clipboard Payload</div>
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] break-all line-clamp-3">
                    {compiledUri.slice(0, 140)}…
                  </div>
                  <div className="text-xs text-[#475569]">
                    Ready to paste into Safari&apos;s Bookmark Address field.
                  </div>
                </div>
              )}

              {activeStep === 2 && (
                <div className="mx-auto w-full max-w-xs rounded-lg border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2 text-xs font-semibold">
                    <span className="text-[#64748B]">Cancel</span>
                    <span className="text-[#0F172A]">Add Bookmark</span>
                    <span className="text-[#244DC7]">Save</span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="rounded border border-[#E2E8F0] px-2.5 py-1.5 font-medium text-[#0F172A]">
                      Play Roblox
                    </div>
                    <div className="flex items-center justify-between rounded border border-[#E2E8F0] px-2.5 py-1.5 text-[#475569]">
                      <span>Location</span>
                      <span className="font-semibold text-[#0F172A]">Favorites</span>
                    </div>
                  </div>
                </div>
              )}

              {activeStep === 3 && (
                <div className="mx-auto w-full max-w-xs rounded-lg border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2 text-xs font-semibold">
                    <span className="text-[#64748B]">Favorites</span>
                    <span className="text-[#0F172A]">Edit Bookmark</span>
                    <span className="text-[#244DC7]">Done</span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    <div className="rounded border border-[#E2E8F0] px-2.5 py-1.5 font-medium text-[#0F172A]">
                      Play Roblox
                    </div>
                    <div className="rounded border border-[#244DC7] bg-[#244DC7]/[0.05] px-2.5 py-1.5 font-mono text-[#173BA8] truncate">
                      javascript:(function(){`{"use strict"...`})
                    </div>
                  </div>
                </div>
              )}

              {activeStep === 4 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        ['game-page', '1. On Game Page'],
                        ['web-play-early', '2. Web Play (Early Tap)'],
                        ['web-play-late', '3. Web Play (Late Tap)'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setPreviewContext(key)}
                        className={`min-h-[34px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          previewContext === key
                            ? 'bg-[#0F172A] text-white'
                            : 'bg-[#F1F5F9] text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {previewContext === 'game-page' && (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs leading-relaxed text-[#334155]">
                      <div className="font-semibold text-[#0F172A] flex items-center gap-1.5">
                        <ExternalLink className="h-3.5 w-3.5 text-[#244DC7]" />
                        Immediate Redirect to Web Play
                      </div>
                      <p className="mt-1">
                        Reads <span className="font-mono">placeId</span> and your signed-in{' '}
                        <span className="font-mono">userId</span>, computes{' '}
                        <span className="font-mono">wasmJoinId</span>, and opens{' '}
                        <span className="font-mono">play.roblox.com/games/start</span> without
                        bouncing back.
                      </p>
                    </div>
                  )}

                  {previewContext === 'web-play-early' && (
                    <div className="rounded-lg border border-[#16A34A]/30 bg-[#16A34A]/[0.06] p-3 text-xs leading-relaxed text-[#334155]">
                      <div className="font-semibold text-[#16A34A] flex items-center gap-1.5">
                        <Layers className="h-3.5 w-3.5" />
                        Web Play Hooked (Main + Worker)
                      </div>
                      <p className="mt-1">
                        Tapping as the page starts loading installs guarded join-response handling,
                        wraps the original <span className="font-mono">em-pthread</span> bootstrap,
                        and records persistent diagnostics. FastFlags are off by default.
                      </p>
                    </div>
                  )}

                  {previewContext === 'web-play-late' && (
                    <div className="rounded-lg border border-[#D97706]/40 bg-[#D97706]/[0.07] p-3 text-xs leading-relaxed text-[#334155]">
                      <div className="font-semibold text-[#B45309] flex items-center gap-1.5">
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        Hooked Late — 1-Tap Reload Available
                      </div>
                      <p className="mt-1">
                        If <span className="font-mono">stub.js</span> already started before you
                        tapped, the iPad HUD displays <strong>Reload</strong> so you can refresh and
                        tap Favorites immediately.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 text-xs text-[#64748B]">
            Note: In iPadOS Settings → Apps → Safari, enabling <strong>Show Favorites Bar</strong>{' '}
            makes Step 4 significantly faster than opening the Bookmarks sidebar.
          </div>
        </div>
      </div>
    </section>
  );
}

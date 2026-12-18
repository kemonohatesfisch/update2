import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Eye,
  RotateCcw,
  ShieldCheck,
  AlertTriangle,
  Smartphone,
  Globe,
  Zap,
  Gauge,
} from 'lucide-react';
import type {
  BookmarkletConfig,
  CompiledBookmarklet,
  FramePacingMode,
  RendererMode,
} from '../lib/bookmarkletCompiler';
import {
  DEFAULT_CONFIG,
  PERFORMANCE_PRESETS,
  resolveEffectiveFastFlags,
  sanitizeWasmMemoryMb,
  wasmMemoryMbToPages,
} from '../lib/bookmarkletCompiler';

interface BookmarkletBuilderProps {
  config: BookmarkletConfig;
  compiled: CompiledBookmarklet;
  copied: boolean;
  onChangeConfig: (next: BookmarkletConfig) => void;
  onCopy: () => void;
}

const RENDERER_OPTIONS: Array<{ value: RendererMode; label: string; hint: string }> = [
  { value: 'webgl', label: 'WebGL2', hint: 'Stable (Default)' },
  { value: 'webgpu', label: 'WebGPU', hint: 'Experimental' },
  { value: 'auto', label: 'Auto', hint: 'Roblox default' },
];

const SCALE_OPTIONS: Array<{ value: number; label: string; detail: string }> = [
  { value: 0.4, label: '0.4×', detail: 'Max FPS' },
  { value: 0.5, label: '0.5×', detail: 'Fast' },
  { value: 0.65, label: '0.65×', detail: 'Sharper' },
  { value: 1, label: '1.0×', detail: 'Roblox default' },
];

const PACING_OPTIONS: Array<{ value: FramePacingMode; label: string; hint: string }> = [
  { value: 'original', label: 'Peak (120Hz)', hint: 'No cap' },
  { value: 'auto', label: 'Auto', hint: 'Smooth' },
  { value: '60', label: '60 FPS', hint: 'Cooler' },
];

const MEMORY_OPTIONS: Array<{ value: number; label: string; detail: string }> = [
  { value: 2048, label: '2.0 GB', detail: 'Default' },
  { value: 1536, label: '1.5 GB', detail: '-512 MB' },
  { value: 1024, label: '1.0 GB', detail: 'Low RAM' },
  { value: 768, label: '768 MB', detail: 'Light' },
  { value: 512, label: '512 MB', detail: 'Extreme' },
];

export function BookmarkletBuilder({
  config,
  compiled,
  copied,
  onChangeConfig,
  onCopy,
}: BookmarkletBuilderProps) {
  const [viewMode, setViewMode] = useState<'uri' | 'source'>('uri');
  const [selectedNotice, setSelectedNotice] = useState(false);
  const [customMemText, setCustomMemText] = useState(() => String(config.wasmMemoryMb));
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const dragLinkRef = useRef<HTMLAnchorElement>(null);

  // React 19 replaces javascript: URLs in JSX hrefs with a throwing stub, which made the
  // drag-to-bookmarks link useless. Setting the attribute directly keeps the real URL.
  useEffect(() => {
    dragLinkRef.current?.setAttribute('href', compiled.uri);
  }, [compiled.uri]);

  useEffect(() => {
    setCustomMemText(String(config.wasmMemoryMb));
  }, [config.wasmMemoryMb]);

  const handleCustomMemChange = (raw: string) => {
    const digits = raw.replace(/[^\d]/g, '').slice(0, 4);
    setCustomMemText(digits);
    const parsed = Number.parseInt(digits, 10);
    if (Number.isFinite(parsed) && parsed >= 256 && parsed <= 4096) {
      onChangeConfig({ ...config, wasmMemoryMb: parsed });
    }
  };

  const handleCustomMemBlur = () => {
    const parsed = Number.parseInt(customMemText, 10);
    const nextMb = Number.isFinite(parsed) ? sanitizeWasmMemoryMb(parsed) : config.wasmMemoryMb;
    setCustomMemText(String(nextMb));
    if (nextMb !== config.wasmMemoryMb) {
      onChangeConfig({ ...config, wasmMemoryMb: nextMb });
    }
  };

  const handleSelectAll = () => {
    if (!codeRef.current) return;
    codeRef.current.focus();
    codeRef.current.select();
    codeRef.current.setSelectionRange(0, codeRef.current.value.length);
    setSelectedNotice(true);
    window.setTimeout(() => setSelectedNotice(false), 2000);
  };

  const effectiveFlagCount = Object.keys(resolveEffectiveFastFlags(config)).length;

  const isModified =
    config.gamePageMode !== DEFAULT_CONFIG.gamePageMode ||
    config.showTouchHud !== DEFAULT_CONFIG.showTouchHud ||
    config.userAgent !== DEFAULT_CONFIG.userAgent ||
    config.includeReturnUrl !== DEFAULT_CONFIG.includeReturnUrl ||
    config.renderer !== DEFAULT_CONFIG.renderer ||
    config.renderScale !== DEFAULT_CONFIG.renderScale ||
    config.framePacing !== DEFAULT_CONFIG.framePacing ||
    config.lowestGraphics !== DEFAULT_CONFIG.lowestGraphics ||
    config.disableAntialias !== DEFAULT_CONFIG.disableAntialias ||
    config.wasmMemoryMb !== DEFAULT_CONFIG.wasmMemoryMb ||
    config.customFastFlags.length > 0;

  const activePreset = PERFORMANCE_PRESETS.find(
    (p) =>
      p.settings.renderer === config.renderer &&
      p.settings.renderScale === config.renderScale &&
      p.settings.framePacing === config.framePacing &&
      p.settings.lowestGraphics === config.lowestGraphics &&
      p.settings.disableAntialias === config.disableAntialias
  );

  return (
    <section id="builder" className="scroll-mt-24">
      <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl [text-wrap:balance]">
            Roblox Web Play Bookmarklet for iPad Safari
          </h1>
          <p className="mt-2.5 max-w-2xl text-base leading-relaxed text-[#475569]">
            Packages the Web Play launcher, join-ticket patch, WebGPU tuning, lowest-graphics
            preset, and leave redirect into a single Safari bookmarklet — no App Store required.
          </p>
        </div>
        {isModified && (
          <button
            type="button"
            onClick={() => onChangeConfig(DEFAULT_CONFIG)}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 self-start rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9] whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset Defaults
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Customizer Controls */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-5">
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                01. Customize Speed &amp; Behavior
              </h2>
              <p className="mt-1 text-sm text-[#475569]">
                Defaults to crash-free iPad settings: WebGL2, half of Roblox's stock resolution
                (about 75% fewer GPU pixels), Auto frame pacing, and Quality Level 1.
              </p>
            </div>

            {/* Performance Presets */}
            <fieldset>
              <legend className="flex items-center gap-1.5 text-sm font-semibold text-[#0F172A]">
                <Gauge className="h-4 w-4 text-[#244DC7]" aria-hidden="true" />
                iPad Performance Profile
              </legend>
              <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {PERFORMANCE_PRESETS.map((preset) => {
                  const selected =
                    activePreset?.id === preset.id &&
                    (preset.id !== 'balanced' || config.customFastFlags.length === 0);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          ...preset.settings,
                          ...(preset.id === 'balanced' ? { customFastFlags: [] } : {}),
                        })
                      }
                      className={`flex min-h-[56px] flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                        selected
                          ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#0F172A]">{preset.label}</span>
                      <span className="mt-1 text-[11px] leading-snug text-[#475569]">
                        {preset.summary}
                      </span>
                    </button>
                  );
                })}
              </div>
              {config.customFastFlags.some(
                (f) =>
                  f.enabled &&
                  (f.name === 'FIntDebugForceMSAASamples' ||
                    f.name === 'DFFlagDebugPauseVoxelizer' ||
                    f.name === 'DFFlagDisableDPIScale')
              ) && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#F59E0B]/40 bg-[#FEF3C7]/60 px-3 py-2 text-xs text-[#92400E]">
                  <span>
                    Experimental FastFlags active (<span className="font-mono">ForceMSAA</span> /{' '}
                    <span className="font-mono">PauseVoxelizer</span>) can crash at{' '}
                    <strong>Loading experience</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, customFastFlags: [] })}
                    className="shrink-0 rounded-md border border-[#D97706]/40 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#92400E] hover:bg-[#FFFBEB]"
                  >
                    Remove Custom Flags
                  </button>
                </div>
              )}
            </fieldset>

            {/* Renderer & Render Scale & Frame Pacing */}
            <div className="space-y-4 border-t border-[#E2E8F0] pt-5">
              {/* Renderer */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">Graphics API</span>
                  <span className="text-xs text-[#64748B]">Use WebGL2 if WebGPU crashes Safari</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {RENDERER_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, renderer: opt.value })}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-center transition-colors ${
                        config.renderer === opt.value
                          ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#0F172A]">{opt.label}</span>
                      <span className="text-[11px] text-[#64748B]">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Render Scale */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Render Scale (<span className="font-mono text-xs">renderScale</span>)
                  </span>
                  <span className="text-xs text-[#64748B]">Relative to Roblox's default on your device</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2 tabular-nums">
                  {SCALE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, renderScale: opt.value })}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-1.5 py-1.5 text-center transition-colors ${
                        config.renderScale === opt.value
                          ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="font-mono text-xs font-semibold text-[#0F172A]">
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-[#64748B]">{opt.detail}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Frame Pacing */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">Frame Pacing</span>
                  <span className="text-xs text-[#64748B]">Peak unlocks ProMotion 120Hz</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 tabular-nums">
                  {PACING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, framePacing: opt.value })}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-2 py-1.5 text-center transition-colors ${
                        config.framePacing === opt.value
                          ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#0F172A]">{opt.label}</span>
                      <span className="text-[11px] text-[#64748B]">{opt.hint}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* WASM Memory Cap */}
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    WASM Memory Cap (<span className="font-mono text-xs">FIntWasmMemoryPages</span>)
                  </span>
                  <span className="text-xs text-[#64748B]">256 – 4096 MB custom</span>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-1.5 tabular-nums">
                  {MEMORY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, wasmMemoryMb: opt.value })}
                      className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg border px-1 py-1.5 text-center transition-colors ${
                        config.wasmMemoryMb === opt.value
                          ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                          : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#0F172A]">
                        {opt.label}
                      </span>
                      <span className="text-[10px] text-[#64748B]">{opt.detail}</span>
                    </button>
                  ))}
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <label
                    htmlFor="custom-wasm-mb"
                    className="shrink-0 text-xs font-medium text-[#334155]"
                  >
                    Custom Cap:
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="custom-wasm-mb"
                      type="text"
                      inputMode="numeric"
                      value={customMemText}
                      onChange={(e) => handleCustomMemChange(e.target.value)}
                      onBlur={handleCustomMemBlur}
                      placeholder="1024"
                      className="min-h-[40px] w-24 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-9 font-mono text-xs font-semibold text-[#0F172A] tabular-nums focus:border-[#244DC7] focus:bg-white focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-2.5 font-mono text-[11px] text-[#64748B]">
                      MB
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
                    {wasmMemoryMbToPages(config.wasmMemoryMb).toLocaleString()} pages
                    {config.wasmMemoryMb === 2048 ? ' (Default)' : ''}
                  </span>
                </div>

                <p className="mt-1.5 text-[11px] leading-snug text-[#64748B]">
                  Overrides Roblox&apos;s 2 GB heap via{' '}
                  <span className="font-mono">FIntWasmMemoryPages</span> and automatically steps
                  down if Safari hits <span className="font-mono">Out of memory</span>. Values
                  above 2048 MB often fail on iPad; 1024–1536 MB is safest.
                </p>
              </div>
            </div>

            {/* Game Page Mode */}
            <fieldset className="border-t border-[#E2E8F0] pt-5">
              <legend className="text-sm font-semibold text-[#0F172A]">
                On a Roblox game page (<span className="font-mono text-xs">roblox.com/games/…</span>)
              </legend>
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, gamePageMode: 'instant' })}
                  className={`flex min-h-[56px] flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
                    config.gamePageMode === 'instant'
                      ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <Zap
                      className={`h-4 w-4 ${
                        config.gamePageMode === 'instant' ? 'text-[#244DC7]' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                    Instant Launch
                  </span>
                  <span className="mt-1 text-xs leading-snug text-[#475569]">
                    Opens Web Play immediately in one tap.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onChangeConfig({ ...config, gamePageMode: 'globe' })}
                  className={`flex min-h-[56px] flex-col items-start rounded-lg border p-3.5 text-left transition-colors ${
                    config.gamePageMode === 'globe'
                      ? 'border-[#244DC7] bg-[#244DC7]/[0.05] text-[#0F172A]'
                      : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <Globe
                      className={`h-4 w-4 ${
                        config.gamePageMode === 'globe' ? 'text-[#244DC7]' : 'text-[#64748B]'
                      }`}
                      aria-hidden="true"
                    />
                    Globe Button
                  </span>
                  <span className="mt-1 text-xs leading-snug text-[#475569]">
                    Injects the blue globe button beside Play.
                  </span>
                </button>
              </div>
            </fieldset>

            {/* Toggles */}
            <div className="space-y-3 border-t border-[#E2E8F0] pt-5">
              <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4 rounded-lg py-1">
                <div>
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Default Lowest Graphics (Quality Level 1)
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#475569]">
                    Forces engine Quality Level 1, disables clouds at low quality, and turns off
                    heavy bloom before the 3D scene loads.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.lowestGraphics}
                  onChange={(e) =>
                    onChangeConfig({ ...config, lowestGraphics: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[#244DC7] cursor-pointer"
                />
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4 rounded-lg py-1">
                <div>
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Disable Anti-Aliasing (MSAA Off)
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#475569]">
                    Skips expensive MSAA passes on both WebGPU and WebGL2 for higher frame rates
                    and lower GPU heat.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.disableAntialias}
                  onChange={(e) =>
                    onChangeConfig({ ...config, disableAntialias: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[#244DC7] cursor-pointer"
                />
              </label>

              <label className="flex min-h-[48px] cursor-pointer items-start justify-between gap-4 rounded-lg py-1">
                <div>
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
                    <Smartphone className="h-4 w-4 text-[#244DC7]" aria-hidden="true" />
                    iPad Touch HUD on Web Play
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#475569]">
                    Adds an on-screen Leave button and diagnostics. Turn off for zero background
                    logging overhead.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.showTouchHud}
                  onChange={(e) =>
                    onChangeConfig({ ...config, showTouchHud: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[#244DC7] cursor-pointer"
                />
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-start justify-between gap-4 rounded-lg py-1">
                <div>
                  <span className="text-sm font-semibold text-[#0F172A]">
                    Return to Game Page on Leave
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#475569]">
                    Passes <span className="font-mono">returnUrl</span> so leaving Web Play takes you
                    back to the exact Roblox game page.
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.includeReturnUrl}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeReturnUrl: e.target.checked })
                  }
                  className="mt-1 h-5 w-5 shrink-0 accent-[#244DC7] cursor-pointer"
                />
              </label>
            </div>

            {/* User-Agent Override */}
            <div className="border-t border-[#E2E8F0] pt-5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ua-input" className="text-sm font-semibold text-[#0F172A]">
                  Join <span className="font-mono">rbx-user-agent</span> Header
                </label>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, userAgent: 'Roblox/Darwin' })}
                    className={`min-h-[32px] rounded px-2 font-mono transition-colors ${
                      config.userAgent === 'Roblox/Darwin'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#475569] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    Roblox/Darwin
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeConfig({ ...config, userAgent: 'Roblox/iOS' })}
                    className={`min-h-[32px] rounded px-2 font-mono transition-colors ${
                      config.userAgent === 'Roblox/iOS'
                        ? 'bg-[#0F172A] text-white'
                        : 'text-[#475569] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    Roblox/iOS
                  </button>
                </div>
              </div>
              <input
                id="ua-input"
                type="text"
                value={config.userAgent}
                onChange={(e) => onChangeConfig({ ...config, userAgent: e.target.value })}
                placeholder="Roblox/Darwin"
                className="mt-2 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 font-mono text-sm text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Right: Compiled Output & Actions */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 lg:sticky lg:top-20 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-[#0F172A]">
                  02. Copy Your Single Smart Bookmarklet
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#475569] tabular-nums">
                  {compiled.syntaxValid ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Valid JavaScript
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#DC2626]">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {compiled.syntaxError || 'Syntax Error'}
                    </span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>{compiled.byteLength.toLocaleString()} bytes</span>
                  {compiled.warnings.map((warning) => (
                    <span key={warning} className="basis-full font-medium text-[#B45309]">
                      {warning}
                    </span>
                  ))}
                  <span aria-hidden="true">·</span>
                  <span>
                    {config.renderer === 'webgpu'
                      ? 'WebGPU'
                      : config.renderer === 'webgl'
                        ? 'WebGL2'
                        : 'Auto'}{' '}
                    · {config.renderScale}× ·{' '}
                    {config.wasmMemoryMb === 2048 ? '2.0 GB' : `${config.wasmMemoryMb} MB`} ·{' '}
                    {effectiveFlagCount} FastFlag
                    {effectiveFlagCount === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('uri')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewMode === 'uri'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Bookmarklet URI
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('source')}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    viewMode === 'source'
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Readable Source
                </button>
              </div>
            </div>

            <div className="mt-4">
              <textarea
                ref={codeRef}
                readOnly
                aria-label={
                  viewMode === 'uri' ? 'Compiled bookmarklet URI' : 'Readable bookmarklet source'
                }
                value={viewMode === 'uri' ? compiled.uri : compiled.readableSource}
                onClick={() => {
                  if (viewMode === 'uri') handleSelectAll();
                }}
                className="h-72 w-full resize-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-xs leading-relaxed text-[#0F172A] focus:border-[#244DC7] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-[#E2E8F0] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onCopy}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#244DC7] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#173BA8] active:scale-[0.99] whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    Copy Bookmarklet
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSelectAll}
                className="inline-flex min-h-[46px] items-center justify-center rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
              >
                {selectedNotice ? 'Selected' : 'Select All Text'}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#475569]">
              <span>On Mac/Desktop? Drag to bookmarks bar:</span>
              <a
                ref={dragLinkRef}
                href="#bookmarklet"
                onClick={(e) => {
                  e.preventDefault();
                  onCopy();
                }}
                title="Drag this link to your Safari Favorites Bar on Mac, or tap to copy on iPad"
                className="inline-flex min-h-[36px] items-center rounded-md border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-1 font-semibold text-[#244DC7] hover:border-[#244DC7] whitespace-nowrap"
              >
                Play Roblox
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

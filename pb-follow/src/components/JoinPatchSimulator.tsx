import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Info, Play } from 'lucide-react';
import {
  patchJoinResponse,
  SIMULATOR_PRESETS,
  type PatchResult,
} from '../lib/routeEngine';

export function JoinPatchSimulator() {
  const [activePresetId, setActivePresetId] = useState<string>(SIMULATOR_PRESETS[0].id);
  const [rawInput, setRawInput] = useState<string>(SIMULATOR_PRESETS[0].payload);

  const activePreset = SIMULATOR_PRESETS.find((p) => p.id === activePresetId);

  const result: PatchResult = useMemo(() => patchJoinResponse(rawInput), [rawInput]);

  const handleSelectPreset = (id: string) => {
    const found = SIMULATOR_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setActivePresetId(found.id);
    setRawInput(found.payload);
  };

  return (
    <section id="simulator" className="scroll-mt-24 border-t border-[#E2E8F0] pt-12">
      <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            Live Join-Patch &amp; Route Simulator
          </h2>
          <p className="mt-2 max-w-2xl text-base text-[#475569]">
            Test the exact <span className="font-mono text-sm">qdmux.roblox.com</span> hostname
            derivation used inside the bookmarklet against native Roblox join payloads.
          </p>
        </div>
      </div>

      {/* Preset Tabs */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {SIMULATOR_PRESETS.map((preset) => {
          const isSelected = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'border-[#0F172A] bg-[#0F172A] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {activePreset && (
        <div className="mb-5 flex flex-wrap items-center gap-2 text-xs text-[#475569]">
          <span className="font-mono font-semibold text-[#0F172A]">{activePreset.endpoint}</span>
          <span aria-hidden="true">·</span>
          <span>{activePreset.description}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
        {/* Input JSON */}
        <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <label
              htmlFor="simulator-json-input"
              className="font-display text-sm font-semibold text-[#0F172A]"
            >
              Raw Join API Response (JSON)
            </label>
            <button
              type="button"
              onClick={() => {
                const found = SIMULATOR_PRESETS.find((p) => p.id === activePresetId);
                if (found) setRawInput(found.payload);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#244DC7] hover:bg-[#244DC7]/[0.06] whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Sample
            </button>
          </div>

          <textarea
            id="simulator-json-input"
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            spellCheck={false}
            className="h-72 w-full flex-1 resize-none rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 font-mono text-xs leading-relaxed text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Patched Output & Derivation Breakdown */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-5 lg:col-span-6">
          {result.patched ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#16A34A]">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Patched with Browser WebTransport Hostname
                </span>
              </div>

              {/* Derivation Table */}
              <div className="grid grid-cols-1 gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs sm:grid-cols-2 tabular-nums">
                <div>
                  <span className="text-[#64748B]">Native UDMUX VIP</span>
                  <div className="mt-0.5 flex items-center gap-1.5 font-mono font-semibold text-[#0F172A]">
                    <span>{result.nativeVip}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#244DC7]" aria-hidden="true" />
                    <span className="text-[#244DC7]">{result.browserVip}</span>
                  </div>
                </div>
                <div>
                  <span className="text-[#64748B]">Machine · Port Hex</span>
                  <div className="mt-0.5 font-mono font-semibold text-[#0F172A]">
                    {result.route.machineHex} · {result.route.portHex}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-[#64748B]">Derived gameFqdn</span>
                  <div className="mt-0.5 break-all font-mono font-semibold text-[#173BA8]">
                    {result.route.hostname}
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-[#475569]">
                  Patched XHR Response Body
                </div>
                <pre className="h-44 overflow-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 font-mono text-xs leading-relaxed text-[#0F172A]">
                  {result.body}
                </pre>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-6">
              <div className="flex items-start gap-3">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#D97706]" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-base font-semibold text-[#0F172A]">
                    Response Left Unmodified
                  </h3>
                  <p className="mt-1 text-sm text-[#475569]">{result.reason}</p>
                  <p className="mt-3 text-xs leading-relaxed text-[#64748B]">
                    Matching the extension&apos;s behavior, non-approved responses (such as queue
                    retries or status 12 errors) and joins that already include{' '}
                    <span className="font-mono">gameFqdn</span> pass through untouched.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

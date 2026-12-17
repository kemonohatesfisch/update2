import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FileJson,
  Plus,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
  FASTFLAG_BUNDLES,
  isValidFastFlagName,
  normalizeFastFlagValue,
  resolveEffectiveFastFlags,
  sanitizeWasmMemoryMb,
  VERIFIED_FASTFLAG_PRESETS,
  wasmMemoryMbToPages,
  type BookmarkletConfig,
  type FastFlagBundle,
  type FastFlagEntry,
} from '../lib/bookmarkletCompiler';

interface FastFlagManagerProps {
  config: BookmarkletConfig;
  onChangeConfig: (next: BookmarkletConfig) => void;
}

export function FastFlagManager({ config, onChangeConfig }: FastFlagManagerProps) {
  const [nameInput, setNameInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [showJsonTools, setShowJsonTools] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonFeedback, setJsonFeedback] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  const effectiveFlags = useMemo(() => resolveEffectiveFastFlags(config), [config]);
  const effectiveEntries = useMemo(() => Object.entries(effectiveFlags), [effectiveFlags]);

  const builtinFlags = useMemo(() => {
    const items: Array<{ name: string; value: string; source: string }> = [];
    if (config.lowestGraphics) {
      items.push(
        { name: 'DFIntDebugFRMQualityLevelOverride', value: '1', source: 'Lowest Graphics' },
        { name: 'FFlagFRMDisableCloudsAtLowQL', value: 'True', source: 'Lowest Graphics' },
        { name: 'FFlagRenderNoLowFrmBloom', value: 'True', source: 'Lowest Graphics' }
      );
    }
    if (config.disableAntialias) {
      items.push({ name: 'FStringRenderWebGpuMsaaDenyList', value: '.*', source: 'MSAA Off' });
    }
    const cleanMemMb = sanitizeWasmMemoryMb(config.wasmMemoryMb);
    if (cleanMemMb !== 2048) {
      items.push({
        name: 'FIntWasmMemoryPages',
        value: String(wasmMemoryMbToPages(cleanMemMb)),
        source: `Memory Cap (${cleanMemMb} MB)`,
      });
    }
    return items;
  }, [config.lowestGraphics, config.disableAntialias, config.wasmMemoryMb]);

  const upsertFlag = (name: string, value: string, enabled = true) => {
    const cleanName = name.trim();
    const cleanVal = normalizeFastFlagValue(value);
    const exists = config.customFastFlags.some((f) => f.name === cleanName);
    const nextFlags: FastFlagEntry[] = exists
      ? config.customFastFlags.map((f) =>
          f.name === cleanName ? { ...f, value: cleanVal, enabled } : f
        )
      : [...config.customFastFlags, { name: cleanName, value: cleanVal, enabled }];
    onChangeConfig({ ...config, customFastFlags: nextFlags });
  };

  const handleAddFlag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!isValidFastFlagName(cleanName)) {
      setFormError(
        'Enter a valid Roblox FastFlag name using letters, numbers, or underscores (e.g. DFIntTaskSchedulerTargetFps).'
      );
      return;
    }
    if (valueInput.trim().length === 0) {
      setFormError('Enter a value such as True, False, or a number.');
      return;
    }
    setFormError(null);
    upsertFlag(cleanName, valueInput, true);
    setNameInput('');
    setValueInput('');
  };

  const handleTogglePreset = (name: string, value: string) => {
    const existing = config.customFastFlags.find((f) => f.name === name);
    if (existing) {
      const next = config.customFastFlags.filter((f) => f.name !== name);
      onChangeConfig({ ...config, customFastFlags: next });
    } else {
      upsertFlag(name, value, true);
    }
  };

  const handleToggleEntry = (name: string) => {
    onChangeConfig({
      ...config,
      customFastFlags: config.customFastFlags.map((f) =>
        f.name === name ? { ...f, enabled: !f.enabled } : f
      ),
    });
  };

  const handleUpdateValue = (name: string, value: string) => {
    onChangeConfig({
      ...config,
      customFastFlags: config.customFastFlags.map((f) =>
        f.name === name ? { ...f, value: value.replace(/[\r\n]/g, '') } : f
      ),
    });
  };

  const handleRemoveEntry = (name: string) => {
    onChangeConfig({
      ...config,
      customFastFlags: config.customFastFlags.filter((f) => f.name !== name),
    });
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonInput) as unknown;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        setJsonFeedback('Expected a JSON object like {"DFIntTaskSchedulerTargetFps": 120}.');
        return;
      }
      const root =
        'applicationSettings' in parsed &&
        parsed.applicationSettings &&
        typeof parsed.applicationSettings === 'object' &&
        !Array.isArray(parsed.applicationSettings)
          ? (parsed.applicationSettings as Record<string, unknown>)
          : (parsed as Record<string, unknown>);

      const map = new Map<string, FastFlagEntry>();
      for (const existing of config.customFastFlags) {
        map.set(existing.name, existing);
      }

      let imported = 0;
      for (const [key, val] of Object.entries(root)) {
        const cleanKey = key.trim();
        if (!isValidFastFlagName(cleanKey)) continue;
        map.set(cleanKey, {
          name: cleanKey,
          value: normalizeFastFlagValue(val),
          enabled: true,
        });
        imported += 1;
      }

      if (imported === 0) {
        setJsonFeedback('No valid FastFlag keys were found in that JSON.');
        return;
      }

      onChangeConfig({ ...config, customFastFlags: Array.from(map.values()) });
      setJsonFeedback(`Imported ${imported} FastFlag${imported === 1 ? '' : 's'}. Re-copy your bookmarklet to apply.`);
      setJsonInput('');
    } catch {
      setJsonFeedback('Invalid JSON syntax. Check commas and quotes.');
    }
  };

  const handleCopyJson = async () => {
    const payload = JSON.stringify(effectiveFlags, null, 2);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
        setCopiedJson(true);
        window.setTimeout(() => setCopiedJson(false), 1800);
      }
    } catch {
      // Ignore clipboard failures
    }
  };

  const isBundleActive = (bundle: FastFlagBundle) =>
    Object.entries(bundle.flags).every(([k, v]) =>
      config.customFastFlags.some((f) => f.enabled && f.name === k && f.value === v)
    );

  const handleToggleBundle = (bundle: FastFlagBundle) => {
    const active = isBundleActive(bundle);
    if (active) {
      const bundleKeys = new Set(Object.keys(bundle.flags));
      onChangeConfig({
        ...config,
        customFastFlags: config.customFastFlags.filter((f) => !bundleKeys.has(f.name)),
      });
      return;
    }
    const map = new Map<string, FastFlagEntry>();
    for (const existing of config.customFastFlags) {
      map.set(existing.name, existing);
    }
    for (const [key, val] of Object.entries(bundle.flags)) {
      map.set(key, { name: key, value: val, enabled: true });
    }
    onChangeConfig({ ...config, customFastFlags: Array.from(map.values()) });
  };

  return (
    <section id="fastflags" className="scroll-mt-24 border-t border-[#E2E8F0] pt-12">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl">
            FastFlag Manager
          </h2>
          <p className="mt-2 max-w-2xl text-base text-[#475569]">
            Intercepts Roblox&apos;s <span className="font-mono text-sm">WebClientApp</span>{' '}
            settings response before <span className="font-mono text-sm">WebClient.wasm</span>{' '}
            boots and merges your overrides directly into the compiled bookmarklet.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowJsonTools((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
          >
            <FileJson className="h-4 w-4 text-[#244DC7]" aria-hidden="true" />
            {showJsonTools ? 'Hide JSON Import' : 'Import / Export JSON'}
          </button>

          {config.customFastFlags.length > 0 && (
            <button
              type="button"
              onClick={() => onChangeConfig({ ...config, customFastFlags: [] })}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#334155] transition-colors hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear Custom ({config.customFastFlags.length})
            </button>
          )}
        </div>
      </div>

      {showJsonTools && (
        <div className="mb-6 rounded-xl border border-[#E2E8F0] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                ClientAppSettings.json Import / Export
              </h3>
              <p className="mt-0.5 text-xs text-[#475569]">
                Paste a Roblox FastFlag JSON object (numbers and booleans are automatically formatted).
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F1F5F9]"
            >
              {copiedJson ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#16A34A]" aria-hidden="true" />
                  Copied Active JSON
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy Active JSON ({effectiveEntries.length})
                </>
              )}
            </button>
          </div>

          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            placeholder={'{\n  "DFIntTaskSchedulerTargetFps": 120,\n  "FFlagDebugSkyGray": true\n}'}
            aria-label="Paste ClientAppSettings JSON"
            className="mt-3 h-32 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-xs text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#475569]">
              {jsonFeedback || 'Only enabled flags get embedded into the compiled Safari bookmarklet.'}
            </div>
            <button
              type="button"
              onClick={handleImportJson}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#244DC7] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173BA8]"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Merge JSON Flags
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Presets + Add Form */}
        <div className="space-y-6 lg:col-span-5">
          {/* Preset Packs */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-[#244DC7]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                FastFlag Preset Packs
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#475569]">
              Apply a complete set of FastFlags in one tap.
            </p>
            <div className="mt-3 space-y-2.5">
              {FASTFLAG_BUNDLES.map((bundle) => {
                const active = isBundleActive(bundle);
                const flagKeys = Object.keys(bundle.flags);
                return (
                  <button
                    key={bundle.id}
                    type="button"
                    onClick={() => handleToggleBundle(bundle)}
                    className={`flex min-h-[64px] w-full flex-col gap-1.5 rounded-lg border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-[#244DC7] bg-[#244DC7]/[0.05]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">{bundle.label}</span>
                      <span className="shrink-0 text-xs font-semibold text-[#244DC7]">
                        {active ? 'Applied · Tap to Remove' : `Apply (${flagKeys.length})`}
                      </span>
                    </div>
                    <span className="text-xs leading-relaxed text-[#475569]">
                      {bundle.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add Custom FastFlag */}
          <form
            onSubmit={handleAddFlag}
            className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#244DC7]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#0F172A]">
                Add Custom FastFlag
              </h3>
            </div>

            <div>
              <label htmlFor="fflag-name" className="block text-xs font-semibold text-[#0F172A]">
                Flag Name
              </label>
              <input
                id="fflag-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="DFIntTaskSchedulerTargetFps"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="fflag-value" className="block text-xs font-semibold text-[#0F172A]">
                Value
              </label>
              <input
                id="fflag-value"
                type="text"
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                placeholder="120, True, False, or .*"
                className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-xs text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
              />
            </div>

            {formError && <p className="text-xs font-medium text-[#DC2626]">{formError}</p>}

            <button
              type="submit"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#244DC7] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#173BA8]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Flag to Bookmarklet
            </button>
          </form>

          {/* Verified WebClient Quick Presets */}
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-6">
            <h3 className="font-display text-base font-semibold text-[#0F172A]">
              Verified WebClient FastFlags
            </h3>
            <p className="mt-1 text-xs text-[#475569]">
              Confirmed present in Roblox&apos;s <span className="font-mono">WebClient.wasm</span>{' '}
              build. Tap to add or remove.
            </p>
            <div className="mt-4 space-y-2">
              {VERIFIED_FASTFLAG_PRESETS.map((preset) => {
                const active = config.customFastFlags.some((f) => f.name === preset.name);
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleTogglePreset(preset.name, preset.value)}
                    className={`flex min-h-[54px] w-full items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#244DC7] bg-[#244DC7]/[0.05]'
                        : 'border-[#E2E8F0] bg-white hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A]">{preset.label}</div>
                      <div className="mt-0.5 truncate font-mono text-[11px] text-[#244DC7]">
                        {preset.name} = {preset.value}
                      </div>
                      <div className="mt-1 text-[11px] leading-snug text-[#64748B]">
                        {preset.description}
                      </div>
                    </div>
                    <span className="mt-0.5 shrink-0 text-xs font-semibold text-[#244DC7]">
                      {active ? 'Added' : '+ Add'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Active Overrides Table */}
        <div className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-6 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#0F172A]">
                  Compiled FastFlag Payload
                </h3>
                <p className="mt-0.5 text-xs text-[#475569]">
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {effectiveEntries.length}
                  </span>{' '}
                  active flag{effectiveEntries.length === 1 ? '' : 's'} compiled into your
                  bookmarklet
                </p>
              </div>
              <div className="font-mono text-xs text-[#64748B]">
                clientsettingscdn.roblox.com → WebClientApp
              </div>
            </div>

            {/* Custom Flags */}
            <div className="mt-4">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                Custom FastFlags ({config.customFastFlags.length})
              </div>

              {config.customFastFlags.length === 0 ? (
                <div className="mt-2 rounded-lg border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-5 text-center text-xs text-[#475569]">
                  No custom FastFlags added yet. Add one on the left or tap a verified preset.
                </div>
              ) : (
                <div className="mt-2 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
                  {config.customFastFlags.map((entry) => (
                    <div
                      key={entry.name}
                      className="flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={entry.enabled}
                          onChange={() => handleToggleEntry(entry.name)}
                          className="h-4 w-4 shrink-0 accent-[#244DC7]"
                        />
                        <span
                          className={`truncate font-mono text-xs ${
                            entry.enabled ? 'font-medium text-[#0F172A]' : 'text-[#94A3B8] line-through'
                          }`}
                          title={entry.name}
                        >
                          {entry.name}
                        </span>
                      </label>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={entry.value}
                          aria-label={`Value for ${entry.name}`}
                          onChange={(e) => handleUpdateValue(entry.name, e.target.value)}
                          className="min-h-[38px] w-32 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 font-mono text-xs text-[#0F172A] focus:border-[#244DC7] focus:bg-white focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label={`Remove ${entry.name}`}
                          onClick={() => handleRemoveEntry(entry.name)}
                          className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Built-in Performance Flags */}
            {builtinFlags.length > 0 && (
              <div className="mt-6">
                <div className="text-xs font-semibold uppercase tracking-wide text-[#64748B]">
                  Automatic Flags from Builder Toggles ({builtinFlags.length})
                </div>
                <div className="mt-2 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                  {builtinFlags.map((item) => {
                    const overridden = config.customFastFlags.some(
                      (c) => c.enabled && c.name === item.name
                    );
                    return (
                      <div
                        key={item.name}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <span
                          className={`font-mono ${
                            overridden ? 'text-[#94A3B8] line-through' : 'text-[#0F172A]'
                          }`}
                        >
                          {item.name}
                        </span>
                        <div className="flex items-center gap-3 font-mono tabular-nums">
                          <span className="text-[#475569]">{item.source}</span>
                          <span className="font-semibold text-[#244DC7]">
                            {overridden ? effectiveFlags[item.name] : item.value}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[#E2E8F0] pt-4 text-xs leading-relaxed text-[#475569]">
            <strong className="text-[#0F172A]">Timing tip:</strong> After changing FastFlags, tap{' '}
            <strong>Copy Bookmarklet</strong> and update your Safari favorite. When{' '}
            <span className="font-mono">play.roblox.com</span> opens, tap your bookmarklet
            immediately — if the HUD shows <strong>Hooked Late</strong>, tap <strong>Reload</strong>{' '}
            and tap your bookmarklet right away so <span className="font-mono">WebClientApp</span>{' '}
            settings get patched before the WASM engine reads them.
          </div>
        </div>
      </div>
    </section>
  );
}

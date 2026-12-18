export type GamePageMode = 'instant' | 'globe';
export type RendererMode = 'webgpu' | 'webgl' | 'auto';
export type FramePacingMode = 'original' | 'auto' | '60';
export type PerformancePresetId = 'max-fps' | 'balanced' | 'compatibility';

export interface FastFlagEntry {
  name: string;
  value: string;
  enabled: boolean;
}

export interface VerifiedFastFlagPreset {
  name: string;
  value: string;
  label: string;
  description: string;
}

export const VERIFIED_FASTFLAG_PRESETS: VerifiedFastFlagPreset[] = [
  {
    name: 'DFIntTaskSchedulerTargetFps',
    value: '120',
    label: '120 FPS Target',
    description: 'Raises task scheduler FPS ceiling to 120 for ProMotion iPads.',
  },
  {
    name: 'DFIntDebugFRMQualityLevelOverride',
    value: '1',
    label: 'Force Quality Level 1',
    description: 'Locks Roblox FRM graphics quality to level 1 (minimum load).',
  },
  {
    name: 'FStringRenderWebGpuMsaaDenyList',
    value: '.*',
    label: 'Disable WebGPU MSAA',
    description: 'Blocks hardware MSAA in WebGPU on all GPUs to boost frame rate.',
  },
  {
    name: 'FFlagFRMDisableCloudsAtLowQL',
    value: 'True',
    label: 'Hide Clouds (Low QL)',
    description: 'Skips volumetric cloud rendering when graphics quality is low.',
  },
  {
    name: 'FFlagRenderNoLowFrmBloom',
    value: 'True',
    label: 'Disable Low-QL Bloom',
    description: 'Removes bloom post-processing passes at lower FRM tiers.',
  },
  {
    name: 'FFlagDebugSkyGray',
    value: 'True',
    label: 'Gray Flat Skybox',
    description: 'Replaces textured skyboxes with a flat gray sky to save GPU fills.',
  },
  {
    name: 'FIntWasmMemoryPages',
    value: '16384',
    label: '1.0 GB WASM Heap Cap',
    description: 'Cuts Roblox 2 GB WebAssembly.Memory down to 1024 MB (compiled minimum is 4096 = 256 MB).',
  },
];

export interface FastFlagBundle {
  id: string;
  label: string;
  description: string;
  flags: Record<string, string>;
}

export const FASTFLAG_BUNDLES: FastFlagBundle[] = [
  {
    id: 'ultra-low-fps',
    label: 'Ultra Low Graphics Pack (11 Flags)',
    description:
      'Experimental pack: forces Quality Level 1, 1× MSAA, gray skybox, zero grass/CSG LOD, paused voxelizer, and DPI scale off. Note: ForceMSAA/PauseVoxelizer can crash some iPads.',
    flags: {
      DFIntDebugFRMQualityLevelOverride: '1',
      FIntFRMMaxGrassDistance: '0',
      FIntFRMMinGrassDistance: '0',
      DFFlagDebugPauseVoxelizer: 'True',
      FFlagDebugSkyGray: 'True',
      FIntDebugForceMSAASamples: '1',
      DFFlagDisableDPIScale: 'True',
      DFIntCSGLevelOfDetailSwitchingDistance: '0',
      DFIntCSGLevelOfDetailSwitchingDistanceL12: '0',
      DFIntCSGLevelOfDetailSwitchingDistanceL23: '0',
      DFIntCSGLevelOfDetailSwitchingDistanceL34: '0',
    },
  },
];

export interface BookmarkletConfig {
  gamePageMode: GamePageMode;
  showTouchHud: boolean;
  userAgent: string;
  includeReturnUrl: boolean;
  renderer: RendererMode;
  renderScale: number;
  framePacing: FramePacingMode;
  lowestGraphics: boolean;
  disableAntialias: boolean;
  wasmMemoryMb: number;
  customFastFlags: FastFlagEntry[];
}

export const DEFAULT_CONFIG: BookmarkletConfig = {
  gamePageMode: 'instant',
  showTouchHud: true,
  userAgent: 'Roblox/Darwin',
  includeReturnUrl: true,
  renderer: 'webgl',
  renderScale: 0.5,
  framePacing: 'auto',
  lowestGraphics: true,
  disableAntialias: false,
  wasmMemoryMb: 2048,
  customFastFlags: [],
};

export interface PerformancePreset {
  id: PerformancePresetId;
  label: string;
  summary: string;
  settings: Pick<
    BookmarkletConfig,
    'renderer' | 'renderScale' | 'framePacing' | 'lowestGraphics' | 'disableAntialias'
  >;
}

export const PERFORMANCE_PRESETS: PerformancePreset[] = [
  {
    id: 'compatibility',
    label: 'Fast & Stable',
    summary: 'WebGL2 + 0.5× (75% fewer pixels) + Auto pacing + QL 1',
    settings: {
      renderer: 'webgl',
      renderScale: 0.5,
      framePacing: 'auto',
      lowestGraphics: true,
      disableAntialias: false,
    },
  },
  {
    id: 'balanced',
    label: 'Crash-Safe Minimal',
    summary: 'WebGL2 + 0.5× + Auto pacing (no graphics FastFlags)',
    settings: {
      renderer: 'webgl',
      renderScale: 0.5,
      framePacing: 'auto',
      lowestGraphics: false,
      disableAntialias: false,
    },
  },
  {
    id: 'max-fps',
    label: 'WebGPU Experimental',
    summary: 'WebGPU + 0.5× + 120Hz (fastest if supported; may crash)',
    settings: {
      renderer: 'webgpu',
      renderScale: 0.5,
      framePacing: 'original',
      lowestGraphics: true,
      disableAntialias: true,
    },
  },
];

/** Flags earlier versions offered that do not exist in the current Web Client build. */
export const REMOVED_FLAGS: ReadonlySet<string> = new Set([
  'FFlagWasmPrefetchAllAssets',
  'DFFlagTextureQualityOverrideEnabled',
  'DFIntTextureQualityOverride',
]);

/** Keeps the bookmarklet small enough to paste reliably on iPad. */
export const MAX_CUSTOM_FLAGS = 60;

export function isValidFastFlagName(name: string): boolean {
  return /^[A-Za-z][A-Za-z0-9_]{1,127}$/.test(name.trim());
}

export function normalizeFastFlagValue(raw: unknown): string {
  if (typeof raw === 'boolean') return raw ? 'True' : 'False';
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw);
  return String(raw ?? '')
    .replace(/[\r\n]/g, '')
    .trim();
}

export function sanitizeWasmMemoryMb(value: number): number {
  if (!Number.isFinite(value)) return 2048;
  const clamped = Math.round(value);
  if (clamped > 4096) return 4096;
  if (clamped < 256) return 256;
  return clamped;
}

export function wasmMemoryMbToPages(memoryMb: number): number {
  const cleanMb = sanitizeWasmMemoryMb(memoryMb);
  if (cleanMb === 2048) return 32767;
  return Math.max(4096, Math.min(65535, Math.round((cleanMb * 1024) / 64)));
}

export interface BuiltinFlag {
  name: string;
  value: string;
  source: string;
}

/** Flags the builder adds on its own (everything except the user's custom list). */
export function resolveBuiltinFastFlags(config: BookmarkletConfig): BuiltinFlag[] {
  const items: BuiltinFlag[] = [
    // The client only honours ?renderer= and ?framePacing= when this server flag is on.
    { name: 'FFlagWebClientRenderQueryParams', value: 'True', source: 'URL render options' },
  ];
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
}

export function resolveEffectiveFastFlags(config: BookmarkletConfig): Record<string, string> {
  const map: Record<string, string> = {};
  for (const flag of resolveBuiltinFastFlags(config)) map[flag.name] = flag.value;
  for (const entry of config.customFastFlags) {
    if (!entry.enabled) continue;
    const cleanName = entry.name.trim();
    if (!isValidFastFlagName(cleanName)) continue;
    map[cleanName] = normalizeFastFlagValue(entry.value);
  }
  return map;
}

export function migrateLegacyConfig(raw: unknown): BookmarkletConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_CONFIG;
  const obj = raw as Record<string, unknown>;
  const legacyForceWebGl =
    typeof obj.forceWebGl === 'boolean' ? obj.forceWebGl : undefined;

  const renderer: RendererMode =
    obj.renderer === 'webgpu' || obj.renderer === 'webgl' || obj.renderer === 'auto'
      ? obj.renderer
      : legacyForceWebGl === true
        ? 'webgl'
        : DEFAULT_CONFIG.renderer;

  const framePacing: FramePacingMode =
    obj.framePacing === 'original' || obj.framePacing === 'auto' || obj.framePacing === '60'
      ? obj.framePacing
      : DEFAULT_CONFIG.framePacing;

  const renderScale =
    typeof obj.renderScale === 'number' &&
    Number.isFinite(obj.renderScale) &&
    obj.renderScale >= 0.25 &&
    obj.renderScale <= 1.5
      ? obj.renderScale
      : DEFAULT_CONFIG.renderScale;

  const customFastFlags: FastFlagEntry[] = Array.isArray(obj.customFastFlags)
    ? obj.customFastFlags
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item) => ({
          name: typeof item.name === 'string' ? item.name.trim() : '',
          value: normalizeFastFlagValue(item.value),
          enabled: typeof item.enabled === 'boolean' ? item.enabled : true,
        }))
        .filter((item) => isValidFastFlagName(item.name) && !REMOVED_FLAGS.has(item.name))
        .slice(0, MAX_CUSTOM_FLAGS)
    : [];

  return {
    gamePageMode: obj.gamePageMode === 'globe' ? 'globe' : 'instant',
    showTouchHud:
      typeof obj.showTouchHud === 'boolean'
        ? obj.showTouchHud
        : DEFAULT_CONFIG.showTouchHud,
    userAgent:
      typeof obj.userAgent === 'string' && obj.userAgent.trim().length > 0
        ? obj.userAgent
        : DEFAULT_CONFIG.userAgent,
    includeReturnUrl:
      typeof obj.includeReturnUrl === 'boolean'
        ? obj.includeReturnUrl
        : DEFAULT_CONFIG.includeReturnUrl,
    renderer,
    renderScale,
    framePacing,
    lowestGraphics:
      typeof obj.lowestGraphics === 'boolean'
        ? obj.lowestGraphics
        : DEFAULT_CONFIG.lowestGraphics,
    disableAntialias:
      typeof obj.disableAntialias === 'boolean'
        ? obj.disableAntialias
        : DEFAULT_CONFIG.disableAntialias,
    wasmMemoryMb:
      typeof obj.wasmMemoryMb === 'number'
        ? sanitizeWasmMemoryMb(obj.wasmMemoryMb)
        : DEFAULT_CONFIG.wasmMemoryMb,
    customFastFlags,
  };
}

export interface CompiledBookmarklet {
  uri: string;
  readableSource: string;
  byteLength: number;
  charLength: number;
  syntaxValid: boolean;
  syntaxError?: string;
  warnings: string[];
}

/** Longer bookmarklets get unreliable to paste into Safari's address field. */
export const LONG_BOOKMARKLET_CHARS = 32_000;

function sanitizeUserAgent(value: string): string {
  const trimmed = value.trim().replace(/[\r\n]/g, '');
  return trimmed.length > 0 ? trimmed : 'Roblox/Darwin';
}

function sanitizeRenderScale(value: number): number {
  if (!Number.isFinite(value) || value < 0.25 || value > 1.5) return 0.5;
  return Math.round(value * 100) / 100;
}

const raw = String.raw;

/**
 * Shared "button/label" styling for the on-screen HUD. 44px minimum hit area
 * follows Apple's touch-target guidance; touch-action removes the double-tap-zoom delay.
 */
const HUD_BTN =
  'min-height:44px;min-width:44px;padding:0 12px;border-radius:10px;font:600 13px/1 -apple-system,system-ui,sans-serif;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;';

function buildReadableParts(config: BookmarkletConfig): { readable: string; minifiedBody: string } {
  const isInstant = config.gamePageMode === 'instant';
  const showHud = config.showTouchHud;
  const keepReturn = config.includeReturnUrl;
  const renderer = config.renderer;
  const renderScale = sanitizeRenderScale(config.renderScale);
  const framePacing = config.framePacing;
  const cleanMemMb = sanitizeWasmMemoryMb(config.wasmMemoryMb);

  const effectiveFlags = resolveEffectiveFastFlags(config);
  const flagCount = Object.keys(effectiveFlags).length;
  const parsedMemPages = Number.parseInt(effectiveFlags.FIntWasmMemoryPages || '', 10);
  const hasCustomMemCap =
    Number.isInteger(parsedMemPages) &&
    parsedMemPages >= 4096 &&
    parsedMemPages <= 65535 &&
    parsedMemPages !== 32767;

  // Render options are applied to the URL by one shared function used for the
  // launch link, the globe button and the in-page sync.
  const perfLines: string[] = [];
  if (renderer !== 'auto') perfLines.push(`put("renderer", ${JSON.stringify(renderer)});`);
  if (renderScale !== 1) perfLines.push(`put("renderScale", String(pbScale(${renderScale})));`);
  perfLines.push(`put("framePacing", ${JSON.stringify(framePacing)});`);

  const gamePage = isInstant
    ? raw`  if (location.origin === ROBLOX) {
    let pid = placeIdFromPath(location.pathname);
    const fromGamePage = Boolean(pid);
    if (!pid && location.pathname === "/games/start") {
      const qid = new URLSearchParams(location.search).get("placeId");
      if (validId(qid)) pid = qid;
    }
    if (!pid) {
      showToast("Open a Roblox game page first, then tap this bookmark again.", ROBLOX + "/discover", "Browse Games");
      return;
    }
    showToast("Opening Web Play...");
    location.assign(buildTarget(pid, ${keepReturn ? 'fromGamePage ? location.origin + location.pathname : null' : 'null'}).href);
    return;
  }`
    : raw`  if (location.origin === ROBLOX) {
    if (!placeIdFromPath(location.pathname)) {
      showToast("Open a Roblox game page first, then tap this bookmark again.", ROBLOX + "/discover", "Browse Games");
      return;
    }
    if (window.__rblxBtnInstalled) {
      showToast("Globe Play button is already active next to Play.");
      return;
    }
    window.__rblxBtnInstalled = true;
    const BTN_CLASS = "rblx-web-play-button";
    const CONTAINER_ID = "game-details-play-button-container";
    if (!document.getElementById("rblx-web-play-style")) {
      const st = document.createElement("style");
      st.id = "rblx-web-play-style";
      st.textContent = "#game-details-play-button-container:has(> .rblx-web-play-button){position:relative;}#game-details-play-button-container:has(> .rblx-web-play-button)>[data-testid=\"play-button\"]{width:calc(100% - 68px)!important;}.rblx-web-play-button{position:absolute;top:0;right:0;display:grid;place-items:center;width:60px;height:60px;padding:0;border:1px solid #a9beff;border-radius:8px;background:#244dc7;color:#fff;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;}";
      (document.head || document.documentElement).appendChild(st);
    }
    const makeGlobe = () => {
      const NS = "http://www.w3.org/2000/svg";
      const svg = document.createElementNS(NS, "svg");
      [["viewBox", "0 0 24 24"], ["width", "26"], ["height", "26"], ["fill", "none"], ["stroke", "currentColor"], ["stroke-width", "1.9"], ["stroke-linecap", "round"], ["stroke-linejoin", "round"]].forEach((a) => svg.setAttribute(a[0], a[1]));
      [["circle", { cx: "12", cy: "12", r: "9" }], ["path", { d: "M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9M12 3c-2.4 2.5-3.6 5.5-3.6 9s1.2 6.5 3.6 9" }]].forEach((shape) => {
        const el = document.createElementNS(NS, shape[0]);
        Object.keys(shape[1]).forEach((k) => el.setAttribute(k, shape[1][k]));
        svg.appendChild(el);
      });
      return svg;
    };
    const updateBtn = () => {
      const pid = placeIdFromPath(location.pathname);
      const box = document.getElementById(CONTAINER_ID);
      const play = box && box.querySelector('[data-testid="play-button"]');
      const existing = box && box.querySelector("." + BTN_CLASS);
      if (!pid || !play) {
        if (existing) existing.remove();
        return;
      }
      if (existing && existing.dataset.placeId === pid) return;
      if (existing) existing.remove();
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = BTN_CLASS;
      btn.dataset.placeId = pid;
      btn.setAttribute("aria-label", "Play in browser");
      btn.appendChild(makeGlobe());
      btn.addEventListener("click", () => {
        location.assign(buildTarget(pid, ${keepReturn ? 'location.origin + location.pathname' : 'null'}).href);
      });
      box.appendChild(btn);
    };
    let queued = false;
    const sched = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; updateBtn(); });
    };
    new MutationObserver(sched).observe(document.body || document.documentElement, { childList: true, subtree: true });
    window.addEventListener("popstate", sched);
    updateBtn();
    showToast("Globe Play button added beside Play.");
    return;
  }`;

  const hudCode = showHud
    ? raw`  const BTN = ${JSON.stringify(HUD_BTN)};
  const diagLogs = [];
  let diagPre = null;
  let diagPanel = null;
  let logQueued = false;
  function flushLog() {
    logQueued = false;
    if (diagPre && diagPanel && diagPanel.style.display === "flex") diagPre.textContent = diagLogs.join("\n");
  }
  function pushLog(msg, autoShow) {
    diagLogs.push(new Date().toTimeString().slice(0, 8) + " " + String(msg).slice(0, 180));
    if (diagLogs.length > 18) diagLogs.shift();
    if (autoShow && diagPanel) diagPanel.style.display = "flex";
    if (!logQueued) { logQueued = true; requestAnimationFrame(flushLog); }
  }
  function mk(tag, css, text, onclick) {
    const el = document.createElement(tag);
    el.style.cssText = css;
    if (text) el.textContent = text;
    if (onclick) { el.type = "button"; el.onclick = onclick; }
    return el;
  }
  function renderHud(lateTap, returnUrl) {
    const old = document.getElementById("rblx-ipad-hud");
    if (old) old.remove();
    const hasWt = typeof WebTransport === "function";
    const hasSab = typeof SharedArrayBuffer === "function";
    const wrap = mk("div", "position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);right:calc(env(safe-area-inset-right,0px) + 8px);z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:92vw;font:600 13px/1.2 -apple-system,system-ui,sans-serif;");
    wrap.id = "rblx-ipad-hud";
    const hud = mk("div", "display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 8px 6px 12px;border-radius:12px;background:rgba(15,23,42,0.94);color:#f8fafc;border:1px solid rgba(148,163,184,0.35);");
    let label = "Fast Mode";
    let color = "#4ade80";
    if (!hasWt) { label = "WebTransport Missing"; color = "#f87171"; }
    else if (!hasSab || !window.crossOriginIsolated) { label = "SharedMem Blocked"; color = "#f87171"; }
    else if (lateTap) { label = "Hooked Late"; color = "#fbbf24"; }
    hud.appendChild(mk("span", "color:" + color + ";", label));
    if (lateTap) {
      hud.appendChild(mk("button", BTN + "border:0;background:#244dc7;color:#fff;", "Reload", () => location.reload()));
    }
    const panel = mk("div", "display:none;flex-direction:column;gap:6px;width:330px;max-width:90vw;padding:10px;border-radius:12px;background:rgba(15,23,42,0.96);color:#cbd5e1;border:1px solid rgba(148,163,184,0.35);");
    const logPre = mk("pre", "margin:0;max-height:190px;overflow:auto;-webkit-overflow-scrolling:touch;font:400 11px/1.4 ui-monospace,SFMono-Regular,monospace;white-space:pre-wrap;word-break:break-word;");
    diagPanel = panel;
    diagPre = logPre;
    const ghost = BTN + "border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.85);color:#e2e8f0;";
    hud.appendChild(mk("button", ghost, "Info", () => {
      const open = panel.style.display === "flex";
      panel.style.display = open ? "none" : "flex";
      if (!open) logPre.textContent = diagLogs.join("\n");
    }));
    hud.appendChild(mk("button", BTN + "border:1px solid rgba(248,250,252,0.25);background:transparent;color:#f8fafc;", "Leave", () => location.replace(returnUrl)));
    hud.appendChild(mk("button", BTN + "padding:0;border:0;background:transparent;color:#94a3b8;font-size:20px;", "\u00d7", () => wrap.remove())).setAttribute("aria-label", "Hide overlay");
    const copyBtn = mk("button", ghost + "align-self:flex-end;", "Copy Logs", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(diagLogs.join("\n")).then(() => { copyBtn.textContent = "Copied"; setTimeout(() => { copyBtn.textContent = "Copy Logs"; }, 1500); }).catch(() => {});
      }
    });
    if (!hasWt) pushLog("WebTransport unavailable. Check Safari Feature Flags.", true);
    logPre.textContent = diagLogs.join("\n");
    if (!hasWt || !hasSab) panel.style.display = "flex";
    panel.appendChild(logPre);
    panel.appendChild(copyBtn);
    wrap.appendChild(hud);
    wrap.appendChild(panel);
    (document.body || document.documentElement).appendChild(wrap);
  }`
    : '  function pushLog() {}\n  function renderHud() {}';

  const mainDiag = showHud
    ? raw`  pushLog("Hook installed (late=" + lateTap + ", renderer=" + (params.get("renderer") || "auto") + ", renderScale=" + (params.get("renderScale") || "1") + ", dpr=" + (window.devicePixelRatio || 1) + ", pacing=" + (params.get("framePacing") || "default") + ", mem=${cleanMemMb}MB, fflags=${flagCount})");
  try {
    if (typeof BroadcastChannel === "function") {
      const diagRx = new BroadcastChannel("rblx_pb_diag");
      diagRx.onmessage = (ev) => {
        if (ev && ev.data) {
          const d = String(ev.data);
          pushLog(d, d.indexOf("fail") !== -1 || d.indexOf("err") !== -1 || d.indexOf("status=") !== -1);
        }
      };
    }
    const stEl = document.getElementById("status");
    if (stEl) {
      pushLog("Status: " + stEl.textContent);
      new MutationObserver(() => pushLog("Status: " + stEl.textContent)).observe(stEl, { childList: true, characterData: true, subtree: true });
    }
    const origErr = console.error;
    let lastErr = "";
    console.error = function () {
      try {
        const msg = Array.prototype.map.call(arguments, (a) => typeof a === "string" ? a : (a && a.message ? a.message : String(a))).join(" ");
        if (msg !== lastErr && /WASM|WebTransport|WebGPU|WebGL|memory|join|error/i.test(msg)) { lastErr = msg; pushLog("ERR: " + msg); }
      } catch (e) {}
      return origErr.apply(this, arguments);
    };
    window.addEventListener("error", (ev) => pushLog("WinErr: " + (ev.message || "unknown")));
    window.addEventListener("unhandledrejection", (ev) => pushLog("Rej: " + (ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason))));
  } catch (e) {}`
    : '';

  const flagFetchPatch =
    flagCount > 0
      ? raw`  const fflagOverrides = ${JSON.stringify(effectiveFlags)};
  try {
    if (typeof window.fetch === "function" && !window.fetch.__pbWrapped) {
      const origFetch = window.fetch;
      const fastFetch = function (input) {
        let isSettings = false;
        try {
          const urlStr = typeof input === "string" ? input : (input && input.url ? input.url : String(input));
          const u = new URL(urlStr, location.href);
          isSettings = u.origin === "https://clientsettingscdn.roblox.com" && u.pathname.indexOf("/v2/settings/application/") === 0;
        } catch (e) {}
        const p = origFetch.apply(window, arguments);
        if (!isSettings) return p;
        return p.then(async function (res) {
          if (!res || !res.ok) return res;
          try {
            const data = await res.clone().json();
            if (data && data.applicationSettings && typeof data.applicationSettings === "object") {
              Object.assign(data.applicationSettings, fflagOverrides);
              pushLog("Applied " + Object.keys(fflagOverrides).length + " FastFlag(s) (memPages=" + (data.applicationSettings.FIntWasmMemoryPages || "default") + ")");
              return new Response(JSON.stringify(data), { status: res.status, statusText: res.statusText, headers: { "content-type": "application/json; charset=utf-8" } });
            }
          } catch (e) {}
          return res;
        });
      };
      fastFetch.__pbWrapped = true;
      window.fetch = fastFetch;
    }
  } catch (e) {}`
      : '';

  const antialiasPatch = config.disableAntialias
    ? raw`  try {
    if (typeof HTMLCanvasElement === "function" && !HTMLCanvasElement.prototype.getContext.__pbWrapped) {
      const origGetCtx = HTMLCanvasElement.prototype.getContext;
      const fastGetCtx = function (type, attrs) {
        if (type === "webgl2" || type === "webgl") attrs = Object.assign({}, attrs || {}, { antialias: false, powerPreference: "high-performance" });
        return origGetCtx.call(this, type, attrs);
      };
      fastGetCtx.__pbWrapped = true;
      HTMLCanvasElement.prototype.getContext = fastGetCtx;
    }
  } catch (e) {}`
    : '';

  // WebAssembly.Memory is created on the page's main thread (WasmPlayer reads
  // FIntWasmMemoryPages), so only the main thread needs this guard.
  const wasmMemoryPatch = raw`  try {
    if (typeof WebAssembly === "object" && typeof WebAssembly.Memory === "function" && !WebAssembly.Memory.__pbWrapped) {
      const NativeMem = WebAssembly.Memory;
      const capPages = ${hasCustomMemCap ? parsedMemPages : 0};
      const wrappedMem = new Proxy(NativeMem, {
        // Answer the guard flag here: assigning it on a Proxy would write it onto the native constructor.
        get: function (target, key, receiver) {
          return key === "__pbWrapped" ? true : Reflect.get(target, key, receiver);
        },
        construct: function (target, args, newTarget) {
          let desc = args && args[0];
          if (capPages > 0 && desc && desc.shared && Number(desc.initial) >= 32000 && Number(desc.initial) !== capPages) {
            desc = Object.assign({}, desc, { initial: capPages, maximum: capPages });
            args = [desc];
            pushLog("Set WASM memory to " + capPages + " pages (" + Math.round(capPages / 16) + " MB)");
          }
          try {
            return Reflect.construct(target, args, newTarget);
          } catch (err) {
            const reqPages = desc && Number(desc.initial);
            if (desc && desc.shared && Number.isFinite(reqPages) && reqPages > 12288) {
              const steps = [24576, 16384, 12288];
              for (let idx = 0; idx < steps.length; idx++) {
                const step = steps[idx];
                if (step >= reqPages) continue;
                try {
                  const fallback = Reflect.construct(target, [Object.assign({}, desc, { initial: step, maximum: step })], newTarget);
                  pushLog("WASM OOM at " + reqPages + " pages -> stepped down to " + step + " pages (" + Math.round(step / 16) + " MB)", true);
                  return fallback;
                } catch (e2) {}
              }
            }
            throw err;
          }
        }
      });
      WebAssembly.Memory = wrappedMem;
    }
  } catch (e) {}`;

  const workerDiag = showHud
    ? raw`    let diagBc = null;
    try {
      if (typeof scope.BroadcastChannel === "function") diagBc = new scope.BroadcastChannel("rblx_pb_diag");
    } catch (e) {}
    function emit(msg) {
      try { if (diagBc) diagBc.postMessage(msg); } catch (e) {}
    }
    if (scope.console && typeof scope.console.error === "function" && !scope.console.error.__pbWrapped) {
      const origWorkerErr = scope.console.error;
      let lastWorkerErr = "";
      const wrappedErr = function () {
        try {
          const msg = Array.prototype.map.call(arguments, (a) => typeof a === "string" ? a : (a && a.message ? a.message : String(a))).join(" ");
          if (msg !== lastWorkerErr && /WASM-RNA|WebTransport|join|connectError/i.test(msg)) { lastWorkerErr = msg; emit("W-ERR: " + msg); }
        } catch (e) {}
        return origWorkerErr.apply(this, arguments);
      };
      wrappedErr.__pbWrapped = true;
      scope.console.error = wrappedErr;
    }
    const NativeWT = scope.WebTransport;
    if (typeof NativeWT === "function" && !NativeWT.__pbWrapped) {
      const errText = (err) => err && err.name ? err.name + ": " + err.message : String(err);
      const WrappedWT = function (url, opts) {
        let host = String(url);
        try { host = new URL(String(url)).host; } catch (e) {}
        emit("WT open: " + host + " (certs=" + (opts && opts.serverCertificateHashes ? opts.serverCertificateHashes.length : 0) + ")");
        let wt;
        try {
          wt = opts !== undefined ? new NativeWT(url, opts) : new NativeWT(url);
        } catch (err) {
          emit("WT ctor err: " + errText(err));
          throw err;
        }
        try {
          if (wt.ready && wt.ready.then) wt.ready.then(() => emit("WT ready: " + host), (err) => emit("WT ready fail: " + errText(err)));
          if (wt.closed && wt.closed.then) wt.closed.then((info) => emit("WT closed: " + (info && info.closeCode !== undefined ? info.closeCode : "ok") + " " + (info && info.reason ? info.reason : "")), (err) => emit("WT closed err: " + errText(err)));
        } catch (e) {}
        return wt;
      };
      WrappedWT.prototype = NativeWT.prototype;
      WrappedWT.__pbWrapped = true;
      scope.WebTransport = WrappedWT;
    }`
    : '    function emit() {}';

  const readable = raw`(function () {
  "use strict";
  const ROBLOX = "https://www.roblox.com";

  function validId(v) {
    return /^[1-9]\d*$/.test(v || "") && Number.isSafeInteger(Number(v));
  }

  function placeIdFromPath(path) {
    const m = /^\/games\/([1-9]\d*)(?:\/|$)/.exec(path);
    return m && validId(m[1]) ? m[1] : null;
  }

  // Roblox renders at devicePixelRatio * renderScale, but caps phones (Mobi UA) at 1.31
  // when no renderScale is given. This keeps "0.5x" meaning half of the stock resolution
  // on every device, instead of 0.5 x the full 3x iPhone density.
  function pbScale(s) {
    const dpr = window.devicePixelRatio || 1;
    const uad = navigator.userAgentData;
    const mobile = uad && typeof uad.mobile === "boolean" ? uad.mobile : /Mobi|Android/i.test(navigator.userAgent);
    const base = mobile ? Math.min(dpr, 1.31) : dpr;
    return Math.round(Math.max(0.1, s * base / dpr) * 1000) / 1000;
  }

  function applyPerf(u) {
    let changed = false;
    function put(k, v) {
      if (u.searchParams.get(k) !== v) { u.searchParams.set(k, v); changed = true; }
    }
    ${perfLines.join('\n    ')}
    return changed;
  }

  function buildTarget(pid, returnTo) {
    const t = new URL("https://play.roblox.com/games/start");
    t.searchParams.set("placeId", pid);
    applyPerf(t);
    if (returnTo) t.searchParams.set("returnUrl", returnTo);
    return t;
  }

  function showToast(msg, actionHref, actionLabel) {
    const existing = document.getElementById("rblx-bm-toast");
    if (existing) existing.remove();
    const box = document.createElement("div");
    box.id = "rblx-bm-toast";
    box.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 12px);left:50%;transform:translateX(-50%);z-index:2147483647;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:8px 8px 8px 14px;border-radius:12px;background:#0f172a;color:#f8fafc;font:500 14px/1.35 -apple-system,system-ui,sans-serif;border:1px solid rgba(148,163,184,0.35);box-shadow:0 10px 28px rgba(0,0,0,0.35);";
    const text = document.createElement("span");
    text.textContent = msg;
    box.appendChild(text);
    const btnCss = "min-height:44px;min-width:44px;padding:0 12px;border:0;border-radius:10px;font:600 13px/1 -apple-system,system-ui,sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;";
    if (actionHref && actionLabel) {
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = actionLabel;
      link.style.cssText = btnCss + "background:#244dc7;color:#fff;";
      link.onclick = () => location.assign(actionHref);
      box.appendChild(link);
    }
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.textContent = "\u00d7";
    dismiss.setAttribute("aria-label", "Dismiss");
    dismiss.style.cssText = btnCss + "padding:0;background:transparent;color:#94a3b8;font-size:20px;";
    dismiss.onclick = () => box.remove();
    box.appendChild(dismiss);
    (document.body || document.documentElement).appendChild(box);
    setTimeout(() => { if (box.isConnected) box.remove(); }, 6000);
  }

${gamePage}

  if (location.origin !== "https://play.roblox.com" || location.pathname !== "/games/start") {
    showToast("PlayBridge works on Roblox game pages. Open a game on roblox.com first.", ROBLOX + "/discover", "Open Roblox");
    return;
  }

  // Keep the URL in sync for builds that read renderer/scale lazily. Never reload here:
  // a reload would throw away every hook installed below.
  const here = new URL(location.href);
  if (applyPerf(here)) {
    try { history.replaceState(null, "", here.href); } catch (e) {}
  }

  const params = here.searchParams;
  const placeId = params.get("placeId");
  if (!validId(placeId)) {
    showToast("Missing placeId in Web Play URL.");
    return;
  }

  const fallbackUrl = ROBLOX + "/games/" + placeId;
  let returnUrl = fallbackUrl;
  try {
    const supplied = new URL(params.get("returnUrl") || "");
    if (supplied.origin === ROBLOX && supplied.pathname.startsWith("/games/" + placeId + "/") && !supplied.username && !supplied.password) {
      returnUrl = supplied.origin + supplied.pathname;
    }
  } catch (e) {}

  let lateTap = false;
  try {
    lateTap = Boolean(window.Module) || performance.getEntriesByType("resource").some((r) => /stub\.js|gamejoin\.roblox\.com|clientsettingscdn\.roblox\.com/.test(r.name || ""));
  } catch (e) {}

${hudCode}

  if (window.__rblxWebPlayHooked) {
    renderHud(lateTap, returnUrl);
    return;
  }
  window.__rblxWebPlayHooked = true;

${flagFetchPatch}

${wasmMemoryPatch}

${antialiasPatch}

${mainDiag}

  function installJoinPatch(scope) {
${workerDiag}

    const Xhr = scope.XMLHttpRequest;
    if (!Xhr || !Xhr.prototype) return;
    const JOIN_ORIGIN = "https://gamejoin.roblox.com";
    const JOIN_PATHS = ["/v1/join-game", "/v1/join-game-instance", "/v1/join-reserved-game", "/v1/join-private-game"];
    const DOMAIN = "qdmux.roblox.com";
    const USER_AGENT = ${JSON.stringify(sanitizeUserAgent(config.userAgent))};
    const states = new WeakMap();
    const proto = Xhr.prototype;
    const originalOpen = proto.open;
    const originalSetHeader = proto.setRequestHeader;
    const originalSend = proto.send;
    const responseDesc = Object.getOwnPropertyDescriptor(proto, "response");
    if (!responseDesc || !responseDesc.configurable || !responseDesc.get) return;

    function ipv4Parts(value) {
      if (typeof value !== "string") throw new Error("Missing IPv4");
      const bits = value.split(".");
      if (bits.length !== 4 || !bits.every((b) => /^\d{1,3}$/.test(b))) throw new Error("Invalid IPv4");
      const parts = bits.map(Number);
      if (parts.some((p) => p > 255)) throw new Error("Invalid IPv4");
      return parts;
    }

    function ipv4Hex(parts) {
      return parts.map((p) => p.toString(16).padStart(2, "0")).join("");
    }

    function tokenHex(value) {
      if (typeof value !== "string") throw new Error("Missing token");
      if (/^[0-9a-f]{32}$/i.test(value)) return value.toLowerCase();
      const binary = atob(value);
      if (binary.length !== 16) throw new Error("Invalid token length");
      return Array.from(binary, (c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
    }

    function patchResponse(rawBody, path) {
      let resp;
      try { resp = JSON.parse(rawBody); } catch (e) { emit("XHR " + path + " non-JSON"); return null; }
      if (!resp || resp.status !== 2) { emit("XHR " + path + " status=" + (resp ? resp.status : "none")); return null; }
      const scriptIsStr = typeof resp.joinScript === "string";
      let js;
      try { js = scriptIsStr ? JSON.parse(resp.joinScript) : resp.joinScript; } catch (e) { emit("XHR " + path + " bad joinScript"); return null; }
      if (!js || typeof js !== "object") { emit("XHR " + path + " missing joinScript"); return null; }
      if (js.gameFqdn) { emit("XHR " + path + " already has gameFqdn"); return null; }
      try {
        const nativeVip = ipv4Parts(js.UdmuxEndpoints && js.UdmuxEndpoints[0] && js.UdmuxEndpoints[0].Address);
        if ((nativeVip[3] & 1) !== 1 || nativeVip[3] === 255) { emit("XHR " + path + " vip=" + nativeVip.join(".") + " unsupported"); return null; }
        const browserVip = [nativeVip[0], nativeVip[1], nativeVip[2], nativeVip[3] + 1];
        const machine = ipv4Parts(js.MachineAddress);
        const rp = js.NetStackPort;
        const port = typeof rp === "number" || (typeof rp === "string" && /^\d{1,5}$/.test(rp)) ? Number(rp) : NaN;
        if (!Number.isInteger(port) || port < 1 || port > 65535) { emit("XHR " + path + " bad port"); return null; }
        js.gameFqdn = tokenHex(js.NetStackTokenValue) + "-" + ipv4Hex(machine) + "-" + port.toString(16).padStart(4, "0") + "." + ipv4Hex(browserVip) + "." + DOMAIN;
        resp.joinScript = scriptIsStr ? JSON.stringify(js) : js;
        emit("XHR " + path + " patched " + nativeVip.join(".") + " -> " + browserVip.join(".") + ":" + port);
        return JSON.stringify(resp);
      } catch (err) {
        emit("XHR " + path + " patch err: " + (err && err.message ? err.message : "unknown"));
        return null;
      }
    }

    proto.open = function (method, url) {
      let join = false;
      let path = "";
      try {
        const parsed = new URL(String(url), scope.location.href);
        path = parsed.pathname;
        join = String(method).toUpperCase() === "POST" && parsed.origin === JOIN_ORIGIN && JOIN_PATHS.indexOf(path) !== -1;
      } catch (e) {}
      states.set(this, { join: join, path: path, headerSet: false, original: null, patched: null });
      return originalOpen.apply(this, arguments);
    };

    proto.setRequestHeader = function (name, value) {
      const state = states.get(this);
      if (state && state.join && String(name).toLowerCase() === "rbx-user-agent") {
        if (state.headerSet) return;
        state.headerSet = true;
        value = USER_AGENT;
      }
      return originalSetHeader.call(this, name, value);
    };

    proto.send = function (body) {
      const state = states.get(this);
      if (state && state.join && !state.headerSet) {
        originalSetHeader.call(this, "rbx-user-agent", USER_AGENT);
        state.headerSet = true;
      }
      return originalSend.call(this, body);
    };

    Object.defineProperty(proto, "response", {
      configurable: true,
      enumerable: responseDesc.enumerable,
      get: function () {
        const original = responseDesc.get.call(this);
        const state = states.get(this);
        if (!state || !state.join || this.readyState !== 4 || this.status !== 200) return original;
        if (state.original === original) return state.patched;
        if (original instanceof ArrayBuffer) {
          state.original = original;
          const body = patchResponse(new TextDecoder().decode(original), state.path);
          state.patched = body === null ? original : new TextEncoder().encode(body).buffer;
          return state.patched;
        }
        if (typeof original === "string") {
          state.original = original;
          const body = patchResponse(original, state.path);
          state.patched = body === null ? original : body;
          return state.patched;
        }
        return original;
      }
    });
  }

  installJoinPatch(window);

  const NativeWorker = window.Worker;
  if (typeof NativeWorker === "function") {
    const workerUrls = new Set();
    // The engine starts its pthread workers through a same-origin stub.js?src=<WebClient.js>.
    // Wrap those workers so the join patch also runs inside them (teleports use them).
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        let engineUrl = null;
        try {
          const stub = new URL(String(url), location.href);
          const source = new URL(stub.searchParams.get("src") || "");
          if (stub.origin === location.origin && /\/stub\.js$/.test(stub.pathname) && options && options.name === "em-pthread" && /(^|\.)rbxcdn\.com$/.test(source.hostname) && /\/WebClient\.js$/.test(source.pathname)) {
            engineUrl = source.href;
          }
        } catch (e) {}
        if (!engineUrl) {
          super(url, options);
          return;
        }
        const bootstrap = "(" + installJoinPatch.toString() + ")(self);\nimportScripts(" + JSON.stringify(engineUrl) + ");";
        const blobUrl = URL.createObjectURL(new Blob([bootstrap], { type: "text/javascript" }));
        try {
          super(blobUrl, options);
          workerUrls.add(blobUrl);
          pushLog("Wrapped em-pthread worker #" + workerUrls.size);
        } catch (err) {
          URL.revokeObjectURL(blobUrl);
          pushLog("Worker err: " + (err && err.message ? err.message : String(err)));
          throw err;
        }
      }
    };
    window.addEventListener("pagehide", function () {
      workerUrls.forEach((u) => URL.revokeObjectURL(u));
      workerUrls.clear();
    }, { once: true });
  }

  function wrapExitCallback(cb) {
    if (typeof cb !== "function") return cb;
    return function (result) {
      if (result && (result.reason === "leave" || result.reason === "native_exit")) {
        location.replace(returnUrl);
        return;
      }
      return cb(result);
    };
  }

  try {
    let resolveGameExit = wrapExitCallback(window.__resolveGameExit);
    Object.defineProperty(window, "__resolveGameExit", {
      configurable: true,
      get: function () { return resolveGameExit; },
      set: function (callback) { resolveGameExit = wrapExitCallback(callback); }
    });
  } catch (e) {
    pushLog("Exit hook unavailable: " + (e && e.message ? e.message : e), true);
  }

  document.addEventListener("click", function (event) {
    if (event.target instanceof Element && event.target.closest("#loading-cancel, #loading-error-leave")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.replace(returnUrl);
    }
  }, true);

  renderHud(lateTap, returnUrl);
})();`;

  return { readable, minifiedBody: minify(readable) };
}

/**
 * Collapses the readable source into one line for a javascript: URL.
 * `%` and `#` only ever occur inside string literals here, where `\x25` / `\x23`
 * are equivalent; this keeps the URL free of characters browsers may decode or
 * treat as a fragment.
 */
function minify(source: string): string {
  return source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'))
    .join(' ')
    .replace(/%/g, '\\x25')
    .replace(/#/g, '\\x23');
}

export function compileBookmarklet(config: BookmarkletConfig): CompiledBookmarklet {
  const { readable, minifiedBody } = buildReadableParts(config);
  const uri = `javascript:${minifiedBody}`;

  let syntaxValid = true;
  let syntaxError: string | undefined;
  try {
    new Function(minifiedBody);
  } catch (err) {
    syntaxValid = false;
    syntaxError = err instanceof Error ? err.message : 'Invalid syntax';
  }

  const warnings: string[] = [];
  if (uri.length > LONG_BOOKMARKLET_CHARS) {
    warnings.push(
      'This bookmarklet is very long. Remove some custom FastFlags if pasting into Safari fails.'
    );
  }

  return {
    uri,
    readableSource: readable,
    byteLength: new TextEncoder().encode(uri).length,
    charLength: uri.length,
    syntaxValid,
    syntaxError,
    warnings,
  };
}

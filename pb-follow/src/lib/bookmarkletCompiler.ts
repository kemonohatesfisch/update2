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
    name: 'FFlagWasmPrefetchAllAssets',
    value: 'False',
    label: 'Skip Asset Prefetch',
    description: 'Loads WebClient assets on demand instead of upfront prefetching.',
  },
  {
    name: 'FIntWasmMemoryPages',
    value: '16384',
    label: '1.0 GB WASM Heap Cap',
    description: 'Experimental only. Do not enable unless the WebClient build documents this flag.',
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
    label: 'Ultra Low Graphics Pack (13 Flags)',
    description:
      'Experimental pack: forces Quality Level 1, 1× MSAA, gray skybox, zero grass/CSG LOD, paused voxelizer, and DPI scale off. Note: ForceMSAA/PauseVoxelizer can crash some iPads.',
    flags: {
      DFIntDebugFRMQualityLevelOverride: '1',
      DFFlagTextureQualityOverrideEnabled: 'True',
      DFIntTextureQualityOverride: '1',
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
  renderer: 'auto',
  renderScale: 0.5,
  framePacing: '60',
  lowestGraphics: false,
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
    summary: 'WebGL2 + 0.5× + Auto pacing (no FastFlag/canvas hooks)',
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

export function resolveEffectiveFastFlags(config: BookmarkletConfig): Record<string, string> {
  const map: Record<string, string> = {};
  if (config.lowestGraphics) {
    map.DFIntDebugFRMQualityLevelOverride = '1';
    map.FFlagFRMDisableCloudsAtLowQL = 'True';
    map.FFlagRenderNoLowFrmBloom = 'True';
  }
  if (config.disableAntialias) {
    map.FStringRenderWebGpuMsaaDenyList = '.*';
  }
  const cleanMemMb = sanitizeWasmMemoryMb(config.wasmMemoryMb);
  if (cleanMemMb !== 2048) {
    map.FIntWasmMemoryPages = String(wasmMemoryMbToPages(cleanMemMb));
  }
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
        .filter((item) => isValidFastFlagName(item.name))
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
}

function sanitizeUserAgent(value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed.replace(/[\r\n%]/g, '') : 'Roblox/Darwin';
}

function sanitizeRenderScale(value: number): number {
  if (!Number.isFinite(value) || value < 0.25 || value > 1.5) return 0.5;
  return Math.round(value * 100) / 100;
}

function escapeLiteralPercent(jsLiteral: string): string {
  return jsLiteral.replace(/%/g, '\\x25');
}

function buildPerfParamLines(config: BookmarkletConfig, varName: string, indent: string): string {
  const lines: string[] = [];
  if (config.renderer !== 'auto') {
    lines.push(`${indent}${varName}.searchParams.set("renderer", ${JSON.stringify(config.renderer)});`);
  }
  const scale = sanitizeRenderScale(config.renderScale);
  if (scale !== 1) {
    lines.push(`${indent}${varName}.searchParams.set("renderScale", ${JSON.stringify(String(scale))});`);
  }
  lines.push(`${indent}${varName}.searchParams.set("framePacing", ${JSON.stringify(config.framePacing)});`);
  return lines.join('\n');
}

function buildReadableParts(config: BookmarkletConfig): {
  readable: string;
  minifiedBody: string;
} {
  const uaLiteral = escapeLiteralPercent(JSON.stringify(sanitizeUserAgent(config.userAgent)));
  const isInstant = config.gamePageMode === 'instant';
  const showHud = config.showTouchHud;
  const keepReturn = config.includeReturnUrl;
  const disableAntialias = config.disableAntialias;
  const renderer = config.renderer;
  const renderScale = sanitizeRenderScale(config.renderScale);
  const framePacing = config.framePacing;

  const effectiveFlags = resolveEffectiveFastFlags(config);
  const flagCount = Object.keys(effectiveFlags).length;
  const flagMapLiteral = escapeLiteralPercent(JSON.stringify(effectiveFlags));
  const parsedMemPages = Number.parseInt(effectiveFlags.FIntWasmMemoryPages || '', 10);
  const hasCustomMemCap =
    Number.isInteger(parsedMemPages) &&
    parsedMemPages >= 4096 &&
    parsedMemPages <= 65535 &&
    parsedMemPages !== 32767;

  const targetPerfLines = buildPerfParamLines(config, 'target', '        ');
  const clickPerfLines = buildPerfParamLines(config, 't', '        ');
  const replacePerfLines = buildPerfParamLines(config, 'nextUrl', '        ');

  const syncPerfChecks: string[] = [];
  if (renderer !== 'auto') {
    syncPerfChecks.push(
      `if (syncUrl.searchParams.get("renderer") !== ${JSON.stringify(renderer)}) { syncUrl.searchParams.set("renderer", ${JSON.stringify(renderer)}); syncChanged = true; }`
    );
  }
  if (renderScale !== 1) {
    syncPerfChecks.push(
      `if (syncUrl.searchParams.get("renderScale") !== ${JSON.stringify(String(renderScale))}) { syncUrl.searchParams.set("renderScale", ${JSON.stringify(String(renderScale))}); syncChanged = true; }`
    );
  }
  syncPerfChecks.push(
    `if (syncUrl.searchParams.get("framePacing") !== ${JSON.stringify(framePacing)}) { syncUrl.searchParams.set("framePacing", ${JSON.stringify(framePacing)}); syncChanged = true; }`
  );

  const gamePageFnReadable = isInstant
    ? `  if (location.origin === "https://www.roblox.com") {
    let pid = null;
    const match = /^\\/games\\/([1-9]\\d*)(?:\\/|$)/.exec(location.pathname);
    if (match && Number.isSafeInteger(Number(match[1]))) {
      pid = match[1];
    } else if (location.pathname === "/games/start") {
      const qid = new URLSearchParams(location.search).get("placeId");
      if (/^[1-9]\\d*$/.test(qid || "") && Number.isSafeInteger(Number(qid))) {
        pid = qid;
      }
    }
    if (!pid) {
      showToast("Open a Roblox game page first, then tap this bookmark again.", "https://www.roblox.com/discover", "Browse Games");
      return;
    }
    (async function () {
      try {
        showToast("Preparing Web Play launch...");
        const uid = await getSignedInUserId();
        if (!uid) {
          showToast("Sign in to roblox.com in Safari first, then tap Play Roblox again.", "https://www.roblox.com/login", "Sign In");
          return;
        }
        const joinId = await makeWasmJoinId(uid);
        const target = new URL("https://play.roblox.com/games/start");
        target.searchParams.set("placeId", pid);
        target.searchParams.set("wasmJoinId", joinId);
${targetPerfLines}${
          keepReturn
            ? '\n        if (match) target.searchParams.set("returnUrl", location.origin + location.pathname);'
            : ''
        }
        location.assign(target.href);
      } catch (err) {
        showToast("Unable to launch Web Play: " + (err && err.message ? err.message : "unknown error"));
      }
    })();
    return;
  }`
    : `  if (location.origin === "https://www.roblox.com") {
    if (!/^\\/games\\/([1-9]\\d*)(?:\\/|$)/.test(location.pathname)) {
      showToast("Open a Roblox game page first, then tap this bookmark again.", "https://www.roblox.com/discover", "Browse Games");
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
      st.textContent = "#game-details-play-button-container:has(> .rblx-web-play-button){position:relative;}#game-details-play-button-container:has(> .rblx-web-play-button)>[data-testid=\\"play-button\\"]{width:calc(100\\x25 - 68px)!important;}.rblx-web-play-button{position:absolute;top:0;right:0;display:grid;place-items:center;width:60px;height:60px;padding:0;border:1px solid #a9beff;border-radius:8px;background:#244dc7;color:#fff;cursor:pointer;}";
      (document.head || document.documentElement).appendChild(st);
    }
    const getPlaceId = () => {
      const m = /^\\/games\\/([1-9]\\d*)(?:\\/|$)/.exec(location.pathname);
      return m && Number.isSafeInteger(Number(m[1])) ? m[1] : null;
    };
    const makeGlobe = () => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
      svg.setAttribute("width", "26");
      svg.setAttribute("height", "26");
      svg.setAttribute("fill", "none");
      svg.setAttribute("stroke", "currentColor");
      svg.setAttribute("stroke-width", "1.9");
      svg.setAttribute("stroke-linecap", "round");
      svg.setAttribute("stroke-linejoin", "round");
      for (const [tag, attrs] of [
        ["circle", { cx: "12", cy: "12", r: "9" }],
        ["path", { d: "M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9M12 3c-2.4 2.5-3.6 5.5-3.6 9s1.2 6.5 3.6 9" }]
      ]) {
        const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
        for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
        svg.appendChild(el);
      }
      return svg;
    };
    const updateBtn = () => {
      const pid = getPlaceId();
      const box = document.getElementById(CONTAINER_ID);
      const play = box && box.querySelector('[data-testid="play-button"]');
      if (!pid || !play) {
        document.querySelectorAll("." + BTN_CLASS).forEach((b) => b.remove());
        return;
      }
      const existing = box.querySelector("." + BTN_CLASS);
      if (existing && existing.dataset.placeId === pid) return;
      if (existing) existing.remove();
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = BTN_CLASS;
      btn.dataset.placeId = pid;
      btn.setAttribute("aria-label", "Play in browser");
      btn.appendChild(makeGlobe());
      btn.addEventListener("click", async () => {
        const uid = await getSignedInUserId();
        if (!uid) {
          showToast("Sign in to roblox.com in Safari first.", "https://www.roblox.com/login", "Sign In");
          return;
        }
        const joinId = await makeWasmJoinId(uid);
        const t = new URL("https://play.roblox.com/games/start");
        t.searchParams.set("placeId", pid);
        t.searchParams.set("wasmJoinId", joinId);
${clickPerfLines}${
          keepReturn
            ? '\n        t.searchParams.set("returnUrl", location.origin + location.pathname);'
            : ''
        }
        location.assign(t.href);
      });
      box.appendChild(btn);
    };
    let queued = false;
    const sched = () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; updateBtn(); });
    };
    new MutationObserver(sched).observe(document, { childList: true, subtree: true });
    window.addEventListener("popstate", sched);
    updateBtn();
    showToast("Globe Play button added beside Play.");
    return;
  }`;

  const hudFnReadable = showHud
    ? `  const DIAG_KEY = "playbridge:join-diagnostics:v2";
  const diagLogs = [];
  let diagPre = null;
  let diagPanel = null;
  function persistLogs() { try { localStorage.setItem(DIAG_KEY, JSON.stringify(diagLogs.slice(-80))); } catch (e) {} }
  try {
    const previous = JSON.parse(localStorage.getItem(DIAG_KEY) || "[]");
    if (Array.isArray(previous)) previous.slice(-60).forEach((line) => { if (typeof line === "string") diagLogs.push("PREV " + line.slice(0, 220)); });
  } catch (e) {}
  function pushLog(msg, autoShow) {
    const t = new Date().toISOString().slice(11, 19);
    diagLogs.push(t + " " + String(msg).slice(0, 220));
    if (diagLogs.length > 80) diagLogs.shift();
    persistLogs();
    if (diagPre) diagPre.textContent = diagLogs.join("\\n");
    if (autoShow && diagPanel) diagPanel.style.display = "flex";
  }
  function renderHud(lateTap, returnUrl) {
    const old = document.getElementById("rblx-ipad-hud");
    if (old) old.remove();
    const hasWt = typeof WebTransport === "function";
    const hasSab = typeof SharedArrayBuffer === "function";
    const wrap = document.createElement("div");
    wrap.id = "rblx-ipad-hud";
    wrap.style.cssText = "position:fixed;top:12px;right:12px;z-index:2147483647;display:flex;flex-direction:column;align-items:flex-end;gap:6px;max-width:92vw;font:600 13px/1.2 -apple-system,system-ui,sans-serif;";
    const hud = document.createElement("div");
    hud.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(15,23,42,0.94);color:#f8fafc;border:1px solid rgba(148,163,184,0.35);";
    const status = document.createElement("span");
    if (!hasWt) {
      status.textContent = "WebTransport Missing";
      status.style.color = "#f87171";
    } else if (!hasSab || !window.crossOriginIsolated) {
      status.textContent = "SharedMem Blocked";
      status.style.color = "#f87171";
    } else if (lateTap) {
      status.textContent = "Hooked Late";
      status.style.color = "#fbbf24";
    } else {
      status.textContent = "Fast Mode";
      status.style.color = "#4ade80";
    }
    hud.appendChild(status);
    if (lateTap) {
      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.textContent = "Reload";
      reloadBtn.style.cssText = "min-height:34px;padding:0 10px;border:0;border-radius:8px;background:#244dc7;color:#fff;font:600 12px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
      reloadBtn.onclick = () => location.reload();
      hud.appendChild(reloadBtn);
    }
    const infoBtn = document.createElement("button");
    infoBtn.type = "button";
    infoBtn.textContent = "Info";
    infoBtn.style.cssText = "min-height:34px;padding:0 10px;border:1px solid rgba(148,163,184,0.35);border-radius:8px;background:rgba(30,41,59,0.85);color:#e2e8f0;font:600 12px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    hud.appendChild(infoBtn);
    const leaveBtn = document.createElement("button");
    leaveBtn.type = "button";
    leaveBtn.textContent = "Leave";
    leaveBtn.style.cssText = "min-height:34px;padding:0 10px;border:1px solid rgba(248,250,252,0.25);border-radius:8px;background:transparent;color:#f8fafc;font:600 12px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    leaveBtn.onclick = () => location.replace(returnUrl);
    hud.appendChild(leaveBtn);
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "\\u00d7";
    closeBtn.setAttribute("aria-label", "Hide overlay");
    closeBtn.style.cssText = "min-width:34px;min-height:34px;padding:0;border:0;border-radius:8px;background:transparent;color:#94a3b8;font:600 18px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    closeBtn.onclick = () => wrap.remove();
    hud.appendChild(closeBtn);
    const panel = document.createElement("div");
    panel.style.cssText = "display:none;flex-direction:column;gap:6px;width:330px;max-width:90vw;padding:10px;border-radius:10px;background:rgba(15,23,42,0.96);color:#cbd5e1;border:1px solid rgba(148,163,184,0.35);";
    diagPanel = panel;
    const logPre = document.createElement("pre");
    logPre.style.cssText = "margin:0;max-height:190px;overflow:auto;font:400 11px/1.4 ui-monospace,SFMono-Regular,monospace;white-space:pre-wrap;word-break:break-word;";
    diagPre = logPre;
    const actionRow = document.createElement("div");
    actionRow.style.cssText = "display:flex;justify-content:flex-end;gap:6px;";
    const copyLogsBtn = document.createElement("button");
    copyLogsBtn.type = "button";
    copyLogsBtn.textContent = "Copy Logs";
    copyLogsBtn.style.cssText = "min-height:32px;padding:0 10px;border:1px solid rgba(148,163,184,0.35);border-radius:6px;background:rgba(30,41,59,0.9);color:#e2e8f0;font:600 11px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    copyLogsBtn.onclick = () => {
      const txt = diagLogs.join("\\n");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(() => { copyLogsBtn.textContent = "Copied"; setTimeout(() => { copyLogsBtn.textContent = "Copy Logs"; }, 1500); }).catch(() => { logPre.textContent = txt; });
      } else { logPre.textContent = txt; }
    };
    const clearLogsBtn = document.createElement("button");
    clearLogsBtn.type = "button";
    clearLogsBtn.textContent = "Clear";
    clearLogsBtn.style.cssText = "min-height:32px;padding:0 10px;border:1px solid rgba(148,163,184,0.35);border-radius:6px;background:transparent;color:#cbd5e1;font:600 11px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    clearLogsBtn.onclick = () => { diagLogs.length = 0; persistLogs(); logPre.textContent = "Diagnostics cleared."; };
    actionRow.appendChild(copyLogsBtn);
    actionRow.appendChild(clearLogsBtn);
    if (!hasWt) pushLog("WebTransport unavailable. Check Safari Feature Flags.", true);
    logPre.textContent = diagLogs.join("\\n");
    infoBtn.onclick = () => {
      const open = panel.style.display === "flex";
      panel.style.display = open ? "none" : "flex";
      if (!open) logPre.textContent = diagLogs.join("\\n");
    };
    if (!hasWt || !hasSab) panel.style.display = "flex";
    panel.appendChild(logPre);
    panel.appendChild(actionRow);
    wrap.appendChild(hud);
    wrap.appendChild(panel);
    (document.body || document.documentElement).appendChild(wrap);
  }`
    : `  function pushLog() {}
  function renderHud() {}`;

  const cleanMemMb = sanitizeWasmMemoryMb(config.wasmMemoryMb);
  const mainDiagReadable = showHud
    ? `  pushLog("PlayBridge v2 hook installed; late=" + lateTap);
  pushLog("Capabilities: WebTransport=" + (typeof WebTransport === "function") + ", SAB=" + (typeof SharedArrayBuffer === "function") + ", isolated=" + Boolean(window.crossOriginIsolated) + ", WebGL2=" + (function(){try{return !!document.createElement("canvas").getContext("webgl2")}catch(e){return false}})());
  pushLog("Config: renderer=" + (params.get("renderer") || "Roblox default") + ", scale=" + (params.get("renderScale") || "Roblox default") + ", pacing=" + (params.get("framePacing") || "Roblox default") + ", flags=" + ${flagCount});
  try { if (navigator.deviceMemory) pushLog("Device memory hint=" + navigator.deviceMemory + " GB"); } catch (e) {}
  try { if (performance.memory) pushLog("JS heap used=" + Math.round(performance.memory.usedJSHeapSize / 1048576) + " MB"); } catch (e) {}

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
    console.error = function () {
      try {
        const msg = Array.from(arguments).map((a) => typeof a === "string" ? a : (a && a.message ? a.message : String(a))).join(" ");
        if (/WASM|WebTransport|WebGPU|WebGL|memory|join|error/i.test(msg)) pushLog("ERR: " + msg);
      } catch (e) {}
      return origErr.apply(this, arguments);
    };
    window.addEventListener("error", (ev) => pushLog("WinErr: " + (ev.message || "unknown")));
    window.addEventListener("unhandledrejection", (ev) => pushLog("Rej: " + (ev.reason && ev.reason.message ? ev.reason.message : String(ev.reason))));
    window.addEventListener("securitypolicyviolation", (ev) => pushLog("CSP: " + ev.violatedDirective + " blocked " + String(ev.blockedURI || "").slice(0, 100), true));
    window.addEventListener("pagehide", (ev) => pushLog("Pagehide: persisted=" + Boolean(ev && ev.persisted)));
    document.addEventListener("visibilitychange", () => pushLog("Visibility=" + document.visibilityState));
    window.addEventListener("error", (ev) => { if (ev.target && ev.target !== window) pushLog("Resource error: " + String(ev.target.src || ev.target.href || ev.target.tagName || "unknown").slice(0, 140), true); }, true);
  } catch (e) {}`
    : '';

  const flagFetchPatchReadable =
    flagCount > 0
      ? `  const fflagOverrides = ${flagMapLiteral};
  try {
    if (typeof window.fetch === "function" && !window.fetch.__pbWrapped) {
      const origFetch = window.fetch;
      const fastFetch = function (input) {
        let isSettings = false;
        try {
          const urlStr = typeof input === "string" ? input : (typeof URL === "function" && input instanceof URL ? input.href : (input && input.url ? input.url : ""));
          if (urlStr) {
            const u = new URL(urlStr, location.href);
            isSettings = u.origin === "https://clientsettingscdn.roblox.com" && u.pathname.indexOf("/v2/settings/application/") === 0;
          }
        } catch (e) {}
        const p = origFetch.apply(window, arguments);
        if (!isSettings) return p;
        return p.then(async function (res) {
          if (!res || !res.ok) return res;
          try {
            const data = await res.clone().json();
            if (data && data.applicationSettings && typeof data.applicationSettings === "object") {
              Object.assign(data.applicationSettings, fflagOverrides);
              pushLog("Applied " + Object.keys(fflagOverrides).length + " FastFlag(s) to WebClientApp (memPages=" + (data.applicationSettings.FIntWasmMemoryPages || "default") + ")");
              return new Response(JSON.stringify(data), { status: res.status, statusText: res.statusText, headers: { "content-type": "application/json; charset=utf-8" } });
            }
          } catch (e) {}
          return res;
        }).catch(function (err) {
          pushLog("FastFlag fetch failed: " + (err && err.message ? err.message : String(err)), true);
          throw err;
        });
      };
      fastFetch.__pbWrapped = true;
      window.fetch = fastFetch;
    }
  } catch (e) {}`
      : '';

  const antialiasPatchReadable = disableAntialias
    ? `  try {
    if (typeof HTMLCanvasElement === "function" && HTMLCanvasElement.prototype.getContext && !HTMLCanvasElement.prototype.getContext.__pbWrapped) {
      const origGetCtx = HTMLCanvasElement.prototype.getContext;
      const fastGetCtx = function (type, attrs) {
        if (type === "webgl2" || type === "webgl") {
          attrs = Object.assign({}, attrs || {}, { antialias: false, powerPreference: "high-performance" });
        }
        return origGetCtx.call(this, type, attrs);
      };
      fastGetCtx.__pbWrapped = true;
      HTMLCanvasElement.prototype.getContext = fastGetCtx;
    }
  } catch (e) {}`
    : '';

  const workerDiagCode = showHud
    ? `    let diagBc = null;
    try {
      if (typeof scope.BroadcastChannel === "function") diagBc = new scope.BroadcastChannel("rblx_pb_diag");
    } catch (e) {}
    function emit(msg) {
      try { if (diagBc) diagBc.postMessage(msg); } catch (e) {}
    }
    emit("Worker patch active; SAB=" + (typeof scope.SharedArrayBuffer === "function") + ", isolated=" + Boolean(scope.crossOriginIsolated));

    if (scope.console && typeof scope.console.error === "function" && !scope.console.error.__pbWrapped) {
      const origWorkerErr = scope.console.error;
      const wrappedErr = function () {
        try {
          const msg = Array.from(arguments).map((a) => typeof a === "string" ? a : (a && a.message ? a.message : String(a))).join(" ");
          if (/WASM-RNA|WebTransport|join|connectError/i.test(msg)) emit("W-ERR: " + msg);
        } catch (e) {}
        return origWorkerErr.apply(this, arguments);
      };
      wrappedErr.__pbWrapped = true;
      scope.console.error = wrappedErr;
    }

    const NativeWT = scope.WebTransport;
    if (typeof NativeWT === "function" && !NativeWT.__pbWrapped) {
      const WrappedWT = function (url, opts) {
        let host = String(url);
        try { host = new URL(String(url)).host; } catch (e) {}
        const certs = opts && opts.serverCertificateHashes ? opts.serverCertificateHashes.length : 0;
        emit("WT open: " + host + " (certs=" + certs + ")");
        let wt;
        try {
          wt = opts !== undefined ? new NativeWT(url, opts) : new NativeWT(url);
        } catch (err) {
          emit("WT ctor err: " + (err && err.name ? err.name + ": " + err.message : String(err)));
          throw err;
        }
        try {
          if (wt.ready && typeof wt.ready.then === "function") {
            wt.ready.then(
              () => emit("WT ready: " + host),
              (err) => emit("WT ready fail: " + (err && err.name ? err.name + ": " + err.message : String(err)))
            );
          }
          if (wt.closed && typeof wt.closed.then === "function") {
            wt.closed.then(
              (info) => emit("WT closed: " + (info && info.closeCode !== undefined ? info.closeCode : "ok") + " " + (info && info.reason ? info.reason : "")),
              (err) => emit("WT closed err: " + (err && err.name ? err.name + ": " + err.message : String(err)))
            );
          }
        } catch (e) {}
        return wt;
      };
      WrappedWT.prototype = NativeWT.prototype;
      WrappedWT.__pbWrapped = true;
      scope.WebTransport = WrappedWT;
    }`
    : `    function emit() {}`;

  const readable = `(function () {
  "use strict";

  async function getSignedInUserId() {
    try {
      const meta = document.querySelector('meta[name="user-data"]');
      const metaId = meta && meta.getAttribute("data-userid");
      if (metaId && /^[1-9]\\d*$/.test(metaId)) return Number(metaId);
    } catch (e) {}
    try {
      const res = await fetch("https://users.roblox.com/v1/users/authenticated", { credentials: "include" });
      if (!res.ok) return null;
      const data = await res.json();
      return data && typeof data.id === "number" ? data.id : null;
    } catch (e) {
      return null;
    }
  }

  async function makeWasmJoinId(userId) {
    const data = new TextEncoder().encode("wasm-hash-v1:" + userId);
    const digest = await crypto.subtle.digest("SHA-256", data);
    const hex = Array.from(new Uint8Array(digest), function (b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
    return "3f" + hex.slice(0, 16);
  }

  function showToast(msg, actionHref, actionLabel) {
    const existing = document.getElementById("rblx-bm-toast");
    if (existing) existing.remove();
    const box = document.createElement("div");
    box.id = "rblx-bm-toast";
    box.style.cssText = "position:fixed;top:14px;left:50\\x25;transform:translateX(-50\\x25);z-index:2147483647;display:flex;align-items:center;gap:10px;max-width:92vw;padding:10px 14px;border-radius:12px;background:#0f172a;color:#f8fafc;font:500 14px/1.35 -apple-system,system-ui,sans-serif;border:1px solid rgba(148,163,184,0.35);box-shadow:0 10px 28px rgba(0,0,0,0.35);";
    const text = document.createElement("span");
    text.textContent = msg;
    box.appendChild(text);
    if (actionHref && actionLabel) {
      const link = document.createElement("button");
      link.type = "button";
      link.textContent = actionLabel;
      link.style.cssText = "min-height:36px;padding:0 12px;border:0;border-radius:8px;background:#244dc7;color:#fff;font:600 13px/1 -apple-system,system-ui,sans-serif;white-space:nowrap;cursor:pointer;";
      link.onclick = () => location.assign(actionHref);
      box.appendChild(link);
    }
    const dismiss = document.createElement("button");
    dismiss.type = "button";
    dismiss.textContent = "\\u00d7";
    dismiss.style.cssText = "min-width:34px;min-height:34px;border:0;background:transparent;color:#94a3b8;font:600 18px/1 -apple-system,system-ui,sans-serif;cursor:pointer;";
    dismiss.onclick = () => box.remove();
    box.appendChild(dismiss);
    (document.body || document.documentElement).appendChild(box);
    setTimeout(() => { if (box.isConnected) box.remove(); }, 5500);
  }

${gamePageFnReadable}

  if (location.origin !== "https://play.roblox.com" || location.pathname !== "/games/start") {
    showToast("PlayBridge works on Roblox game pages. Open a game on roblox.com first.", "https://www.roblox.com/discover", "Open Roblox");
    return;
  }

  const syncUrl = new URL(location.href);
  let syncChanged = false;
  ${syncPerfChecks.join('\n  ')}
  if (syncChanged) {
    try { history.replaceState(null, "", syncUrl.href); } catch (e) {}
  }

  const params = new URLSearchParams(location.search);
  const placeId = params.get("placeId");
  if (!/^[1-9]\\d*$/.test(placeId || "") || !Number.isSafeInteger(Number(placeId))) {
    showToast("Missing placeId in Web Play URL.");
    return;
  }

  let hasJoinId = Boolean(params.get("wasmJoinId"));
  try {
    if (!hasJoinId && window.sessionStorage && window.sessionStorage.getItem("wasmJoinId:" + placeId)) {
      hasJoinId = true;
    }
  } catch (e) {}

  if (!hasJoinId) {
    (async function () {
      const uid = await getSignedInUserId();
      if (uid) {
        const joinId = await makeWasmJoinId(uid);
        try { window.sessionStorage.setItem("wasmJoinId:" + placeId, joinId); } catch (e) {}
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.set("wasmJoinId", joinId);
${replacePerfLines}
        location.replace(nextUrl.href);
      }
    })();
  }

  const fallbackUrl = "https://www.roblox.com/games/" + placeId;
  let returnUrl = fallbackUrl;
  try {
    const supplied = new URL(params.get("returnUrl") || "");
    if (supplied.origin === "https://www.roblox.com" && supplied.pathname.startsWith("/games/" + placeId + "/") && !supplied.username && !supplied.password) {
      returnUrl = supplied.origin + supplied.pathname;
    }
  } catch (e) {}

  let lateTap = false;
  try {
    if (typeof performance !== "undefined" && performance.getEntriesByType) {
      lateTap = performance.getEntriesByType("resource").some((r) => r.name && (r.name.indexOf("stub.js") !== -1 || r.name.indexOf("gamejoin.roblox.com") !== -1 || r.name.indexOf("clientsettingscdn.roblox.com") !== -1));
    }
  } catch (e) {}

${hudFnReadable}

  if (window.__rblxWebPlayHooked) {
    renderHud(lateTap, returnUrl);
    return;
  }
  window.__rblxWebPlayHooked = true;

${flagFetchPatchReadable}

${antialiasPatchReadable}

${mainDiagReadable}

  function installJoinPatch(scope) {
${workerDiagCode}


    const Xhr = scope.XMLHttpRequest;
    if (!Xhr || !Xhr.prototype) return;
    const JOIN_ORIGIN = "https://gamejoin.roblox.com";
    const JOIN_PATHS = new Set(["/v1/join-game", "/v1/join-game-instance", "/v1/join-reserved-game", "/v1/join-private-game"]);
    const DOMAIN = "qdmux.roblox.com";
    const USER_AGENT = ${uaLiteral};
    const states = new WeakMap();
    const proto = Xhr.prototype;
    const originalOpen = proto.open;
    const originalSetHeader = proto.setRequestHeader;
    const originalSend = proto.send;
    const responseDesc = Object.getOwnPropertyDescriptor(proto, "response");
    if (!responseDesc || !responseDesc.configurable || !responseDesc.get) { emit("XHR hook unavailable: response getter is not configurable"); return; }

    function ipv4Parts(value) {
      if (typeof value !== "string") throw new Error("Missing IPv4");
      const parts = value.split(".").map(Number);
      if (parts.length !== 4 || parts.some((p) => !Number.isInteger(p) || p < 0 || p > 255)) throw new Error("Invalid IPv4");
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

    function patchResponse(raw, path) {
      let resp;
      try { resp = JSON.parse(raw); } catch (e) { emit("XHR " + path + " non-JSON"); return null; }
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
        const port = Number(js.NetStackPort);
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
        join = String(method).toUpperCase() === "POST" && parsed.origin === JOIN_ORIGIN && JOIN_PATHS.has(path);
      } catch (e) {}
      states.set(this, { join: join, path: path, headerSet: false, original: null, patched: null, logged: false });
      if (join) emit("Join request observed: " + path);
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
        if (!state || !state.join || this.readyState !== 4) return original;
        if (!state.logged) { state.logged = true; emit("Join response: " + state.path + " HTTP " + this.status + " type=" + (this.responseType || "text")); }
        if (this.status !== 200) return original;
        if (original instanceof ArrayBuffer) {
          if (state.original === original) return state.patched;
          state.original = original;
          const body = patchResponse(new TextDecoder().decode(original), state.path);
          state.patched = body === null ? original : new TextEncoder().encode(body).buffer;
          return state.patched;
        }
        if (typeof original === "string") {
          if (state.original === original) return state.patched;
          state.original = original;
          const body = patchResponse(original, state.path);
          state.patched = body === null ? original : body;
          return state.patched;
        }
        /* Safari may expose XHR JSON responses as objects. Preserve the native
           object unless an approved join can be safely rewritten. */
        if (original && typeof original === "object") {
          if (state.original === original) return state.patched;
          state.original = original;
          let body = null;
          try { body = patchResponse(JSON.stringify(original), state.path); } catch (e) {}
          if (body === null) state.patched = original;
          else {
            try { state.patched = JSON.parse(body); } catch (e) { state.patched = original; }
          }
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
    window.Worker = class extends NativeWorker {
      constructor(url, options) {
        let originalStubUrl = null;
        let workerSearch = "";
        try {
          const stub = new URL(String(url), location.href);
          const srcValue = stub.searchParams.get("src");
          const source = srcValue ? new URL(srcValue) : null;
          const isRobloxStub = stub.origin === location.origin && stub.pathname.endsWith("/assets/webclient/stub.js");
          const isSetupCdn = source && source.protocol === "https:" && source.origin === "https://setup.rbxcdn.com" && (source.pathname === "/" || /^\\/webclient\\/[^/]+\\/WebClient\\.js$/.test(source.pathname));
          const isPthread = !options || !options.name || options.name === "em-pthread";
          if (isRobloxStub && isSetupCdn && isPthread) {
            originalStubUrl = stub.href;
            workerSearch = stub.search + stub.hash;
            pushLog("Matched Roblox stub worker; src=" + source.origin + source.pathname);
          }
        } catch (e) {}
        if (!originalStubUrl) {
          super(url, options);
          return;
        }
        const bootstrap = "try { (" + installJoinPatch.toString() + ")(self); } catch (e) { try { const c = new BroadcastChannel('rblx_pb_diag'); c.postMessage('Worker hook exception: ' + (e && e.message ? e.message : String(e))); } catch (_) {} }\\nimportScripts(" + JSON.stringify(originalStubUrl) + ");";
        const blobBaseUrl = URL.createObjectURL(new Blob([bootstrap], { type: "text/javascript" }));
        const blobUrl = blobBaseUrl + workerSearch;
        try {
          super(blobUrl, options);
          workerUrls.add(blobBaseUrl);
          this.addEventListener("error", function (event) { pushLog("Worker error: " + String(event && event.message || "unknown"), true); });
          this.addEventListener("messageerror", function () { pushLog("Worker messageerror", true); });
          pushLog("Wrapped em-pthread worker #" + workerUrls.size + " using original stub bootstrap");
        } catch (err) {
          URL.revokeObjectURL(blobBaseUrl);
          pushLog("Worker err: " + (err && err.message ? err.message : String(err)));
          throw err;
        }
      }
    };
    window.addEventListener("pagehide", function () {
      for (const u of workerUrls) URL.revokeObjectURL(u);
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

  let resolveGameExit = wrapExitCallback(window.__resolveGameExit);
  Object.defineProperty(window, "__resolveGameExit", {
    configurable: true,
    get: function () { return resolveGameExit; },
    set: function (callback) { resolveGameExit = wrapExitCallback(callback); }
  });

  document.addEventListener("click", function (event) {
    if (event.target instanceof Element && event.target.closest("#loading-cancel, #loading-error-leave")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      location.replace(returnUrl);
    }
  }, true);

  renderHud(lateTap, returnUrl);
})();`;

  const minifiedBody = readable
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join(' ')
    .replace(/\s{2,}/g, ' ');

  return { readable, minifiedBody };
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

  const byteLength = new TextEncoder().encode(uri).length;

  return {
    uri,
    readableSource: readable,
    byteLength,
    charLength: uri.length,
    syntaxValid,
    syntaxError,
  };
}

# PlayBridge for iPad: what changed

Checked against Web Client build `version-d9ee426f8fd444d9` (client 0.750).

## Bugs fixed
1. `npm install` failed (ERESOLVE): `esbuild ^0.25` conflicted with Vite 8. Removed it and the unused server deps (`@google/genai`, `express`, `dotenv`, `tsx`, `autoprefixer`).
2. Mac drag-to-bookmarks link was broken: React 19 replaces `javascript:` hrefs with a throwing stub. The real URL is now set on the element directly.
3. Settings-fetch wrapper's `.catch` re-ran `fetch` with the *error* as its argument. Removed.
4. `wasmJoinId` machinery removed. The original extension never used it and the latest client doesn't read it. It forced a sign-in lookup and a page reload that destroyed the hooks it had just installed.
5. FastFlags that don't exist in this client build removed (`FFlagWasmPrefetchAllAssets`, `DFFlagTextureQualityOverrideEnabled`, `DFIntTextureQualityOverride`). Old saved configs are migrated.
6. `?renderer=` / `?framePacing=` only work when `FFlagWebClientRenderQueryParams` is on; the bookmarklet now guarantees it.
7. IPv4 parsing accepted `1..2.3`, `0x10.1.2.3` and `true` as a port (bookmarklet and Simulator). Now strict.
8. `WebAssembly.Memory` guard flag leaked onto the native constructor via the Proxy.
9. Worker wrapper relied on a hard-coded `/assets/webclient/stub.js` path; now matches `stub.js?src=…/WebClient.js` on `em-pthread` workers.
10. `__resolveGameExit` hook could throw and stop the HUD from rendering; now guarded.
11. "Reload" on a late tap implied hooks survive a reload. Copy now says to tap the bookmark again.
12. Pasting a full FastFlag dump could build an unpasteable bookmarklet; capped at 60 flags.

## iPadOS / iOS
- renderScale is device-aware. The client caps phones at DPR 1.31 unless renderScale is set, so a flat 0.5 rendered *more* pixels than stock on iPhone (3x x 0.5 = 1.5). Scale is now relative to the stock resolution on every device.
- HUD/toast: 44px touch targets, safe-area insets, `touch-action: manipulation`.
- HUD log updates are batched with rAF and skipped while hidden; repeated console errors are de-duplicated.
- Web app: inputs are >=16px (no Safari focus-zoom), `min-h-dvh`, safe-area padding, no `backdrop-blur` on the sticky header, debounced storage writes, deferred recompile, smaller font download.
- `#` and `%` are escaped in the bookmarklet URL.

## Tests
`npm test` runs 34 checks in jsdom: URI safety across 72 option combinations, launch flow, FastFlag rewrite, XHR join patch (compared against the Simulator engine), memory cap and OOM step-down, worker wrapping, exit handling, HUD.

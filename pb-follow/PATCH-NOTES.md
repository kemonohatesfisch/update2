# PlayBridge v2 conservative rebuild

This revision replaces the previous experimental defaults and adds persistent diagnostics around the Safari join path.

## Changes

1. Bumped saved configuration storage to `playbridge:config:v4`; older experimental preferences are not silently reused.
2. Default renderer is Roblox-selected (`auto`), render scale is 0.5×, frame pacing is 60 FPS, and automatic FastFlag overrides are disabled.
3. Removed the forced WebAssembly memory constructor modification. The memory setting is clearly labeled as an experimental FastFlag hint, not a true memory cap.
4. The `em-pthread` wrapper now accepts Roblox’s observed `src=https://setup.rbxcdn.com` form (the previous matcher incorrectly required a versioned `/webclient/.../WebClient.js` path). It imports the original absolute Roblox `stub.js` URL after installing the join hook and preserves the original query string on the Blob worker URL.
5. Worker setup is guarded; hook exceptions are sent to the page diagnostics channel instead of preventing the original stub from being imported.
6. Join diagnostics record the observed endpoint path, HTTP status, XHR response type, and whether a route was patched. No join tokens, cookies, or raw join response bodies are logged.
7. Diagnostics persist in localStorage under `playbridge:join-diagnostics:v2`; the HUD has Copy Logs and Clear controls. This can preserve the last events before a Safari reload/termination, though an OS-level kill cannot be caught by JavaScript.
8. Captures WebTransport availability/readiness, SharedArrayBuffer and cross-origin isolation, WebGL2 availability, CSP violations, resource errors, worker errors, page lifecycle events, and unhandled rejections.
9. Updated the builder and setup guide to stop describing the previous configuration as crash-free or claiming that a FastFlag directly caps WebAssembly memory.

## Follow-up fix for `stub.js?src=...`

The supplied log shows Roblox requesting `stub.js?src=https://setup.rbxcdn.com`, but the prior matcher rejected that value because it only accepted a versioned WebClient.js path. That meant the worker wrapper could be skipped. The matcher now accepts the CDN origin form and records a non-secret diagnostic when it matches.

## Validation

- TypeScript/TSX syntax transpilation: passed for changed source files.
- Generated bookmarklet syntax: passed.
- Default effective FastFlags: zero.
- Physical iPad Safari join: not tested in this environment.
- Full Vite production build: not run because dependencies could not be installed in this environment.

## Limitation

This does not guarantee Roblox Web Play support on a given iPadOS/Safari version. If Safari is terminated by operating-system memory pressure, JavaScript cannot intercept the termination; persistent logs may only show the last event saved before it happened.

## v2.2 worker-isolation tester

- Keeps Roblox's original `stub.js?src=...` Worker URL unchanged; no Blob bootstrap and no `importScripts()` indirection.
- Observes Roblox worker construction and reports detailed worker error fields (message, filename, line, column) and message errors.
- Keeps the main-window join XHR interception and existing diagnostic HUD/log persistence.
- This is an isolation build: because it does not inject the join patch into workers, join requests originating only inside a worker may not be rewritten. The test is intended to determine whether the prior Blob worker bootstrap was breaking WebClient worker startup/resource resolution.
- No real iPad/Safari run has been performed by the build process; test on the iPad and share the new HUD logs.

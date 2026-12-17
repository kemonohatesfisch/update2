# PlayBridge for iPad — conservative diagnostic rebuild

This rebuild changes the bookmarklet strategy to favor compatibility and produce useful evidence when iPad Safari terminates a tab.

## What changed

- New configuration storage key (`v4`) so older experimental settings are not silently reused.
- Default renderer selection is left to Roblox; render scale is 0.5× and frame pacing is 60 FPS.
- Automatic FastFlag overrides are disabled by default. Custom flags remain opt-in.
- No WebAssembly memory constructor replacement or forced memory shrinking is performed.
- The diagnostic worker observer preserves Roblox’s original worker URL exactly. It does not use a Blob bootstrap or inject code into workers, because the WebClient derives resource paths from `self.location.href`.
- Worker construction and detailed worker errors (message, filename, line, column), XHR join status/type, WebTransport readiness, SharedArrayBuffer isolation, CSP violations, JavaScript errors, and resource errors are recorded.
- Diagnostic logs are saved in `localStorage` under `playbridge:join-diagnostics:v2`, so they may survive a page reload or tab crash. The HUD has Copy Logs and Clear buttons.
- Join response patching is restricted to the expected Roblox join endpoints and successful `status: 2` responses. Unrelated requests are left alone.

## Important limitations

This is not a guarantee that Roblox Web Play is supported by a particular iPadOS/Safari build. Safari may terminate a tab at the operating-system level due to WebAssembly/GPU memory pressure; JavaScript cannot catch an OS process kill. This rebuild is designed to reduce experimental overrides and preserve the original worker bootstrap while recording the last events before termination.

The patcher does not provide account authentication, bypass Roblox account checks, or create a game server. You must already be signed in to Roblox in Safari and the Roblox Web Play service must permit the game/session.

## Deploy

This is a Vite + React static site. On a device with Node.js:

```sh
npm install
npm run build
```

Deploy the contents of `dist/` to any static host (Cloudflare Pages, GitHub Pages, or another HTTPS static host). If deploying to Cloudflare Pages with Wrangler, use the project build output directory `dist`. The generated bookmarklet must be copied from the deployed builder and saved as a Safari bookmark.

## v2.2 isolation-test notes

This build intentionally leaves worker execution unmodified. The join XHR patch remains installed in the main page, but a join request made only from a worker will not be rewritten in this test. This is deliberate: it isolates whether the prior Blob-based worker bootstrap caused the worker failures. If the original workers start cleanly but joining then fails, the next build can restore worker-side interception using a URL-preserving method rather than a Blob URL.

## Next diagnostic step

After a failed join, reopen PlayBridge on the same Safari profile, activate the bookmarklet again on `play.roblox.com/games/start`, open **Info**, and copy the retained logs. If Safari killed the page, the retained log should end at the last event JavaScript managed to persist.

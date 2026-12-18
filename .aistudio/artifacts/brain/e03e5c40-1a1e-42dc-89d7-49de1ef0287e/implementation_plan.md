# PlayBridge — Roblox Web Play Bookmarklet for iPad Safari

Converts the **Roblox Public Web Play Join (v0.3.0)** Chrome extension into a single, self-contained **iPad Safari Bookmarklet** that works without App Store access, paired with an interactive customizer, visual Safari setup guide, and live join-patch inspector.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> All Phase 1 choices are locked in below. Review the iPad Safari timing trade-off before approving so you know how the two-page tap flow works in practice.

- **Confirmed Approach**: **Single smart bookmarklet for both pages** — one saved bookmarklet handles `www.roblox.com/games/...` and `play.roblox.com/games/start?...` automatically based on the current URL.
- **Confirmed Game Page Action**: **Launch Web Play immediately in one tap** — tapping the bookmarklet on a Roblox game page redirects straight to Web Play in the same tab (with an optional toggle in the customizer if you ever want the globe button instead).
- **Confirmed App Experience**: **Interactive iPad setup guide and customizer** — a dedicated companion web app to configure the bookmarklet, copy it in one tap, follow visual Safari installation steps, and inspect join-route patches.
- **Timing Trade-Off (Recommended Default)**: Because Safari bookmarklets cannot auto-run at `document_start` across page navigations, tapping the bookmarklet once on `www.roblox.com` opens `play.roblox.com`, and tapping it right away on `play.roblox.com` installs the patch. A compact on-screen **iPad Touch HUD** (enabled by default) reports whether the hook caught the initial boot in time, provides a 1-tap reload helper if tapped late, and adds a touch **Leave** button for iPads without a hardware Escape key.

---

### 1. Overview & Core Concept

- **What It Does**:
  1. Compiles the extension's game-launcher, `XMLHttpRequest` header/response patcher, `WebClient.js` `Worker` wrapper, and exit-redirect logic into a single minified `javascript:(...)()` bookmarklet URL.
  2. Guides iPad users step-by-step through adding the bookmarklet to Safari's **Favorites Bar** (no App Store, Mac, or third-party extension apps required).
  3. Provides a live join-route simulator to test and inspect how native UDMUX endpoints and tokens are rewritten into browser WebTransport hostnames (`qdmux.roblox.com`).
- **Target Audience / Persona**: iPad Safari users without App Store access who want to launch and join public Roblox experiences directly in the browser.
- **Key Value**: Eliminates `manifest.json` / Chrome extension dependencies, removes the need for a hardware Escape key on iPad, and packages the entire setup into one bookmarklet tap per page.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **Customize & Copy**: On arrival, the user sees the **Bookmarklet Builder** above the fold with the single smart bookmarklet pre-compiled using the recommended defaults (One-Tap Launch + iPad Touch HUD + `Roblox/Darwin` user-agent). Toggling any option immediately updates the minified code, byte count, and readable preview; tapping **Copy Bookmarklet** copies the `javascript:...` URI to the clipboard with instant confirmation.
  2. **Install in iPad Safari**: Switching to or scrolling to the **iPad Setup Guide** walks through 4 touch-friendly steps (Add a temporary bookmark -> Edit URL & paste -> Enable Safari Favorites Bar -> Tap on Roblox), accompanied by interactive iPad Safari toolbar illustrations showing exact button locations.
  3. **Verify & Troubleshoot**: Using the **Live Join-Patch Simulator**, users can run sample `join-game` or `join-reserved-game` JSON payloads through the real routing logic and check iPadOS Safari prerequisites (such as Safari's `WebTransport` feature flag).

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Crisp technical workbench and iPad-ready utility aesthetic — airy, daylight-legible surfaces with zero visual clutter or fake telemetry.
  - *Color Palette & Mood*:
    - Dominant neutral canvas (`#F8FAFC` background, `#FFFFFF` flat surface panels with `1px` `#E2E8F0` hairline borders, `#0F172A` primary ink, `#475569` muted text).
    - High-intent cobalt accent (`#244DC7` / hover `#173BA8`) echoing the original extension's Web Play globe button, strictly reserved for primary actions and active step controls.
    - Semantic feedback pairs (green `#16A34A` / amber `#D97706` / crimson `#DC2626`) always paired with explicit text labels and icons.
  - *Typography & Hierarchy*:
    - Display & section headings: `Plus Jakarta Sans` (SemiBold/Bold, balanced wrapping).
    - Body & instructional copy: `DM Sans` (Regular/Medium, 15px–16px, generous line-height).
    - Bookmarklet URI, JSON payloads, and derived hostnames: `JetBrains Mono` with `tabular-nums`.
  - *Component Styling & Layout*:
    - Three-zone top navigation bar (`PlayBridge` wordmark — `Builder`, `iPad Setup`, `Simulator`, `Troubleshoot` links — `Copy Bookmarklet` CTA).
    - Single-elevation flat cards separated by whitespace and hairline borders; $\ge 44\text{px}$ touch targets throughout for effortless tapping on iPad.

- **Interactive Feedback & Motion**:
  - Instant clipboard copy confirmation (`Copied` state for 2s), smooth `<= 200ms` tab/step transitions using `transform` and `opacity` only, and live JSON validation feedback in the simulator.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Self-Contained Inline Bookmarklet vs. External Hosted Script Loader**
  - *Chosen Approach*: Bundle the entire minified JavaScript directly inside the `javascript:(function(){...})();` bookmarklet URI.
  - *Why*: Roblox pages enforce Content-Security-Policy (`script-src`) rules that can block injecting external `<script src="...">` tags from another domain. A self-contained bookmarklet executes directly in Safari's page context without external network requests and keeps working even if this companion app is closed.
  - *Alternatives Considered*: A short loader bookmarklet fetching a script from this server (rejected due to CSP blocking and dependency on an active host).

- **Decision 2: Safe Late-Hook Handling & iPad Touch HUD**
  - *Chosen Approach*: Wrap `window.__resolveGameExit` safely even if it was already assigned before the tap, detect via `performance.getEntriesByType("resource")` whether `stub.js` or `gamejoin.roblox.com` already fired, and render an optional compact **iPad Touch HUD** with hook status, a 1-tap reload helper, and an on-screen **Leave** button.
  - *Why*: On iPad, the user taps the bookmarklet manually after navigating to `play.roblox.com`. If tapped slightly too late for the initial join, the user gets immediate clarity instead of silent failure, plus a touchscreen way to leave without an Escape key.
  - *Alternatives Considered*: Silent injection identical to Chrome `document_start` (rejected because late taps would silently miss initial worker creation without feedback).

- **Decision 3: Client-Side State Only**
  - *Chosen Approach*: Store customizer preferences (launch behavior, HUD toggle, user-agent preset) in `localStorage`.
  - *Why*: This is a single-user generator and setup tool with no accounts, shared data, or server secrets required.

---

### 4. Technical Architecture & Data Strategy

- **Architecture & Component Diagram**:

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        PlayBridge Companion App                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │  Customizer State    │──▶│  Bookmarklet Compiler Engine           │  │
│  │  (localStorage)      │   │  • Game-page launcher / globe injector │  │
│  │  • Launch mode       │   │  • XHR header & response patcher       │  │
│  │  • Touch HUD toggle  │   │  • Emscripten Worker blob wrapper      │  │
│  │  • User-Agent preset │   │  • Safe __resolveGameExit + Touch HUD  │  │
│  └──────────────────────┘   └───────────────────┬────────────────────┘  │
│                                                 │                       │
│         ┌───────────────────┬───────────────────┼───────────────────┐   │
│         ▼                   ▼                   ▼                   ▼   │
│  ┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌───────┐  │
│  │  Builder &  │     │  4-Step     │     │  Live Route │     │ iPad  │  │
│  │  1-Tap Copy │     │  iPad Setup │     │  Simulator  │     │ Checks│  │
│  └─────────────┘     └─────────────┘     └─────────────┘     └───────┘  │
└─────────────────────────────────────────────────────────────────────────┘

         [ Saved in iPad Safari Favorites Bar as "Play Roblox" ]
                                    │
          ┌─────────────────────────┴─────────────────────────┐
          ▼ (On www.roblox.com/games/<id>)                    ▼ (On play.roblox.com/games/start)
┌─────────────────────────────┐                     ┌─────────────────────────────┐
│  1-Tap Immediate Redirect   │────────────────────▶│  Install XHR + Worker Hooks │
│  to play.roblox.com/games/  │                     │  + Optional iPad Touch HUD  │
│  start?placeId=...          │                     │  + Safe Leave Redirect      │
└─────────────────────────────┘                     └─────────────────────────────┘
```

- **Data Model & State**:
  - `BookmarkletConfig`: `{ gamePageMode: "instant" | "globe", showTouchHud: boolean, userAgent: string, includeReturnUrl: boolean }`.
  - `JoinRouteInput / Output`: Structured representation of Roblox `joinScript` fields (`UdmuxEndpoints`, `MachineAddress`, `NetStackPort`, `NetStackTokenValue`, `gameFqdn`) mirroring the original `route.mjs` logic for live browser simulation.

- **Interactive Component & State Mapping**:
  - **Bookmarklet Builder**: Changing any `BookmarkletConfig` control synchronously recompiles the `javascript:...` payload, updates the character counter and readable code drawer, and persists config to `localStorage`. Clicking **Copy Bookmarklet** writes the compiled string to `navigator.clipboard` (with an automatic fallback text-selection handler for iOS Safari clipboard quirks).
  - **iPad Setup Walkthrough**: Step selector tabs (Steps 1–4) switch the active visual Safari mockup and instruction card, plus an interactive **Test Context Preview** letting the user simulate tapping the bookmarklet on a game page, a Web Play page, or an unrelated site.
  - **Join-Patch Simulator**: Preset buttons load realistic native join payloads (including reserved/teleport examples) into an editable JSON editor; clicking **Run Patch** executes the exact IPv4 `.33 -> .34` and token-to-hex derivation and displays field-by-field diffs or validation errors.
  - **Troubleshoot & Compatibility Panel**: Interactive checklist tracking iPadOS prerequisites (Favorites Bar enabled, Safari `WebTransport` feature flag checked, early-tap timing on Web Play).

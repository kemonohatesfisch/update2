import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  compileBookmarklet,
  DEFAULT_CONFIG,
  FASTFLAG_BUNDLES,
  migrateLegacyConfig,
  resolveEffectiveFastFlags,
  VERIFIED_FASTFLAG_PRESETS,
  REMOVED_FLAGS,
  type BookmarkletConfig,
} from '../src/lib/bookmarkletCompiler.ts';
import { ipv4Parts, patchJoinResponse, SIMULATOR_PRESETS } from '../src/lib/routeEngine.ts';
import { IPHONE_UA, runBookmarklet } from './harness.ts';

const GAME_PAGE = 'https://www.roblox.com/games/1818/Classic-Crossroads';
const PLAY_PAGE = 'https://play.roblox.com/games/start?placeId=1818';
const SETTINGS_URL = 'https://clientsettingscdn.roblox.com/v2/settings/application/iOSWebClientApp';
const JOIN_URL = 'https://gamejoin.roblox.com/v1/join-game';

/** Walks the source and reports `%` / `#` characters that are not inside a string literal. */
function charsOutsideStrings(source: string, chars: string[]): string[] {
  const bad: string[] = [];
  let quote: string | null = null;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '/' && source[i + 1] === '/' && (i === 0 || /\s/.test(source[i - 1]))) {
      while (i < source.length && source[i] !== '\n') i++;
    } else if (chars.includes(c)) bad.push(source.slice(Math.max(0, i - 15), i + 15));
  }
  return bad;
}

class FakeXhr {
  headers: Record<string, string> = {};
  readyState = 4;
  status = 200;
  body: unknown = null;
  open(_method: string, _url: string) {}
  setRequestHeader(name: string, value: string) {
    this.headers[name.toLowerCase()] = value;
  }
  send(_body?: unknown) {}
  get response() {
    return this.body;
  }
}

const bytes = (text: string) => new TextEncoder().encode(text).buffer;

function joinThroughBookmarklet(payload: string, config: Partial<BookmarkletConfig> = {}) {
  let win: any;
  const run = runBookmarklet({
    url: PLAY_PAGE,
    config,
    prepare: (w) => {
      w.XMLHttpRequest = FakeXhr;
    },
  });
  win = run.win;
  const xhr = new win.XMLHttpRequest();
  xhr.open('POST', JOIN_URL);
  xhr.setRequestHeader('rbx-user-agent', 'Roblox/Web');
  xhr.send('{}');
  xhr.body = bytes(payload);
  const out = new TextDecoder().decode(xhr.response);
  return { xhr, out };
}

describe('compiled bookmarklet is a safe javascript: URL', () => {
  const matrix: Partial<BookmarkletConfig>[] = [];
  for (const renderer of ['webgl', 'webgpu', 'auto'] as const)
    for (const gamePageMode of ['instant', 'globe'] as const)
      for (const showTouchHud of [true, false])
        for (const disableAntialias of [true, false])
          for (const wasmMemoryMb of [2048, 1024, 4096])
            matrix.push({ renderer, gamePageMode, showTouchHud, disableAntialias, wasmMemoryMb });

  it(`parses and has no %, # or line comments for all ${matrix.length} option combinations`, () => {
    for (const cfg of matrix) {
      const c = compileBookmarklet({
        ...DEFAULT_CONFIG,
        ...cfg,
        customFastFlags: [{ name: 'FFlagDebugSkyGray', value: 'True', enabled: true }],
      });
      assert.equal(c.syntaxValid, true, `${JSON.stringify(cfg)}: ${c.syntaxError}`);
      const body = c.uri.slice('javascript:'.length);
      assert.ok(!/[%#]/.test(body), `raw % or # in URI for ${JSON.stringify(cfg)}`);
      assert.ok(!/(^|\s)\/\/\s/.test(body), 'line comment would swallow the rest of the one-line URL');
      assert.ok(!/[^\x20-\x7e]/.test(c.uri), 'URI must be plain ASCII');
    }
  });

  it('only ever contains % and # inside string literals (so \\x25 / \\x23 escaping is safe)', () => {
    for (const mode of ['instant', 'globe'] as const) {
      const { readableSource } = compileBookmarklet({ ...DEFAULT_CONFIG, gamePageMode: mode });
      assert.deepEqual(charsOutsideStrings(readableSource, ['%', '#']), []);
    }
  });

  it('no longer forges wasmJoinId or calls users.roblox.com (latest client ignores it)', () => {
    const { readableSource } = compileBookmarklet(DEFAULT_CONFIG);
    assert.ok(!/wasmJoinId|wasm-hash|users\.roblox\.com|sessionStorage/.test(readableSource));
  });
});

describe('launching from a roblox.com game page', () => {
  it('opens Web Play in one tap with render options and the return URL', () => {
    const { log } = runBookmarklet({ url: GAME_PAGE, dpr: 2 });
    assert.equal(log.navigations.length, 1);
    const target = new URL(log.navigations[0]);
    assert.equal(target.origin + target.pathname, 'https://play.roblox.com/games/start');
    assert.equal(target.searchParams.get('placeId'), '1818');
    assert.equal(target.searchParams.get('renderer'), 'webgl');
    assert.equal(target.searchParams.get('framePacing'), 'auto');
    assert.equal(target.searchParams.get('returnUrl'), 'https://www.roblox.com/games/1818/Classic-Crossroads');
    assert.equal(target.searchParams.has('wasmJoinId'), false);
  });

  it('renderScale 0.5 means half of the stock resolution on an iPad (2x, desktop UA)', () => {
    const { log } = runBookmarklet({ url: GAME_PAGE, dpr: 2 });
    assert.equal(new URL(log.navigations[0]).searchParams.get('renderScale'), '0.5');
  });

  it('accounts for the client\'s 1.31 DPR cap on iPhones instead of rendering MORE pixels', () => {
    const { log } = runBookmarklet({ url: GAME_PAGE, dpr: 3, userAgent: IPHONE_UA });
    const scale = Number(new URL(log.navigations[0]).searchParams.get('renderScale'));
    // stock iPhone DPR = min(3, 1.31); we want half of that => 0.655 effective => 0.655 / 3 scale
    assert.ok(Math.abs(scale * 3 - 0.655) < 0.01, `effective DPR was ${scale * 3}`);
    assert.ok(scale * 3 < 1.31, 'must render fewer pixels than stock, not more');
  });

  it('omits renderScale at 1x and omits returnUrl when disabled', () => {
    const { log } = runBookmarklet({ url: GAME_PAGE, config: { renderScale: 1, includeReturnUrl: false, renderer: 'auto' } });
    const t = new URL(log.navigations[0]);
    assert.equal(t.searchParams.has('renderScale'), false);
    assert.equal(t.searchParams.has('renderer'), false);
    assert.equal(t.searchParams.has('returnUrl'), false);
  });

  it('shows guidance instead of navigating on non-game pages', () => {
    const { log, win } = runBookmarklet({ url: 'https://www.roblox.com/home' });
    assert.equal(log.navigations.length, 0);
    assert.match(win.document.getElementById('rblx-bm-toast').textContent, /Open a Roblox game page/);
  });

  it('globe mode injects a button that launches Web Play', async () => {
    const html =
      '<body><div id="game-details-play-button-container"><button data-testid="play-button">Play</button></div></body>';
    const { win, log } = runBookmarklet({ url: GAME_PAGE, html, config: { gamePageMode: 'globe' } });
    const btn = win.document.querySelector('.rblx-web-play-button');
    assert.ok(btn, 'globe button missing');
    btn.click();
    assert.equal(new URL(log.navigations[0]).searchParams.get('placeId'), '1818');
  });
});

describe('hooks installed on play.roblox.com', () => {
  it('syncs render options into the URL without reloading the page', () => {
    const { win, log } = runBookmarklet({ url: PLAY_PAGE });
    assert.equal(log.navigations.length, 0, 'must not navigate: that would discard the hooks');
    const u = new URL(win.location.href);
    assert.equal(u.searchParams.get('renderer'), 'webgl');
    assert.equal(u.searchParams.get('framePacing'), 'auto');
  });

  it('rewrites the settings response with FastFlags (and survives a failing fetch)', async () => {
    const { win } = runBookmarklet({
      url: PLAY_PAGE,
      config: { wasmMemoryMb: 1024 },
      prepare: (w) => {
        w.fetch = async (input: string) =>
          input.includes('settings')
            ? new Response(JSON.stringify({ applicationSettings: { FIntWasmMemoryPages: '32767', Keep: 'me' } }), { status: 200 })
            : Promise.reject(new TypeError('offline'));
      },
    });
    const data = await (await win.fetch(SETTINGS_URL)).json();
    assert.equal(data.applicationSettings.FFlagWebClientRenderQueryParams, 'True');
    assert.equal(data.applicationSettings.DFIntDebugFRMQualityLevelOverride, '1');
    assert.equal(data.applicationSettings.FIntWasmMemoryPages, '16384');
    assert.equal(data.applicationSettings.Keep, 'me');
    // Previously the .catch re-ran fetch with the *error* as its argument.
    await assert.rejects(win.fetch('https://example.com/x'), /offline/);
  });

  it('leaves non-OK settings responses untouched', async () => {
    const { win } = runBookmarklet({
      url: PLAY_PAGE,
      prepare: (w) => {
        w.fetch = async () => new Response('nope', { status: 503 });
      },
    });
    const res = await win.fetch(SETTINGS_URL);
    assert.equal(res.status, 503);
    assert.equal(await res.text(), 'nope');
  });

  it('overrides rbx-user-agent on join requests only', () => {
    const { xhr } = joinThroughBookmarklet('{"status":12}');
    assert.equal(xhr.headers['rbx-user-agent'], 'Roblox/Darwin');
  });

  it('caps WebAssembly.Memory and steps down on OOM', () => {
    const attempts: number[] = [];
    class FakeMemory {
      constructor(d: { initial: number }) {
        attempts.push(d.initial);
        if (d.initial > 20000) throw new RangeError('out of memory');
      }
    }
    const capped = runBookmarklet({
      url: PLAY_PAGE,
      config: { wasmMemoryMb: 1024 },
      prepare: (w) => { w.WebAssembly = { Memory: FakeMemory }; },
    });
    new capped.win.WebAssembly.Memory({ initial: 32767, maximum: 32767, shared: true });
    assert.deepEqual(attempts, [16384]);

    attempts.length = 0;
    const oom = runBookmarklet({
      url: PLAY_PAGE,
      config: { wasmMemoryMb: 2048 },
      prepare: (w) => { w.WebAssembly = { Memory: FakeMemory }; },
    });
    new oom.win.WebAssembly.Memory({ initial: 32768, maximum: 32768, shared: true });
    assert.deepEqual(attempts, [32768, 24576, 16384]);
  });

  it('wraps only the engine pthread workers (stub.js?src=WebClient.js)', () => {
    class FakeWorker {
      constructor(url: string, opts: unknown) {
        (FakeWorker as any).calls.push([url, opts]);
      }
      static calls: any[] = [];
    }
    const { win, log } = runBookmarklet({ url: PLAY_PAGE, prepare: (w) => { w.Worker = FakeWorker; } });
    const engine = encodeURIComponent('https://setup.rbxcdn.com/webclient/version-d9ee426f8fd444d9/WebClient.js');
    new win.Worker(`https://play.roblox.com/assets/webclient/stub.js?src=${engine}`, { name: 'em-pthread' });
    new win.Worker('https://play.roblox.com/other.js', { name: 'other' });
    assert.match(FakeWorker.calls[0][0], /^blob:/);
    assert.match(log.blobs[0], /importScripts\("https:\/\/setup\.rbxcdn\.com\/webclient\/version-d9ee426f8fd444d9\/WebClient\.js"\)/);
    assert.equal(FakeWorker.calls[1][0], 'https://play.roblox.com/other.js');
  });

  it('turns Leave / native_exit into a return to the game page, passes other results through', () => {
    const { win, log } = runBookmarklet({ url: PLAY_PAGE + '&returnUrl=' + encodeURIComponent(GAME_PAGE) });
    const seen: unknown[] = [];
    win.__resolveGameExit = (r: unknown) => seen.push(r);
    win.__resolveGameExit({ reason: 'leave' });
    win.__resolveGameExit({ reason: 'teleport' });
    assert.deepEqual(log.navigations, [GAME_PAGE]);
    assert.deepEqual(seen, [{ reason: 'teleport' }]);
  });

  it('rejects a returnUrl that points anywhere but this place on www.roblox.com', () => {
    const { win, log } = runBookmarklet({ url: PLAY_PAGE + '&returnUrl=' + encodeURIComponent('https://evil.example/games/1818/x') });
    win.document.getElementById('loading-cancel')?.click();
    const leave = [...win.document.querySelectorAll('#rblx-ipad-hud button')].find((b: any) => b.textContent === 'Leave') as any;
    leave.click();
    assert.deepEqual(log.navigations, ['https://www.roblox.com/games/1818']);
  });

  it('does not crash if __resolveGameExit is not configurable', () => {
    const { win } = runBookmarklet({
      url: PLAY_PAGE,
      prepare: (w) => Object.defineProperty(w, '__resolveGameExit', { value: () => {}, configurable: false, writable: true }),
    });
    assert.ok(win.document.getElementById('rblx-ipad-hud'), 'HUD should still render');
  });
});

describe('iPad touch HUD', () => {
  it('uses 44px touch targets and respects the safe area', () => {
    const { win } = runBookmarklet({ url: PLAY_PAGE });
    const hud = win.document.getElementById('rblx-ipad-hud');
    assert.match(hud.style.cssText, /safe-area-inset-top/);
    const buttons = [...hud.querySelectorAll('button')] as any[];
    assert.ok(buttons.length >= 4);
    for (const b of buttons) assert.equal(b.style.minHeight, '44px', b.textContent);
  });

  it('reports Hooked Late (with Reload) when the engine already booted', () => {
    const { win } = runBookmarklet({ url: PLAY_PAGE, prepare: (w) => { w.Module = {}; } });
    const hud = win.document.getElementById('rblx-ipad-hud');
    assert.match(hud.textContent, /Hooked Late|WebTransport Missing/);
    const late = runBookmarklet({
      url: PLAY_PAGE,
      prepare: (w) => {
        w.Module = {};
        w.WebTransport = function () {};
        w.SharedArrayBuffer = SharedArrayBuffer;
        Object.defineProperty(w, 'crossOriginIsolated', { value: true });
      },
    });
    assert.match(late.win.document.getElementById('rblx-ipad-hud').textContent, /Hooked Late/);
    assert.match(late.win.document.getElementById('rblx-ipad-hud').textContent, /Reload/);
  });

  it('is omitted entirely when the HUD is off', () => {
    const { win } = runBookmarklet({ url: PLAY_PAGE, config: { showTouchHud: false } });
    assert.equal(win.document.getElementById('rblx-ipad-hud'), null);
  });
});

describe('join patch matches the Simulator / route engine', () => {
  const extraCases = [
    { name: 'blank octet', payload: JSON.stringify({ status: 2, joinScript: { MachineAddress: '10.1.2.3', NetStackPort: 5000, NetStackTokenValue: '1a2b3c4d5e6f708192a3b4c5d6e7f809', UdmuxEndpoints: [{ Address: '128.116..33' }] } }) },
    { name: 'hex octet', payload: JSON.stringify({ status: 2, joinScript: { MachineAddress: '0x10.1.2.3', NetStackPort: 5000, NetStackTokenValue: '1a2b3c4d5e6f708192a3b4c5d6e7f809', UdmuxEndpoints: [{ Address: '128.116.56.33' }] } }) },
    { name: 'boolean port', payload: JSON.stringify({ status: 2, joinScript: { MachineAddress: '10.1.2.3', NetStackPort: true, NetStackTokenValue: '1a2b3c4d5e6f708192a3b4c5d6e7f809', UdmuxEndpoints: [{ Address: '128.116.56.33' }] } }) },
    { name: 'already has gameFqdn', payload: JSON.stringify({ status: 2, joinScript: { gameFqdn: 'x.example', UdmuxEndpoints: [] } }) },
  ];
  const cases = [...SIMULATOR_PRESETS.map((p) => ({ name: p.id, payload: p.payload })), ...extraCases];

  for (const { name, payload } of cases) {
    it(`agrees on: ${name}`, () => {
      const expected = patchJoinResponse(payload);
      const { out } = joinThroughBookmarklet(payload);
      if (expected.patched) assert.deepEqual(JSON.parse(out), JSON.parse(expected.body));
      else assert.equal(out, payload);
    });
  }

  it('patches the public-join sample to the known qdmux hostname', () => {
    const preset = SIMULATOR_PRESETS[0];
    const { out } = joinThroughBookmarklet(preset.payload);
    assert.equal(
      JSON.parse(out).joinScript.gameFqdn,
      '000102030405060708090a0b0c0d0e0f-0a29051e-c72c.80743822.qdmux.roblox.com'
    );
  });

  it('rejects malformed IPv4 strings that Number() would have accepted', () => {
    for (const bad of ['1..2.3', '0x10.1.2.3', '1e1.2.3.4', ' 1.2.3.4', '1.2.3', '256.1.1.1'])
      assert.throws(() => ipv4Parts(bad), /Invalid IPv4/, bad);
    assert.deepEqual(ipv4Parts('128.116.56.33'), [128, 116, 56, 33]);
  });
});

describe('FastFlags', () => {
  it('never offers flags that do not exist in client 0.750', () => {
    const offered = [
      ...VERIFIED_FASTFLAG_PRESETS.map((p) => p.name),
      ...FASTFLAG_BUNDLES.flatMap((b) => Object.keys(b.flags)),
    ];
    for (const removed of REMOVED_FLAGS) assert.ok(!offered.includes(removed), removed);
  });

  it('bundle labels state the real flag count', () => {
    for (const b of FASTFLAG_BUNDLES) assert.ok(b.label.includes(`(${Object.keys(b.flags).length} Flags)`), b.label);
  });

  it('always enables the server gate that makes ?renderer= / ?framePacing= work', () => {
    assert.equal(resolveEffectiveFastFlags(DEFAULT_CONFIG).FFlagWebClientRenderQueryParams, 'True');
  });

  it('drops removed flags from configs saved by older versions', () => {
    const migrated = migrateLegacyConfig({
      customFastFlags: [
        { name: 'FFlagWasmPrefetchAllAssets', value: 'False', enabled: true },
        { name: 'FFlagDebugSkyGray', value: 'True', enabled: true },
      ],
    });
    assert.deepEqual(migrated.customFastFlags.map((f) => f.name), ['FFlagDebugSkyGray']);
  });
});

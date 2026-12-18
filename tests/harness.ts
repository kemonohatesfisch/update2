import { JSDOM } from 'jsdom';
import { compileBookmarklet, DEFAULT_CONFIG, type BookmarkletConfig } from '../src/lib/bookmarkletCompiler.ts';

export interface RunOptions {
  url: string;
  config?: Partial<BookmarkletConfig>;
  userAgent?: string;
  dpr?: number;
  /** Runs inside the page before the bookmarklet, like Roblox's own boot code would. */
  prepare?: (win: any, log: Record<string, any>) => void;
  html?: string;
}

export function runBookmarklet(opts: RunOptions) {
  const dom = new JSDOM(opts.html ?? '<!doctype html><body></body>', {
    url: opts.url,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
  });
  const win = dom.window as any;
  Object.defineProperty(win.navigator, 'userAgent', {
    value:
      opts.userAgent ??
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15',
    configurable: true,
  });
  const log: Record<string, any> = { navigations: [] as string[], workers: [] as any[], blobs: [] as string[] };
  Object.defineProperty(win, 'devicePixelRatio', { value: opts.dpr ?? 2, configurable: true });
  win.Response = Response;
  win.TextEncoder = TextEncoder;
  win.TextDecoder = TextDecoder;
  win.ArrayBuffer = ArrayBuffer; // same realm as the test's buffers, so `instanceof` works
  win.URL.createObjectURL = (b: any) => `blob:test/${log.blobs.push(b.__text ?? '') - 1}`;
  win.URL.revokeObjectURL = () => {};
  win.Blob = class { __text: string; constructor(parts: string[]) { this.__text = parts.join(''); } };
  opts.prepare?.(win, log);

  const compiled = compileBookmarklet({ ...DEFAULT_CONFIG, ...opts.config });
  // jsdom cannot navigate, so route navigations to a recorder. (Only this call site is rewritten.)
  const code = compiled.uri
    .slice('javascript:'.length)
    .replace(/location\.assign\(/g, 'window.__nav(')
    .replace(/location\.replace\(/g, 'window.__nav(');
  win.__nav = (u: string) => log.navigations.push(String(u));
  win.eval(code);
  return { win, log, compiled, dom };
}

export const IPHONE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

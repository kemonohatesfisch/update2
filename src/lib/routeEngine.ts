export interface UdmuxEndpoint {
  Address: string;
  Port?: number;
}

export interface JoinScriptPayload {
  NetStackTokenValue?: string;
  MachineAddress?: string;
  NetStackPort?: number | string;
  UdmuxEndpoints?: UdmuxEndpoint[];
  gameFqdn?: string | null;
  [key: string]: unknown;
}

export interface JoinApiResponse {
  status: number;
  joinScript?: JoinScriptPayload | string;
  [key: string]: unknown;
}

export interface DerivedRoute {
  hostname: string;
  nativeVip: string;
  browserVip: string;
  tokenHex: string;
  machineHex: string;
  portHex: string;
}

export type PatchResult =
  | {
      patched: true;
      body: string;
      parsedResponse: JoinApiResponse;
      parsedJoinScript: JoinScriptPayload;
      route: DerivedRoute;
      nativeVip: string;
      browserVip: string;
    }
  | {
      patched: false;
      reason: string;
    };

const DOMAIN = 'qdmux.roblox.com';

export function ipv4Parts(value: unknown): number[] {
  if (typeof value !== 'string') {
    throw new Error('Missing IPv4 address');
  }
  // Strict dotted-quad: Number() alone would accept "1..2.3" (empty octet), "0x10" or "1e1".
  const bits = value.split('.');
  if (bits.length !== 4 || !bits.every((bit) => /^\d{1,3}$/.test(bit))) {
    throw new Error(`Invalid IPv4 address: "${value}"`);
  }
  const parts = bits.map(Number);
  if (parts.some((part) => part > 255)) {
    throw new Error(`Invalid IPv4 address: "${value}"`);
  }
  return parts;
}

export function ipv4Hex(parts: number[]): string {
  return parts.map((part) => part.toString(16).padStart(2, '0')).join('');
}

export function tokenToHex(value: unknown): string {
  if (typeof value !== 'string') {
    throw new Error('Missing NetStackTokenValue');
  }
  if (/^[0-9a-f]{32}$/i.test(value)) {
    return value.toLowerCase();
  }

  let binary: string;
  try {
    binary = atob(value);
  } catch {
    throw new Error('Invalid NetStackTokenValue base64 encoding');
  }
  if (binary.length !== 16) {
    throw new Error(`Invalid NetStackTokenValue byte length (${binary.length}, expected 16)`);
  }
  return Array.from(binary, (char) =>
    char.charCodeAt(0).toString(16).padStart(2, '0')
  ).join('');
}

export function deriveBrowserGameFqdn(joinScript: JoinScriptPayload): DerivedRoute {
  const nativeVip = ipv4Parts(joinScript?.UdmuxEndpoints?.[0]?.Address);
  if ((nativeVip[3] & 1) !== 1 || nativeVip[3] === 255) {
    throw new Error('Unrecognized native UDMUX endpoint (expected odd last octet < 255)');
  }
  const browserVip = [...nativeVip];
  browserVip[3] += 1;

  const machine = ipv4Parts(joinScript.MachineAddress);
  const rawPort = joinScript.NetStackPort;
  const port =
    typeof rawPort === 'number' || (typeof rawPort === 'string' && /^\d{1,5}$/.test(rawPort))
      ? Number(rawPort)
      : NaN;
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('Invalid NetStackPort (must be 1–65535)');
  }

  const tokenHexStr = tokenToHex(joinScript.NetStackTokenValue);
  const machineHexStr = ipv4Hex(machine);
  const portHexStr = port.toString(16).padStart(4, '0');

  return {
    hostname: `${tokenHexStr}-${machineHexStr}-${portHexStr}.${ipv4Hex(browserVip)}.${DOMAIN}`,
    nativeVip: nativeVip.join('.'),
    browserVip: browserVip.join('.'),
    tokenHex: tokenHexStr,
    machineHex: machineHexStr,
    portHex: portHexStr,
  };
}

export function patchJoinResponse(raw: string): PatchResult {
  if (!raw || !raw.trim()) {
    return { patched: false, reason: 'Empty response body' };
  }

  let response: JoinApiResponse;
  try {
    response = JSON.parse(raw) as JoinApiResponse;
  } catch {
    return { patched: false, reason: 'Non-JSON response' };
  }

  if (response.status !== 2) {
    return {
      patched: false,
      reason: `Join status is ${String(response.status)} (only status 2 approved joins are patched)`,
    };
  }

  const scriptIsString = typeof response.joinScript === 'string';
  let joinScript: JoinScriptPayload | undefined;
  try {
    joinScript = scriptIsString
      ? (JSON.parse(response.joinScript as string) as JoinScriptPayload)
      : (response.joinScript as JoinScriptPayload | undefined);
  } catch {
    return { patched: false, reason: 'Invalid JSON inside stringified joinScript' };
  }

  if (!joinScript || typeof joinScript !== 'object') {
    return { patched: false, reason: 'Missing joinScript object' };
  }
  if (joinScript.gameFqdn) {
    return { patched: false, reason: 'Browser gameFqdn already present (left untouched)' };
  }

  let route: DerivedRoute;
  try {
    route = deriveBrowserGameFqdn(joinScript);
  } catch (err) {
    return {
      patched: false,
      reason: err instanceof Error ? err.message : 'Unable to derive browser hostname',
    };
  }

  const patchedJoinScript: JoinScriptPayload = {
    ...joinScript,
    gameFqdn: route.hostname,
  };
  const patchedResponse: JoinApiResponse = {
    ...response,
    joinScript: scriptIsString ? JSON.stringify(patchedJoinScript) : patchedJoinScript,
  };

  return {
    patched: true,
    body: JSON.stringify(patchedResponse, null, 2),
    parsedResponse: patchedResponse,
    parsedJoinScript: patchedJoinScript,
    route,
    nativeVip: route.nativeVip,
    browserVip: route.browserVip,
  };
}

export interface SimulatorPreset {
  id: string;
  label: string;
  endpoint: string;
  description: string;
  payload: string;
}

export const SIMULATOR_PRESETS: SimulatorPreset[] = [
  {
    id: 'native-join',
    label: 'Public Game Join',
    endpoint: 'POST /v1/join-game',
    description: 'Standard approved join response returned for Roblox/Darwin with missing gameFqdn.',
    payload: JSON.stringify(
      {
        status: 2,
        joinScript: {
          ClientPort: 0,
          MachineAddress: '10.41.5.30',
          NetStackPort: 50988,
          NetStackTokenValue: 'AAECAwQFBgcICQoLDA0ODw==',
          UdmuxEndpoints: [{ Address: '128.116.56.33', Port: 50988 }],
          gameFqdn: null,
        },
        message: null,
      },
      null,
      2
    ),
  },
  {
    id: 'reserved-teleport',
    label: 'Teleport Reserved Server',
    endpoint: 'POST /v1/join-reserved-game',
    description: 'Stringified joinScript returned during an in-game arena teleport (e.g., Blade Ball).',
    payload: JSON.stringify(
      {
        status: 2,
        joinScript: JSON.stringify({
          MachineAddress: '10.22.14.9',
          NetStackPort: 53412,
          NetStackTokenValue: '1a2b3c4d5e6f708192a3b4c5d6e7f809',
          UdmuxEndpoints: [{ Address: '128.116.95.17', Port: 53412 }],
          gameFqdn: null,
        }),
      },
      null,
      2
    ),
  },
  {
    id: 'denied-or-retry',
    label: 'Queue / Denied (Status 12)',
    endpoint: 'POST /v1/join-game-instance',
    description: 'Non-approved response; the patch leaves retry or error payloads completely unaltered.',
    payload: JSON.stringify(
      {
        status: 12,
        message: 'Game is restricted or waiting for server slot.',
      },
      null,
      2
    ),
  },
];

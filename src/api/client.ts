import { useSession } from '@/state/session';

export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8055').replace(/\/$/, '');
/** The website, for pages the app hands off to (public profile, legal). */
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? 'https://doctorkemon.com').replace(/\/$/, '');

/** Standard error envelope from apps/core/exception_handler.py. */
export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, unknown>;
  /** The raw response body, for endpoints that put extras beside the error (e.g. send-otp's retry_after_seconds). */
  data?: Record<string, unknown>;
  constructor(status: number, code: string, detail: string, fields?: Record<string, unknown>, data?: Record<string, unknown>) {
    super(detail);
    this.status = status;
    this.code = code;
    this.fields = fields;
    this.data = data;
  }
}

/** Thrown when the request never reached the server (no network). */
export class OfflineError extends Error {}

type Options = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  auth?: boolean;
};

let refreshing: Promise<boolean> | null = null;

/** One refresh at a time; concurrent 401s wait on the same promise. */
async function refreshAccess(): Promise<boolean> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const { refresh, setTokens, signOut } = useSession.getState();
    if (!refresh) return false;
    try {
      const res = await fetch(`${API_URL}/api/v1/refresh-token/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ refresh }),
      });
      if (!res.ok) {
        await signOut();
        return false;
      }
      const data = (await res.json()) as { access: string; refresh?: string };
      await setTokens(data.access, data.refresh);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

function buildUrl(path: string, query?: Options['query']): string {
  const url = `${API_URL}/api/v1/${path.replace(/^\//, '')}`;
  if (!query) return url;
  const qs = Object.entries(query)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
  return qs ? `${url}?${qs}` : url;
}

async function toError(res: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // non-JSON error page
  }
  const raw = (body ?? {}) as Record<string, unknown>;
  // Two shapes: the standard envelope `{error: {code, detail, fields}}`, and
  // send-otp's flat `{success: false, error: "<code>", detail, ...extras}`.
  const env = typeof raw.error === 'object' && raw.error ? (raw.error as { code?: string; detail?: string; fields?: Record<string, unknown> }) : null;
  const code = env?.code ?? (typeof raw.error === 'string' ? raw.error : 'error');
  const detail = env?.detail ?? (typeof raw.detail === 'string' ? raw.detail : `HTTP ${res.status}`);
  return new ApiError(res.status, code, detail, env?.fields, raw);
}

export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  const { method = 'GET', body, query, auth = true } = opts;
  const send = async () => {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const form = typeof FormData !== 'undefined' && body instanceof FormData;
    // FormData sets its own multipart boundary header.
    if (body !== undefined && !form) headers['Content-Type'] = 'application/json';
    const access = useSession.getState().access;
    if (auth && access) headers.Authorization = `Bearer ${access}`;
    try {
      return await fetch(buildUrl(path, query), {
        method,
        headers,
        body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body),
      });
    } catch {
      throw new OfflineError('offline');
    }
  };

  let res = await send();
  if (res.status === 401 && auth && (await refreshAccess())) res = await send();
  if (!res.ok) throw await toError(res);
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

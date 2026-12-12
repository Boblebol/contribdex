export interface HttpRequestOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  retries?: number;
  retry202?: boolean;
  fetchFn?: typeof fetch;
}

export interface HttpResponse<T> {
  status: number;
  data: T | null;
  headers: Headers;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseNextLink(linkHeader: string | null): string | null {
  if (!linkHeader) return null;
  for (const part of linkHeader.split(',')) {
    const match = part.match(/<([^>]+)>;\s*rel="next"/);
    if (match) return match[1];
  }
  return null;
}

/**
 * Lightweight native fetch wrapper with timeout, 429/5xx exponential backoff,
 * optional 202 Accepted polling (for GitHub stats), and 204/404 handling.
 */
export async function httpGetJson<T>(
  url: string,
  options: HttpRequestOptions = {},
): Promise<HttpResponse<T>> {
  const {
    headers = {},
    timeoutMs = 15000,
    retries = 3,
    retry202 = false,
    fetchFn = fetch,
  } = options;

  let attempt = 0;
  while (true) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetchFn(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'User-Agent': 'contribdex/1.0',
          ...headers,
        },
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (res.status === 204 || res.status === 404) {
        return { status: res.status, data: null, headers: res.headers };
      }

      if (res.status === 202 && retry202 && attempt < retries) {
        attempt++;
        await sleep(500 * attempt);
        continue;
      }

      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        attempt++;
        const retryAfter = Number(res.headers.get('retry-after'));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 400 * 2 ** (attempt - 1);
        await sleep(delay);
        continue;
      }

      if (!res.ok) {
        const body = await res.text().catch(() => '');
        throw new HttpError(res.status, `HTTP ${res.status} for ${url}: ${body.slice(0, 200)}`);
      }

      const data = (await res.json()) as T;
      return { status: res.status, data, headers: res.headers };
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof HttpError) throw err;
      if (attempt < retries) {
        attempt++;
        await sleep(400 * 2 ** (attempt - 1));
        continue;
      }
      throw err;
    }
  }
}

export async function httpGetPaginated<T>(
  initialUrl: string,
  options: HttpRequestOptions & { maxPages?: number } = {},
): Promise<T[]> {
  const maxPages = options.maxPages ?? 5;
  const items: T[] = [];
  let nextUrl: string | null = initialUrl;
  let page = 0;

  while (nextUrl && page < maxPages) {
    page++;
    const res = await httpGetJson<T[]>(nextUrl, options);
    if (!res.data || !Array.isArray(res.data) || res.data.length === 0) break;
    items.push(...res.data);
    nextUrl = parseNextLink(res.headers.get('link'));
  }

  return items;
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

import { describe, expect, it } from 'vitest';
import vercelConfigRaw from '../../vercel.json?raw';
import robotsTxt from '../../public/robots.txt?raw';
import indexHtml from '../../index.html?raw';

const SUPABASE_HOST = 'pgabwztsvflflheyqqlr.supabase.co';

interface VercelHeader {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeader[];
}

interface VercelConfig {
  headers?: VercelHeaderRule[];
}

const config = JSON.parse(vercelConfigRaw) as VercelConfig;

function globalHeaders(): Map<string, string> {
  const rule = config.headers?.find((r) => r.source === '/(.*)');
  if (!rule) throw new Error('vercel.json has no header rule for "/(.*)"');
  return new Map(rule.headers.map((h) => [h.key.toLowerCase(), h.value]));
}

function cspDirectives(): Map<string, string[]> {
  const csp = globalHeaders().get('content-security-policy');
  if (!csp) throw new Error('Content-Security-Policy header is missing');
  return new Map(
    csp
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...sources] = d.split(/\s+/);
        return [name.toLowerCase(), sources] as const;
      }),
  );
}

describe('search engine opt-out', () => {
  it('index.html declares a noindex, nofollow robots meta', () => {
    expect(indexHtml).toMatch(
      /<meta\s+name="robots"\s+content="noindex, nofollow"\s*\/?>/,
    );
  });

  it('robots.txt disallows every path for every agent', () => {
    expect(robotsTxt).toMatch(/^User-agent: \*$/m);
    expect(robotsTxt).toMatch(/^Disallow: \/$/m);
  });
});

describe('vercel.json security headers', () => {
  it('sends the basic hardening headers with exact values', () => {
    const headers = globalHeaders();
    expect(headers.get('x-robots-tag')).toBe('noindex');
    expect(headers.get('x-content-type-options')).toBe('nosniff');
    expect(headers.get('referrer-policy')).toBe(
      'strict-origin-when-cross-origin',
    );
  });

  it('denies camera, microphone and geolocation via Permissions-Policy', () => {
    const policy = globalHeaders().get('permissions-policy') ?? '';
    expect(policy).toMatch(/(^|,\s*)camera=\(\)/);
    expect(policy).toMatch(/(^|,\s*)microphone=\(\)/);
    expect(policy).toMatch(/(^|,\s*)geolocation=\(\)/);
  });

  it('restricts connect-src to self plus the Supabase project over https and wss', () => {
    expect(cspDirectives().get('connect-src')).toEqual([
      "'self'",
      `https://${SUPABASE_HOST}`,
      `wss://${SUPABASE_HOST}`,
    ]);
  });

  it('restricts img-src to self plus the Supabase project over https', () => {
    expect(cspDirectives().get('img-src')).toEqual([
      "'self'",
      `https://${SUPABASE_HOST}`,
    ]);
  });

  it('locks down framing, plugins, base URI and scripts', () => {
    const csp = cspDirectives();
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('script-src')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
  });

  it('never allows wildcards, eval or inline code', () => {
    const sources = [...cspDirectives().values()].flat();
    for (const source of sources) {
      expect(source).not.toContain('*');
      expect(source).not.toBe("'unsafe-eval'");
      expect(source).not.toBe("'unsafe-inline'");
    }
  });
});

import { describe, expect, it } from 'vitest';
import { upstreamPath } from '@/lib/upstream-path';

const resolved = (p: string) => new URL(`https://api.example/api/${p}`).pathname;

describe('upstreamPath', () => {
  it('passes ordinary segments through unchanged', () => {
    expect(upstreamPath(['grabit', 'orders', '42', 'verify-payment'])).toBe('grabit/orders/42/verify-payment');
  });

  it('keeps a decoded slash inside its segment', () => {
    const p = upstreamPath(['grabit', '../admin/x'])!;
    expect(resolved(p)).toBe('/api/grabit/..%2Fadmin%2Fx');
  });

  it('refuses dot-only and empty segments', () => {
    expect(upstreamPath(['grabit', '..', 'admin'])).toBeNull();
    expect(upstreamPath(['grabit', '.'])).toBeNull();
    expect(upstreamPath(['grabit', ''])).toBeNull();
  });

  it('cannot inject a query or fragment', () => {
    expect(resolved(upstreamPath(['grabit', 'a?b=1#c'])!)).toBe('/api/grabit/a%3Fb%3D1%23c');
  });
});

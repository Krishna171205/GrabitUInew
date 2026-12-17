import { describe, expect, it } from 'vitest';
import { outletPath } from './cafeSkin';

describe('outletPath', () => {
  const host = 'cookiepookie.letsgrabbit.com';

  it('serves each outlet from its short path', () => {
    expect(outletPath(host, '/ashok-vihar')).toBe('/cookiepookie-ashok-vihar');
    expect(outletPath(`${host}:443`, '/shalimar-bagh/cart')).toBe('/cookiepookie-shalimar-bagh/cart');
  });

  it('leaves everything else alone', () => {
    expect(outletPath(host, '/')).toBeNull();
    expect(outletPath(host, '/pitampura')).toBeNull();
    expect(outletPath(host, '/constructor')).toBeNull();
    expect(outletPath(host, '/login')).toBeNull();
    expect(outletPath('letsgrabbit.com', '/ashok-vihar')).toBeNull();
  });
});

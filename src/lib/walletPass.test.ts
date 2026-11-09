import { describe, expect, it } from 'vitest';
import { walletOptions } from './walletPass';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/130 Mobile Safari/537.36';
const DESKTOP = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15';
const both = { google: true, apple: true };

describe('walletOptions', () => {
  it('offers Apple on iPhone, Google on Android and desktop', () => {
    expect(walletOptions(IPHONE, both)).toEqual(['apple']);
    expect(walletOptions(ANDROID, both)).toEqual(['google']);
    expect(walletOptions(DESKTOP, both)).toEqual(['google']);
  });
  it('shows nothing until the API says the wallet is enabled', () => {
    expect(walletOptions(IPHONE, null)).toEqual([]);
    expect(walletOptions(ANDROID, { google: false, apple: true })).toEqual([]);
    expect(walletOptions(IPHONE, { google: false, apple: false })).toEqual([]);
  });
  it('falls back to Google on iPhone when Apple is not configured', () => {
    expect(walletOptions(IPHONE, { google: true, apple: false })).toEqual(['google']);
  });
});

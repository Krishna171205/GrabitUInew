'use client';
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import Link from 'next/link';
import { apiJson, ApiError } from '@/lib/api';
import { Sheet, SHEET_CSS } from './DineInParts';

type Step = 'phone' | 'otp' | 'name';

const field: CSSProperties = { width: '100%', height: 56, padding: '0 16px', boxSizing: 'border-box', border: '1.5px solid var(--gb-line-2)', borderRadius: 14, fontSize: 17, fontWeight: 700, color: 'var(--gb-text-strong)', background: '#fff', outline: 'none' };
const json = { 'Content-Type': 'application/json' };

/** Sign in without leaving the page: number, code, then a name for first-timers. Outlet addresses only. */
export default function OutletLoginSheet({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [name, setName] = useState('');
  const [promo, setPromo] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await task(); } catch (e) {
      setError(e instanceof ApiError ? e.body?.error ?? 'Something went wrong, try again' : e instanceof Error ? e.message : 'Something went wrong, try again');
    } finally { setBusy(false); }
  }

  const sendOtp = () => run(async () => {
    await apiJson('/api/grabit/auth/send-otp', { method: 'POST', headers: json, body: JSON.stringify({ phone, type: 'customer' }), timeoutMs: 20_000 });
    setOtp('');
    setWait(30); // the server's own resend cooldown
    setStep('otp');
  });

  const verify = (code: string) => run(async () => {
    const res = await fetch('/api/auth/customer', { method: 'POST', headers: json, body: JSON.stringify({ phone, otp: code, type: 'customer' }) });
    const data = await res.json();
    if (!res.ok) { setOtp(''); throw new Error(data.error || 'Invalid OTP'); }
    // Consent given under the Terms line; the promo opt-in only when ticked. Best effort.
    await fetch('/api/proxy/grabit/auth/profile', { method: 'PATCH', headers: json, body: JSON.stringify(promo ? { policy_ack: true, marketing_opt_in: true } : { policy_ack: true }) }).catch(() => {});
    if (data.customer?.name) onDone();
    else setStep('name');
  });

  const saveName = () => run(async () => {
    const res = await fetch('/api/proxy/grabit/auth/profile', { method: 'PATCH', headers: json, body: JSON.stringify({ name: name.trim() }) });
    if (!res.ok) throw new Error('Could not save your name, try again');
    onDone();
  });

  const ready = step === 'phone' ? phone.length === 10 : step === 'otp' ? otp.length === 6 : !!name.trim();
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!ready || busy) return;
    if (step === 'phone') sendOtp();
    else if (step === 'otp') verify(otp);
    else saveName();
  }

  const title = step === 'phone' ? 'Log in to continue' : step === 'otp' ? 'Verify OTP' : 'What should we call you?';
  return (
    <Sheet onClose={onClose}>
      <style>{SHEET_CSS}</style>
      <form onSubmit={submit} style={{ display: 'grid', gap: 14, paddingTop: 16, textAlign: 'center' }}>
        <b style={{ fontSize: 22, fontWeight: 800, color: 'var(--gb-text-strong)', padding: '0 32px' }}>{title}</b>
        <span style={{ fontSize: 14, color: 'var(--gb-muted)' }}>
          {step === 'phone' && 'Enter your mobile number to continue'}
          {step === 'otp' && <>Enter the 6-digit code sent to <b style={{ color: 'var(--gb-text-strong)' }}>{phone}</b>{' '}
            <button type="button" onClick={() => { setStep('phone'); setError(''); }} style={{ border: 'none', background: 'none', color: 'var(--gb-primary)', fontWeight: 700, cursor: 'pointer' }}>Edit</button></>}
          {step === 'name' && 'Enter your name to finish signing up'}
        </span>

        {step === 'phone' && (
          <input key="phone" autoFocus type="tel" inputMode="numeric" autoComplete="tel" aria-label="Mobile number" placeholder="Mobile number" value={phone} style={field}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').replace(/^(91|0)(?=\d{10})/, '').slice(0, 10))} />
        )}
        {step === 'otp' && (
          // One real input (so SMS autofill works) laid over six drawn boxes.
          <div style={{ position: 'relative', display: 'flex', gap: 8 }}>
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} aria-hidden style={{ flex: 1, height: 56, borderRadius: 12, border: `1.5px solid ${i === otp.length ? 'var(--gb-primary)' : 'var(--gb-line-2)'}`, display: 'grid', placeItems: 'center', fontSize: 22, fontWeight: 800, color: 'var(--gb-text-strong)' }}>{otp[i]}</span>
            ))}
            <input key="otp" autoFocus type="tel" inputMode="numeric" autoComplete="one-time-code" aria-label="OTP" value={otp}
              onChange={(e) => {
                const code = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtp(code);
                setError('');
                if (code.length === 6 && !busy) verify(code);
              }}
              style={{ position: 'absolute', inset: 0, width: '100%', opacity: 0, fontSize: 16 }} />
          </div>
        )}
        {step === 'name' && (
          <input key="name" autoFocus autoComplete="name" aria-label="Your name" placeholder="Your name" value={name} style={field} onChange={(e) => setName(e.target.value)} />
        )}

        {step === 'otp' && (
          <span style={{ fontSize: 13.5, color: 'var(--gb-muted)' }}>
            {wait > 0 ? `Resend OTP in ${wait}s` : <button type="button" onClick={sendOtp} disabled={busy} style={{ border: 'none', background: 'none', color: 'var(--gb-primary)', fontWeight: 800, cursor: 'pointer' }}>Resend OTP</button>}
          </span>
        )}
        {error && <span role="alert" style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--gb-danger)' }}>{error}</span>}

        <button type="submit" disabled={!ready || busy} className="gb-press" style={{ minHeight: 52, borderRadius: 999, border: 'none', background: 'var(--gb-primary)', color: '#fff', fontSize: 16, fontWeight: 800, cursor: ready && !busy ? 'pointer' : 'not-allowed', opacity: ready ? 1 : 0.45 }}>
          {busy ? 'Please wait…' : step === 'phone' ? 'Get OTP' : step === 'otp' ? 'Verify & Login' : 'Continue'}
        </button>

        {step === 'phone' && (
          <>
            <label style={{ display: 'flex', gap: 10, textAlign: 'left', fontSize: 12.5, color: 'var(--gb-muted)', cursor: 'pointer' }}>
              <input type="checkbox" checked={promo} onChange={(e) => setPromo(e.target.checked)} style={{ width: 18, height: 18, flexShrink: 0, accentColor: 'var(--gb-primary)' }} />
              <span>Send me offers and updates on WhatsApp, SMS and email (optional)</span>
            </label>
            <small style={{ fontSize: 11.5, color: 'var(--gb-muted)' }}>
              By continuing you confirm you are 18 or older and agree to Grabbit&apos;s <Link href="/terms">Terms of Service</Link> and <Link href="/privacy">Privacy Policy</Link>
            </small>
          </>
        )}
      </form>
    </Sheet>
  );
}

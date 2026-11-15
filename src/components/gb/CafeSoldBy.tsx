/**
 * Seller details at the foot of a cafe page (Consumer Protection (E-Commerce) Rules 2020,
 * Rule 5: a marketplace shows each seller's business name, address and licence details).
 * The business name comes from the cafe's completed KYC; until then the trading name stands
 * in. Renders nothing when there is neither an address nor an FSSAI number to show.
 */
export function CafeSoldBy({ tradingName, legalName, address, fssai }: {
  tradingName: string;
  legalName?: string | null;
  address?: string | null;
  fssai?: string | null;
}) {
  const addr = address?.trim();
  const lic = fssai?.trim();
  if (!addr && !lic) return null;
  const seller = legalName?.trim() || tradingName;
  return (
    <section
      aria-label="Seller details"
      style={{ maxWidth: 480, margin: '0 auto', padding: '28px 20px 8px', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 12, lineHeight: 1.55 }}
    >
      <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase' }}>Sold by</div>
      <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-text)', marginTop: 4 }}>{seller}</div>
      {seller !== tradingName && <div>Trading as {tradingName}</div>}
      {addr && <address style={{ fontStyle: 'normal' }}>{addr}</address>}
      {lic && <div>FSSAI Lic./Reg. No. {lic}</div>}
    </section>
  );
}

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatPaise(paise: number): string {
  const rupees = paise / 100;
  return `₹${rupees.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

/**
 * "Open now" / "Closed" / "Closed · reopens in ~24m" - a cafe's own store-status toggle
 * (Omega) can pause with a timer ("temporarily unavailable"), and this is the one place
 * that decides how that reads to a customer. Recomputed on each ~45s status poll rather
 * than a live per-second countdown, since the poll cadence is already the resolution
 * everywhere else this status is read.
 */
export function openStatusLabel(acceptingOrders: boolean, reopensAt: string | null | undefined): string {
  if (acceptingOrders) return 'Open now';
  if (!reopensAt) return 'Closed';
  const minutesLeft = Math.ceil((new Date(reopensAt).getTime() - Date.now()) / 60_000);
  return minutesLeft > 0 ? `Closed · reopens in ~${minutesLeft}m` : 'Closed';
}

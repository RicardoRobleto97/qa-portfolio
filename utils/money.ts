/**
 * Money is compared in whole cents, never as floating-point dollars,
 * because 0.1 + 0.2 !== 0.3 in JavaScript.
 */

/** "$14.15" or "14.15" -> 1415 */
export function toCents(text: string): number {
  const match = text.replace(/,/g, '').match(/-?\d+(\.\d{1,2})?/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Math.round(parseFloat(match[0]) * 100);
}

/** 1415 -> "$14.15", the format the cart page uses. */
export function formatUsd(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

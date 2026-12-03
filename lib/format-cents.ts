export function formatCents(amount: bigint): string {
  const zero = BigInt(0);
  const hundred = BigInt(100);
  const negative = amount < zero;
  const absolute = negative ? -amount : amount;
  const whole = (absolute / hundred)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
  const fraction = (absolute % hundred).toString().padStart(2, "0");

  return `${negative ? "-" : ""}${whole},${fraction}\u00a0zł`;
}

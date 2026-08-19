const USD_TO_INR = 83;

export function formatINR(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(value || 0) * USD_TO_INR);
}

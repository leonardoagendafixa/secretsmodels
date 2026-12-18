export function formatBRL(cents: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function calculatePlanPriceCents(
  monthlyCents: number,
  months: 1 | 3 | 6,
  discountPercent: number
): number {
  const total = monthlyCents * months;
  if (months === 1 || discountPercent <= 0) return total;
  return Math.round(total * (1 - discountPercent / 100));
}

export function bdtToPaisa(bdtAmount: number): number {
  return Math.round(bdtAmount * 100);
}

export function formatBdtFromPaisa(paisa: number): string {
  const taka = paisa / 100;
  return `৳${taka.toLocaleString("en-IN", {
    maximumFractionDigits: taka % 1 === 0 ? 0 : 2,
  })}`;
}

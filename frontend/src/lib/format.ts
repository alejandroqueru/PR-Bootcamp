import { STROOPS_PER_XLM } from "./config";

export function stroopsToXlm(stroops: bigint): number {
  return Number(stroops) / Number(STROOPS_PER_XLM);
}

export function formatXlm(stroops: bigint, maxDecimals = 2): string {
  return stroopsToXlm(stroops).toLocaleString("es-CR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

export function xlmToStroops(input: string): bigint | null {
  const clean = input.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,7})?$/.test(clean)) return null;
  const [whole, fraction = ""] = clean.split(".");
  const stroops = BigInt(whole) * STROOPS_PER_XLM + BigInt(fraction.padEnd(7, "0"));
  return stroops > 0n ? stroops : null;
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

export function bpsToPercent(bps: number): string {
  return `${(bps / 100).toLocaleString("es-CR", { maximumFractionDigits: 2 })} %`;
}

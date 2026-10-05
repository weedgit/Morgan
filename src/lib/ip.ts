import { cache } from "react";
import { headers } from "next/headers";
import { prisma } from "./db";

export function normalizeIp(ip: string): string {
  const trimmed = ip.trim();
  if (trimmed.startsWith("::ffff:")) return trimmed.slice(7);
  return trimmed;
}

export function isLocalIp(ip: string): boolean {
  return ip === "127.0.0.1" || ip === "::1" || ip === "localhost";
}

export async function getClientIp(): Promise<string> {
  const h = await headers();
  return normalizeIp(h.get("x-real-ip") || "");
}

const getAllowedIpSet = cache(async () => {
  const rows = await prisma.allowedIp.findMany({ select: { ip: true } });
  return new Set(rows.map((row) => row.ip));
});

// The server PC itself is always allowed, and an empty list allows everyone.
export async function isIpAllowed(ip: string): Promise<boolean> {
  if (isLocalIp(ip)) return true;
  const allowed = await getAllowedIpSet();
  if (allowed.size === 0) return true;
  if (!ip) return false;
  return allowed.has(ip);
}

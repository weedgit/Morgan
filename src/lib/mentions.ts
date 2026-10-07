import { prisma } from "@/lib/db";

const MENTION = /@([A-Za-z0-9._-]+)/g;

export async function resolveMentions(body: string) {
  const tokens = new Set([...body.matchAll(MENTION)].map((match) => match[1].toLowerCase()));
  if (tokens.size === 0) return [];
  const users = await prisma.user.findMany({
    where: { active: true },
    select: { id: true, name: true },
  });
  return users.filter((user) => tokens.has(user.name.toLowerCase()));
}

export function commentBodyParts(body: string, names: string[]) {
  const unique = [...new Set(names.map((name) => name.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  if (unique.length === 0) return [{ text: body, mention: false }];
  const pattern = new RegExp(`@(${unique.map(escapeRegExp).join("|")})`, "gi");
  const parts: { text: string; mention: boolean }[] = [];
  let last = 0;
  for (const match of body.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) parts.push({ text: body.slice(last, index), mention: false });
    parts.push({ text: match[0], mention: true });
    last = index + match[0].length;
  }
  if (last < body.length) parts.push({ text: body.slice(last), mention: false });
  return parts;
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

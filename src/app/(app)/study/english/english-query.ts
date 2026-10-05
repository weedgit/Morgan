import type { Prisma } from "@prisma/client";
import { addDays, isValidDateStr, parseDate } from "@/lib/dates";

export type EnglishEntryFilters = {
  userId?: number | null;
  date?: string | null;
};

function createdAtRange(date: string | null | undefined): Prisma.DateTimeFilter | undefined {
  if (!date || !isValidDateStr(date)) return undefined;
  return {
    gte: parseDate(date),
    lt: parseDate(addDays(date, 1)),
  };
}

export function englishEntryWhere(filters: EnglishEntryFilters): {
  createdById?: number;
  createdAt?: Prisma.DateTimeFilter;
} {
  const where: { createdById?: number; createdAt?: Prisma.DateTimeFilter } = {};
  if (filters.userId) where.createdById = filters.userId;
  const createdAt = createdAtRange(filters.date);
  if (createdAt) where.createdAt = createdAt;
  return where;
}

function wordTextSearchWhere(query: string | null | undefined): Prisma.WordWhereInput {
  const q = query?.trim();
  if (!q || q.length < 2) return {};
  return { OR: [{ word: { contains: q } }, { meaning: { contains: q } }] };
}

function sentenceTextSearchWhere(query: string | null | undefined): Prisma.SentenceWhereInput {
  const q = query?.trim();
  if (!q || q.length < 2) return {};
  return { OR: [{ sentence: { contains: q } }, { translation: { contains: q } }] };
}

export function wordListWhere(filters: EnglishEntryFilters, query: string | null | undefined): Prisma.WordWhereInput {
  const parts = [englishEntryWhere(filters), wordTextSearchWhere(query)].filter((part) => Object.keys(part).length > 0);
  if (parts.length === 0) return {};
  if (parts.length === 1) return parts[0] as Prisma.WordWhereInput;
  return { AND: parts };
}

export function sentenceListWhere(
  filters: EnglishEntryFilters,
  query: string | null | undefined,
): Prisma.SentenceWhereInput {
  const parts = [englishEntryWhere(filters), sentenceTextSearchWhere(query)].filter(
    (part) => Object.keys(part).length > 0,
  );
  if (parts.length === 0) return {};
  if (parts.length === 1) return parts[0] as Prisma.SentenceWhereInput;
  return { AND: parts };
}

export function englishPageHref({
  tab,
  page,
  userId,
  date,
  q,
}: {
  tab: "words" | "sentences";
  page?: number;
  userId?: number | null;
  date?: string | null;
  q?: string | null;
}) {
  const params = new URLSearchParams({ tab });
  if (page && page > 1) params.set("page", String(page));
  if (userId) params.set("user", String(userId));
  if (date) params.set("date", date);
  const trimmed = q?.trim();
  if (trimmed && trimmed.length >= 2) params.set("q", trimmed);
  return `/study/english?${params.toString()}`;
}

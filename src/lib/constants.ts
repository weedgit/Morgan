export const TASK_STATUSES = [
  { value: "TODO", label: "To Do" },
  { value: "IN_PROCESS", label: "In Process" },
  { value: "COMPLETE", label: "Complete" },
  { value: "FAIL", label: "Fail" },
] as const;

export const VISIBILITIES = [
  { value: "COMMON", label: "Common" },
  { value: "FUND", label: "Fund" },
] as const;

export const CONTACT_STATUSES = [
  { value: "NONE", label: "None" },
  { value: "PLANNED", label: "Planned" },
  { value: "DONE", label: "Done" },
] as const;

export const ROLES = [
  { value: "MEMBER", label: "Member" },
  { value: "ADMIN", label: "Admin" },
] as const;

export function labelOf(list: readonly { value: string; label: string }[], value: string) {
  return list.find((i) => i.value === value)?.label ?? value;
}

export function oneOf<T extends string>(list: readonly { value: T }[], value: unknown, fallback: T): T {
  return list.some((i) => i.value === value) ? (value as T) : fallback;
}

export function fileUrl(relPath: string) {
  return `/api/files/${relPath}`;
}

export function formatHours(n: number) {
  return `${Math.round(n * 100) / 100}h`;
}

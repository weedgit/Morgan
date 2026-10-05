export type DailyTodoTemplate = {
  title: string;
  description: string;
};

function storageKey(memberId?: number) {
  return `morgan:daily-todo-template:${memberId ?? "self"}`;
}

export function loadDailyTodoTemplate(memberId?: number): DailyTodoTemplate | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(storageKey(memberId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyTodoTemplate>;
    const title = typeof parsed.title === "string" ? parsed.title.trim() : "";
    const description = typeof parsed.description === "string" ? parsed.description : "";
    if (!title && !description.trim()) return null;
    return { title, description };
  } catch {
    return null;
  }
}

export function saveDailyTodoTemplate(memberId: number | undefined, template: DailyTodoTemplate) {
  if (typeof window === "undefined") return;
  const title = template.title.trim();
  const description = template.description.trim();
  if (!title && !description) return;
  try {
    sessionStorage.setItem(storageKey(memberId), JSON.stringify({ title, description }));
  } catch {
    /* ignore quota / private mode */
  }
}

export function dailyTemplateFromFormData(fd: FormData): DailyTodoTemplate {
  return {
    title: String(fd.get("title") || "").trim(),
    description: String(fd.get("description") || "").trim(),
  };
}

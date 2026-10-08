export type DailyRow = {
  id: number;
  userId: number;
  date: string;
  title: string;
  description: string | null;
  report: string;
  status: string;
  progress: number;
  spentHours: number;
  commStatus: string;
  commNote: string | null;
  visitStatus: string;
  visitNote: string | null;
  createdAt: string;
  fresh?: boolean;
  user?: { name: string; avatar: string | null };
};

export type DailyRow = {
  id: number;
  userId: number;
  date: string;
  title: string;
  description: string | null;
  status: string;
  progress: number;
  spentHours: number;
  commStatus: string;
  commNote: string | null;
  visitStatus: string;
  visitNote: string | null;
  user?: { name: string; avatar: string | null };
};

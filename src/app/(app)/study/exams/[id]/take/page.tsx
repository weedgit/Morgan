import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function TakeExamPage() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/study/exams/exam");
  redirect("/study/exams");
}
